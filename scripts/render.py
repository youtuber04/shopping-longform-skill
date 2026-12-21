# -*- coding: utf-8 -*-
"""OUT 폴더를 Remotion 에 연결하고(public/job), props.json 을 만든 뒤 렌더 → OUT/final.mp4

  python scripts/render.py OUT [--still 30,900,3000]   # 정지 화면만 미리 보기
  python scripts/render.py OUT                          # 전체 렌더

- 처음 한 번: remotion 폴더에서 npm install (node_modules 가 없을 때 자동 실행)
- 렌더 뒤 1초 이상 멈춘 곳(freezedetect)을 세어 알려 준다 → 0곳이어야 업로드.
"""
from __future__ import annotations

import argparse
import re
import shutil
import subprocess
from pathlib import Path

from _common import REMOTION_DIR, load, save

NPX = shutil.which("npx") or "npx"


def link_job(out: Path) -> None:
    job = REMOTION_DIR / "public" / "job"
    if job.exists() or job.is_symlink():
        try:
            job.unlink()  # 이전 연결(정션)만 지운다
        except (IsADirectoryError, PermissionError, OSError):
            subprocess.run(["cmd", "/c", "rmdir", str(job)], check=False)
    try:
        import _winapi
        _winapi.CreateJunction(str(out), str(job))
    except (ImportError, OSError):
        job.symlink_to(out, target_is_directory=True)


def build_props(out: Path) -> dict:
    data = load(out / "scenes.json")
    pre = lambda p: ("job/" + p) if p and not p.startswith(("job/", "demo/")) else p
    for s in data["scenes"]:
        for k in ("audio", "media", "media2"):
            if s.get(k):
                s[k] = pre(s[k])
        for side in ("left", "right"):
            if s.get(side) and s[side].get("media"):
                s[side]["media"] = pre(s[side]["media"])
        if not s.get("dur"):
            raise SystemExit("장면 %s 에 dur 가 없습니다(tts_scenes.py 먼저)." % s["id"])
    if data.get("bgm"):
        data["bgm"] = pre(data["bgm"])
    save(REMOTION_DIR / "src" / "props.json", data)
    return data


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--still", default=None, help="쉼표로 구분한 프레임 번호")
    ap.add_argument("--concurrency", default="6")
    a = ap.parse_args()
    out = Path(a.out).resolve()
    if not (REMOTION_DIR / "node_modules" / "remotion").exists():
        subprocess.run([NPX.replace("npx", "npm"), "install"], cwd=REMOTION_DIR, check=True, shell=True)
    link_job(out)
    build_props(out)
    if a.still:
        (out / "stills").mkdir(exist_ok=True)
        for fr in a.still.split(","):
            subprocess.run([NPX, "remotion", "still", "ShopLong", str(out / "stills" / ("f%s.png" % fr)), "--frame=%s" % fr, "--log=error"], cwd=REMOTION_DIR, check=True, shell=True)
        print("정지 화면 →", out / "stills")
        return
    final = out / "final.mp4"
    subprocess.run([NPX, "remotion", "render", "ShopLong", str(final), "--codec=h264", "--crf=20", "--concurrency=%s" % a.concurrency, "--log=error"], cwd=REMOTION_DIR, check=True, shell=True)
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(final), "-vf", "freezedetect=n=0.003:d=1.0", "-map", "0:v", "-f", "null", "-"], capture_output=True, text=True, encoding="utf-8", errors="replace")
    fr = re.findall(r"freeze_start: ([\d.]+)", r.stderr)
    print("완성:", final)
    print("1초 이상 멈춘 곳: %d곳 %s" % (len(fr), ", ".join("%.1f초" % float(x) for x in fr[:20])))


if __name__ == "__main__":
    main()
