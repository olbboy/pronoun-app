#!/usr/bin/env python3
"""
Persistent-Model Apple Silicon MLX Illustration Generator (mflux 0.25.0)
Loads Z-Image-Turbo (or FLUX.2-Klein-4B) ONCE into Unified GPU Memory and renders
all 134 bespoke Vietnamese gouache storybook illustrations cleanly into WebP (640x640).

Usage:
  /Users/leo/.gemini/antigravity/brain/7c0e5bf3-4bfa-4d8d-833d-afc0df85a260/scratch/mflux-venv/bin/python \
    scripts/generate-illustrations-mlx.py --only=ethics-dd-01,story-tr-01
  ... scripts/generate-illustrations-mlx.py --group=all
"""

import argparse
import gc
import json
import subprocess
import sys
import tempfile
import time
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "apps/web/public/illustrations"


def load_briefs():
    raw = subprocess.check_output(
        ["node", str(ROOT / "scripts/generate-illustrations.mjs"), "--dump-json"],
        cwd=str(ROOT),
        text=True,
    )
    return json.loads(raw)


def fit_subject(path, margin=0.05):
    """Crops the empty paper around a single object, so a picture shown at the size of a coin is all object."""
    import numpy as np
    from PIL import Image

    image = Image.open(path).convert("RGB")
    pixels = np.asarray(image).astype(int)
    paper = np.median(np.concatenate([pixels[:4].reshape(-1, 3), pixels[-4:].reshape(-1, 3)]), axis=0).astype(int)
    paint = np.abs(pixels - paper).max(axis=2) > 26
    rows, columns = (np.where(paint.mean(axis=axis) > 0.006)[0] for axis in (1, 0))
    if not len(rows) or not len(columns):
        return
    side = round(max(rows[-1] - rows[0], columns[-1] - columns[0]) * (1 + 2 * margin))
    left = (columns[0] + columns[-1] - side) // 2
    top = (rows[0] + rows[-1] - side) // 2
    square = Image.new("RGB", (side, side), tuple(paper.tolist()))
    square.paste(image, (-left, -top))
    square.save(path)


def load_model(model_name: str, quantize: int):
    from mflux.models.common.config.model_config import ModelConfig

    if model_name == "z-image-turbo":
        from mflux.models.z_image import ZImageTurbo

        return (
            ZImageTurbo(quantize=quantize, model_config=ModelConfig.z_image_turbo()),
            8,
        )
    if model_name == "flux2-klein-4b":
        from mflux.models.flux2.variants.txt2img.flux2_klein import Flux2Klein

        return (
            Flux2Klein(quantize=quantize, model_config=ModelConfig.flux2_klein_4b()),
            4,
        )
    if model_name == "schnell":
        from mflux.models.flux.variants.txt2img.flux import Flux1

        return (
            Flux1(quantize=quantize, model_config=ModelConfig.schnell()),
            4,
        )
    raise ValueError(f"Unsupported model: {model_name}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", default="z-image-turbo", choices=["z-image-turbo", "flux2-klein-4b", "schnell"])
    parser.add_argument("--quantize", type=int, default=8)
    parser.add_argument("--steps", type=int, default=0)
    parser.add_argument("--size", type=int, default=768)
    parser.add_argument("--group", default="all")
    parser.add_argument("--only", default="")
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--seed-offset", type=int, default=0)
    args = parser.parse_args()

    payload = load_briefs()
    master_style = payload["masterStyle"]
    briefs = payload["briefs"]

    if args.only:
        only_set = {s.strip() for s in args.only.split(",") if s.strip()}
        targets = [b for b in briefs if b["key"] in only_set]
    elif args.group != "all":
        targets = [b for b in briefs if b["group"] == args.group]
    else:
        targets = briefs

    if not targets:
        print("[mlx-illus] No briefs matched.", file=sys.stderr)
        sys.exit(1)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    pending = []
    for b in targets:
        out_webp = OUT_DIR / f"{b['key']}.webp"
        if args.force or not out_webp.exists() or out_webp.stat().st_size < 1000:
            pending.append(b)

    print(
        f"[mlx-illus] model={args.model} q={args.quantize} size={args.size} | targets={len(targets)} pending={len(pending)} cached={len(targets) - len(pending)}",
        flush=True,
    )
    if not pending:
        print("[mlx-illus] All target illustrations already exist!", flush=True)
        return

    t0 = time.time()
    import mlx.core as mx
    mx.set_cache_limit(4 * 1024 * 1024 * 1024)
    model, default_steps = load_model(args.model, args.quantize)
    steps = args.steps if args.steps > 0 else default_steps
    print(f"[mlx-illus] Model loaded in {time.time() - t0:.1f}s (steps={steps}). Starting generation...", flush=True)

    with tempfile.TemporaryDirectory(prefix="vanvui-mlx-") as tmpdir:
        tmp_png = Path(tmpdir) / "frame.png"
        for idx, brief in enumerate(pending, 1):
            key = brief["key"]
            out_webp = OUT_DIR / f"{key}.webp"
            out_webp.parent.mkdir(exist_ok=True)
            prompt = f"{brief['prompt']} {brief.get('style') or master_style}"
            seed = (zlib.crc32(key.encode("utf-8")) + args.seed_offset * 9973) & 0x7FFFFFFF

            # Most pictures are square and small; a scenery brief may ask for its own size.
            width, height = brief.get("size", (args.size, args.size))

            ts = time.time()
            gen = model.generate_image(
                seed=seed,
                prompt=prompt,
                num_inference_steps=steps,
                height=height,
                width=width,
            )
            gen.save(path=tmp_png, overwrite=True)
            del gen
            mx.clear_cache()
            gc.collect()

            if brief.get("fit"):
                fit_subject(tmp_png)
            trim = brief.get("trim", 0)
            crop = [str(round(v)) for v in (width * trim, height * trim, width * (1 - 2 * trim), height * (1 - 2 * trim))]
            subprocess.run(
                [
                    "cwebp",
                    "-quiet",
                    *(["-crop", *crop] if trim else []),
                    "-q",
                    "84",
                    "-resize",
                    str(brief.get("save", width if "size" in brief else 640)),
                    "0",
                    str(tmp_png),
                    "-o",
                    str(out_webp),
                ],
                check=True,
                timeout=30,
            )
            sz_kb = out_webp.stat().st_size / 1024.0
            dt = time.time() - ts
            print(f"  [{idx}/{len(pending)}] ✅ {key}.webp ({sz_kb:.1f} KB, {dt:.1f}s)", flush=True)

    print(f"[mlx-illus] COMPLETE: {len(pending)} illustrations in {time.time() - t0:.1f}s", flush=True)


if __name__ == "__main__":
    main()
