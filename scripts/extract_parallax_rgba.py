#!/usr/bin/env python3
"""
Vần Vui — Precision Studio Chroma-Key + Hollywood Despill + DemoLab `clean-rgba` Extractor
Extracts crisp 4-channel RGBA transparent 1920x1080 WebP parallax planes (`z-mid` & `z-near`)
with ZERO green/magenta halos, plus composite & checkerboard QA previews.
"""

from pathlib import Path
import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
BRAIN = Path("/Users/leo/.gemini/antigravity/brain/00b89253-ae03-4005-818e-95402f4d734b")
OUT_DIR = ROOT / "apps/web/public/3d/parallax"
CHECK_DIR = BRAIN / "scratch/parallax-checks"
OUT_DIR.mkdir(parents=True, exist_ok=True)
CHECK_DIR.mkdir(parents=True, exist_ok=True)

TARGET_SIZE = (1920, 1080)

SCENES = {
    "s1": {
        "scene": BRAIN / "vietnam_valley_diorama_v3_1797763472975.jpg",
        "mid": (BRAIN / "vietnamese_red_bridge_chroma_v3_1797763681809.jpg", "green"),
        "near": (BRAIN / "s1_near_final_1797763707253.jpg", "green"),
        "bleed": (18, 22, 18),
    },
    "s2": {
        "scene": BRAIN / "vietnamese_toymaker_workshop_bg_1797763391229.jpg",
        "mid": (BRAIN / "s2_mid_vietnamese_folk_toys_1797763730658.jpg", "green"),
        "near": (BRAIN / "s2_near_vietnamese_toys_chroma_v3_1797763831979.jpg", "magenta"),
        "bleed": (26, 18, 12),
    },
    "s3": {
        "scene": BRAIN / "halong_twilight_diorama_bg_v3_1797763429761.jpg",
        "mid": (BRAIN / "vietnamese_junk_sailboat_s3_mid_final_1797763860892.jpg", "magenta"),
        "near": (BRAIN / "s3_near_1797763888974.jpg", "green"),
        "bleed": (12, 20, 28),
    },
}


def extract_chroma_rgba(src_path: Path, mode: str, out_webp: Path, bleed_rgb=(16, 20, 24)):
    with Image.open(src_path) as im:
        rgb_im = im.convert("RGB").resize(TARGET_SIZE, Image.Resampling.LANCZOS)

    rgb = np.asarray(rgb_im, dtype=np.float32) / 255.0
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]

    # 1. Compute exact opposing chroma excess metric
    if mode == "green":
        # Pure chroma green has high G over max(R, B)
        excess = g - np.maximum(r, b)
        # Background screen candidates: excess > 0.14
        bg_hard = excess > 0.24
        bg_soft_lo, bg_soft_hi = 0.08, 0.26
    else:
        # Pure chroma magenta has high min(R, B) over G
        excess = np.minimum(r, b) - g
        bg_hard = excess > 0.24
        bg_soft_lo, bg_soft_hi = 0.08, 0.26

    # 2. Smooth continuous alpha matte from chroma excess
    alpha_raw = 1.0 - np.clip((excess - bg_soft_lo) / (bg_soft_hi - bg_soft_lo), 0.0, 1.0)
    # Tighten crisp foreground core & clean hard screen pixels
    alpha = np.where(bg_hard, 0.0, alpha_raw)

    # 3. Remove tiny isolated foreground specks (< 260 px) via connected components
    fg_bin = (alpha > 0.18).astype(np.uint8)
    num_lbl, labels, stats, _ = cv2.connectedComponentsWithStats(fg_bin, connectivity=8)
    keep_mask = np.zeros_like(fg_bin)
    for lbl in range(1, num_lbl):
        if stats[lbl, cv2.CC_STAT_AREA] >= 260:
            keep_mask[labels == lbl] = 1
    alpha = np.where(keep_mask > 0, alpha, 0.0)

    # 4. Slight 1px edge choke + gentle sub-pixel feather so anti-aliased screen fringe vanishes
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    eroded = cv2.erode((alpha * 255).astype(np.uint8), kernel, iterations=1).astype(np.float32) / 255.0
    alpha = np.minimum(alpha, cv2.GaussianBlur(eroded, (0, 0), 0.75) * 1.12)
    alpha = np.clip(alpha, 0.0, 1.0)
    alpha[alpha < 0.04] = 0.0

    # 5. Hollywood VFX Color Despill across the boundary band (6px around edges)
    solid_bin = (alpha > 0.92).astype(np.uint8)
    edge_band = cv2.dilate((alpha > 0.02).astype(np.uint8), np.ones((9, 9), np.uint8)) - cv2.erode(
        solid_bin, np.ones((7, 7), np.uint8)
    )
    edge_weight = cv2.GaussianBlur(np.clip(edge_band, 0, 1).astype(np.float32), (0, 0), 2.2)
    # Apply despill everywhere excess > 0.02 AND extra strongly in edge_band
    despill_strength = np.clip(np.maximum(edge_weight, (alpha < 0.95).astype(np.float32)), 0.0, 1.0)

    r_out, g_out, b_out = r.copy(), g.copy(), b.copy()
    if mode == "green":
        # Clamp excess green spill toward neutral average of R & B
        g_clamped = np.minimum(g, 0.5 * (r + b) + 0.015)
        spill = np.maximum(0.0, g - g_clamped)
        g_out = g - spill * despill_strength
        # Subtle warm compensation so edges stay natural
        r_out = np.clip(r + spill * 0.10 * despill_strength, 0.0, 1.0)
        b_out = np.clip(b + spill * 0.05 * despill_strength, 0.0, 1.0)
    else:
        # Magenta despill: clamp R and B excess above G on edges
        rb_cap = g + 0.04
        r_spill = np.maximum(0.0, r - rb_cap)
        b_spill = np.maximum(0.0, b - rb_cap)
        # Only despill where BOTH R and B are elevated (true magenta, preserving pure warm red/gold!)
        mag_spill = np.minimum(r_spill, b_spill)
        r_out = r - mag_spill * despill_strength
        b_out = b - mag_spill * despill_strength

    out = np.zeros((TARGET_SIZE[1], TARGET_SIZE[0], 4), dtype=np.uint8)
    out[:, :, 0] = np.uint8(np.round(np.clip(r_out, 0, 1) * 255))
    out[:, :, 1] = np.uint8(np.round(np.clip(g_out, 0, 1) * 255))
    out[:, :, 2] = np.uint8(np.round(np.clip(b_out, 0, 1) * 255))
    out[:, :, 3] = np.uint8(np.round(alpha * 255))

    # DemoLab `clean-rgba` dark bleed on fully transparent pixels to stop WebP/GPU mipmap white halos
    zero_a = out[:, :, 3] < 6
    out[zero_a, 0] = bleed_rgb[0]
    out[zero_a, 1] = bleed_rgb[1]
    out[zero_a, 2] = bleed_rgb[2]
    out[zero_a, 3] = 0

    Image.fromarray(out, mode="RGBA").save(out_webp, quality=90, alpha_quality=100, exact=True, method=5)

    opaque_pct = float(np.mean(out[:, :, 3] > 20)) * 100.0
    ys, xs = np.where(out[:, :, 3] > 20)
    if len(xs) > 0:
        h, w = out.shape[:2]
        bbox = (
            round(float(xs.min()) / w * 100, 1),
            round(float(ys.min()) / h * 100, 1),
            round(float(xs.max()) / w * 100, 1),
            round(float(ys.max()) / h * 100, 1),
        )
    else:
        bbox = (0, 0, 0, 0)
    print(
        f"  [RGBA:{mode:7s}] {out_webp.relative_to(ROOT)} ({out_webp.stat().st_size / 1024:.1f} KB) "
        f"opaque={opaque_pct:.1f}% bbox=({bbox[0]}%..{bbox[2]}%, {bbox[1]}%..{bbox[3]}%)"
    )


def save_check_previews(sid: str):
    s_p = OUT_DIR / f"{sid}-scene.webp"
    m_p = OUT_DIR / f"{sid}-mid.webp"
    n_p = OUT_DIR / f"{sid}-near.webp"
    if not (s_p.exists() and m_p.exists() and n_p.exists()):
        return

    base = Image.open(s_p).convert("RGBA")
    mid = Image.open(m_p).convert("RGBA")
    near = Image.open(n_p).convert("RGBA")

    comp = Image.alpha_composite(Image.alpha_composite(base, mid), near).convert("RGB")
    comp.thumbnail((1280, 720), Image.Resampling.LANCZOS)
    comp.save(CHECK_DIR / f"{sid}_composite.png")

    w, h = 960, 540
    chk = np.zeros((h, w, 3), dtype=np.uint8)
    grid = (np.arange(h)[:, None] // 24 + np.arange(w)[None, :] // 24) % 2
    chk[grid == 0] = (34, 42, 52)
    chk[grid == 1] = (50, 60, 72)
    chk_im = Image.fromarray(chk, mode="RGB").convert("RGBA")
    Image.alpha_composite(chk_im, mid.resize((w, h), Image.Resampling.LANCZOS)).convert("RGB").save(
        CHECK_DIR / f"{sid}_mid_alpha.png"
    )
    Image.alpha_composite(chk_im, near.resize((w, h), Image.Resampling.LANCZOS)).convert("RGB").save(
        CHECK_DIR / f"{sid}_near_alpha.png"
    )
    print(f"  [CHECK] {sid}_composite.png + alpha checkerboards saved")


def main():
    for sid, cfg in SCENES.items():
        scene_src = cfg["scene"]
        if scene_src and scene_src.exists():
            out_scene = OUT_DIR / f"{sid}-scene.webp"
            with Image.open(scene_src) as im:
                im.convert("RGB").resize(TARGET_SIZE, Image.Resampling.LANCZOS).save(out_scene, quality=90, method=5)
            print(f"  [SCENE]        {out_scene.relative_to(ROOT)} ({out_scene.stat().st_size / 1024:.1f} KB)")

        for layer in ("mid", "near"):
            src, mode = cfg[layer]
            if src and src.exists():
                extract_chroma_rgba(src, mode, OUT_DIR / f"{sid}-{layer}.webp", cfg["bleed"])

        save_check_previews(sid)


if __name__ == "__main__":
    main()
