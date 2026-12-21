# -*- coding: utf-8 -*-
"""네이버 쇼핑커넥트 링크 받기 도우미 (클립보드 수집).

네이버 로그인·브랜드커넥트는 Claude 브라우저 도구로 열 수 없다. 그래서 사용자가 브랜드커넥트에서
[링크 발급] → [복사] 만 누르면, 이 도우미가 복사된 링크를 제품 순서대로 받아 적는다(대화창에 붙여 넣을 필요 없음).

    python scripts/naver_clip.py OUT            # 작은 창이 떠서 「지금 검색할 모델명」을 보여 준다

- 창에 나온 모델명은 자동으로 클립보드에 들어간다 → 브랜드커넥트 검색창에 붙여넣기(Ctrl+V).
- 링크를 복사하면 '딩' 소리와 함께 다음 제품으로 넘어간다. 쇼핑커넥트에 없는 제품은 [없음] 버튼.
- 끝나면 ~/.claude/naver_links.json 에 합쳐 저장하고 OUT/naver_clip_done.json 을 남긴다.
"""
import json
import re
import sys
import tkinter as tk
from pathlib import Path

LINK = re.compile(r"https?://(?:naver\.me|[\w.-]*naver\.com)/\S+")
import os
STORE = Path(os.environ.get("NAVER_LINKS_FILE") or Path.home() / ".claude" / "naver_links.json")


def load_products(out: Path):
    d = json.loads((out / "products.json").read_text(encoding="utf-8"))
    d = d.get("products", d) if isinstance(d, dict) else d
    return [{"name": p.get("name") or p.get("productName") or "", "model": p.get("model", "")} for p in d]


def main():
    out = Path(sys.argv[1]).resolve()
    products = load_products(out)
    got = []  # {"name","model","url"} — 없는 제품은 넣지 않음
    state = {"i": 0, "last": ""}

    root = tk.Tk()
    root.title("쇼핑커넥트 링크 받기")
    root.attributes("-topmost", True)
    root.geometry("460x210+40+40")
    head = tk.Label(root, font=("맑은 고딕", 11), fg="#1F6BFF")
    head.pack(pady=(14, 2))
    name = tk.Label(root, font=("맑은 고딕", 12, "bold"), wraplength=430)
    name.pack()
    model = tk.Label(root, font=("Consolas", 16, "bold"))
    model.pack(pady=4)
    tip = tk.Label(root, font=("맑은 고딕", 9), fg="#666", text="모델명이 복사돼 있어요 → 검색창에 Ctrl+V → [링크 발급] → [복사]")
    tip.pack()

    def show():
        i = state["i"]
        if i >= len(products):
            finish()
            return
        p = products[i]
        head.config(text=f"{i + 1} / {len(products)} 번째 제품")
        name.config(text=p["name"])
        model.config(text=p["model"] or "(모델명 없음 — 이름으로 검색)")
        root.clipboard_clear()
        root.clipboard_append(p["model"] or p["name"])
        state["last"] = p["model"] or p["name"]

    def advance(url=None):
        if url:
            got.append({**products[state["i"]], "url": url})
            root.bell()
        state["i"] += 1
        show()

    def poll():
        try:
            c = root.clipboard_get().strip()
        except tk.TclError:
            c = ""
        if c and c != state["last"]:
            state["last"] = c
            m = LINK.search(c)
            if m and state["i"] < len(products):
                advance(m.group(0))
        root.after(400, poll)

    def finish():
        old = []
        if STORE.exists():
            try:
                old = json.loads(STORE.read_text(encoding="utf-8"))
            except Exception:
                old = []
        keys = {(g["model"] or g["name"]) for g in got}
        merged = [o for o in old if (o.get("model") or o.get("name")) not in keys] + got
        STORE.write_text(json.dumps(merged, ensure_ascii=False, indent=1), encoding="utf-8")
        (out / "naver_clip_done.json").write_text(json.dumps(got, ensure_ascii=False, indent=1), encoding="utf-8")
        root.destroy()

    tk.Button(root, text="없음 (이 제품은 건너뛰기)", command=lambda: advance(None)).pack(pady=8)
    root.protocol("WM_DELETE_WINDOW", finish)
    show()
    root.after(400, poll)
    root.mainloop()
    print(f"받은 링크 {len(got)}개 / 제품 {len(products)}개 → {STORE}")


if __name__ == "__main__":
    main()
