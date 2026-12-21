"""확정한 스튜디오 썸네일을 1280×720 JPEG로 내보낸다."""
import argparse
import os
from pathlib import Path
import subprocess
import tempfile
from PIL import Image


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("out", type=Path)
    parser.add_argument("--artwork", required=True, type=Path,
                        help="references/thumbnail_prompt.md에 따라 생성하고 검수한 16:9 이미지")
    args = parser.parse_args()
    with Image.open(args.artwork) as source:
        w, h = source.size
        if abs(w / h - 16 / 9) > 0.015 or w < 1280 or h < 720:
            parser.error("16:9, 1280×720 이상의 시안이 필요합니다.")
    args.out.mkdir(exist_ok=True, parents=True)
    target = args.out / "thumbnail.jpg"
    with tempfile.TemporaryDirectory(dir=args.out) as tmp:
        jpg = Path(tmp) / "studio.jpg"
        for q in (2, 3, 4, 5):
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(args.artwork),
                            "-vf", "scale=1280:720:flags=lanczos,setsar=1", "-frames:v", "1",
                            "-pix_fmt", "yuvj444p", "-q:v", str(q), str(jpg)], check=True)
            if jpg.stat().st_size < 2 * 1024**2:
                with Image.open(jpg) as result:
                    result.verify()
                os.replace(jpg, target)
                print(target)
                return
    raise SystemExit("썸네일이 2MB를 초과합니다.")


if __name__ == "__main__":
    main()
