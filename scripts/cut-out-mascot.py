#!/usr/bin/env python3
"""
Cuts the cheering chick out of its paper, for scenes where it stands before a painting:
multiplied onto a picture, its body would let the field shine through.

Usage (needs Pillow and numpy): python scripts/cut-out-mascot.py
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ART = Path(__file__).resolve().parent.parent / "apps/web/public/illustrations"
MARK = (255, 0, 255)

picture = Image.open(ART / "mascot-ga-vui.webp").convert("RGB")
flooded = picture.copy()
width, height = flooded.size
for corner in [(0, 0), (width - 1, 0), (0, height - 1), (width - 1, height - 1)]:
    ImageDraw.floodfill(flooded, corner, MARK, thresh=42)
paper = np.all(np.array(flooded) == MARK, axis=-1)
alpha = Image.fromarray(np.where(paper, 0, 255).astype("uint8"))
# One pixel in, then soft, so no rim of paper is left.
alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
picture.putalpha(alpha)
# Its painted shadow lies on paper, not in a field: stop at the feet, then trim to the paint.
picture = picture.crop((0, 0, width, int(height * 0.81)))
picture = picture.crop(picture.getchannel("A").point(lambda a: 255 if a > 40 else 0).getbbox())
picture.save(ART / "mascot-ga-vui-cut.webp", quality=88, method=6)
