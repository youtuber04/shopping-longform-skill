# -*- coding: utf-8 -*-
"""scenes.json 의 영상 소스 검사·자동 보정 (tts_scenes.py 뒤, render.py 앞)

  python scripts/fix_sources.py OUT

- 장면 길이(dur)가 소스 영상 끝을 넘으면 → 시작 초를 앞으로 당김(넘으면 마지막 프레임이 멈춰 정지 화면이 됨)
- 같은 영상의 같은 구간을 두 번 쓰면 → 뒤 장면 시작을 8초씩 옮김
- 바뀐 장면 번호를 출력한다 → 그 장면만 다시 눈으로 확인(얼굴·전화번호·다른 브랜드가 들어오지 않았나)
"""
from __future__ import annotations

import argparse
import subprocess
from pathlib import Path

from _common import load, save


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    a = ap.parse_args()
    out = Path(a.out)
    data = load(out / "scenes.json")
    D = {}

    def dur(f):
        if f not in D:
            r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(out / f)], capture_output=True, text=True)
            D[f] = float(r.stdout.strip() or 0)
        return D[f]

    used, changed = {}, []
    for s in data["scenes"]:
        m = s.get("media")
        if not (m and m.lower().endswith((".mp4", ".webm", ".mov"))):
            continue
        st0 = st = float(s.get("start", 0))
        d, L = float(s["dur"]), dur(m)
        if s.get("rate", 1) != 1:
            if st + d * s["rate"] > L + 0.04:
                raise SystemExit(f"장면 {s['id']}의 재생 범위 초과")
            continue
        if st + d > L - 0.3:
            st = max(0.0, L - d - 0.5)
        for _ in range(15):
            if not any(abs(st - u) < d + 0.5 for u in used.get(m, [])):
                break
            st = st + 8 if st + 8 + d < L - 0.3 else max(0.0, st - 20)
        if abs(st - st0) > 0.01:
            s["start"] = round(st, 2)
            changed.append((s["id"], m, st0, s["start"]))
        used.setdefault(m, []).append(st)
    save(out / "scenes.json", data)
    print("바뀐 장면 %d개" % len(changed))
    for c in changed:
        print("  %s번 %s %.1f초 → %.1f초" % c)


if __name__ == "__main__":
    main()
