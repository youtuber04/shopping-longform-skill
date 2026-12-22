"""기본 일부공개 업로드. 댓글은 --comment, 합성 콘텐츠는 --synthetic으로 명시한다."""
from __future__ import annotations

import argparse
import json
import os
import re
import time
from pathlib import Path

from _common import env, save

primary = Path.home() / ".codex" / "youtube_oauth"
legacy = Path.home() / ".claude" / "youtube_oauth"
YT_DIR = Path(env("PANGPD_YT_DIR") or (primary if primary.exists() or not legacy.exists() else legacy)).expanduser()
CLIENT_SECRET = YT_DIR / "client_secret.json"
SCOPES = ["https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube.force-ssl"]


def token_path(channel: str) -> Path:
    return YT_DIR / ("token_shoplong_%s.json" % re.sub(r"[^\w\-가-힣]", "_", channel or "default"))


def credentials(channel: str):
    from google.auth.transport.requests import Request
    from google.oauth2.credentials import Credentials
    from google_auth_oauthlib.flow import InstalledAppFlow
    tp = token_path(channel)
    creds = Credentials.from_authorized_user_file(str(tp), SCOPES) if tp.is_file() else None
    if creds and creds.valid:
        return creds
    if creds and creds.expired and creds.refresh_token:
        creds.refresh(Request())
    else:
        if not CLIENT_SECRET.is_file():
            raise SystemExit("OAuth 클라이언트 파일이 없습니다: %s (README 의 '유튜브 연결' 참고)" % CLIENT_SECRET)
        flow = InstalledAppFlow.from_client_secrets_file(str(CLIENT_SECRET), SCOPES)
        print("브라우저가 열리면 「%s」 채널 계정(브랜드 계정이면 그 채널)을 고르고 '허용'을 누르세요…" % channel, flush=True)
        creds = flow.run_local_server(port=0, prompt="consent select_account")
    YT_DIR.mkdir(parents=True, exist_ok=True)
    tp.write_text(creds.to_json(), encoding="utf-8")
    return creds


def yt(channel):
    from googleapiclient.discovery import build
    return build("youtube", "v3", credentials=credentials(channel), cache_discovery=False)


def whoami(y) -> dict:
    r = y.channels().list(part="snippet", mine=True).execute()
    it = (r.get("items") or [{}])[0]
    return {"id": it.get("id"), "title": it.get("snippet", {}).get("title"), "handle": it.get("snippet", {}).get("customUrl")}


def post_comment(y, vid: str, text: str) -> str:
    body = {"snippet": {"videoId": vid, "topLevelComment": {"snippet": {"textOriginal": text}}}}
    return y.commentThreads().insert(part="snippet", body=body).execute()["id"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out", nargs="?")
    ap.add_argument("--channel", default=env("SHOPLONG_CHANNEL"), help="채널 이름(기본: ~/.codex/shoplong.env 의 SHOPLONG_CHANNEL)")
    ap.add_argument("--auth", action="store_true", help="채널 연결만")
    ap.add_argument("--privacy", default="unlisted", choices=["private", "unlisted", "public"])
    ap.add_argument("--publish-at", default=None)
    ap.add_argument("--thumbnail", default=None)
    ap.add_argument("--category", default="26", help="26=노하우/스타일, 22=인물/블로그")
    ap.add_argument("--comment-only", default=None, help="이미 올린 영상 id 에 댓글만")
    ap.add_argument("--update-meta", default=None, help="이미 올린 영상 id 의 설명란을 upload/description.txt 로 변경")
    ap.add_argument("--comment", action="store_true")
    ap.add_argument("--allow-missing-naver", action="store_true",
                    help="이 영상의 네이버 링크 누락을 사용자가 명시적으로 승인한 경우에만 사용")
    ap.add_argument("--synthetic", action="store_true")
    ap.add_argument("--channel-id")
    a = ap.parse_args()
    if not a.channel:
        raise SystemExit("--channel 을 주거나 ~/.codex/shoplong.env 에 SHOPLONG_CHANNEL=<채널 이름> 을 넣으세요.")
    y = yt(a.channel)
    me = whoami(y)
    print("연결된 채널: %s (%s, %s)" % (me["title"], me["handle"], me["id"]))
    want = re.sub(r"\s", "", a.channel).lower()
    got = (re.sub(r"\s", "", me.get("title") or "") + "|" + (me.get("handle") or "")).lower()
    if want.lstrip("@") not in [x.lstrip("@") for x in got.split("|")] or (a.channel_id and a.channel_id != me["id"]):
        raise SystemExit("채널 불일치. 업로드를 중단합니다.")
    if a.auth:
        return
    out = Path(a.out).resolve()
    up = out / "upload"
    if a.update_meta:  # 네이버 링크를 나중에 받았을 때: make_meta.py 다시 → 설명란만 변경
        v = y.videos().list(part="snippet", id=a.update_meta).execute()["items"][0]
        sn = v["snippet"]
        sn["description"] = (up / "description.txt").read_text(encoding="utf-8")
        y.videos().update(part="snippet", body={"id": a.update_meta, "snippet": {k: sn[k] for k in ("title", "description", "tags", "categoryId") if k in sn}}).execute()
        print("설명란 갱신", a.update_meta)
        return
    if a.comment_only:
        cid = post_comment(y, a.comment_only, (up / "pinned_comment.txt").read_text(encoding="utf-8"))
        print("댓글 달림:", cid)
        return

    if (out / "youtube_upload.json").exists():
        raise SystemExit("업로드 기록이 있습니다. 기존 영상 ID부터 확인하세요.")
    products = json.loads((out / "products.json").read_text(encoding="utf-8-sig"))
    missing = [p.get("name") or p.get("model") or "이름 없는 상품"
               for p in products if not p.get("naver")]
    if missing and not a.allow_missing_naver:
        raise SystemExit("네이버 쇼핑커넥트 링크가 없는 상품이 있어 게시를 중단합니다: "
                         + ", ".join(missing))
    description = (up / "description.txt").read_text(encoding="utf-8")
    absent = [p.get("name") or p.get("model") or "이름 없는 상품" for p in products
              if p.get("naver") and p["naver"] not in description]
    if absent:
        raise SystemExit("설명란에 네이버 링크가 없는 상품: " + ", ".join(absent))
    from verify import check
    check(out)
    if a.comment:
        from make_meta import DISCLOSURE_BOTH
        pinned = (up / "pinned_comment.txt").read_text(encoding="utf-8")
        if not pinned.startswith(DISCLOSURE_BOTH + "\n") or any(not p.get("coupang") or p["coupang"] not in pinned for p in products):
            raise SystemExit("댓글 첫 줄과 쿠팡 링크를 확인하세요.")
        absent = [p.get("name") or p.get("model") or "이름 없는 상품" for p in products
                  if p.get("naver") and p["naver"] not in pinned]
        if absent:
            raise SystemExit("고정댓글에 네이버 링크가 없는 상품: " + ", ".join(absent))
    from googleapiclient.errors import HttpError
    from googleapiclient.http import MediaFileUpload
    status = {"privacyStatus": "private" if a.publish_at else a.privacy, "selfDeclaredMadeForKids": False, "containsSyntheticMedia": a.synthetic}
    if a.publish_at:
        status["publishAt"] = a.publish_at
    body = {"snippet": {"title": (up / "title.txt").read_text(encoding="utf-8").strip(),
                        "description": (up / "description.txt").read_text(encoding="utf-8"),
                        "tags": json.loads((up / "tags.json").read_text(encoding="utf-8")) if (up / "tags.json").is_file() else [],
                        "categoryId": a.category, "defaultLanguage": "ko", "defaultAudioLanguage": "ko"},
            "status": status}
    # 유료 광고 포함(제휴 링크) 표시
    body["paidProductPlacementDetails"] = {"hasPaidProductPlacement": True}
    req = y.videos().insert(part="snippet,status,paidProductPlacementDetails", body=body,
                            media_body=MediaFileUpload(str(out / "final.mp4"), chunksize=16 * 1024 * 1024, resumable=True, mimetype="video/mp4"))
    resp, tries = None, 0
    while resp is None:
        try:
            st, resp = req.next_chunk()
            if st:
                print("업로드 %d%%" % int(st.progress() * 100), flush=True)
        except HttpError as e:
            if e.resp.status in (500, 502, 503, 504) and tries < 6:
                tries += 1; time.sleep(2 ** tries); continue
            raise
    vid = resp["id"]
    info = {"id": vid, "url": "https://youtu.be/%s" % vid, "channel": me, "privacy": status["privacyStatus"], "publishAt": a.publish_at}
    save(out / "youtube_upload.json", info)
    thumb = a.thumbnail or (str(out / "thumbnail.jpg") if (out / "thumbnail.jpg").is_file() else None)
    if thumb:
        try:
            y.thumbnails().set(videoId=vid, media_body=MediaFileUpload(thumb)).execute(); info["thumbnail"] = thumb
        except HttpError as e:
            info["thumbnail_error"] = str(e)[:200]
    if not a.comment:
        save(out / "youtube_upload.json", info)
        print(info["url"])
        return
    try:
        info["comment_id"] = post_comment(y, vid, (up / "pinned_comment.txt").read_text(encoding="utf-8"))
    except HttpError as e:
        info["comment_error"] = str(e)[:300]
    save(out / "youtube_upload.json", info)
    print(json.dumps(info, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()

