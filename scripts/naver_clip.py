# -*- coding: utf-8 -*-
"""네이버 쇼핑커넥트 링크 받기 도우미 (클립보드 수집).

네이버 로그인·브랜드커넥트는 Claude 브라우저 도구로 열 수 없다. 그래서 사용자가 브랜드커넥트에서
[링크 발급] → [복사] 만 누르면, 이 도우미가 복사된 링크를 제품 순서대로 받아 적는다(대화창에 붙여 넣을 필요 없음).

    python scripts/naver_clip.py OUT            # 작은 창이 떠서 「지금 검색할 모델명」을 보여 준다

- 창에 나온 상품명은 자동으로 클립보드에 들어간다(모델명으로는 검색이 안 됨 — 버튼으로 짧은 이름·모델명도 복사 가능) → 브랜드커넥트 검색창에 붙여넣기(Ctrl+V).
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
    prog = out / "naver_clip_progress.json"
    saved = json.loads(prog.read_text(encoding="utf-8")) if prog.exists() else {"i": 0, "got": []}
    got = saved["got"]  # {"name","model","url"} — 없는 제품은 넣지 않음
    state = {"i": saved["i"], "last": ""}

    root = tk.Tk()
    root.title("쇼핑커넥트 링크 받기")
    root.attributes("-topmost", True)
    root.geometry("520x220+40+40")
    head = tk.Label(root, font=("맑은 고딕", 11), fg="#1F6BFF")
    head.pack(pady=(14, 2))
    name = tk.Label(root, font=("맑은 고딕", 12, "bold"), wraplength=430)
    name.pack()
    model = tk.Label(root, font=("Consolas", 10), fg="#666")
    model.pack(pady=2)
    tip = tk.Label(root, font=("맑은 고딕", 9), fg="#666", text="상품명이 복사돼 있어요 → 검색창에 Ctrl+V → [링크 발급] → [복사]")
    tip.pack()

    def copy(text):
        root.clipboard_clear()
        root.clipboard_append(text)
        state["last"] = text

    def term(p, kind):
        # 쇼핑커넥트는 모델명으로는 안 나오고 상품명으로 나온다(2026-12-21 사용자 확인)
        nm = re.sub(r"\(.*?\)", " ", p["name"])
        nm = re.sub(r"\s+", " ", nm).strip()
        if kind == "short":
            return " ".join(nm.split(" ")[:2])
        return p["model"] if kind == "model" and p["model"] else nm

    def show():
        i = state["i"]
        if i >= len(products):
            finish()
            return
        p = products[i]
        head.config(text=f"{i + 1} / {len(products)} 번째 제품")
        name.config(text=p["name"])
        model.config(text="모델명 " + (p["model"] or "없음") + " (제품이 맞는지 볼 때 참고)")
        copy(term(p, "name"))

    def advance(url=None):
        if url:
            got.append({**products[state["i"]], "url": url})
            root.bell()
        state["i"] += 1
        prog.write_text(json.dumps({"i": state["i"], "got": got}, ensure_ascii=False), encoding="utf-8")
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
        if state["i"] >= len(products):
            prog.unlink(missing_ok=True)
        root.destroy()

    row = tk.Frame(root)
    row.pack(pady=8)
    cur = lambda: products[min(state["i"], len(products) - 1)]
    tk.Button(row, text="상품명 복사", command=lambda: copy(term(cur(), "name"))).pack(side="left", padx=3)
    tk.Button(row, text="짧게 복사(앞 두 단어)", command=lambda: copy(term(cur(), "short"))).pack(side="left", padx=3)
    tk.Button(row, text="모델명 복사", command=lambda: copy(term(cur(), "model"))).pack(side="left", padx=3)
    tk.Button(row, text="없음(건너뛰기)", command=lambda: advance(None)).pack(side="left", padx=3)
    root.protocol("WM_DELETE_WINDOW", finish)
    show()
    root.after(400, poll)
    root.mainloop()
    print(f"받은 링크 {len(got)}개 / 제품 {len(products)}개 → {STORE}")


if __name__ == "__main__":
    main()
