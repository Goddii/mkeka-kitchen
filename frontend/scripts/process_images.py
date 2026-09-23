"""Prepare generated artwork for the web (see docs/IMAGE-PROMPTS.md).

Put the raw files in frontend/assets-src/<group>/ (a–f, filenames from the
brief), then run:

    python3 frontend/scripts/process_images.py --clean

Every image first loses a strip from the bottom edge (--crop-bottom-pct, default
6% of the height) to remove the generator's watermark, which scales with image
size. Then:

  * group b (plates): centre-cropped square, WebP at 320 and 640 px.
    With --cutout, a plain flat backdrop (#ECEBE8) is made transparent first.
  * other groups: progressive JPEG at the same path the app references
    (e.g. d/gallery-01-buffet.jpg), capped at MAX_WIDTH.

Output: frontend/public/generated/<group>/. Requires ImageMagick 6+ (`convert`).
"""
import argparse
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "assets-src"
OUT = ROOT / "public" / "generated"

GROUPS = ("a", "b", "c", "d", "e", "f")
PLATE_WIDTHS = (320, 640)
MAX_WIDTH = 2400
WEBP_QUALITY = "80"
JPEG_QUALITY = "82"
PLATE_FUZZ = "12%"
PLATE_BACKDROP = "#ECEBE8"
IMAGE_SUFFIXES = {".jpg", ".jpeg", ".png", ".webp"}


def run(args):
    result = subprocess.run(args, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"{' '.join(args[:2])} failed: {result.stderr.strip()}")


def crop_bottom(source, target, percent):
    """Remove a strip from the bottom edge (generator watermark)."""
    pixels = round(image_size(source)[1] * percent / 100)
    run(["convert", str(source), "-gravity", "South", "-chop", f"0x{pixels}", "+repage", str(target)])


def cut_out_plate(source, target_png):
    """Make a plain flat backdrop transparent.

    A 1px border in the backdrop colour joins all four corners, so one flood
    fill from (0,0) clears the whole background without touching the plate.
    """
    run([
        "convert", str(source), "-alpha", "set", "-bordercolor", PLATE_BACKDROP, "-border", "1",
        "-fuzz", PLATE_FUZZ, "-fill", "none", "-floodfill", "+0+0", PLATE_BACKDROP,
        "-shave", "1x1", "-trim", "+repage", str(target_png),
    ])


def image_size(path):
    result = subprocess.run(["identify", "-format", "%w %h", str(path)], capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"identify failed: {result.stderr.strip()}")
    width, height = (int(n) for n in result.stdout.split())
    return width, height


def square_plate(source, target_png):
    """Centre-crop to a square so round plates stay centred in circular frames."""
    side = min(image_size(source))
    run(["convert", str(source), "-gravity", "center", "-crop", f"{side}x{side}+0+0", "+repage", str(target_png)])


def process_plate(cropped, stem, workdir, cutout):
    shaped = workdir / f"{stem}-shaped.png"
    (cut_out_plate if cutout else square_plate)(cropped, shaped)
    for width in PLATE_WIDTHS:
        target = OUT / "b" / f"{stem}-{width}.webp"
        run(["convert", str(shaped), "-resize", f"{width}x>", "-strip", "-quality", WEBP_QUALITY, str(target)])


def process_photo(cropped, group, stem):
    target = OUT / group / f"{stem}.jpg"
    run([
        "convert", str(cropped), "-resize", f"{MAX_WIDTH}x>", "-strip", "-interlace", "Plane",
        "-sampling-factor", "4:2:0", "-quality", JPEG_QUALITY, str(target),
    ])


def process(source, group, workdir, crop_pct, cutout):
    stem = source.stem
    (OUT / group).mkdir(parents=True, exist_ok=True)
    cropped = workdir / f"{group}-{stem}.png"
    crop_bottom(source, cropped, crop_pct) if crop_pct else shutil.copy(source, cropped)
    if group == "b":
        process_plate(cropped, stem, workdir, cutout)
    else:
        process_photo(cropped, group, stem)


def parse_args():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--crop-bottom-pct", type=float, default=6, help="percent of height to remove from the bottom")
    parser.add_argument("--cutout", action="store_true", help="make plate backdrops transparent")
    parser.add_argument("--clean", action="store_true", help="empty public/generated before writing")
    return parser.parse_args()


def main():
    args = parse_args()
    if not shutil.which("convert"):
        sys.exit("ImageMagick `convert` not found. Install it first (sudo apt install imagemagick).")
    if not SRC.exists():
        sys.exit(f"Put the generated images in {SRC}/<group>/ first (see docs/IMAGE-PROMPTS.md).")
    if args.clean and OUT.exists():
        shutil.rmtree(OUT)

    processed, failed = 0, []
    with tempfile.TemporaryDirectory() as tmp:
        workdir = Path(tmp)
        for group in GROUPS:
            folder = SRC / group
            if not folder.is_dir():
                continue
            for source in sorted(p for p in folder.iterdir() if p.suffix.lower() in IMAGE_SUFFIXES):
                try:
                    process(source, group, workdir, args.crop_bottom_pct, args.cutout)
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
