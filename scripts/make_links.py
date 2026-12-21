# -*- coding: utf-8 -*-
"""products.json 의 각 제품에 쿠팡 파트너스 링크·네이버 쇼핑커넥트 링크를 자동으로 붙인다.

  python scripts/make_links.py OUT

쿠팡: 쿠팡 파트너스 API(deeplink)로 https://link.coupang.com/a/… 짧은 링크를 자동 생성.
네이버 쇼핑커넥트: 네이버는 링크 발급 API 를 공개하지 않는다(2026-12 확인). 그래서
  1) naver_links.json(스킬 폴더 또는 ~/.claude/naver_links.json) 에 미리 발급한 링크를 모아 두면
     제품 이름·모델명이 겹치는 것을 자동으로 찾아 넣고,
  2) 못 찾은 제품은 products.json 의 "naver" 를 비워 둔다 → 설명란에 쿠팡만 나감(기준 영상도 일부 제품만 네이버).
  3) Claude in Chrome 으로 사용자가 로그인한 브랜드커넥트(브랜드 커넥트 > 쇼핑커넥트) 화면에서
     상품 검색 → [링크 발급] 을 눌러 받은 링크를 naver_links.json 에 추가할 수 있다(SKILL.md 7단계).
naver_links.json 형식: [{"name": "미닉스 미니건조기 PRO플러스 3.5kg", "model": "MNMD-120G", "url": "https://naver.me/xxxx"}]
"""
from __future__ import annotations

import argparse
import re
from pathlib import Path

from _common import SKILL_DIR, load, save
from coupang_api import deeplink

NAVER_FILES = [SKILL_DIR / "naver_links.json", Path.home() / ".claude" / "naver_links.json"]


def _norm(s: str) -> str:
    return re.sub(r"[^0-9a-z가-힣]", "", (s or "").lower())


def _naver_lookup(p: dict, table: list[dict]) -> str | None:
    model = _norm(p.get("model"))
    name = _norm(p.get("name"))
    best, score = None, 0
    for row in table:
        if model and model == _norm(row.get("model")):
            return row["url"]
        rn = _norm(row.get("name"))
        if not rn:
            continue
        # 글자 2개씩 겹침 비율
        a = {name[i:i + 2] for i in range(len(name) - 1)}
        b = {rn[i:i + 2] for i in range(len(rn) - 1)}
        sc = len(a & b) / max(1, len(a | b))
        if sc > score:
            best, score = row["url"], sc
    return best if score >= 0.55 else None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    a = ap.parse_args()
    out = Path(a.out)
    prods = load(out / "products.json")
    table = []
    for f in NAVER_FILES:
        if f.is_file():
            table += load(f)
    need = [p for p in prods if p.get("coupang_url") and not str(p.get("coupang", "")).startswith("https://link.coupang.com/a/")]
    if need:
        res = deeplink([p["coupang_url"] for p in need])
        by = {d.get("originalUrl"): (d.get("shortenUrl") or d.get("landingUrl")) for d in res}
        for i, p in enumerate(need):  # 원본 주소로 찾고, 안 되면 보낸 순서대로
            p["coupang"] = by.get(p["coupang_url"]) or (res[i].get("shortenUrl") if i < len(res) else None)
    for p in prods:
        if not p.get("naver") and table:
            p["naver"] = _naver_lookup(p, table)
    save(out / "products.json", prods)
    for i, p in enumerate(prods, 1):
        print("%d. %s\n   쿠팡 %s\n   네이버 %s" % (i, p["name"], p.get("coupang") or "(없음)", p.get("naver") or "(없음)"))


if __name__ == "__main__":
    main()
