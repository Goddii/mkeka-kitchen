"""Optimise generated artwork for the web (see docs/IMAGE-PROMPTS.md).

Drop MiMo's files into frontend/assets-src/<group>/ (a, b, c, d, e, f) using the
filenames from the brief, then run:

    python3 frontend/scripts/process_images.py

Output goes to frontend/public/generated/<group>/:
  * group b (plates): background removed by flood-filling the plain #ECEBE8
    backdrop from the corners -> transparent WebP at 320/640/960 px
  * every other group: WebP at the widths below, plus a compressed JPEG
    at the path the app already references (e.g. d/gallery-01-buffet.jpg)

Requires ImageMagick 6+ (`convert`) with WebP support.
"""
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "assets-src"
OUT = ROOT / "public" / "generated"

WIDTHS = {"a": (1280, 1920, 2400), "b": (320, 640, 960), "c": (640, 1200), "d": (480, 960), "e": (640, 1200), "f": (640, 1200)}
JPEG_MAX_WIDTH = {"a": 2400, "c": 1600, "d": 1200, "e": 1600, "f": 1600}
WEBP_QUALITY = "80"
JPEG_QUALITY = "82"
# How close to the backdrop colour a pixel must be to become transparent.
PLATE_FUZZ = "12%"
PLATE_BACKDROP = "#ECEBE8"
IMAGE_SUFFIXES = {".jpg", ".jpeg", ".png", ".webp"}


def run(args):
    result = subprocess.run(args, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"{' '.join(args[:2])} failed: {result.stderr.strip()}")


def cut_out_plate(source, target_png):
    """Make the plain backdrop transparent.

    A 1px border in the backdrop colour joins all four corners, so one flood
    fill from (0,0) clears the whole background without touching the plate.
    """
    run([
        "convert", str(source), "-alpha", "set", "-bordercolor", PLATE_BACKDROP, "-border", "1",
        "-fuzz", PLATE_FUZZ, "-fill", "none", "-floodfill", "+0+0", PLATE_BACKDROP,
        "-shave", "1x1", "-trim", "+repage", str(target_png),
    ])


def write_webp_sizes(source, group, stem):
    for width in WIDTHS[group]:
        target = OUT / group / f"{stem}-{width}.webp"
        run(["convert", str(source), "-resize", f"{width}x>", "-strip", "-quality", WEBP_QUALITY, str(target)])


def process(source, group):
    stem = source.stem
    (OUT / group).mkdir(parents=True, exist_ok=True)
    if group == "b":
        cut = OUT / group / f"{stem}.png"
        cut_out_plate(source, cut)
        write_webp_sizes(cut, group, stem)
        return
    write_webp_sizes(source, group, stem)
    jpeg = OUT / group / f"{stem}.jpg"
    run([
        "convert", str(source), "-resize", f"{JPEG_MAX_WIDTH[group]}x>", "-strip",
        "-interlace", "Plane", "-quality", JPEG_QUALITY, str(jpeg),
    ])


def main():
    if not shutil.which("convert"):
        sys.exit("ImageMagick `convert` not found. Install it first (sudo apt install imagemagick).")
    if not SRC.exists():
        sys.exit(f"Put the generated images in {SRC}/<group>/ first (see docs/IMAGE-PROMPTS.md).")

    processed, failed = 0, []
    for group in sorted(WIDTHS):
        folder = SRC / group
        if not folder.is_dir():
            continue
        for source in sorted(p for p in folder.iterdir() if p.suffix.lower() in IMAGE_SUFFIXES):
            try:
                process(source, group)
                processed += 1
                print(f"  ok  {group}/{source.name}")
            except RuntimeError as err:
                failed.append(f"{group}/{source.name}: {err}")

    print(f"\nProcessed {processed} image(s) into {OUT}")
    if failed:
        print("Failed:\n  " + "\n  ".join(failed))
        sys.exit(1)


if __name__ == "__main__":
    main()
