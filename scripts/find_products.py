# -*- coding: utf-8 -*-
"""쿠팡 가전·디지털 후보 상품을 모아 OUT/candidates.json 에 저장한다.

  python scripts/find_products.py OUT "전기밥솥" --queries "쿠쿠 압력밥솥" "쿠첸 IH 밥솥" "쿠쿠 10인용" [--min-price 100000]

소싱 우선순위(사용자 지정 2026-12-21)
  1) 쿠팡 파트너스 링크가 실제로 만들어지는 상품만 — 후보마다 딥링크를 미리 만들어 보고 실패한 건 버린다.
  2) 최소 가격 10만 원 이상(--min-price) 만 남긴다.
  3) 네이버 쇼핑커넥트 링크는 make_links.py 단계에서 붙인다(있을 때만, 쿠팡 링크 아래).
- 가격대·브랜드·방식이 다른 검색어를 3~5개 주면 VS 구도(쿠쿠 vs 쿠첸, 온수 vs 탄소)와 가격 사다리 후보가 고루 모인다.
- 이 파일을 보고 Codex가 비교 대상를 골라 OUT/products.json 을 쓴다(형식은 SKILL.md).
"""
from __future__ import annotations

import argparse
import time
import urllib.request
from pathlib import Path

from _common import save
from coupang_api import deeplink, search


def product_page(url: str) -> str:
    """검색 결과 추적 주소(link.coupang.com/re/AFFSDP?pageKey=…) → 딥링크가 받는 상품 페이지 주소"""
    import urllib.parse as up
    q = dict(up.parse_qsl(up.urlparse(url).query))
    if q.get("pageKey"):
        extra = {k: q[k] for k in ("itemId", "vendorItemId") if q.get(k)}
        return "https://www.coupang.com/vp/products/%s%s" % (q["pageKey"], ("?" + up.urlencode(extra)) if extra else "")
    return url


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("keyword")
    ap.add_argument("--queries", nargs="*", default=[])
    ap.add_argument("--min-price", type=int, default=100000, help="이 가격 미만은 버림(기본 10만 원)")
    a = ap.parse_args()
    if a.min_price < 100000:
        ap.error("상품별 최소 가격은 100,000원입니다.")
    out = Path(a.out)
    (out / "media" / "cand").mkdir(parents=True, exist_ok=True)
    seen, rows, cheap = set(), [], 0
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
            price = int(it.get("productPrice") or 0)
            if price < a.min_price:
                cheap += 1
                continue
            rows.append({"query": q, "productId": pid, "name": it.get("productName"), "price": price,
                         "rocket": it.get("isRocket"), "url": product_page(it.get("productUrl") or ""), "image": it.get("productImage"),
                         "category": it.get("categoryName")})
        time.sleep(1.2)

    # 1순위 관문: 쿠팡 파트너스 링크가 만들어지는지 미리 확인(20개씩)
    ok_rows = []
    for i in range(0, len(rows), 20):
        chunk = rows[i:i + 20]
        try:
            res = deeplink([r["url"] for r in chunk])
        except Exception as e:
            print("딥링크 확인 실패(이 묶음 제외): %s" % e)
            continue
        for r, d in zip(chunk, res):
            link = (d or {}).get("shortenUrl")
            if link and link.startswith("https://link.coupang.com/"):
                r["coupang"] = link
                ok_rows.append(r)
        time.sleep(1)

    for r in ok_rows:  # 대표 사진은 통과한 상품만 받는다
        img = out / "media" / "cand" / ("%s.jpg" % r["productId"])
        try:
            urllib.request.urlretrieve(r["image"], img)
            r["image"] = str(img)
        except Exception:
            pass
    ok_rows.sort(key=lambda r: r["price"])
    save(out / "candidates.json", ok_rows)
    print("후보 %d개(10만 원 미만 %d개 제외, 링크 실패 %d개 제외) → %s" % (len(ok_rows), cheap, len(rows) - len(ok_rows), out / "candidates.json"))
    for r in ok_rows:
        print("%9s원 | %s" % (format(r["price"], ","), r["name"]))


if __name__ == "__main__":
    main()
