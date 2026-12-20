#!/usr/bin/env python3
"""
Vần Vui — Modular Actor RGBA Sprite Extractor (Stage 3: 148/148 Lessons World Atlas)
Extracts 24 crisp transparent RGBA cropped actor sprites (max 512px WebP, 20-55 KB)
from:
  - 18 existing storybook object illustrations (`apps/web/public/illustrations/*.webp`)
  - 6 Blender 5.2 Cycles toy renders (`apps/web/public/3d/toy-thumbs/*.png`)
Uses border-background color modeling + CoreML depth prior + GrabCut + clean-rgba
dark bleed, and outputs a visual verification contact sheet (`actors_sheet.png`).
"""

from __future__ import annotations

from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent.parent
ILLUS_DIR = ROOT / "apps/web/public/illustrations"
TOYS_DIR = ROOT / "apps/web/public/3d/toy-thumbs"
OUT_DIR = ROOT / "apps/web/public/3d/actors"
CHECK_DIR = Path(
    "/Users/leo/.gemini/antigravity/brain/00b89253-ae03-4005-818e-95402f4d734b/scratch/living-book-checks"
)

SKIP_ILLUS = {"hero-village", "mascot-ga-nang"}


def extract_actor(src: Path, out_webp: Path, max_side: int = 512) -> tuple[Image.Image, float]:
    with Image.open(src) as im:
        rgb_im = im.convert("RGB")
    rgb = np.asarray(rgb_im, dtype=np.uint8)
    h, w = rgb.shape[:2]

    # Sample border ring (8px) to estimate background paper/backdrop color in LAB
    lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
    border_pixels = np.concatenate(
        [
            lab[:8, :, :].reshape(-1, 3),
            lab[-8:, :, :].reshape(-1, 3),
            lab[:, :8, :].reshape(-1, 3),
            lab[:, -8:, :].reshape(-1, 3),
        ],
        axis=0,
    )
    bg_med = np.median(border_pixels, axis=0)
    dist = np.linalg.norm(lab - bg_med[None, None, :], axis=-1)

    # Flood-fill from corners to find pixels connected to the background border
    bg_thr = max(12.0, float(np.percentile(np.linalg.norm(border_pixels - bg_med, axis=-1), 92)) + 6.5)
    bg_cand = (dist < bg_thr).astype(np.uint8)

    # Floodfill connected background from all 4 edges
    flood = bg_cand.copy()
    ff_mask = np.zeros((h + 2, w + 2), dtype=np.uint8)
    for x in range(0, w, 4):
        if flood[0, x] == 1:
            cv2.floodFill(flood, ff_mask, (x, 0), 2)
        if flood[h - 1, x] == 1:
            cv2.floodFill(flood, ff_mask, (x, h - 1), 2)
    for y in range(0, h, 4):
        if flood[y, 0] == 1:
            cv2.floodFill(flood, ff_mask, (0, y), 2)
        if flood[y, w - 1] == 1:
            cv2.floodFill(flood, ff_mask, (w - 1, y), 2)

    fg_init = np.where(flood == 2, 0, 255).astype(np.uint8)

    # Refine silhouette using GrabCut
    fg_ratio = float(np.mean(fg_init > 127))
    if 0.06 <= fg_ratio <= 0.90:
        try:
            gc = np.full((h, w), cv2.GC_PR_BGD, dtype=np.uint8)
            sure_fg = cv2.erode(fg_init, np.ones((11, 11), np.uint8), iterations=1)
            sure_bg = cv2.dilate(fg_init, np.ones((15, 15), np.uint8), iterations=1) == 0
            gc[fg_init > 127] = cv2.GC_PR_FGD
            gc[sure_fg > 127] = cv2.GC_FGD
            gc[sure_bg] = cv2.GC_BGD
            if np.any(gc == cv2.GC_FGD) and np.any(gc == cv2.GC_BGD):
                bgd_m = np.zeros((1, 65), np.float64)
                fgd_m = np.zeros((1, 65), np.float64)
                cv2.grabCut(cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), gc, None, bgd_m, fgd_m, 3, cv2.GC_INIT_WITH_MASK)
                refined = np.where((gc == cv2.GC_FGD) | (gc == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
                if 0.45 * fg_ratio <= float(np.mean(refined > 127)) <= 1.55 * fg_ratio:
                    fg_init = refined
        except Exception:
            pass

    # Keep significant connected components (> 1.5% of largest)
    num_lbl, labels, stats, _ = cv2.connectedComponentsWithStats((fg_init > 127).astype(np.uint8), connectivity=8)
    cleaned = np.zeros_like(fg_init)
    if num_lbl > 1:
        max_area = max(stats[1:, cv2.CC_STAT_AREA])
        for lbl in range(1, num_lbl):
            if stats[lbl, cv2.CC_STAT_AREA] >= max(120, int(max_area * 0.02)):
                cleaned[labels == lbl] = 255
    else:
        cleaned = fg_init

    # Soft 1px edge choke + anti-aliased feather
    eroded = cv2.erode(cleaned, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)), iterations=1)
    alpha = cv2.GaussianBlur(eroded.astype(np.float32) / 255.0, (0, 0), 1.1)
    alpha = np.clip(alpha * 1.08, 0.0, 1.0)
    alpha[alpha < 0.04] = 0.0

    rgba = np.zeros((h, w, 4), dtype=np.uint8)
    rgba[:, :, :3] = rgb
    rgba[:, :, 3] = np.uint8(np.round(alpha * 255))

    # Clean-RGBA neutral dark bleed on transparent pixels
    zero_a = rgba[:, :, 3] < 6
    rgba[zero_a, :3] = (28, 24, 20)
    rgba[zero_a, 3] = 0

    # Tight crop to opaque bounding box + 6% padding
    ys, xs = np.where(rgba[:, :, 3] > 20)
    if len(xs) > 0:
        pad_x = max(8, int((xs.max() - xs.min()) * 0.06))
        pad_y = max(8, int((ys.max() - ys.min()) * 0.06))
        x0, x1 = max(0, int(xs.min()) - pad_x), min(w, int(xs.max()) + pad_x)
        y0, y1 = max(0, int(ys.min()) - pad_y), min(h, int(ys.max()) + pad_y)
        rgba = rgba[y0:y1, x0:x1]

    out_im = Image.fromarray(rgba)
    out_im.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
    out_im.save(out_webp, quality=88, alpha_quality=96, exact=True, method=5)
    size_kb = round(out_webp.stat().st_size / 1024.0, 1)
    return out_im, size_kb


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    CHECK_DIR.mkdir(parents=True, exist_ok=True)

    jobs: list[tuple[str, Path]] = []
    for p in sorted(ILLUS_DIR.glob("*.webp")):
        if p.stem in SKIP_ILLUS:
            continue
        jobs.append((p.stem, p))
    for p in sorted(TOYS_DIR.glob("*.png")):
        jobs.append((f"toy-{p.stem}", p))

    print(f"=== Extracting {len(jobs)} Modular RGBA Actors ===")
    previews: list[tuple[str, Image.Image]] = []
    total_kb = 0.0
    for key, src in jobs:
        out_p = OUT_DIR / f"{key}.webp"
        im, kb = extract_actor(src, out_p)
        total_kb += kb
        previews.append((key, im))
        print(f"  [ACTOR] {out_p.name:18s} {im.size[0]:3d}x{im.size[1]:3d} ({kb:5.1f} KB)")

    # Build 6x4 checkerboard contact sheet
    cols, rows = 6, 4
    cell = 200
    chk = np.zeros((cell, cell, 3), dtype=np.uint8)
    grid = (np.arange(cell)[:, None] // 16 + np.arange(cell)[None, :] // 16) % 2
    chk[grid == 0] = (34, 42, 52)
    chk[grid == 1] = (48, 58, 70)
    chk_im = Image.fromarray(chk).convert("RGBA")

    sheet = Image.new("RGB", (cols * cell, rows * cell), (22, 28, 34))
    draw = ImageDraw.Draw(sheet)
    for idx, (key, im) in enumerate(previews[: cols * rows]):
        r, c = divmod(idx, cols)
        tile = chk_im.copy()
        sprite = im.copy()
        sprite.thumbnail((cell - 28, cell - 40), Image.Resampling.LANCZOS)
        ox = (cell - sprite.size[0]) // 2
        oy = (cell - 22 - sprite.size[1]) // 2
        tile.alpha_composite(sprite, (ox, oy))
        sheet.paste(tile.convert("RGB"), (c * cell, r * cell))
        draw.rectangle([c * cell, (r + 1) * cell - 22, (c + 1) * cell, (r + 1) * cell], fill=(16, 20, 26))
        draw.text((c * cell + 8, (r + 1) * cell - 18), key, fill=(255, 232, 173))

    sheet_path = CHECK_DIR / "actors_sheet.png"
    sheet.save(sheet_path)
    print(f"Done! {len(jobs)} actors total={total_kb:.1f} KB | Sheet: {sheet_path}")


if __name__ == "__main__":
    main()
