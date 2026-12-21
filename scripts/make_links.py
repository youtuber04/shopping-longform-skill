# -*- coding: utf-8 -*-
"""products.json 의 각 제품에 쿠팡 파트너스 링크·네이버 쇼핑커넥트 링크를 자동으로 붙인다.

  python scripts/make_links.py OUT

쿠팡: 쿠팡 파트너스 API(deeplink)로 https://link.coupang.com/a/… 짧은 링크를 자동 생성.
네이버는 모델명이 일치하는 기발급 링크만 연결한다.
naver_links.json 형식: [{"name": "미닉스 미니건조기 PRO플러스 3.5kg", "model": "MNMD-120G", "url": "https://naver.me/xxxx"}]
"""
from __future__ import annotations

import argparse
import re
from pathlib import Path

from _common import SKILL_DIR, load, save
from coupang_api import deeplink

NAVER_FILES = [SKILL_DIR / "naver_links.json", Path.home() / ".codex" / "naver_links.json", Path.home() / ".claude" / "naver_links.json"]


def _norm(s: str) -> str:
    return re.sub(r"[^0-9a-z가-힣]", "", (s or "").lower())


def _naver_lookup(p: dict, table: list[dict]) -> str | None:
    model = _norm(p.get("model"))
    for row in table:
        if model and model == _norm(row.get("model")):
            return row.get("url")
    return None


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
