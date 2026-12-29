"""장면 파일, 내레이션, 미디어 경로와 최종 MP4를 대조한다."""
from pathlib import Path
import argparse
import json
import subprocess
from _common import load


def probe(path):
    result = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_format", "-show_streams",
        "-of", "json", str(path)
    ])
    return json.loads(result)


def check_duration(seconds):
    if not 300 <= seconds <= 1200:
        raise SystemExit(f"쇼핑롱폼 길이는 300~1200초여야 합니다. 현재 {seconds:.3f}초")


def check_products(out):
    products = load(out / "products.json")
    if not products or any(not isinstance(p.get("price"), (int, float)) or not 100000 <= p["price"] < float("inf") for p in products):
        raise SystemExit("모든 상품의 판매가가 100,000원 이상이어야 합니다.")
    return products


def check(out, inputs_only=False):
    check_products(out)
    data = load(out / "scenes.json")
    scenes = data["scenes"]
    fps = int(data.get("fps", 30))
    if not scenes or fps <= 0:
        raise SystemExit("장면과 fps를 확인하세요.")
    ids = set()
    frames = 0

    def asset(name):
        path = (out / name).resolve()
        if not path.is_relative_to(out) or not path.is_file() or not path.stat().st_size:
            raise SystemExit(f"파일 확인 필요 {name}")
        return path

    if data.get("bgm"):
        asset(data["bgm"])
    for scene in scenes:
        key = str(scene["id"])
        if key in ids or scene["dur"] <= 0 or scene.get("rate", 1) <= 0:
            raise SystemExit(f"장면 번호 또는 재생 시간 오류 {key}")
        ids.add(key)
        frames += max(1, int(scene["dur"] * fps + .5))
        if scene.get("caption") and not scene.get("audio") and not scene.get("silent"):
            raise SystemExit(f"내레이션 누락 {key}")
        for name in ("media", "media2", "audio"):
            if scene.get(name):
                asset(scene[name])
        for side in ("left", "right"):
            if (scene.get(side) or {}).get("media"):
                asset(scene[side]["media"])
    print(f"{len(ids)}장면 / {frames}프레임 / {frames / fps:.2f}초")
    check_duration(frames / fps)
    if inputs_only:
        return
    result = probe(asset("final.mp4"))
    check_duration(float(result["format"]["duration"]))
    tracks = {x["codec_type"]: x for x in result["streams"]}
    video = tracks.get("video", {})
    if (video.get("width"), video.get("height")) != (1920, 1080) or "audio" not in tracks:
        raise SystemExit("해상도 또는 음성 트랙 오류")
    for key in ("video", "audio"):
        duration = float(tracks[key].get("duration", result["format"]["duration"]))
        if abs(duration - frames / fps) > .15:
            raise SystemExit(f"{key} 길이가 장면 합계와 다릅니다.")
    thumb = asset("thumbnail.jpg")
    image = probe(thumb)["streams"][0]
    if image["width"] * 9 != image["height"] * 16 or thumb.stat().st_size >= 2 * 1024**2:
        raise SystemExit("썸네일 비율 또는 크기 확인 필요")
    print("영상과 음성 길이, 해상도, 썸네일 검사 통과")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("out", type=Path)
    parser.add_argument("--inputs-only", action="store_true")
    args = parser.parse_args()
    check(args.out.resolve(), args.inputs_only)
