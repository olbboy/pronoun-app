#!/usr/bin/env python3
"""Cuts the three roadside plants (journey-sprout, -bud, -bloom) and the walking chick out of their paper.

They stand on the village map, so they need a clear background, one shared scale and
the ground at the same height.

    python3 scripts/cut-out-journey.py <folder with journey-*@0.png>
    python3 scripts/cut-out-journey.py --pieces play-leaf@0.png play-koi@1.png ...

The second form cuts out the loose pieces of the lesson scenes, each trimmed to its own outline.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

ILLUSTRATIONS = Path(__file__).resolve().parent.parent / "apps/web/public/illustrations"
SIDE = 320


def loose_piece(source):
    picture = Image.open(source).convert("RGB")
    rgb = np.asarray(picture).astype(float)
    away = np.abs(rgb - np.median(rgb[-20:].reshape(-1, 3), axis=0)).max(axis=2)
    marks = Image.fromarray(np.where(away < 20, 0, 128).astype(np.uint8)).copy()
    width, height = picture.size
    # From every side: a wash of sky may lie over the corners.
    for spot in [(x, y) for x in range(0, width, 20) for y in (0, height - 1)] + [(x, y) for y in range(0, height, 20) for x in (0, width - 1)]:
        if marks.getpixel(spot) == 0:
            ImageDraw.floodfill(marks, spot, 255)
    inside = marks.point(lambda value: 0 if value == 255 else 255)
    # Only what hangs together with the middle of the picture: stray washes of sky go.
    ImageDraw.floodfill(inside, (width // 2, height // 2 - 30), 200)
    inside = inside.point(lambda value: 255 if value == 200 else 0).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    if Path(source).name.startswith("play-leaf"):
        # The painter left a stray pen mark on the rim; nothing else on the leaf is this dark.
        mark = picture.convert("L").point(lambda value: 255 if value < 70 else 0).filter(ImageFilter.MaxFilter(7))
        picture.paste(picture.filter(ImageFilter.MedianFilter(21)), mask=mark)
    picture.putalpha(inside)
    picture = picture.crop(picture.getchannel("A").point(lambda value: 255 if value > 128 else 0).getbbox())
    picture.thumbnail((480, 480), Image.LANCZOS)
    picture.save(ILLUSTRATIONS / f"{Path(source).stem.split('@')[0]}.webp", quality=90, method=5)


if "--pieces" in sys.argv:
    for source in sys.argv[2:]:
        loose_piece(source)
    sys.exit()

for name in ("sprout", "bud", "bloom"):
    rgb = np.asarray(Image.open(Path(sys.argv[1]) / f"journey-{name}@0.png").convert("RGB")).astype(float)
    paper = np.median(rgb[:40].reshape(-1, 3), axis=0)
    away = np.abs(rgb - paper).max(axis=2)
    alpha = np.clip((away - 16) / 44, 0, 1)
    # Remove the paper colour mixed into the soft edges.
    share = np.maximum(alpha, 0.15)[..., None]
    clean = np.clip((rgb - paper * (1 - share)) / share, 0, 255)
    rows, columns = np.where(alpha > 0.5)
    left = (columns.min() + columns.max()) // 2 - SIDE // 2
    top = rows.max() + 12 - SIDE
    picture = Image.fromarray(np.dstack([clean, alpha * 255]).round().astype(np.uint8))
    picture.crop((left, top, left + SIDE, top + SIDE)).save(ILLUSTRATIONS / f"journey-{name}.webp", quality=90, method=5)

# The chick walks in front of the pond and the flowers, so its light belly must stay solid:
# only the paper that reaches the edge of the picture is removed.
for pose in ("chi", "vui", "ngu"):
    picture = Image.open(ILLUSTRATIONS / f"mascot-ga-{pose}.webp").convert("RGB").resize((400, 400), Image.LANCZOS)
    rgb = np.asarray(picture).astype(float)
    away = np.abs(rgb - np.median(rgb[:12].reshape(-1, 3), axis=0)).max(axis=2)
    marks = Image.fromarray(np.where(away < 26, 0, 128).astype(np.uint8)).copy()
    for corner in ((0, 0), (399, 0), (0, 399), (399, 399)):
        if marks.getpixel(corner) == 0:
            ImageDraw.floodfill(marks, corner, 255)
    outside = marks.point(lambda value: 255 if value == 255 else 0).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    picture.putalpha(ImageOps.invert(outside))
    left, _, right, bottom = picture.getchannel("A").point(lambda value: 255 if value > 128 else 0).getbbox()
    left, top = (left + right) // 2 - 145, bottom + 4 - 290
    picture = picture.crop((left, top, left + 290, top + 290))
    # The painted shadow is lilac on paper; a see-through one also lies right on grass and sand.
    pixels = np.asarray(picture).astype(float)
    red, blue = pixels[..., 0], pixels[..., 2]
    shadow = (blue > red - 75) & (np.arange(290)[:, None] > 245)
    pixels[shadow] = np.dstack([np.full(red.shape, 70), np.full(red.shape, 72), np.full(red.shape, 48), pixels[..., 3] * 0.2])[shadow]
    picture = Image.fromarray(pixels.round().astype(np.uint8))
    picture.save(ILLUSTRATIONS / f"journey-chick-{pose}.webp", quality=90, method=5)
