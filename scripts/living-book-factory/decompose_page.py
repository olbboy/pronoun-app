#!/usr/bin/env python3
"""
Vần Vui — Track A Automated Single-Image-to-Living-Book-Page Decomposer (v2 Batch + CoreML)
Turns ANY single flat illustrated/scanned book page (PNG/JPG/WebP) into a
3-plane RGBA 2.5D Living Book Page (`z-scene` disocclusion-healed + `z-mid` RGBA
+ `z-near` RGBA + `depth` map + ready-to-use `*-manifest.json` with opaque-pixel
hotspot anchor candidates + contact sheet QA previews).

Runs 100% locally on Apple Silicon (CoreML ONNX Depth-Anything-V2-Small loaded
ONCE across an entire `--batch`, with deterministic OpenCV fallback).
"""

from __future__ import annotations

import argparse
import json
import urllib.request
from pathlib import Path

import cv2
import numpy as np
import onnxruntime as ort
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent.parent
MODELS_DIR = Path(__file__).resolve().parent / ".models"
DEFAULT_OUT_DIR = ROOT / "apps/web/public/3d/book-pages"
DEFAULT_CHECK_DIR = Path(
    "/Users/leo/.gemini/antigravity/brain/00b89253-ae03-4005-818e-95402f4d734b/scratch/living-book-checks"
)

DEPTH_ONNX_CANDIDATES = [
    (
        "depth_anything_v2_small_q8.onnx",
        "https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/model_quantized.onnx",
    ),
    (
        "depth_anything_v2_small.onnx",
        "https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/model.onnx",
    ),
]


def ensure_depth_onnx(allow_download: bool = True) -> Path | None:
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    for fname, _ in DEPTH_ONNX_CANDIDATES:
        p = MODELS_DIR / fname
        if p.exists() and p.stat().st_size > 1_000_000:
            return p
    if not allow_download:
        return None
    for fname, url in DEPTH_ONNX_CANDIDATES:
        dest = MODELS_DIR / fname
        tmp = dest.with_suffix(".tmp")
        try:
            print(f"  [DEPTH-MODEL] Downloading {fname}...")
            req = urllib.request.Request(url, headers={"User-Agent": "VanVui-LivingBook/2.0"})
            with urllib.request.urlopen(req, timeout=25) as resp, open(tmp, "wb") as fh:
                while True:
                    chunk = resp.read(1024 * 512)
                    if not chunk:
                        break
                    fh.write(chunk)
            if tmp.stat().st_size > 1_000_000:
                tmp.rename(dest)
                return dest
        except Exception as exc:
            print(f"  [DEPTH-MODEL] Skip {fname}: {exc}")
            tmp.unlink(missing_ok=True)
    return None


def create_onnx_session(allow_download: bool = True) -> tuple[ort.InferenceSession | None, str]:
    model_path = ensure_depth_onnx(allow_download=allow_download)
    if model_path is None:
        return None, "opencv-multicue"
    try:
        providers = [
            p for p in ("CoreMLExecutionProvider", "CPUExecutionProvider") if p in ort.get_available_providers()
        ]
        sess = ort.InferenceSession(str(model_path), providers=providers)
        return sess, f"onnx-coreml:{model_path.name}"
    except Exception as exc:
        print(f"  [DEPTH] ONNX session fallback ({exc})")
        return None, "opencv-multicue"


def estimate_depth_onnx(rgb_u8: np.ndarray, sess: ort.InferenceSession) -> np.ndarray:
    inp_name = sess.get_inputs()[0].name
    resized = cv2.resize(rgb_u8, (518, 518), interpolation=cv2.INTER_AREA).astype(np.float32) / 255.0
    mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
    std = np.array([0.229, 0.224, 0.225], dtype=np.float32)
    nchw = np.transpose((resized - mean) / std, (2, 0, 1))[None, :, :, :].astype(np.float32)
    out = sess.run(None, {inp_name: nchw})[0]
    depth = np.squeeze(out).astype(np.float32)
    d_min, d_max = float(np.percentile(depth, 1.5)), float(np.percentile(depth, 98.5))
    depth_norm = np.clip((depth - d_min) / max(1e-5, d_max - d_min), 0.0, 1.0)
    if depth_norm[:80, :].mean() > depth_norm[-80:, :].mean() + 0.15:
        depth_norm = 1.0 - depth_norm
    h, w = rgb_u8.shape[:2]
    return np.clip(cv2.resize(depth_norm, (w, h), interpolation=cv2.INTER_CUBIC), 0.0, 1.0)


def estimate_depth_opencv_fallback(rgb_u8: np.ndarray) -> np.ndarray:
    h, w = rgb_u8.shape[:2]
    small_w, small_h = 480, 270
    small = cv2.resize(rgb_u8, (small_w, small_h), interpolation=cv2.INTER_AREA)
    lab = cv2.cvtColor(small, cv2.COLOR_RGB2LAB).astype(np.float32)
    sky_mean = lab[: int(small_h * 0.22), :, :].reshape(-1, 3).mean(axis=0)
    color_dist = np.linalg.norm(lab - sky_mean[None, None, :], axis=-1)
    color_dist = color_dist / (np.percentile(color_dist, 98) + 1e-5)
    gray = cv2.cvtColor(small, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255.0
    lap = np.abs(cv2.Laplacian(gray, cv2.CV_32F, ksize=3))
    sharpness = cv2.GaussianBlur(lap, (0, 0), 9.0)
    sharpness = sharpness / (np.percentile(sharpness, 98) + 1e-5)
    yy = np.linspace(0.0, 1.0, small_h, dtype=np.float32)[:, None]
    xx = np.linspace(-1.0, 1.0, small_w, dtype=np.float32)[None, :]
    center_prior = np.exp(-0.5 * ((xx / 0.72) ** 2 + ((yy - 0.62) / 0.42) ** 2))
    ground_prior = np.clip((yy - 0.14) / 0.86, 0.0, 1.0)
    raw = 0.44 * ground_prior + 0.26 * color_dist + 0.18 * sharpness + 0.12 * center_prior
    raw_u8 = np.uint8(np.clip(raw / (np.percentile(raw, 99) + 1e-5) * 255, 0, 255))
    smooth = cv2.bilateralFilter(raw_u8, d=15, sigmaColor=42, sigmaSpace=25).astype(np.float32) / 255.0
    return cv2.resize(smooth, (w, h), interpolation=cv2.INTER_CUBIC)


def clean_layer_mask(raw_mask_u8: np.ndarray, rgb_small: np.ndarray, min_area: int = 400) -> np.ndarray:
    k_close = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))
    k_open = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    m = cv2.morphologyEx(raw_mask_u8, cv2.MORPH_CLOSE, k_close)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, k_open)

    num_lbl, labels, stats, _ = cv2.connectedComponentsWithStats((m > 127).astype(np.uint8), connectivity=8)
    cleaned = np.zeros_like(m)
    for lbl in range(1, num_lbl):
        if stats[lbl, cv2.CC_STAT_AREA] >= min_area:
            cleaned[labels == lbl] = 255

    fg_ratio = float(np.mean(cleaned > 127))
    if 0.04 <= fg_ratio <= 0.65:
        try:
            gc_mask = np.full(cleaned.shape, cv2.GC_PR_BGD, dtype=np.uint8)
            sure_fg = cv2.erode(cleaned, np.ones((15, 15), np.uint8), iterations=1)
            sure_bg = cv2.dilate(cleaned, np.ones((21, 21), np.uint8), iterations=1) == 0
            gc_mask[cleaned > 127] = cv2.GC_PR_FGD
            gc_mask[sure_fg > 127] = cv2.GC_FGD
            gc_mask[sure_bg] = cv2.GC_BGD
            if np.any(gc_mask == cv2.GC_FGD) and np.any(gc_mask == cv2.GC_BGD):
                bgd_model = np.zeros((1, 65), np.float64)
                fgd_model = np.zeros((1, 65), np.float64)
                bgr_small = cv2.cvtColor(rgb_small, cv2.COLOR_RGB2BGR)
                cv2.grabCut(bgr_small, gc_mask, None, bgd_model, fgd_model, 2, cv2.GC_INIT_WITH_MASK)
                refined = np.where((gc_mask == cv2.GC_FGD) | (gc_mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
                if 0.55 * fg_ratio <= float(np.mean(refined > 127)) <= 1.65 * fg_ratio:
                    cleaned = refined
        except Exception:
            pass
    return cleaned


def heal_background_disocclusion(rgb_u8: np.ndarray, occluder_mask_u8: np.ndarray) -> np.ndarray:
    h, w = rgb_u8.shape[:2]
    bgr = cv2.cvtColor(rgb_u8, cv2.COLOR_RGB2BGR)
    bgr_s = cv2.resize(bgr, (800, 450), interpolation=cv2.INTER_AREA)
    mask_s = cv2.resize(occluder_mask_u8, (800, 450), interpolation=cv2.INTER_NEAREST)
    dilated_s = cv2.dilate(mask_s, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)), iterations=1)

    inpaint_telea = cv2.inpaint(bgr_s, dilated_s, inpaintRadius=10, flags=cv2.INPAINT_TELEA)
    inpaint_ns = cv2.inpaint(bgr_s, dilated_s, inpaintRadius=10, flags=cv2.INPAINT_NS)
    healed_s = cv2.addWeighted(inpaint_telea, 0.65, inpaint_ns, 0.35, 0.0)
    healed_s = cv2.bilateralFilter(healed_s, d=9, sigmaColor=35, sigmaSpace=15)

    healed_full = cv2.resize(healed_s, (w, h), interpolation=cv2.INTER_CUBIC)
    dilated_full = cv2.dilate(occluder_mask_u8, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21)), iterations=1)
    blend = cv2.GaussianBlur(dilated_full.astype(np.float32) / 255.0, (0, 0), 6.0)[:, :, None]
    out_bgr = np.clip(bgr.astype(np.float32) * (1.0 - blend) + healed_full.astype(np.float32) * blend, 0, 255)
    return cv2.cvtColor(out_bgr.astype(np.uint8), cv2.COLOR_BGR2RGB)


def find_title_safe_zone(scene_rgb_u8: np.ndarray) -> dict:
    h, w = scene_rgb_u8.shape[:2]
    gray = cv2.cvtColor(scene_rgb_u8, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255.0
    best_score = 1e9
    best_xy = (50, 15)
    best_lum = 0.5
    bw, bh = int(w * 0.30), int(h * 0.14)
    for x_pct in (34, 42, 50, 58, 64):
        for y_pct in (13, 16, 19):
            cx, cy = int(w * x_pct / 100), int(h * y_pct / 100)
            x0, x1 = max(0, cx - bw // 2), min(w, cx + bw // 2)
            y0, y1 = max(0, cy - bh // 2), min(h, cy + bh // 2)
            patch = gray[y0:y1, x0:x1]
            var = float(np.var(patch))
            edges = float(np.mean(np.abs(cv2.Sobel(patch, cv2.CV_32F, 1, 1))))
            score = var * 2.0 + edges
            if score < best_score:
                best_score = score
                best_xy = (x_pct, y_pct)
                best_lum = float(np.mean(patch))

    dark_ink = best_lum > 0.46
    return {
        "xPct": best_xy[0],
        "yPct": best_xy[1],
        "colorHex": "#2c1e16" if dark_ink else "#fff7e4",
        "veilCss": (
            None
            if abs(best_lum - 0.5) > 0.20
            else (
                "radial-gradient(closest-side, rgba(255, 248, 232, 0.56), rgba(255, 248, 232, 0))"
                if dark_ink
                else "radial-gradient(closest-side, rgba(24, 18, 12, 0.54), rgba(24, 18, 12, 0))"
            )
        ),
    }


def sample_hotspot_anchors(
    mid_mask: np.ndarray, near_mask: np.ndarray, title_zone: dict
) -> list[dict]:
    """Sample 6 well-separated (xPct, yPct, plane) anchors strictly on real opaque pixels & outside the Z2 title."""
    h, w = mid_mask.shape[:2]
    tx, ty = title_zone["xPct"], title_zone["yPct"]

    def near_title(xp: float, yp: float) -> bool:
        return abs(xp - tx) < 22 and abs(yp - ty) < 15

    anchors: list[dict] = []

    def add_if_spaced(xp: float, yp: float, plane: str) -> bool:
        xp = round(float(np.clip(xp, 12, 88)), 1)
        yp = round(float(np.clip(yp, 20, 86)), 1)
        if near_title(xp, yp):
            return False
        for a in anchors:
            if abs(a["xPct"] - xp) < 15 and abs(a["yPct"] - yp) < 13:
                return False
        anchors.append({"plane": plane, "xPct": int(round(xp)), "yPct": int(round(yp))})
        return True

    # 1. Sample 2–3 midground anchors from opaque connected regions / horizontal slices of mid_mask
    mid_bin = mid_mask > 180
    for x_lo, x_hi in ((22, 46), (44, 68), (62, 86)):
        sub = mid_bin[int(h * 0.30) : int(h * 0.84), int(w * x_lo / 100) : int(w * x_hi / 100)]
        ys, xs = np.where(sub)
        if len(xs) > 300:
            xp = x_lo + (float(np.median(xs)) / w) * 100.0
            yp = 30.0 + (float(np.median(ys)) / h) * 100.0
            add_if_spaced(xp, yp, "mid")

    # 2. Sample 1–2 near-plane anchors (left/right lower corners)
    near_bin = near_mask > 180
    for x_lo, x_hi in ((8, 36), (64, 92)):
        sub = near_bin[int(h * 0.45) : int(h * 0.90), int(w * x_lo / 100) : int(w * x_hi / 100)]
        ys, xs = np.where(sub)
        if len(xs) > 250:
            xp = x_lo + (float(np.median(xs)) / w) * 100.0
            yp = 45.0 + (float(np.median(ys)) / h) * 100.0
            add_if_spaced(xp, yp, "near")

    # 3. Sample 1–2 scene anchors in open background areas
    bg_candidates = [(20, 36), (80, 36), (22, 54), (78, 54), (50, 38), (32, 74), (68, 74)]
    for cx, cy in bg_candidates:
        if len(anchors) >= 6:
            break
        add_if_spaced(cx, cy, "scene")

    return anchors[:6]


def save_clean_rgba(
    rgb_u8: np.ndarray, mask_u8: np.ndarray, out_webp: Path, bleed_rgb=(20, 22, 24), quality: int = 86
) -> dict:
    alpha = cv2.GaussianBlur(mask_u8.astype(np.float32) / 255.0, (0, 0), 1.5)
    alpha = np.clip(alpha, 0.0, 1.0)
    alpha[alpha < 0.03] = 0.0

    rgba = np.zeros((rgb_u8.shape[0], rgb_u8.shape[1], 4), dtype=np.uint8)
    rgba[:, :, :3] = rgb_u8
    rgba[:, :, 3] = np.uint8(np.round(alpha * 255))

    zero_a = rgba[:, :, 3] < 6
    rgba[zero_a, 0] = bleed_rgb[0]
    rgba[zero_a, 1] = bleed_rgb[1]
    rgba[zero_a, 2] = bleed_rgb[2]
    rgba[zero_a, 3] = 0

    Image.fromarray(rgba).save(out_webp, quality=quality, alpha_quality=96, exact=True, method=5)
    opaque_pct = round(float(np.mean(rgba[:, :, 3] > 20)) * 100.0, 1)
    size_kb = round(out_webp.stat().st_size / 1024.0, 1)
    return {"file": out_webp.name, "sizeKb": size_kb, "opaquePct": opaque_pct}


def decompose_flat_page(
    input_path: Path,
    page_id: str,
    title: str,
    out_dir: Path,
    check_dir: Path,
    target_size: tuple[int, int] = (1600, 900),
    scene_quality: int = 84,
    layer_quality: int = 86,
    onnx_session: ort.InferenceSession | None = None,
    depth_backend: str = "opencv-multicue",
    save_layer_sheet: bool = True,
) -> tuple[dict, Image.Image]:
    out_dir.mkdir(parents=True, exist_ok=True)
    check_dir.mkdir(parents=True, exist_ok=True)

    with Image.open(input_path) as im:
        rgb_im = im.convert("RGB").resize(target_size, Image.Resampling.LANCZOS)
    rgb_u8 = np.asarray(rgb_im, dtype=np.uint8)

    if onnx_session is not None:
        try:
            depth = estimate_depth_onnx(rgb_u8, onnx_session)
        except Exception:
            depth = estimate_depth_opencv_fallback(rgb_u8)
    else:
        depth = estimate_depth_opencv_fallback(rgb_u8)

    depth_small = cv2.resize(depth, (640, 360), interpolation=cv2.INTER_AREA)
    Image.fromarray(np.uint8(np.clip(depth_small * 255, 0, 255))).save(
        out_dir / f"{page_id}-depth.webp", quality=80, method=5
    )

    work_w, work_h = 640, 360
    rgb_work = cv2.resize(rgb_u8, (work_w, work_h), interpolation=cv2.INTER_AREA)
    d_work = cv2.resize(depth, (work_w, work_h), interpolation=cv2.INTER_AREA)

    q_near = float(np.percentile(d_work, 82))
    q_mid = float(np.percentile(d_work, 48))

    yy = np.linspace(0.0, 1.0, work_h, dtype=np.float32)[:, None]
    near_raw = ((d_work >= q_near) & (yy >= 0.30)).astype(np.uint8) * 255
    near_clean_w = clean_layer_mask(near_raw, rgb_work, min_area=320)

    mid_raw = ((d_work >= q_mid) & (near_clean_w == 0) & (yy >= 0.16)).astype(np.uint8) * 255
    mid_clean_w = clean_layer_mask(mid_raw, rgb_work, min_area=500)
    mid_clean_w = np.where(cv2.erode(near_clean_w, np.ones((11, 11), np.uint8)) > 127, 0, mid_clean_w).astype(np.uint8)

    near_mask = cv2.resize(near_clean_w, target_size, interpolation=cv2.INTER_LINEAR)
    mid_mask = cv2.resize(mid_clean_w, target_size, interpolation=cv2.INTER_LINEAR)
    fg_union = np.maximum(near_mask, mid_mask)

    healed_scene = heal_background_disocclusion(rgb_u8, fg_union)
    scene_path = out_dir / f"{page_id}-scene.webp"
    Image.fromarray(healed_scene).save(scene_path, quality=scene_quality, method=5)
    scene_kb = round(scene_path.stat().st_size / 1024.0, 1)

    healed_mid_rgb = heal_background_disocclusion(rgb_u8, near_mask)
    mid_info = save_clean_rgba(
        healed_mid_rgb, mid_mask, out_dir / f"{page_id}-mid.webp", bleed_rgb=(24, 22, 18), quality=layer_quality
    )
    near_info = save_clean_rgba(
        rgb_u8, near_mask, out_dir / f"{page_id}-near.webp", bleed_rgb=(20, 22, 18), quality=layer_quality
    )

    title_zone = find_title_safe_zone(healed_scene)
    anchors = sample_hotspot_anchors(mid_mask, near_mask, title_zone)

    manifest = {
        "pageId": page_id,
        "title": title,
        "sourceTrack": "scan_decomposed",
        "depthBackend": depth_backend,
        "titleOverlay": {"text": title.upper(), **title_zone},
        "hotspotAnchors": anchors,
        "planes": {
            "scene": {"src": f"/3d/book-pages/{page_id}-scene.webp", "depthSrc": f"/3d/book-pages/{page_id}-depth.webp"},
            "mid": {"src": f"/3d/book-pages/{page_id}-mid.webp", **mid_info},
            "near": {"src": f"/3d/book-pages/{page_id}-near.webp", **near_info},
        },
        "sceneSizeKb": scene_kb,
    }
    (out_dir / f"{page_id}-manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    base = Image.open(scene_path).convert("RGBA")
    mid_im = Image.open(out_dir / f"{page_id}-mid.webp").convert("RGBA")
    near_im = Image.open(out_dir / f"{page_id}-near.webp").convert("RGBA")
    comp = Image.alpha_composite(Image.alpha_composite(base, mid_im), near_im).convert("RGB")
    comp_thumb = comp.copy()
    comp_thumb.thumbnail((800, 450), Image.Resampling.LANCZOS)

    if save_layer_sheet:
        comp_thumb.save(check_dir / f"{page_id}_composite.png")
        tw, th = 640, 360
        chk = np.zeros((th, tw, 3), dtype=np.uint8)
        grid = (np.arange(th)[:, None] // 20 + np.arange(tw)[None, :] // 20) % 2
        chk[grid == 0] = (34, 42, 52)
        chk[grid == 1] = (50, 60, 72)
        chk_im = Image.fromarray(chk).convert("RGBA")
        p_depth = Image.fromarray(
            cv2.cvtColor(cv2.applyColorMap(np.uint8(depth_small * 255), cv2.COLORMAP_INFERNO), cv2.COLOR_BGR2RGB)
        )
        p_scene = Image.fromarray(healed_scene).resize((tw, th), Image.Resampling.LANCZOS)
        p_mid = Image.alpha_composite(chk_im, mid_im.resize((tw, th), Image.Resampling.LANCZOS)).convert("RGB")
        p_near = Image.alpha_composite(chk_im, near_im.resize((tw, th), Image.Resampling.LANCZOS)).convert("RGB")
        sheet = Image.new("RGB", (tw * 2, th * 2))
        sheet.paste(p_depth, (0, 0))
        sheet.paste(p_scene, (tw, 0))
        sheet.paste(p_mid, (0, th))
        sheet.paste(p_near, (tw, th))
        sheet.save(check_dir / f"{page_id}_trackA_layers.png")

    total_kb = round(scene_kb + mid_info["sizeKb"] + near_info["sizeKb"], 1)
    print(
        f"  [{page_id:16s}] total={total_kb:5.1f}KB (scene={scene_kb} mid={mid_info['sizeKb']} near={near_info['sizeKb']}) "
        f"anchors={len(anchors)} title=({title_zone['xPct']},{title_zone['yPct']})"
    )
    return manifest, comp_thumb


def save_contact_sheets(items: list[tuple[str, Image.Image]], check_dir: Path, prefix: str) -> None:
    cols, rows = 2, 4
    per_sheet = cols * rows
    cw, ch = 640, 360
    for s_idx in range(0, len(items), per_sheet):
        chunk = items[s_idx : s_idx + per_sheet]
        sheet = Image.new("RGB", (cw * cols, ch * rows), (18, 24, 28))
        draw = ImageDraw.Draw(sheet)
        for i, (label, thumb) in enumerate(chunk):
            r, c = divmod(i, cols)
            x0, y0 = c * cw, r * ch
            sheet.paste(thumb.resize((cw, ch), Image.Resampling.LANCZOS), (x0, y0))
            draw.rectangle([x0 + 8, y0 + 8, x0 + 290, y0 + 34], fill=(16, 22, 28))
            draw.text((x0 + 14, y0 + 14), label, fill=(255, 232, 173))
        out_p = check_dir / f"{prefix}_sheet_{s_idx // per_sheet + 1}.png"
        sheet.save(out_p)
        print(f"  [CONTACT-SHEET] {out_p.name} ({len(chunk)} pages)")


def main() -> None:
    parser = argparse.ArgumentParser(description="Track A: Decompose flat book illustrations into 3 RGBA 2.5D layers")
    parser.add_argument("--input", type=Path, help="Single input image")
    parser.add_argument("--id", type=str, help="Single page ID")
    parser.add_argument("--title", type=str, help="Single page title")
    parser.add_argument("--batch", type=Path, help="Batch JSON file: [{id, title, input}, ...]")
    parser.add_argument("--sheet-prefix", type=str, default="wave", help="Contact sheet filename prefix")
    parser.add_argument("--width", type=int, default=1600)
    parser.add_argument("--height", type=int, default=900)
    parser.add_argument("--out-dir", type=Path, default=DEFAULT_OUT_DIR)
    parser.add_argument("--check-dir", type=Path, default=DEFAULT_CHECK_DIR)
    parser.add_argument("--no-download", action="store_true")
    args = parser.parse_args()

    sess, backend = create_onnx_session(allow_download=not args.no_download)
    print(f"[TRACK-A] Depth backend: {backend} | target={args.width}x{args.height}")

    if args.batch:
        entries = json.loads(args.batch.read_text(encoding="utf-8"))
        thumbs: list[tuple[str, Image.Image]] = []
        for item in entries:
            inp = Path(item["input"])
            if not inp.exists():
                print(f"  [SKIP] Missing input for {item['id']}: {inp}")
                continue
            _, thumb = decompose_flat_page(
                input_path=inp,
                page_id=item["id"],
                title=item["title"],
                out_dir=args.out_dir,
                check_dir=args.check_dir,
                target_size=(args.width, args.height),
                onnx_session=sess,
                depth_backend=backend,
                save_layer_sheet=False,
            )
            thumbs.append((f"{item['id']} — {item['title']}", thumb))
        if thumbs:
            save_contact_sheets(thumbs, args.check_dir, args.sheet_prefix)
    else:
        if not (args.input and args.id and args.title):
            parser.error("Provide either --batch <json> or (--input, --id, --title)")
        decompose_flat_page(
            input_path=args.input,
            page_id=args.id,
            title=args.title,
            out_dir=args.out_dir,
            check_dir=args.check_dir,
            target_size=(args.width, args.height),
            onnx_session=sess,
            depth_backend=backend,
            save_layer_sheet=True,
        )


if __name__ == "__main__":
    main()
