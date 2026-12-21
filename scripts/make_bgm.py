# -*- coding: utf-8 -*-
"""잔잔한 배경음악을 코드로 직접 합성(목소리 없음·외부 음원 없음·저작권 걱정 없음).

  python scripts/make_bgm.py OUT_DIR [--sec 30] [--only 1,2,3]

1 「따뜻한 피아노」  72 BPM — 부드러운 피아노 화음 + 낮은 베이스
2 「포근한 패드」    80 BPM — 공기 같은 패드 + 작은 마림바 아르페지오
3 「어쿠스틱 산책」  84 BPM — 기타 뜯는 소리(Karplus-Strong) + 부드러운 베이스 + 아주 작은 쉐이커
모두 사람 목소리 없음, 드럼 킥·스네어 없음, 음량은 -24 LUFS 안팎(내레이션 밑에 깔리는 크기).
"""
from __future__ import annotations

import argparse
import subprocess
from pathlib import Path

import numpy as np
from scipy.signal import butter, lfilter

SR = 44100
rng = np.random.default_rng(7)

NOTE = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}


def hz(n: str) -> float:  # "A4" → 440
    name, octv = n[:-1], int(n[-1])
    return 440.0 * 2 ** ((NOTE[name] + 12 * (octv - 4) - 9) / 12)


def env(n, a=0.01, d=0.3, s=0.6, r=0.4):
    t = np.arange(n) / SR
    L = n / SR
    e = np.minimum(1, t / max(a, 1e-4))
    e = np.where(t > a, s + (1 - s) * np.exp(-(t - a) / max(d, 1e-4)), e)
    e *= np.clip((L - t) / max(r, 1e-4), 0, 1)
    return e


def lowpass(x, fc):
    b, a = butter(2, fc / (SR / 2))
    return lfilter(b, a, x)


def reverb(x, mix=0.25):
    # 간단한 잔향(여러 지연 + 감쇠)
    y = x.copy()
    for dly, g in [(0.031, 0.5), (0.047, 0.42), (0.067, 0.35), (0.089, 0.3), (0.113, 0.25), (0.149, 0.2)]:
        k = int(dly * SR)
        z = np.zeros_like(x)
        z[k:] = x[:-k] * g
        y += lowpass(z, 3500)
    return (1 - mix) * x + mix * y


def piano(f, dur, vel=0.5):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * k * t) * (0.6 ** (k - 1)) * np.exp(-t * (1.2 + 0.8 * k)) for k in range(1, 6))
    return vel * x * env(n, 0.005, 0.8, 0.0, 0.25)


def pad(f, dur, vel=0.25):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * (1 + det) * t + p) for det, p in [(0, 0), (0.004, 1.1), (-0.004, 2.3)])
    x += 0.3 * np.sin(2 * np.pi * 2 * f * t)
    return vel * lowpass(x, 1800) * env(n, 1.2, 1.0, 0.85, 1.2) / 3


def marimba(f, dur, vel=0.35):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t * 25)
    return vel * x * np.exp(-t * 4.5)


def pluck(f, dur, vel=0.4):  # Karplus-Strong 기타
    n = int(dur * SR)
    N = max(2, int(SR / f))
    buf = rng.uniform(-1, 1, N)
    out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % N]
        buf[i % N] = 0.996 * 0.5 * (buf[i % N] + buf[(i + 1) % N])
    return vel * lowpass(out, 3000)


def bass(f, dur, vel=0.35):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * t) + 0.2 * np.sin(2 * np.pi * 2 * f * t)
    return vel * x * env(n, 0.02, 0.5, 0.5, 0.3)


def shaker(dur, vel=0.03):
    n = int(dur * SR)
    x = rng.normal(0, 1, n)
    b, a = butter(2, [5000 / (SR / 2), 12000 / (SR / 2)], btype="band")
    return vel * lfilter(b, a, x) * np.exp(-np.arange(n) / SR * 40)


def place(track, x, at):
    i = int(at * SR)
    j = min(len(track), i + len(x))
    track[i:j] += x[: j - i]


# 화음 진행(모두 장조, 밝지만 차분)
PROG = [["C3", "E3", "G3", "B3"], ["A2", "C3", "E3", "G3"], ["F2", "A2", "C3", "E3"], ["G2", "B2", "D3", "F3"]]
PROG2 = [["D3", "F#3", "A3", "C#4"], ["B2", "D3", "F#3", "A3"], ["G2", "B2", "D3", "F#3"], ["A2", "C#3", "E3", "G3"]]
up = lambda n, o: n[:-1] + str(int(n[-1]) + o)


def song1(sec):  # 따뜻한 피아노 72 BPM
    bpm, tr = 72, np.zeros(int((sec + 3) * SR))
    beat = 60 / bpm
    bar = 4 * beat
    for b in range(int(sec / bar) + 1):
        ch = PROG[b % 4]
        t0 = b * bar
        place(tr, bass(hz(ch[0]) / 2, bar, 0.3), t0)
        for k, nn in enumerate(ch):  # 부드럽게 펼친 화음
            place(tr, piano(hz(up(nn, 1)), 2.6, 0.22), t0 + k * 0.06)
        for k, nn in enumerate([ch[2], ch[3], ch[1], ch[2]]):  # 2박마다 가벼운 멜로디
            place(tr, piano(hz(up(nn, 2)), 1.6, 0.14), t0 + 2 * beat + k * beat / 2 if k else t0 + 2 * beat)
    return reverb(tr, 0.3)


def song2(sec):  # 포근한 패드 80 BPM
    bpm, tr = 80, np.zeros(int((sec + 3) * SR))
    beat = 60 / bpm
    bar = 4 * beat
    for b in range(int(sec / bar) + 1):
        ch = PROG2[b % 4]
        t0 = b * bar
        for nn in ch:
            place(tr, pad(hz(nn), bar + 1.0, 0.22), t0)
        place(tr, bass(hz(ch[0]) / 2, bar, 0.22), t0)
        arp = [ch[0], ch[2], ch[3], ch[2]] * 2
        for k, nn in enumerate(arp):  # 8분음표 마림바
            place(tr, marimba(hz(up(nn, 2)), 1.0, 0.12 if k % 2 else 0.16), t0 + k * beat / 2)
    return reverb(tr, 0.35)


def song3(sec):  # 어쿠스틱 산책 84 BPM
    bpm, tr = 84, np.zeros(int((sec + 3) * SR))
    beat = 60 / bpm
    bar = 4 * beat
    pattern = [0, 2, 1, 3, 2, 1, 3, 2]
    for b in range(int(sec / bar) + 1):
        ch = PROG[b % 4]
        t0 = b * bar
        place(tr, bass(hz(ch[0]) / 2, 2 * beat, 0.28), t0)
        place(tr, bass(hz(ch[2]) / 2, 2 * beat, 0.22), t0 + 2 * beat)
        for k, idx in enumerate(pattern):
            place(tr, pluck(hz(up(ch[idx], 1)), 1.4, 0.2), t0 + k * beat / 2)
        for k in range(8):
            place(tr, shaker(0.12, 0.02 if k % 2 else 0.012), t0 + k * beat / 2)
    return reverb(tr, 0.22)


SONGS = {1: ("1_따뜻한피아노_72bpm", song1), 2: ("2_포근한패드_80bpm", song2), 3: ("3_어쿠스틱산책_84bpm", song3)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--sec", type=float, default=30)
    ap.add_argument("--only", default="1,2,3")
    a = ap.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    for i in [int(x) for x in a.only.split(",")]:
        name, fn = SONGS[i]
        x = fn(a.sec)[: int(a.sec * SR)]
        fade = int(2 * SR)
        x[:int(0.5 * SR)] *= np.linspace(0, 1, int(0.5 * SR))
        x[-fade:] *= np.linspace(1, 0, fade)
        x = x / (np.max(np.abs(x)) + 1e-9) * 0.8
        st = np.stack([x, np.roll(x, int(0.012 * SR))], 1)  # 살짝 넓게
        wav = out / (name + ".wav")
        import wave
        with wave.open(str(wav), "wb") as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((st * 32767).astype(np.int16).tobytes())
        mp3 = out / (name + ".mp3")
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(wav), "-af", "loudnorm=I=-24:TP=-3:LRA=7", "-ar", "44100", "-b:a", "192k", str(mp3)], check=True)
        wav.unlink()
        print("만듦:", mp3)


if __name__ == "__main__":
    main()
