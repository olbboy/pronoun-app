#!/usr/bin/env python3
"""
Replace blurry OpenCV-inpainted 3-layer slices for all `scan_decomposed` book pages
with crisp, unified 1600x900 `{pageId}-full.webp` paintings (preferring the original
flat source artwork when available, or zero-offset alpha composite of scene+mid+near).

Preserves the 4 genuine hand-painted `bespoke_3plane` artworks (`td-01`, `cai-bong`,
`chim-sau`, `trang-sang`) completely untouched.
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent.parent
BOOK_DIR = ROOT / "apps/web/public/3d/book-pages"
TS_PATH = ROOT / "apps/web/src/data/livingBookPages.ts"
WAVE_DIR = Path("/Users/leo/.gemini/antigravity/brain/00b89253-ae03-4005-818e-95402f4d734b/scratch/living-book-checks")

TARGET_SIZE = (1600, 900)
BESPOKE_KEEP = {"td-01", "cai-bong", "chim-sau", "trang-sang"}


def load_original_flat_map() -> dict[str, Path]:
    mapping: dict[str, Path] = {}
    if not WAVE_DIR.exists():
        return mapping
    for wf in ("wave1_batch.json", "wave2_batch.json", "wave3_batch.json"):
        p = WAVE_DIR / wf
        if not p.exists():
            continue
        for item in json.loads(p.read_text(encoding="utf-8")):
            inp = Path(item["input"])
            if inp.exists():
                mapping[item["id"]] = inp
    return mapping


def main() -> None:
    ts_text = TS_PATH.read_text(encoding="utf-8")
    marker_start = "const RAW_LIVING_BOOK_PAGES: Record<string, LivingBookPageManifest> = "
    marker_end = ";\n\nexport const LIVING_BOOK_PAGES:"

    i0 = ts_text.index(marker_start) + len(marker_start)
    i1 = ts_text.index(marker_end, i0)
    raw_pages: dict[str, dict] = json.loads(ts_text[i0:i1])

    flat_map = load_original_flat_map()
    from_orig = 0
    from_comp = 0
    removed_bytes = 0
    created_bytes = 0

    for page_id, page in raw_pages.items():
        if page.get("sourceTrack") != "scan_decomposed" or page_id in BESPOKE_KEEP:
            continue

        out_full = BOOK_DIR / f"{page_id}-full.webp"
        scene_p = BOOK_DIR / f"{page_id}-scene.webp"
        mid_p = BOOK_DIR / f"{page_id}-mid.webp"
        near_p = BOOK_DIR / f"{page_id}-near.webp"
        depth_p = BOOK_DIR / f"{page_id}-depth.webp"

        if page_id in flat_map:
            with Image.open(flat_map[page_id]) as im:
                rgb = im.convert("RGB").resize(TARGET_SIZE, Image.Resampling.LANCZOS)
            rgb.save(out_full, quality=90, method=5)
            from_orig += 1
        else:
            if not scene_p.exists():
                raise RuntimeError(f"Missing scene file for {page_id}: {scene_p}")
            base = Image.open(scene_p).convert("RGBA")
            if mid_p.exists():
                mid_im = Image.open(mid_p).convert("RGBA")
                if mid_im.size != base.size:
                    mid_im = mid_im.resize(base.size, Image.Resampling.LANCZOS)
                base = Image.alpha_composite(base, mid_im)
            if near_p.exists():
                near_im = Image.open(near_p).convert("RGBA")
                if near_im.size != base.size:
                    near_im = near_im.resize(base.size, Image.Resampling.LANCZOS)
                base = Image.alpha_composite(base, near_im)
            rgb = base.convert("RGB")
            if rgb.size != TARGET_SIZE:
                rgb = rgb.resize(TARGET_SIZE, Image.Resampling.LANCZOS)
            rgb.save(out_full, quality=90, method=5)
            from_comp += 1

        created_bytes += out_full.stat().st_size

        # Remove blurry sliced files & depth maps for this scan_decomposed page
        for old_f in (scene_p, mid_p, near_p, depth_p):
            if old_f.exists():
                removed_bytes += old_f.stat().st_size
                old_f.unlink()

        page["sceneSrc"] = f"/3d/book-pages/{page_id}-full.webp"
        page["midSrc"] = ""
        page["nearSrc"] = ""
        page.pop("depthSrc", None)
        # Keep hotspot planes synced to unified scene
        for h in page.get("hotspots", []):
            h["plane"] = "scene"

    new_json = json.dumps(raw_pages, ensure_ascii=False, indent=2)
    new_ts = ts_text[:i0] + new_json + ts_text[i1:]
    TS_PATH.write_text(new_ts, encoding="utf-8")

    print(
        f"DONE! Converted {from_orig + from_comp} scan_decomposed pages "
        f"(from_original_flat={from_orig}, from_zero_offset_composite={from_comp}). "
        f"Removed {removed_bytes / (1024*1024):.2f} MB blurry slices, "
        f"wrote {created_bytes / (1024*1024):.2f} MB crisp full WebPs."
    )


if __name__ == "__main__":
    main()
