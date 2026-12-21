# -*- coding: utf-8 -*-
"""쿠팡 파트너스 Open API (HMAC 인증) — 상품 검색 + 제휴 딥링크.

키: COUPANG_ACCESS_KEY / COUPANG_SECRET_KEY (환경변수 또는 스킬 폴더 .env.local)
  python scripts/coupang_api.py search "미니 건조기" --limit 10
  python scripts/coupang_api.py deeplink "https://www.coupang.com/vp/products/123"
"""
from __future__ import annotations

import argparse
import hashlib
import hmac
import json
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone

from _common import env

DOMAIN = "https://api-gateway.coupang.com"
BASE = "/v2/providers/affiliate_open_api/apis/openapi"
SEARCH_PATH = BASE + "/products/search"
DEEPLINK_PATH = BASE + "/v1/deeplink"


def _keys():
    a, s = env("COUPANG_ACCESS_KEY"), env("COUPANG_SECRET_KEY")
    if not (a and s):
        raise SystemExit("쿠팡 파트너스 키가 없습니다. 스킬 폴더 .env.local 에 COUPANG_ACCESS_KEY= / COUPANG_SECRET_KEY= 를 넣으세요.")
    return a, s


def _request(method, path, query="", body=None, timeout=30):
    access, secret = _keys()
    dt = datetime.now(timezone.utc).strftime("%y%m%dT%H%M%SZ")
    sig = hmac.new(secret.encode(), (dt + method + path + query).encode(), hashlib.sha256).hexdigest()
    auth = "CEA algorithm=HmacSHA256, access-key=%s, signed-date=%s, signature=%s" % (access, dt, sig)
    url = DOMAIN + path + ("?" + query if query else "")
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method, headers={"Authorization": auth, "Content-Type": "application/json;charset=UTF-8"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read().decode("utf-8", "replace"))
    except urllib.error.HTTPError as e:
        raise RuntimeError("쿠팡 API HTTP %s: %s" % (e.code, e.read().decode("utf-8", "replace")[:400]))


def search(keyword: str, limit: int = 10) -> list[dict]:
    """상품 검색(시간당 호출 제한이 있으니 키워드당 1번만). productName/productPrice/productImage/productUrl/isRocket"""
    q = urllib.parse.urlencode({"keyword": keyword, "limit": min(limit, 10)})
    data = (_request("GET", SEARCH_PATH, query=q).get("data") or {})
    return data.get("productData", []) if isinstance(data, dict) else []


def deeplink(urls: list[str]) -> list[dict]:
    """쿠팡 상품 주소 → https://link.coupang.com/a/xxxx 짧은 제휴 링크"""
    return _request("POST", DEEPLINK_PATH, body={"coupangUrls": list(urls)}).get("data", [])


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    a = sub.add_parser("search"); a.add_argument("keyword"); a.add_argument("--limit", type=int, default=10)
    b = sub.add_parser("deeplink"); b.add_argument("url")
    x = ap.parse_args()
    if x.cmd == "search":
        for it in search(x.keyword, x.limit):
            print("- %s | %s원 | 로켓:%s\n    %s" % (it.get("productName"), it.get("productPrice"), it.get("isRocket"), it.get("productUrl")))
    else:
        for d in deeplink([x.url]):
            print(d.get("shortenUrl") or d.get("landingUrl"))
