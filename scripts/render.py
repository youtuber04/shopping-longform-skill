# -*- coding: utf-8 -*-
"""OUT 폴더를 Remotion 에 연결하고(public/job), props.json 을 만든 뒤 렌더 → OUT/final.mp4

  python scripts/render.py OUT [--still 30,900,3000]   # 정지 화면만 미리 보기
  python scripts/render.py OUT                          # 전체 렌더

- OUT 폴더 전체가 public 으로 묶인다(media·audio 경로는 OUT 기준). 묶음은 remotion/out/_bundle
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

NPX = shutil.which("npx.cmd") or shutil.which("npx") or "npx"


def bundle(out: Path) -> Path:
    """OUT 폴더를 public 폴더로 삼아 한 번만 묶는다(정션·심볼릭 링크는 Remotion 이 복사 못 함)."""
    dst = REMOTION_DIR / "out" / "_bundle"
    if dst.exists():
        shutil.rmtree(dst, ignore_errors=True)
    subprocess.run([NPX, "remotion", "bundle", "--public-dir", str(out), "--out-dir", str(dst), "--log=error"], cwd=REMOTION_DIR, check=True, shell=False)
    return dst


def build_props(out: Path) -> dict:
    data = load(out / "scenes.json")
    pre = lambda p: p  # 경로는 OUT 기준 그대로(--public-dir OUT)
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
    ap.add_argument("--frames", default=None, help="시험 렌더 구간(예 0-1200) → OUT/test.mp4")
    a = ap.parse_args()
    out = Path(a.out).resolve()
    if not (REMOTION_DIR / "node_modules" / "remotion").exists():
        subprocess.run([shutil.which("npm.cmd") or shutil.which("npm") or "npm", "ci"], cwd=REMOTION_DIR, check=True, shell=False)
    build_props(out)
    b = bundle(out)
    if a.still:
        (out / "stills").mkdir(exist_ok=True)
        for fr in a.still.split(","):
            subprocess.run([NPX, "remotion", "still", str(b), "ShopLong", str(out / "stills" / ("f%s.png" % fr)), "--frame=%s" % fr, "--log=error"], cwd=REMOTION_DIR, check=True, shell=False)
        shutil.rmtree(b, ignore_errors=True)
        print("정지 화면 →", out / "stills")
        return
    final = out / ("test.mp4" if a.frames else "final.mp4")
    cmd = [NPX, "remotion", "render", str(b), "ShopLong", str(final), "--codec=h264", "--crf=20", "--concurrency=%s" % a.concurrency, "--log=error"]
    if a.frames:
        cmd.append("--frames=%s" % a.frames)
    subprocess.run(cmd, cwd=REMOTION_DIR, check=True, shell=False)
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(final), "-vf", "freezedetect=n=0.003:d=1.0", "-map", "0:v", "-f", "null", "-"], capture_output=True, text=True, encoding="utf-8", errors="replace")
    fr = re.findall(r"freeze_start: ([\d.]+)", r.stderr)
    shutil.rmtree(b, ignore_errors=True)  # 묶음(OUT 복사본)은 지운다 — 남으면 배포 ZIP 에 작업 파일이 섞임
    print("완성:", final)
    print("1초 이상 멈춘 곳: %d곳 %s" % (len(fr), ", ".join("%.1f초" % float(x) for x in fr[:20])))


if __name__ == "__main__":
    main()
