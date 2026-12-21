# -*- coding: utf-8 -*-
"""카테고리 키워드로 쿠팡 후보 상품을 모아 OUT/candidates.json 에 저장하고 대표 사진을 받는다.

  python scripts/find_products.py OUT "건조기" --queries "미니 건조기" "건조기 9kg" "건조기 20kg" "비스포크 건조기"

- 가격대가 다른 검색어를 3~5개 주면 '원룸용 → 최상위' 가격 사다리 후보가 고루 모인다.
- 이 파일을 보고 Claude 가 가격 오름차순 5개를 골라 OUT/products.json 을 쓴다(형식은 SKILL.md).
"""
from __future__ import annotations

import argparse
import time
import urllib.request
from pathlib import Path

from _common import save
from coupang_api import search


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("keyword")
    ap.add_argument("--queries", nargs="*", default=[])
    a = ap.parse_args()
    out = Path(a.out)
    (out / "media" / "cand").mkdir(parents=True, exist_ok=True)
    seen, rows = set(), []
    for q in [a.keyword] + a.queries:
        try:
            items = search(q, 10)
        except Exception as e:  # 호출 제한 등
            print("검색 실패(%s): %s" % (q, e))
            continue
        for it in items:
            pid = str(it.get("productId"))
            if pid in seen:
                continue
            seen.add(pid)
            img = out / "media" / "cand" / ("%s.jpg" % pid)
            try:
                urllib.request.urlretrieve(it.get("productImage"), img)
            except Exception:
                img = None
            rows.append({"query": q, "productId": pid, "name": it.get("productName"), "price": it.get("productPrice"),
                         "rocket": it.get("isRocket"), "url": it.get("productUrl"), "image": str(img) if img else None,
                         "category": it.get("categoryName")})
        time.sleep(1.2)
    rows.sort(key=lambda r: int(r.get("price") or 0))
    save(out / "candidates.json", rows)
    print("후보 %d개 → %s" % (len(rows), out / "candidates.json"))
    for r in rows:
        print("%9s원 | %s" % (r["price"], r["name"]))


if __name__ == "__main__":
    main()
