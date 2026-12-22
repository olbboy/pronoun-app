"""Lays out the two full-screen village maps for iPad from the landmarks of the smaller maps.

Writes rough collages (meadow, road, landmarks in place). An image-to-image pass then paints each
collage into one picture, so the places stay exactly where the app puts its buttons.

  <mflux venv>/bin/python scripts/compose-village-map.py <out dir> [strength…]

A strength (0 to 1) says how much of the collage stays; without one only the collages are written.

  python3 scripts/compose-village-map.py <out dir> --finish <strength>

puts the toys back into the toy hut, which the painter leaves empty, and saves the app's pictures.
"""
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ART = Path(__file__).resolve().parent.parent / "apps/web/public/illustrations"
TALL, WIDE = (Image.open(ART / f"village-map-{k}.webp").convert("RGB") for k in ("portrait", "landscape"))
SKY, MEADOW, NEAR, ROAD = (253, 246, 226), (196, 212, 132), (164, 190, 98), (240, 212, 150)


def landmark(source, box, outline, width):
    """Cuts one place out of its paper and of the road and neighbours outside its outline."""
    piece = source.crop(box)
    flat = piece.filter(ImageFilter.MedianFilter(3))
    marker = (255, 0, 255)
    for x in range(0, piece.width, 6):
        for y in (0, piece.height - 1):
            if min(flat.getpixel((x, y))) > 205:
                ImageDraw.floodfill(flat, (x, y), marker, thresh=34)
    for y in range(0, piece.height, 6):
        for x in (0, piece.width - 1):
            if min(flat.getpixel((x, y))) > 205:
                ImageDraw.floodfill(flat, (x, y), marker, thresh=34)
    gone = ImageChops.difference(flat, Image.new("RGB", flat.size, marker)).convert("L").point(lambda v: 255 if v else 0)
    red, green, blue = piece.convert("RGB").split()
    palest = ImageChops.darker(ImageChops.darker(red, green), blue)
    gone = ImageChops.darker(gone, palest.point(lambda v: 0 if v > 218 else 255))
    keep = Image.new("L", piece.size, 0)
    ImageDraw.Draw(keep).polygon(outline, fill=255)
    gone = ImageChops.darker(gone, keep)
    piece.putalpha(gone.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1)))
    return piece.resize((width, round(width * piece.height / piece.width)))


PLACES = {
    "garden": (TALL, (130, 812, 440, 1030), [(0, 218), (0, 0), (165, 0), (195, 12), (235, 25), (262, 60), (285, 75), (285, 130), (270, 190), (230, 218)]),
    "pond": (TALL, (50, 615, 352, 790), [(0, 0), (302, 0), (302, 60), (285, 110), (250, 145), (200, 175), (0, 175)]),
    "hill": (TALL, (225, 20, 700, 285), [(0, 0), (450, 0), (445, 200), (420, 235), (250, 235), (190, 240), (90, 195), (0, 165)]),
    "paddy": (TALL, (35, 125, 400, 375), [(0, 0), (125, 0), (130, 75), (200, 72), (260, 85), (350, 122), (365, 150), (250, 215), (190, 250), (0, 250)]),
    "pavilion": (TALL, (30, 385, 300, 592), [(0, 0), (235, 0), (235, 120), (240, 170), (200, 207), (0, 207)]),
    "shop": (TALL, (462, 392, 700, 592), [(0, 0), (238, 0), (238, 200), (40, 200), (18, 165), (10, 120), (0, 100)]),
}

MAPS = {
    "village-map-ipad-portrait": ((896, 1280), 330, [(470, 1275), (452, 1180), (440, 1080), (425, 960), (455, 860), (470, 770), (440, 680), (455, 600), (560, 545)],
        [("paddy", 25, 420, 330), ("hill", 370, 270, 490), ("pavilion", 45, 640, 345), ("shop", 535, 625, 320), ("pond", 500, 905, 370), ("garden", 40, 965, 370)]),
    "village-map-ipad-landscape": ((1280, 896), 230, [(150, 880), (300, 800), (450, 772), (600, 770), (735, 730), (800, 640), (800, 540), (740, 470), (640, 440)],
        [("paddy", 40, 265, 330), ("hill", 400, 160, 480), ("pavilion", 885, 215, 340), ("shop", 890, 560, 330), ("pond", 415, 515, 350), ("garden", 45, 520, 340)]),
}


def compose(size, horizon, road, places):
    width, height = size
    image = Image.new("RGB", size, SKY)
    ground = Image.new("RGB", size)
    for y in range(height):
        t = max(0, (y - horizon) / (height - horizon))
        ground.paste(tuple(round(a + (b - a) * t) for a, b in zip(MEADOW, NEAR)), (0, y, width, y + 1))
    mask = Image.new("L", size, 0)
    draw = ImageDraw.Draw(mask)
    draw.rectangle((0, horizon + 60, width, height), fill=255)
    draw.ellipse((-width * 0.3, horizon - 10, width * 0.75, horizon + 260), fill=255)
    draw.ellipse((width * 0.35, horizon - 30, width * 1.3, horizon + 260), fill=255)
    image.paste(ground, mask=mask.filter(ImageFilter.GaussianBlur(3)))
    draw = ImageDraw.Draw(image)
    curve = []
    for i in range(len(road) - 1):
        a, b, c, d = road[max(0, i - 1)], road[i], road[i + 1], road[min(len(road) - 1, i + 2)]
        for k in range(40):
            t = k / 40
            curve.append(tuple((2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t**3) / 2 for p, q, r, s in zip(a, b, c, d)))
    for x, y in curve:
        draw.ellipse((x - 33, y - 24, x + 33, y + 24), fill=ROAD)
    for name, x, y, across in places:
        piece = landmark(*PLACES[name], across)
        image.paste(piece, (x, y), piece)
    return image


PROMPT = ("A sunny Vietnamese village seen from above like a storybook map, one continuous rolling green meadow with soft grass and tiny wildflowers "
"filling the whole picture to every edge, one winding sandy path, a flower garden, a round koi pond with stones, a small red roofed pavilion with children reading, "
"a wooden toy hut, golden rice fields with bamboo, a round green hill with a rainbow and a leafy tree, distant pale green hills, clear empty cream sky at the top. "
"Warm Vietnamese picture book, matte gouache and soft watercolor painting, visible paper grain and handmade brush strokes, soft rounded shapes, bright gentle light, "
"warm coral red, honey gold, jade green and soft sky blue pastel palette, light airy colors. No text, no letters.")


def paint(out, strengths):
    from mflux.models.common.config.model_config import ModelConfig
    from mflux.models.z_image import ZImageTurbo

    model = ZImageTurbo(quantize=8, model_config=ModelConfig.z_image_turbo())
    for strength in strengths:
        for key, ((width, height), *_) in MAPS.items():
            model.generate_image(
                seed=7, prompt=PROMPT, num_inference_steps=9, width=width, height=height,
                image_path=str(out / f"{key}-rough.png"), image_strength=strength,
            ).save(path=out / f"{key}-{strength}.png", overwrite=True)
            print("painted", key, strength, flush=True)


# Toy picture, outline of the toy in it, then its left edge, ground line and width on the map.
DRUM = ("toy-trong", [(80, 215), (180, 180), (320, 135), (535, 160), (560, 420), (530, 520), (420, 575), (240, 575), (110, 500), (75, 400)])
PINWHEEL = ("toy-chong", [(120, 70), (520, 70), (520, 460), (338, 460), (338, 640), (305, 640), (305, 460), (120, 420)])
TOYS = {
    "village-map-ipad-portrait": [(*DRUM, 603, 822, 84), (*PINWHEEL, 800, 862, 80)],
    "village-map-ipad-landscape": [(*DRUM, 945, 772, 80), (*PINWHEEL, 1166, 792, 84)],
}


def toy(key, outline, width):
    picture = Image.open(ART / f"{key}.webp").convert("RGB")
    marked = picture.filter(ImageFilter.MedianFilter(3))
    for corner in ((2, 2), (637, 2), (2, 637), (637, 637)):
        ImageDraw.floodfill(marked, corner, (255, 0, 255), thresh=26)
    solid = ImageChops.difference(marked, Image.new("RGB", marked.size, (255, 0, 255))).convert("L").point(lambda v: 255 if v else 0)
    keep = Image.new("L", picture.size, 0)
    ImageDraw.Draw(keep).polygon(outline, fill=255)
    picture.putalpha(ImageChops.darker(solid, keep).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1)))
    picture = picture.crop(picture.getchannel("A").getbbox())
    return picture.resize((width, round(width * picture.height / picture.width)), Image.LANCZOS)


def finish(out, strength):
    for key, toys in TOYS.items():
        image = Image.open(out / f"{key}-{strength}.png").convert("RGB")
        for name, outline, left, ground, width in toys:
            piece = toy(name, outline, width)
            image.paste(piece, (left, ground - piece.height), piece)
        image.save(ART / f"{key}.webp", quality=88, method=5)


if __name__ == "__main__":
    out = Path(sys.argv[1])
    if "--finish" in sys.argv:
        finish(out, sys.argv[-1])
        sys.exit()
    for key, spec in MAPS.items():
        compose(*spec).save(out / f"{key}-rough.png")
    if sys.argv[2:]:
        paint(out, [float(value) for value in sys.argv[2:]])
