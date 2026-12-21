# -*- coding: utf-8 -*-
"""유튜브 Data API v3 — 채널 연결, 업로드, 링크 댓글 달기.

채널 연결(처음 한 번, 브라우저에서 그 채널 계정으로 '허용'):
  python scripts/yt_upload.py --auth --channel <채널 이름>
업로드 + 댓글:
  python scripts/yt_upload.py OUT [--channel <채널 이름>] [--privacy unlisted|private|public] [--publish-at 2026-12-22T19:00:00+09:00]

- OAuth 클라이언트: ~/.claude/youtube_oauth/client_secret.json (다른 팡피디 스킬과 공용, 환경변수 PANGPD_YT_DIR 로 변경)
- 토큰: ~/.claude/youtube_oauth/token_shoplong_<채널>.json  (업로드 + 댓글 권한, 기존 업로드 전용 토큰과 따로)
- 제목·설명·태그: OUT/upload/title.txt, description.txt, tags.json (make_meta.py)
- 댓글: OUT/upload/pinned_comment.txt 를 채널 이름으로 단다.
  ※ 유튜브 API 에는 '댓글 고정' 기능이 없다 → 업로드 뒤 Claude 가 브라우저(유튜브 영상 페이지 ⋮ → 고정)로 고정한다.
  ※ 일부공개·비공개 영상에는 댓글이 막힐 수 있다 → 그때는 공개 전환 뒤 --comment-only 로 다시 단다.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import time
from pathlib import Path

from _common import env, save

YT_DIR = Path(os.environ.get("PANGPD_YT_DIR") or (Path.home() / ".claude" / "youtube_oauth"))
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
    ap.add_argument("--channel", default=env("SHOPLONG_CHANNEL"), help="채널 이름(기본: ~/.claude/shoplong.env 의 SHOPLONG_CHANNEL)")
    ap.add_argument("--auth", action="store_true", help="채널 연결만")
    ap.add_argument("--privacy", default="unlisted", choices=["private", "unlisted", "public"])
    ap.add_argument("--publish-at", default=None)
    ap.add_argument("--thumbnail", default=None)
    ap.add_argument("--category", default="26", help="26=노하우/스타일, 22=인물/블로그")
    ap.add_argument("--comment-only", default=None, help="이미 올린 영상 id 에 댓글만")
    ap.add_argument("--update-meta", default=None, help="이미 올린 영상 id 의 설명란을 upload/description.txt 로 바꾸고 링크 댓글 다시 달기")
    a = ap.parse_args()
    if not a.channel:
        raise SystemExit("--channel 을 주거나 ~/.claude/shoplong.env 에 SHOPLONG_CHANNEL=<채널 이름> 을 넣으세요.")
    y = yt(a.channel)
    me = whoami(y)
    print("연결된 채널: %s (%s, %s)" % (me["title"], me["handle"], me["id"]))
    want = re.sub(r"\s", "", a.channel).lower()
    got = (re.sub(r"\s", "", me.get("title") or "") + "|" + (me.get("handle") or "")).lower()
    if want not in got:  # 다른 채널로 허용했으면 토큰을 지우고 멈춘다(엉뚱한 채널 업로드 방지)
        token_path(a.channel).unlink(missing_ok=True)
        raise SystemExit("「%s」 가 아닌 다른 채널로 연결됐습니다. 연결을 지웠어요 — 다시 실행해 그 채널을 고르세요." % a.channel)
    if a.auth:
        return
    out = Path(a.out).resolve()
    up = out / "upload"
    if a.update_meta:  # 네이버 링크를 나중에 받았을 때: make_meta.py 다시 → 설명란만 바꾸고 새 링크 댓글 달기
        v = y.videos().list(part="snippet", id=a.update_meta).execute()["items"][0]
        sn = v["snippet"]
        sn["description"] = (up / "description.txt").read_text(encoding="utf-8")
        y.videos().update(part="snippet", body={"id": a.update_meta, "snippet": {k: sn[k] for k in ("title", "description", "tags", "categoryId") if k in sn}}).execute()
        cid = post_comment(y, a.update_meta, (up / "pinned_comment.txt").read_text(encoding="utf-8"))
        print("설명란 갱신 + 새 링크 댓글:", cid, "→ 브라우저에서 새 댓글을 고정하고 옛 댓글은 지우세요")
        return
    if a.comment_only:
        cid = post_comment(y, a.comment_only, (up / "pinned_comment.txt").read_text(encoding="utf-8"))
        print("댓글 달림:", cid)
        return

    from googleapiclient.errors import HttpError
    from googleapiclient.http import MediaFileUpload
    status = {"privacyStatus": "private" if a.publish_at else a.privacy, "selfDeclaredMadeForKids": False, "containsSyntheticMedia": False}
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
    thumb = a.thumbnail or (str(out / "thumbnail.jpg") if (out / "thumbnail.jpg").is_file() else None)
    if thumb:
        try:
            y.thumbnails().set(videoId=vid, media_body=MediaFileUpload(thumb)).execute(); info["thumbnail"] = thumb
        except HttpError as e:
            info["thumbnail_error"] = str(e)[:200]
    try:
        info["comment_id"] = post_comment(y, vid, (up / "pinned_comment.txt").read_text(encoding="utf-8"))
    except HttpError as e:
        info["comment_error"] = str(e)[:300]
    save(out / "youtube_upload.json", info)
    print(json.dumps(info, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
