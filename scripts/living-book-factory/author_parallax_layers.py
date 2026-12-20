#!/usr/bin/env python3
"""
Vần Vui — Track B Living Book Multi-Plane Authoring Factory
Reads a recipe JSON, extracts crisp 1920x1080 RGBA WebP parallax layers using
opposing chroma-key + Hollywood VFX color despill + DemoLab `clean-rgba` dark bleed,
optionally bakes 640x360 depth/normal maps for nocturnal Relight pages, and runs an
Automated QA Critic Gate (alpha coverage, residual halo check, title WCAG contrast).
"""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent.parent
DEFAULT_RECIPE = Path(__file__).resolve().parent / "book_pages_recipe.json"
DEFAULT_OUT_DIR = ROOT / "apps/web/public/3d/book-pages"
DEFAULT_CHECK_DIR = Path(
    "/Users/leo/.gemini/antigravity/brain/00b89253-ae03-4005-818e-95402f4d734b/scratch/living-book-checks"
)

TARGET_SIZE = (1920, 1080)


def relative_luminance(rgb01: np.ndarray) -> float:
    r, g, b = [float(x) for x in rgb01]

    def lin(c: float) -> float:
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4

    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)


def contrast_ratio(l1: float, l2: float) -> float:
    hi, lo = max(l1, l2), min(l1, l2)
    return (hi + 0.05) / (lo + 0.05)


def evaluate_title_contrast(scene_rgb_u8: np.ndarray, x_pct: float, y_pct: float) -> dict:
    h, w = scene_rgb_u8.shape[:2]
    cx = int(np.clip(x_pct / 100.0, 0.1, 0.9) * w)
    cy = int(np.clip(y_pct / 100.0, 0.05, 0.5) * h)
    bw, bh = int(w * 0.26), int(h * 0.14)
    x0, x1 = max(0, cx - bw // 2), min(w, cx + bw // 2)
    y0, y1 = max(0, cy - bh // 2), min(h, cy + bh // 2)
    patch = scene_rgb_u8[y0:y1, x0:x1].astype(np.float32) / 255.0
    mean_rgb = patch.reshape(-1, 3).mean(axis=0)
    lum = relative_luminance(mean_rgb)
    dark_ink_lum = relative_luminance(np.array([0x2C, 0x1E, 0x16], dtype=np.float32) / 255.0)
    light_ink_lum = relative_luminance(np.array([0xFF, 0xF7, 0xE4], dtype=np.float32) / 255.0)
    cr_dark = contrast_ratio(lum, dark_ink_lum)
    cr_light = contrast_ratio(lum, light_ink_lum)
    if cr_dark >= cr_light:
        return {
            "recommendedInk": "#2c1e16",
            "contrastRatio": round(cr_dark, 2),
            "needsVeil": cr_dark < 4.5,
            "patchLuminance": round(lum, 3),
        }
    return {
        "recommendedInk": "#fff7e4",
        "contrastRatio": round(cr_light, 2),
        "needsVeil": cr_light < 4.5,
        "patchLuminance": round(lum, 3),
    }


def bake_relight_maps(scene_rgb_u8: np.ndarray, out_dir: Path, page_id: str) -> None:
    """Bake lightweight 640x360 depth & normal WebP maps for optional nocturnal/sunlight relight."""
    small = cv2.resize(scene_rgb_u8, (640, 360), interpolation=cv2.INTER_AREA)
    gray = cv2.cvtColor(small, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255.0
    # Smooth multi-scale luminance + vertical depth ramp for painterly relief
    blurred = cv2.GaussianBlur(gray, (0, 0), 3.0)
    detail = gray - blurred
    yy = np.linspace(0.0, 1.0, 360, dtype=np.float32)[:, None]
    depth = np.clip(0.55 * blurred + 0.25 * yy + 0.35 * (detail + 0.5), 0.0, 1.0)
    depth_u8 = np.uint8(np.round(depth * 255))
    Image.fromarray(depth_u8).save(out_dir / f"{page_id}-depth.webp", quality=84, method=5)

    gx = cv2.Scharr(depth, cv2.CV_32F, 1, 0) * 1.4
    gy = cv2.Scharr(depth, cv2.CV_32F, 0, 1) * 1.4
    gz = np.ones_like(depth, dtype=np.float32)
    norm = np.sqrt(gx * gx + gy * gy + gz * gz) + 1e-6
    nx = (-gx / norm) * 0.5 + 0.5
    ny = (-gy / norm) * 0.5 + 0.5
    nz = (gz / norm) * 0.5 + 0.5
    normal_rgb = np.stack([nx, ny, nz], axis=-1)
    Image.fromarray(np.uint8(np.clip(normal_rgb * 255, 0, 255))).save(
        out_dir / f"{page_id}-normal.webp", quality=84, method=5
    )


def extract_chroma_rgba(
    src_path: Path,
    mode: str,
    out_webp: Path,
    bleed_rgb: tuple[int, int, int] = (18, 22, 24),
    soft_lo: float = 0.08,
    soft_hi: float = 0.25,
    hard_thr: float = 0.23,
    min_area: int = 240,
) -> dict:
    with Image.open(src_path) as im:
        rgb_im = im.convert("RGB").resize(TARGET_SIZE, Image.Resampling.LANCZOS)

    rgb = np.asarray(rgb_im, dtype=np.float32) / 255.0
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]

    if mode == "green":
        excess = g - np.maximum(r, b)
    elif mode == "magenta":
        excess = np.minimum(r, b) - g
    elif mode == "blue":
        excess = b - np.maximum(r, g)
    else:
        raise ValueError(f"Unsupported chroma mode: {mode}")

    bg_hard = excess > hard_thr
    alpha_raw = 1.0 - np.clip((excess - soft_lo) / max(1e-4, (soft_hi - soft_lo)), 0.0, 1.0)
    alpha = np.where(bg_hard, 0.0, alpha_raw)

    # Remove tiny isolated specks via connected components
    fg_bin = (alpha > 0.18).astype(np.uint8)
    num_lbl, labels, stats, _ = cv2.connectedComponentsWithStats(fg_bin, connectivity=8)
    keep_mask = np.zeros_like(fg_bin)
    for lbl in range(1, num_lbl):
        if stats[lbl, cv2.CC_STAT_AREA] >= min_area:
            keep_mask[labels == lbl] = 1
    alpha = np.where(keep_mask > 0, alpha, 0.0)

    # 1px edge choke + gentle sub-pixel feather
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    eroded = cv2.erode((alpha * 255).astype(np.uint8), kernel, iterations=1).astype(np.float32) / 255.0
    alpha = np.minimum(alpha, cv2.GaussianBlur(eroded, (0, 0), 0.75) * 1.12)
    alpha = np.clip(alpha, 0.0, 1.0)
    alpha[alpha < 0.04] = 0.0

    # Hollywood VFX color despill across the 6px boundary band
    solid_bin = (alpha > 0.92).astype(np.uint8)
    edge_band = cv2.dilate((alpha > 0.02).astype(np.uint8), np.ones((9, 9), np.uint8)) - cv2.erode(
        solid_bin, np.ones((7, 7), np.uint8)
    )
    edge_weight = cv2.GaussianBlur(np.clip(edge_band, 0, 1).astype(np.float32), (0, 0), 2.2)
    despill_strength = np.clip(np.maximum(edge_weight, (alpha < 0.95).astype(np.float32)), 0.0, 1.0)

    r_out, g_out, b_out = r.copy(), g.copy(), b.copy()
    if mode == "green":
        g_clamped = np.minimum(g, 0.5 * (r + b) + 0.015)
        spill = np.maximum(0.0, g - g_clamped)
        g_out = g - spill * despill_strength
        r_out = np.clip(r + spill * 0.10 * despill_strength, 0.0, 1.0)
        b_out = np.clip(b + spill * 0.05 * despill_strength, 0.0, 1.0)
        post_excess = g_out - np.maximum(r_out, b_out)
    elif mode == "magenta":
        rb_cap = g + 0.035
        r_spill = np.maximum(0.0, r - rb_cap)
        b_spill = np.maximum(0.0, b - rb_cap)
        mag_spill = np.minimum(r_spill, b_spill)
        r_out = r - mag_spill * despill_strength
        b_out = b - mag_spill * despill_strength
        post_excess = np.minimum(r_out, b_out) - g_out
    else:
        b_clamped = np.minimum(b, 0.5 * (r + g) + 0.015)
        spill = np.maximum(0.0, b - b_clamped)
        b_out = b - spill * despill_strength
        post_excess = b_out - np.maximum(r_out, g_out)

    # Measure residual halo score on the 3px visible border
    border_3px = (alpha > 0.15) & (edge_band > 0)
    halo_score = float(np.mean(np.maximum(0.0, post_excess[border_3px]))) if np.any(border_3px) else 0.0

    out = np.zeros((TARGET_SIZE[1], TARGET_SIZE[0], 4), dtype=np.uint8)
    out[:, :, 0] = np.uint8(np.round(np.clip(r_out, 0, 1) * 255))
    out[:, :, 1] = np.uint8(np.round(np.clip(g_out, 0, 1) * 255))
    out[:, :, 2] = np.uint8(np.round(np.clip(b_out, 0, 1) * 255))
    out[:, :, 3] = np.uint8(np.round(alpha * 255))

    # DemoLab `clean-rgba` dark bleed on transparent pixels to eliminate mipmap halos
    zero_a = out[:, :, 3] < 6
    out[zero_a, 0] = bleed_rgb[0]
    out[zero_a, 1] = bleed_rgb[1]
    out[zero_a, 2] = bleed_rgb[2]
    out[zero_a, 3] = 0

    Image.fromarray(out).save(out_webp, quality=90, alpha_quality=100, exact=True, method=5)

    opaque_pct = float(np.mean(out[:, :, 3] > 20)) * 100.0
    ys, xs = np.where(out[:, :, 3] > 20)
    if len(xs) > 0:
        h, w = out.shape[:2]
        bbox = [
            round(float(xs.min()) / w * 100, 1),
            round(float(ys.min()) / h * 100, 1),
            round(float(xs.max()) / w * 100, 1),
            round(float(ys.max()) / h * 100, 1),
        ]
    else:
        bbox = [0.0, 0.0, 0.0, 0.0]

    size_kb = round(out_webp.stat().st_size / 1024.0, 1)
    qa_pass = halo_score <= 0.06 and 5.0 <= opaque_pct <= 75.0 and size_kb <= 360.0
    print(
        f"  [RGBA:{mode:7s}] {out_webp.name} ({size_kb} KB) opaque={opaque_pct:.1f}% "
        f"halo={halo_score:.4f} bbox={bbox} qa={'PASS' if qa_pass else 'WARN'}"
    )
    return {
        "file": out_webp.name,
        "mode": mode,
        "sizeKb": size_kb,
        "opaquePct": round(opaque_pct, 1),
        "haloScore": round(halo_score, 4),
        "bboxPct": bbox,
        "qaPass": qa_pass,
    }


def save_check_previews(out_dir: Path, check_dir: Path, page_id: str) -> None:
    s_p = out_dir / f"{page_id}-scene.webp"
    m_p = out_dir / f"{page_id}-mid.webp"
    n_p = out_dir / f"{page_id}-near.webp"
    if not (s_p.exists() and m_p.exists() and n_p.exists()):
        return

    base = Image.open(s_p).convert("RGBA")
    mid = Image.open(m_p).convert("RGBA")
    near = Image.open(n_p).convert("RGBA")

    comp = Image.alpha_composite(Image.alpha_composite(base, mid), near).convert("RGB")
    comp.thumbnail((1280, 720), Image.Resampling.LANCZOS)
    comp.save(check_dir / f"{page_id}_composite.png")

    w, h = 960, 540
    chk = np.zeros((h, w, 3), dtype=np.uint8)
    grid = (np.arange(h)[:, None] // 24 + np.arange(w)[None, :] // 24) % 2
    chk[grid == 0] = (34, 42, 52)
    chk[grid == 1] = (50, 60, 72)
    chk_im = Image.fromarray(chk).convert("RGBA")
    Image.alpha_composite(chk_im, mid.resize((w, h), Image.Resampling.LANCZOS)).convert("RGB").save(
        check_dir / f"{page_id}_mid_alpha.png"
    )
    Image.alpha_composite(chk_im, near.resize((w, h), Image.Resampling.LANCZOS)).convert("RGB").save(
        check_dir / f"{page_id}_near_alpha.png"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Author multi-plane 2.5D Living Book Pages (Track B)")
    parser.add_argument("--recipe", type=Path, default=DEFAULT_RECIPE)
    parser.add_argument("--out-dir", type=Path, default=DEFAULT_OUT_DIR)
    parser.add_argument("--check-dir", type=Path, default=DEFAULT_CHECK_DIR)
    parser.add_argument("--only", type=str, default="", help="Comma-separated page IDs to process")
    args = parser.parse_args()

    args.out_dir.mkdir(parents=True, exist_ok=True)
    args.check_dir.mkdir(parents=True, exist_ok=True)

    recipe = json.loads(args.recipe.read_text(encoding="utf-8"))
    only_set = {x.strip() for x in args.only.split(",") if x.strip()}
    qa_report: dict[str, dict] = {}

    for page in recipe["pages"]:
        pid = page["id"]
        if only_set and pid not in only_set:
            continue
        print(f"\n=== Processing Track B Living Book Page: {pid} ({page.get('title', '')}) ===")
        bleed = tuple(page.get("bleedRgb", [18, 22, 24]))
        page_qa: dict = {"id": pid, "title": page.get("title", "")}

        scene_src = Path(page["scene"])
        with Image.open(scene_src) as im:
            scene_im = im.convert("RGB").resize(TARGET_SIZE, Image.Resampling.LANCZOS)
            out_scene = args.out_dir / f"{pid}-scene.webp"
            scene_im.save(out_scene, quality=90, method=5)
            scene_arr = np.asarray(scene_im, dtype=np.uint8)
        size_kb = round(out_scene.stat().st_size / 1024.0, 1)
        print(f"  [SCENE]        {out_scene.name} ({size_kb} KB)")
        page_qa["scene"] = {"file": out_scene.name, "sizeKb": size_kb}

        title_pos = page.get("titlePosPct", [55, 16])
        page_qa["titleContrast"] = evaluate_title_contrast(scene_arr, title_pos[0], title_pos[1])
        print(f"  [TITLE-QA]     {page_qa['titleContrast']}")

        if page.get("bakeRelight"):
            bake_relight_maps(scene_arr, args.out_dir, pid)
            print(f"  [RELIGHT]      {pid}-depth.webp + {pid}-normal.webp baked")

        for layer in ("mid", "near"):
            lcfg = page[layer]
            page_qa[layer] = extract_chroma_rgba(
                Path(lcfg["src"]),
                lcfg["mode"],
                args.out_dir / f"{pid}-{layer}.webp",
                bleed_rgb=bleed,
                soft_lo=lcfg.get("softLo", 0.08),
                soft_hi=lcfg.get("softHi", 0.25),
                hard_thr=lcfg.get("hardThr", 0.23),
                min_area=lcfg.get("minArea", 240),
            )

        save_check_previews(args.out_dir, args.check_dir, pid)
        qa_report[pid] = page_qa

    report_path = args.check_dir / "track_b_qa_report.json"
    report_path.write_text(json.dumps(qa_report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nTrack B QA Report written to {report_path}")


if __name__ == "__main__":
    main()
