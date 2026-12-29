# -*- coding: utf-8 -*-
"""scenes.json 의 장면마다 내레이션을 만들고 길이(dur)를 채운다.

  python scripts/tts_scenes.py OUT [--workers 4] [--pad 0.25]

목소리: 돈벌자 홈페이지(관리자 [API 연결]의 구글 TTS 키) 서버가 만드는 구글 클라우드 TTS **Kore(여성)** — site_tts.py 를 연결 값(.env.local)이 있는
스킬 폴더에서 실행한다. 폴더는 환경변수 SHOPLONG_TTS_DIR 로 바꿀 수 있다.
각 장면: "tts"(읽기용 글, 숫자·영어를 한글로) 가 있으면 그것을, 없으면 "caption" 을 읽는다.
"""
from __future__ import annotations

import argparse
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory

from _common import load, save, env as setting

DEFAULT_TTS_DIRS = [
    Path.home() / ".codex" / "skills" / "shoplong-tts",
    Path.home() / ".claude" / "skills" / "팡피디-V3.0-영상제작-자동화(정보,뉴스,이슈)-유튜브업로드",
    Path.home() / ".claude" / "skills" / "돈벌자-편집자동화",
]


def tts_dir() -> Path:
    if setting("SHOPLONG_TTS_DIR"):
        return Path(setting("SHOPLONG_TTS_DIR")).expanduser()
    for d in DEFAULT_TTS_DIRS:
        if (d / "scripts" / "site_tts.py").is_file() and (d / ".env.local").is_file():
            return d
    raise SystemExit("site_tts.py 와 .env.local 이 있는 폴더를 못 찾았습니다. SHOPLONG_TTS_DIR 로 지정하세요.")


def dur(p: Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)], capture_output=True, text=True)
    return float(r.stdout.strip() or 0)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--pad", type=float, default=0.25, help="문장 뒤 쉼(초)")
    ap.add_argument("--voice", default="Kore", help="구글 TTS 목소리(기본 Kore 여성, 2026-12-21 사용자 지정)")
    ap.add_argument("--redo", action="store_true")
    a = ap.parse_args()
    out = Path(a.out).resolve()
    data = load(out / "scenes.json")
    d = tts_dir()
    (out / "audio").mkdir(exist_ok=True)
    env = dict(os.environ, PYTHONUTF8="1")

    def one(s):
        wav = out / "audio" / ("%03d.wav" % int(s["id"]))
        spoken = wav.with_name(wav.stem + "-115.wav")
        with TemporaryDirectory(dir=wav.parent) as temp:
            temp_dir = Path(temp)
            if a.redo or not wav.is_file() or wav.stat().st_size < 2000:
                text = s.get("tts") or s["caption"]
                for attempt in range(3):
                    raw = temp_dir / f"raw-{attempt}.wav"
                    result = subprocess.run(
                        [sys.executable, "scripts/site_tts.py", text, str(raw), "--kind", "economy", "--voice", a.voice],
                        cwd=d, env=env, capture_output=True,
                    )
                    if result.returncode == 0 and raw.is_file() and raw.stat().st_size > 2000:
                        raw.replace(wav)
                        break
                else:
                    raise RuntimeError("장면 %s 음성 합성에 실패했습니다. 홈페이지 TTS 연결 상태를 확인하세요." % s["id"])
            # Always derive playback audio from the original, including on resume.
            converted = temp_dir / "spoken.wav"
            subprocess.run(
                ["ffmpeg", "-v", "error", "-i", str(wav), "-af", "atempo=1.15", str(converted)],
                check=True,
            )
            converted.replace(spoken)
        s["audio"] = "audio/%s" % spoken.name
        s["dur"] = round(dur(spoken) + a.pad, 3)
        return s["id"]

    with ThreadPoolExecutor(a.workers) as ex:
        for sid in ex.map(one, data["scenes"]):
            pass
    save(out / "scenes.json", data)
    total = sum(s["dur"] for s in data["scenes"])
    print("장면 %d개, 전체 %d분 %d초" % (len(data["scenes"]), total // 60, total % 60))


if __name__ == "__main__":
    main()
