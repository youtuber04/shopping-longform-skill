# -*- coding: utf-8 -*-
"""기준 영상과 같은 틀로 제목·설명란·고정댓글·태그를 만든다(링크 자동 포함).

  python scripts/make_meta.py OUT

입력: OUT/products.json(make_links.py 를 거친 것), OUT/meta_input.json, OUT/scenes.json(장 시작 초 계산)
meta_input.json 예:
 {"title": "2026 건조기 추천 TOP5, 우리 집 용량 모르고 사면 돈 버립니다",
  "category": "건조기", "top_label": "TOP5"(VS 영상이면 "쿠쿠 vs 쿠첸 비교" 등), "hook": "건조기, 비싸고 큰 게 무조건 좋을까요? …(2줄)",
  "summary": "원룸용부터 최상위 모델까지, 상황별로 맞는 건조기 5가지를 가격 순서대로 정리했어요.",
  "hashtags": ["건조기추천", "건조기", "미니건조기"], "tags": ["건조기 추천", "…"],
  "comment_ask": "댓글에 최대 예산과 가장 중요하게 보는 기준 한 가지를 남겨 주세요. 후회 없을 모델 하나로 짚어 드릴게요."}
scenes.json 의 장면에 "chapter": "인트로" / "1. 제품 짧은 이름" / "상황별 한 줄 정리" 를 달아 두면 타임스탬프가 자동 계산된다.
출력: OUT/upload/title.txt, description.txt, pinned_comment.txt, tags.json
"""
from __future__ import annotations

import argparse
from pathlib import Path

from _common import load, save

NUM = "①②③④⑤⑥⑦⑧⑨⑩"
DISCLOSURE_BOTH = "이 영상은 네이버브랜드, 쿠팡파트너스 활동의 일환으로 일정액의 수수료를 제공받습니다."
DISCLOSURE_CP = "이 영상은 쿠팡파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다."


def ts(sec: float) -> str:
    sec = int(sec + 1e-7)
    return "%02d:%02d" % (sec // 60, sec % 60) if sec < 3600 else "%d:%02d:%02d" % (sec // 3600, sec % 3600 // 60, sec % 60)


def product_block(prods: list[dict], category: str, label: str | None = None) -> str:
    any_naver = any(p.get("naver") for p in prods)
    lines = [DISCLOSURE_BOTH if any_naver else DISCLOSURE_CP, "🔥%s %s" % (category, label or "TOP%d" % len(prods))]
    for i, p in enumerate(prods):
        model = " (%s)" % p["model"] if p.get("model") else ""
        lines.append("%s %s%s | %s" % (NUM[i], p["name"], model, p.get("price_text", "")))
        if p.get("for_who"):
            lines.append("👉 " + p["for_who"])
        # 사용자 지정(2026-12-21): 쿠팡 파트너스 링크가 위, 네이버 쇼핑커넥트 링크가 아래
        if p.get("coupang"):
            lines.append("🔗 쿠팡 " + p["coupang"])
        if p.get("naver"):
            lines.append("🔗 네이버 " + p["naver"])
        lines.append("")
    return "\n".join(lines).rstrip()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    a = ap.parse_args()
    out = Path(a.out)
    prods = load(out / "products.json")
    mi = load(out / "meta_input.json")
    missing = [p["name"] for p in prods if not str(p.get("coupang", "")).startswith("https://link.coupang.com/")]
    if missing:
        raise SystemExit("쿠팡 파트너스 링크가 없는 제품이 있습니다(그 제품은 바꿔야 함): %s" % ", ".join(missing))
    cheap = [p["name"] for p in prods if int(p.get("price") or 0) < 100000]
    if cheap:
        raise SystemExit("10만 원 미만 제품이 있습니다(소싱 규칙 위반): %s" % ", ".join(cheap))

    chapters = []
    sp = out / "scenes.json"
    if sp.is_file():
        t = 0.0
        timeline = load(sp)
        fps = timeline.get("fps", 30)
        for s in timeline["scenes"]:
            if s.get("chapter"):
                chapters.append((t, s["chapter"]))
            t += max(1, int(float(s["dur"]) * fps + .5)) / fps
    if chapters and chapters[0][0] > 0:
        chapters.insert(0, (0, "인트로"))

    block = product_block(prods, mi.get("category", "추천"), mi.get("top_label"))
    tags_line = " ".join("#" + h.replace(" ", "") for h in mi.get("hashtags", []))
    disclosure, products = block.split("\n", 1)
    price_note = "⚠️ 가격은 할인, 쿠폰, 카드 혜택에 따라 수시로 바뀌어요. 마음에 드는 모델이 있다면 링크에서 현재 판매가를 꼭 확인해 보세요."
    desc = [disclosure, tags_line, "", mi.get("hook", ""), mi.get("summary", ""), "", products, "", price_note]
    heading, entries = products.split("\n", 1)
    pinned = "\n\n".join([DISCLOSURE_BOTH, heading, entries, price_note])
    if chapters:
        desc += ["", "⏱️ 타임스탬프"] + ["%s %s" % (ts(t), n) for t, n in chapters]
    if mi.get("comment_ask"):
        desc += ["", "💬 " + mi["comment_ask"]]
    description = "\n".join(desc).strip()
    if len(description.encode("utf-8")) > 4900:  # 유튜브 설명 5000바이트 제한
        description = description.encode("utf-8")[:4900].decode("utf-8", "ignore")

    up = out / "upload"
    up.mkdir(parents=True, exist_ok=True)
    title = mi["title"][:100]
    (up / "title.txt").write_text(title, encoding="utf-8")
    (up / "description.txt").write_text(description, encoding="utf-8")
    (up / "pinned_comment.txt").write_text(pinned, encoding="utf-8")
    tags, total = [], 0
    for t in mi.get("tags", []):
        if total + len(t) + 2 > 480:
            break
        tags.append(t); total += len(t) + 2
    save(up / "tags.json", tags)
    print("제목:", title)
    print("설명란 %d자 / 고정댓글 %d자 / 태그 %d개 → %s" % (len(description), len(pinned), len(tags), up))


if __name__ == "__main__":
    main()
