#!/usr/bin/env python3
"""
Bake seamless PBR map sets (albedo, normal, roughness, AO) for Blender 5.2 / Three.js
AND aligned relight relief maps (paint, depth, normal, roughness) for MengTo's
`relight-painted-surfaces` WebGL2 GLSL shader.
"""

from pathlib import Path
import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
BRAIN_DIR = Path("/Users/leo/.gemini/antigravity/brain/00b89253-ae03-4005-818e-95402f4d734b")
TEX_OUT = ROOT / "apps/web/public/3d/textures"
RELIGHT_OUT = ROOT / "apps/web/public/3d/relight"
BLENDER_TEX_DIR = BRAIN_DIR / "scratch/blender-textures"

PBR_SOURCES = {
    "wood-teak": {
        "src": BRAIN_DIR / "teak_hinoki_planks_albedo_1797761853093.jpg",
        "normal_strength": 2.4,
        "rough_base": 0.48,
        "rough_var": 0.22,
    },
    "roof-tiles": {
        "src": BRAIN_DIR / "vietnamese_roof_tiles_pbr_albedo_v3_1797761899396.jpg",
        "normal_strength": 4.2,
        "rough_base": 0.68,
        "rough_var": 0.20,
    },
    "stone-moss": {
        "src": BRAIN_DIR / "limestone_courtyard_flagstones_albedo_1797761865711.jpg",
        "normal_strength": 4.0,
        "rough_base": 0.78,
        "rough_var": 0.18,
    },
    "lacquer-red": {
        "src": BRAIN_DIR / "vietnamese_vermilion_lacquer_albedo_1797761863713.jpg",
        "normal_strength": 1.1,
        "rough_base": 0.24,
        "rough_var": 0.14,
    },
    "brass-hammered": {
        "src": BRAIN_DIR / "vietnamese_bronze_brass_albedo_1797761863955.jpg",
        "normal_strength": 2.8,
        "rough_base": 0.30,
        "rough_var": 0.18,
    },
    "sail-canvas": {
        "src": BRAIN_DIR / "sailboat_canvas_albedo_1797761864428.jpg",
        "normal_strength": 2.2,
        "rough_base": 0.82,
        "rough_var": 0.14,
    },
}

DIORAMA_SOURCES = {
    "diorama-village": {
        "src": BRAIN_DIR / "vietnamese_mountain_village_diorama_1797761856977.jpg",
        "material": "matte",
        "horizon_y": 0.36,
    },
    "diorama-workshop": {
        "src": BRAIN_DIR / "vietnamese_toy_workbench_1797761864628.jpg",
        "material": "metal",
        "horizon_y": 0.28,
    },
    "diorama-kite-hill": {
        "src": BRAIN_DIR / "dieu_sao_vietnam_golden_hour_1797761864960.jpg",
        "material": "matte",
        "horizon_y": 0.42,
    },
    "diorama-moon-bay": {
        "src": BRAIN_DIR / "halong_twilight_lantern_bay_1797761853742.jpg",
        "material": "metal",
        "horizon_y": 0.45,
    },
}


def blur_wrap(arr: np.ndarray, sigma: float) -> np.ndarray:
    pad = max(4, int(np.ceil(sigma * 3.0)))
    padded = cv2.copyMakeBorder(arr, pad, pad, pad, pad, borderType=cv2.BORDER_WRAP)
    blurred = cv2.GaussianBlur(padded, (0, 0), max(0.2, sigma))
    return blurred[pad:-pad, pad:-pad]


def bake_pbr_texture(name: str, cfg: dict):
    src = cfg["src"]
    if not src.exists():
        raise FileNotFoundError(f"Missing PBR source: {src}")

    with Image.open(src) as im:
        rgb_1024 = im.convert("RGB").resize((1024, 1024), Image.Resampling.LANCZOS)
        rgb_512 = rgb_1024.resize((512, 512), Image.Resampling.LANCZOS)

    arr = np.asarray(rgb_1024, dtype=np.float32) / 255.0
    lum = 0.2126 * arr[:, :, 0] + 0.7152 * arr[:, :, 1] + 0.0722 * arr[:, :, 2]

    # Multi-scale seamless height synthesis (fine + medium + macro structure)
    h_fine = lum - blur_wrap(lum, 2.5)
    h_med = blur_wrap(lum, 1.5) - blur_wrap(lum, 10.0)
    h_macro = blur_wrap(lum, 6.0) - blur_wrap(lum, 28.0)
    height = 0.45 * h_fine + 0.35 * h_med + 0.20 * h_macro
    height = (height - height.min()) / max(1e-5, height.max() - height.min())

    # Seamless Scharr tangent-space normal map (+Y up)
    h_pad = cv2.copyMakeBorder(height, 2, 2, 2, 2, borderType=cv2.BORDER_WRAP)
    dx = cv2.Scharr(h_pad, cv2.CV_32F, 1, 0)[2:-2, 2:-2] / 32.0
    dy = cv2.Scharr(h_pad, cv2.CV_32F, 0, 1)[2:-2, 2:-2] / 32.0
    strength = float(cfg["normal_strength"])
    nx = -dx * strength
    ny = dy * strength
    nz = np.ones_like(height)
    norm_len = np.sqrt(nx * nx + ny * ny + nz * nz)
    normal_rgb = np.stack([nx / norm_len, ny / norm_len, nz / norm_len], axis=-1) * 0.5 + 0.5

    # Physically coherent roughness (crevices rougher, raised wear smoother)
    local_contrast = np.abs(lum - blur_wrap(lum, 4.0))
    rough = np.clip(
        cfg["rough_base"] + (0.5 - height) * cfg["rough_var"] + local_contrast * 0.18,
        0.10,
        0.96,
    )

    # Cavity ambient occlusion
    cavity = np.clip(0.55 + (height - blur_wrap(height, 14.0)) * 1.9, 0.28, 1.0)

    TEX_OUT.mkdir(parents=True, exist_ok=True)
    BLENDER_TEX_DIR.mkdir(parents=True, exist_ok=True)

    rgb_1024.save(TEX_OUT / f"{name}-albedo.webp", quality=90, method=5)
    Image.fromarray(np.uint8(np.round(np.clip(normal_rgb, 0, 1) * 255))).save(
        TEX_OUT / f"{name}-normal.webp", quality=92, method=5
    )
    Image.fromarray(np.uint8(np.round(rough * 255))).save(
        TEX_OUT / f"{name}-roughness.webp", quality=90, method=5
    )
    Image.fromarray(np.uint8(np.round(cavity * 255))).save(
        TEX_OUT / f"{name}-ao.webp", quality=90, method=5
    )

    # Save crisp 512x512 JPEG/PNG copies for Blender 5.2 embedded GLB baking (keeps GLBs lightweight!)
    rgb_512.save(BLENDER_TEX_DIR / f"{name}-albedo.jpg", quality=88)
    Image.fromarray(np.uint8(np.round(np.clip(normal_rgb, 0, 1) * 255))).resize(
        (512, 512), Image.Resampling.LANCZOS
    ).save(BLENDER_TEX_DIR / f"{name}-normal.png")
    Image.fromarray(np.uint8(np.round(rough * 255))).resize(
        (512, 512), Image.Resampling.LANCZOS
    ).save(BLENDER_TEX_DIR / f"{name}-roughness.png")

    print(f"  [PBR] {name}: albedo + normal + roughness + ao baked")


def bake_diorama_relight(name: str, cfg: dict):
    """
    Bake MengTo `relight-painted-surfaces` aligned maps:
    - paint.webp (1400w crisp sRGB painting)
    - depth.webp (white-near linear relative depth combining perspective + bilateral subject form)
    - normal.webp (tangent-space RGB +Y up, smooth macro forms + crisp micro relief)
    - roughness.webp (white matte, low values on metallic/brass/water/glowing highlights)
    """
    src = cfg["src"]
    if not src.exists():
        raise FileNotFoundError(f"Missing Diorama source: {src}")

    with Image.open(src) as im:
        paint = im.convert("RGB")
        paint.thumbnail((1440, 1440), Image.Resampling.LANCZOS)

    w, h = paint.size
    rgb = np.asarray(paint, dtype=np.float32) / 255.0
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    lum = 0.25 * r + 0.58 * g + 0.17 * b

    # Edge-preserving structure-aware depth synthesis:
    # 1. Vertical ground-plane perspective prior (bottom nearer, upper sky farther)
    yy = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None]
    horizon = float(cfg["horizon_y"])
    persp = np.clip((yy - horizon * 0.4) / max(0.25, 1.0 - horizon * 0.4), 0.0, 1.0)
    persp = np.broadcast_to(persp, (h, w)).copy()

    # 2. Local visual richness / edge density & chromatic saturation (foreground subjects are crisper/warmer than misty sky)
    rgb_u8 = np.uint8(np.clip(rgb * 255, 0, 255))
    hsv = cv2.cvtColor(rgb_u8, cv2.COLOR_RGB2HSV).astype(np.float32) / 255.0
    sat = hsv[:, :, 1]
    warmth = np.clip((r - b) * 0.65 + 0.35, 0.0, 1.0)

    gx = cv2.Sobel(lum, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(lum, cv2.CV_32F, 0, 1, ksize=3)
    detail_energy = cv2.GaussianBlur(np.sqrt(gx * gx + gy * gy), (0, 0), max(8.0, min(w, h) * 0.025))
    detail_energy = detail_energy / max(1e-4, np.percentile(detail_energy, 98))
    detail_energy = np.clip(detail_energy, 0.0, 1.0)

    raw_depth = 0.52 * persp + 0.24 * detail_energy + 0.14 * sat + 0.10 * warmth
    # Bilateral smoothing preserves crisp silhouette edges while flattening surfaces smoothly
    depth_smooth = cv2.bilateralFilter(raw_depth.astype(np.float32), d=11, sigmaColor=0.18, sigmaSpace=22.0)
    d_lo, d_hi = np.percentile(depth_smooth, [2, 98.5])
    depth = np.clip((depth_smooth - d_lo) / max(1e-4, d_hi - d_lo), 0.0, 1.0)

    # MengTo `bake_maps.py` height & tangent-space normal derivation
    unit = min(w, h) / 350.0
    body = cv2.GaussianBlur(lum, (0, 0), 8.0)
    fine = cv2.GaussianBlur(lum, (0, 0), 0.9)

    height = (
        0.64 * cv2.GaussianBlur(depth, (0, 0), 2.4 * unit)
        + 0.22 * (cv2.GaussianBlur(lum, (0, 0), 1.8 * unit) - cv2.GaussianBlur(lum, (0, 0), 9.0 * unit))
        + 0.08 * (fine - body)
        + 0.06 * lum
    )
    dy_h, dx_h = np.gradient(height)
    slope = unit * (18.0 if cfg["material"] == "metal" else 13.5)
    normal = np.stack((-slope * dx_h, slope * dy_h, np.ones_like(dx_h)), axis=-1)
    normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
    normal_rgb = normal * 0.5 + 0.5

    # Material roughness: glossy brass/gold/lacquer/water gets lower roughness so light sweeps gleam!
    brass_warm = np.clip((r - b) * 1.4, 0.0, 1.0)
    if cfg["material"] == "metal":
        rough = 0.58 - 0.34 * fine - 0.18 * brass_warm + 0.09 * np.abs(lum - body)
    else:
        rough = 0.78 - 0.22 * fine - 0.14 * brass_warm + 0.06 * np.abs(lum - body)
    rough = np.clip(rough, 0.12, 0.95)

    RELIGHT_OUT.mkdir(parents=True, exist_ok=True)
    paint.save(RELIGHT_OUT / f"{name}.webp", quality=92, method=5)
    Image.fromarray(np.uint8(np.round(depth * 255))).save(
        RELIGHT_OUT / f"{name}-depth.webp", lossless=True, method=4
    )
    Image.fromarray(np.uint8(np.round(np.clip(normal_rgb, 0, 1) * 255))).save(
        RELIGHT_OUT / f"{name}-normal.webp", quality=92, method=5
    )
    Image.fromarray(np.uint8(np.round(rough * 255))).save(
        RELIGHT_OUT / f"{name}-roughness.webp", lossless=True, method=4
    )
    print(f"  [RELIGHT] {name} ({w}x{h}): paint + depth + normal + roughness baked")


def main():
    print("Baking 6 seamless PBR texture sets...")
    for name, cfg in PBR_SOURCES.items():
        bake_pbr_texture(name, cfg)

    print("Baking 4 diorama relight map sets...")
    for name, cfg in DIORAMA_SOURCES.items():
        bake_diorama_relight(name, cfg)

    print("DONE!")


if __name__ == "__main__":
    main()
