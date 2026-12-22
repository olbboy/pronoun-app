#!/usr/bin/env python3
"""
Repaints the 13 "Khám phá" pictures (4 relight paintings, 3 pop-up scenes in 3 layers) as watercolour,
keeping each composition so word spots stay on their things, then writes them back in place.

  <mflux venv>/bin/python scripts/restyle-scenes.py paint <work dir> [name…]   local Z-Image-Turbo, about 2 minutes each
  python3 scripts/restyle-scenes.py finish <work dir> [name…]                  sizes, light maps, transparency

The first `paint` copies the current pictures to <work dir>/original and always starts from that copy.
"""
import shutil
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "apps/web/public/3d"
PAPER = (250, 243, 228, 255)
STYLE = (" Warm Vietnamese picture book, matte gouache and soft watercolor painting, visible paper grain and handmade brush strokes, soft rounded shapes, "
"bright gentle light, warm coral red, honey gold, jade green and soft sky blue pastel palette, light airy colors, scenery only. No text, no letters.")
PALETTE = "warm coral red, honey gold, jade green and soft sky blue pastel palette, "
# With nothing else to colour, the palette lands on the walls as stray dabs.
BARE = {"s2-scene"}
# Where the painter invented lettering on door banners: left, top, right, bottom as shares of the picture.
SCRIBBLES = {"diorama-village": [(0.3635, 0.444, 0.3735, 0.523), (0.4535, 0.437, 0.4635, 0.564)]}
CUT = " Isolated on a plain flat cream paper background."
SCENES = {
"relight/diorama-village":(0.5,"A cheerful Vietnamese mountain village: a wooden communal house with a curved coral red tile roof and lanterns, a red arched bridge over a clear stream, green terraced hills, pink peach blossom branches on the left."),
"relight/diorama-workshop":(0.5,"A bright Vietnamese toy maker workbench with a bronze bell on a wooden stand, a golden five-pointed star lantern, a red drum with two sticks, a pinwheel with coral red, honey yellow, orange and turquoise blades, a paper kite on the wall and a small wooden sailing boat."),
"relight/diorama-moon-bay":(0.5,"A gentle moonlit Vietnamese bay in soft blue and lavender: a wooden sailing junk with cream sails and glowing windows, a crescent moon, rounded green limestone islands, floating pink lotus lanterns on the water, small sky lanterns."),
"relight/diorama-kite-hill":(0.5,"A big red and cream Vietnamese flute kite with jade ribbons flying over green terraced hills at golden hour, fluffy clouds, a small pavilion on the grass, yellow flowers."),
"parallax/s1-scene":(0.5,"A Vietnamese village pavilion with a coral red tile roof beside a stream with stones, green terraced rice fields and hills, a pale honey sky."),
"parallax/s2-scene":(0.5,"An empty tidy Vietnamese wooden workshop: a lattice window on the left with soft daylight, a smooth clean plank wall of pale honey wood and an empty clean pale wooden table."),
"parallax/s3-scene":(0.5,"An empty calm Vietnamese bay at dusk, soft indigo and lavender sky with a crescent moon, peach glow on the horizon, rounded green limestone islands on both sides, calm teal water."),
"parallax/s1-mid":(0.62,"A coral red wooden arched bridge with golden post caps and a little blue bird sitting on the railing."),
"parallax/s1-near":(0.62,"A pink peach blossom branch with a round honey yellow paper lantern with a red tassel, and a yellow butterfly."),
"parallax/s2-mid":(0.62,"A bronze bell on a carved wooden stand, a golden five-pointed star lantern with a red tassel, and a red drum with two sticks."),
"parallax/s2-near":(0.62,"A pinwheel with bright coral red, honey yellow, turquoise and jade green blades on a wooden stick, and a small wooden sampan boat with a cream sail."),
"parallax/s3-mid":(0.62,"A wooden sailing junk with two cream ribbed sails and warm glowing cabin windows."),
"parallax/s3-near":(0.62,"A hexagonal honey yellow paper lantern with a red tassel hanging from a carved wooden corner bracket, and pink lotus flower lanterns with candles."),
}


def original(work: Path, key: str) -> Path:
    kept = work / "original" / f"{Path(key).name}.webp"
    if not kept.exists():
        kept.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(ASSETS / f"{key}.webp", kept)
    return kept


def cut_out(picture: Image.Image, old_alpha: Image.Image) -> Image.Image:
    """Lifts the shapes off their paper. The repaint moves edges by a few pixels, so the old outline
    only tells which paper-coloured areas are background and which are sails, petals or feathers."""
    rgb = np.asarray(picture, dtype=np.float32)
    paper = np.median(np.concatenate([rgb[:, :8].reshape(-1, 3), rgb[:, -8:].reshape(-1, 3), rgb[:8].reshape(-1, 3)]), axis=0)
    away = np.linalg.norm(rgb - paper, axis=2)
    was_clear = np.asarray(old_alpha) < 40
    count, labels = cv2.connectedComponents((away < 16).astype(np.uint8), connectivity=4)
    total = np.bincount(labels.ravel(), minlength=count)
    clear = np.bincount(labels.ravel(), weights=was_clear.ravel(), minlength=count)
    background = (clear / np.maximum(total, 1) > 0.6) & (total > 12)
    background[0] = False
    empty = background[labels]
    # Beside the paper, how far a pixel is from its colour says how much of the shape covers it.
    beside = cv2.dilate(empty.astype(np.uint8), np.ones((7, 7), np.uint8)) > 0
    alpha = np.where(beside, np.clip((away - 14) / 70, 0, 1), 1.0)
    alpha[empty] = 0
    # Paint without its share of paper, so no cream halo shows on a dark sky.
    share = np.maximum(alpha, 0.15)[..., None]
    clean = np.where(alpha[..., None] < 1, np.clip((rgb - paper * (1 - share)) / share, 0, 255), rgb)
    return Image.fromarray(np.dstack([clean, alpha * 255]).round().astype(np.uint8))


def without_scribbles(picture: Image.Image, strips: list[tuple[float, float, float, float]]) -> Image.Image:
    """Fills invented lettering with the red paper around it: a reading app must not show fake writing."""
    rgb = np.asarray(picture)
    height, width = rgb.shape[:2]
    mask = np.zeros((height, width), np.uint8)
    for left, top, right, bottom in strips:
        box = np.s_[round(top * height):round(bottom * height), round(left * width):round(right * width)]
        red = rgb[box][..., 0].astype(np.float32)
        mask[box] = np.where(red < np.percentile(red, 75) - 22, 255, 0)
    mask = cv2.dilate(mask, np.ones((3, 3), np.uint8))
    return Image.fromarray(cv2.inpaint(rgb, mask, 4, cv2.INPAINT_TELEA))


def paint(work: Path, names: list[str]):
    from mflux.models.common.config.model_config import ModelConfig
    from mflux.models.z_image import ZImageTurbo

    model = ZImageTurbo(quantize=8, model_config=ModelConfig.z_image_turbo())
    for key, (strength, prompt) in SCENES.items():
        name = Path(key).name
        if names and name not in names:
            continue
        picture = Image.open(original(work, key)).convert("RGBA")
        flat = Image.new("RGBA", picture.size, PAPER)
        flat.alpha_composite(picture)
        cut = picture.getextrema()[3][0] < 255
        source = work / f"{name}.src.png"
        flat.convert("RGB").resize((1344, 768), Image.LANCZOS).save(source)
        model.generate_image(
            seed=7, prompt=prompt + (STYLE.replace(PALETTE, "") if name in BARE else STYLE) + (CUT if cut else ""), num_inference_steps=9,
            width=1344, height=768, image_path=str(source), image_strength=strength,
        ).save(path=work / f"{name}.new.png", overwrite=True)
        print("painted", name, flush=True)


def finish(work: Path, names: list[str]):
    import bake_3d_maps

    for key in SCENES:
        name = Path(key).name
        if names and name not in names:
            continue
        before = Image.open(original(work, key)).convert("RGBA")
        after = Image.open(work / f"{name}.new.png").convert("RGB").resize(before.size, Image.LANCZOS)
        if name in SCRIBBLES:
            after = without_scribbles(after, SCRIBBLES[name])
        if name in BARE:
            # The empty room is the backdrop for the toys, so it is lifted to daylight.
            after = after.point([round(255 * (v / 255) ** 0.72) for v in range(256)] * 3)
        if key.startswith("relight/"):
            sized = work / f"{name}.sized.png"
            after.save(sized)
            # Paper does not gleam: every painting is matte now.
            horizon = bake_3d_maps.DIORAMA_SOURCES[name]["horizon_y"]
            bake_3d_maps.bake_diorama_relight(name, {"src": sized, "material": "matte", "horizon_y": horizon})
            continue
        if before.getextrema()[3][0] < 255:
            after = cut_out(after, before.getchannel("A"))
        after.save(ASSETS / f"{key}.webp", quality=90, method=5)
        print("finished", name)


if __name__ == "__main__":
    step, work, *names = sys.argv[1:]
    {"paint": paint, "finish": finish}[step](Path(work), names)
