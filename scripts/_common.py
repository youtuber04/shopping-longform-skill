# -*- coding: utf-8 -*-
"""공통: 한글 출력, 스킬 경로, 키 읽기(.env), json 읽고 쓰기."""
from __future__ import annotations

import json
import os
import sys
from pathlib import Path

for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8", errors="replace")
    except (AttributeError, ValueError):
        pass

SKILL_DIR = Path(__file__).resolve().parent.parent
REMOTION_DIR = SKILL_DIR / "remotion"

# 키 파일을 찾는 순서: 환경변수 → 스킬 폴더 .env.local → .env → ~/.codex/shoplong.env → 이전 설정
ENV_FILES = [SKILL_DIR / ".env.local", SKILL_DIR / ".env", Path.home() / ".codex" / "shoplong.env", Path.home() / ".claude" / "shoplong.env"]


def env(name: str, default: str | None = None) -> str | None:
    v = os.environ.get(name)
    if v:
        return v.strip()
    for p in ENV_FILES:
        if not p.is_file():
            continue
        for line in p.read_text(encoding="utf-8", errors="replace").splitlines():
            line = line.strip()
            if line.startswith(name + "="):
                return line.partition("=")[2].split(" #")[0].strip().strip('"').strip("'")
    return default


def load(p) -> dict | list:
    return json.loads(Path(p).read_text(encoding="utf-8"))


def save(p, data) -> None:
    Path(p).parent.mkdir(parents=True, exist_ok=True)
    Path(p).write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")


def won(n) -> str:
    """192000 → '19만 원대', 1180000 → '118만 원대'."""
    try:
        n = int(n)
    except (TypeError, ValueError):
        return str(n)
    return "%d만 원대" % (n // 10000) if n >= 10000 else "%d원" % n
