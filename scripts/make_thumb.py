# -*- coding: utf-8 -*-
"""썸네일 1280x720 — 파란 배경 + 제품 사진(가격 순) + 큰 글 2줄 + 노란 띠.

  python scripts/make_thumb.py OUT --top "쿠쿠 vs 쿠첸" --bottom "딱 정해드립니다" --tag "2026 밥솥" [--vs]

- 사진은 products.json 의 image(흰 배경 쿠팡 대표 사진)를 쓴다.
- --vs: 왼쪽 진영(앞 절반)·오른쪽 진영(뒤 절반)으로 나누고 가운데 큰 VS.
- 글꼴: 맑은 고딕 굵게(Windows) — HY 계열 글꼴 금지.
"""
from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

from _common import load

W, H = 1280, 720
FONT_CANDIDATES = ["C:/Windows/Fonts/malgunbd.ttf", "/System/Library/Fonts/AppleSDGothicNeo.ttc", "/usr/share/fonts/truetype/nanum/NanumGothicExtraBold.ttf"]


def font(size):
    for f in FONT_CANDIDATES:
        if Path(f).is_file():
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def outlined(d, xy, text, f, fill, stroke=10, anchor="mm"):
    d.text(xy, text, font=f, fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=(10, 14, 30))


def card(img: Image.Image, size: int) -> Image.Image:
    img = img.convert("RGB")
    img.thumbnail((size - 24, size - 24))
    c = Image.new("RGBA", (size, size), (255, 255, 255, 255))
    c.paste(img, ((size - img.width) // 2, (size - img.height) // 2))
    m = Image.new("L", (size, size), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, size - 1, size - 1], 28, fill=255)
    c.putalpha(m)
    return c


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--top", required=True)
    ap.add_argument("--bottom", required=True)
    ap.add_argument("--tag", default="")
    ap.add_argument("--vs", action="store_true")
    a = ap.parse_args()
    out = Path(a.out)
    prods = load(out / "products.json")
    if a.vs and any(p.get("brand") for p in prods):  # VS: 제목 앞쪽 진영이 왼쪽 (brand 값 순서대로 묶기)
        order = []
        for p in prods:
            if p.get("brand") not in order:
                order.append(p.get("brand"))
        top_l = a.top.lower()
        order.sort(key=lambda b: top_l.find({"cuckoo": "쿠쿠", "cuchen": "쿠첸"}.get(b, b or "")) % 999)
        prods = [p for b in order for p in prods if p.get("brand") == b]
    bg = Image.new("RGB", (W, H))
    g = ImageDraw.Draw(bg)
    for y in range(H):  # 파랑 세로 그러데이션
        t = y / H
        g.line([(0, y), (W, y)], fill=(int(40 - 20 * t), int(120 - 40 * t), int(255 - 30 * t)))
    canvas = bg.convert("RGBA")
    imgs = [Image.open(out / p["image"]) if not Path(p["image"]).is_absolute() else Image.open(p["image"]) for p in prods if p.get("image")]
    n = len(imgs)
    gap = 14
    size = min(300, (W - 60 - gap * (n - 1) - (110 if a.vs else 0)) // max(n, 1))  # 화면 안에 다 들어가게
    total = n * size + (n - 1) * gap + (110 if a.vs else 0)
    x = (W - total) // 2
    y = 290 + (300 - size) // 2
    vs_x = None
    for i, im in enumerate(imgs):
        if a.vs and i == n // 2:
            vs_x = x + 55 - gap // 2
            x += 110
        c = card(im, size)
        sh = Image.new("RGBA", (size + 40, size + 40), (0, 0, 0, 0))
        ImageDraw.Draw(sh).rounded_rectangle([20, 28, size + 20, size + 28], 28, fill=(0, 0, 40, 120))
        canvas.alpha_composite(sh.filter(ImageFilter.GaussianBlur(10)), (x - 20, y - 20))
        canvas.alpha_composite(c, (x, y))
        x += size + gap
    d = ImageDraw.Draw(canvas)
    if a.vs:
        outlined(d, (vs_x or W // 2, y + size // 2), "VS", font(100), (255, 212, 59), stroke=12)
    if a.tag:
        f = font(40)
        tw = d.textlength(a.tag, font=f)
        d.rounded_rectangle([40, 34, 40 + tw + 44, 98], 32, fill=(255, 255, 255))
        d.text((62, 66), a.tag, font=f, fill=(31, 107, 255), anchor="lm")
    outlined(d, (W // 2, 175), a.top, font(118), (255, 255, 255), stroke=12)
    # 아래 노란 띠
    f = font(70)
    tw = d.textlength(a.bottom, font=f)
    d.rounded_rectangle([(W - tw) // 2 - 36, 600, (W + tw) // 2 + 36, 700], 22, fill=(255, 212, 59))
    d.text((W // 2, 650), a.bottom, font=f, fill=(16, 18, 24), anchor="mm")
    canvas.convert("RGB").save(out / "thumbnail.jpg", quality=92)
    print("썸네일 →", out / "thumbnail.jpg")


if __name__ == "__main__":
    main()
