#!/usr/bin/env python3
"""Regenerates the iOS app icon and launch image from the Gà Nắng mascot illustration.

    python3 scripts/ios-brand-assets.py

Needs Pillow. The mascot artwork is a 560 px watercolour on paper: its paper background is keyed
out softly so the chick can sit on the icon's sky colour, and the launch image reuses the exact
paper colour the web layer paints first (#FDFBF6), so the hand-over has no visible seam.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
MASCOT = ROOT / 'apps/web/public/illustrations/mascot-ga-nang.webp'
ASSETS = ROOT / 'apps/web/ios/App/App/Assets.xcassets'
PAPER = (253, 251, 246)


def keyed_mascot() -> Image.Image:
    """Mascot as RGBA with the paper background removed (soft key, colour un-mixed from paper)."""
    src = Image.open(MASCOT).convert('RGB')
    bg = src.getpixel((6, 6))
    out = Image.new('RGBA', src.size)
    px_in, px_out = src.load(), out.load()
    lo, hi = 10.0, 46.0
    for y in range(src.height):
        for x in range(src.width):
            r, g, b = px_in[x, y]
            dist = max(abs(r - bg[0]), abs(g - bg[1]), abs(b - bg[2]))
            a = min(1.0, max(0.0, (dist - lo) / (hi - lo)))
            if a <= 0:
                px_out[x, y] = (0, 0, 0, 0)
                continue
            un = lambda c, p: int(min(255, max(0, (c - (1 - a) * p) / a)))
            px_out[x, y] = (un(r, bg[0]), un(g, bg[1]), un(b, bg[2]), int(a * 255))
    return out.crop(out.getbbox())


def vertical_gradient(size: int, top: tuple, bottom: tuple) -> Image.Image:
    img = Image.new('RGB', (size, size))
    draw = ImageDraw.Draw(img)
    for y in range(size):
        t = y / (size - 1)
        draw.line([(0, y), (size, y)], fill=tuple(round(top[i] + (bottom[i] - top[i]) * t) for i in range(3)))
    return img


def build_icon(mascot: Image.Image) -> Image.Image:
    size = 1024
    icon = vertical_gradient(size, (196, 232, 245), (252, 238, 196))  # morning sky into warm sunlight
    # Soft sun disc behind the chick
    glow = Image.new('L', (size, size), 0)
    ImageDraw.Draw(glow).ellipse([172, 150, 852, 830], fill=150)
    glow = glow.filter(ImageFilter.GaussianBlur(70))
    icon.paste(Image.new('RGB', (size, size), (255, 250, 228)), (0, 0), glow)
    # Chick fills about 74 % of the icon's width
    target_w = int(size * 0.74)
    scaled = mascot.resize((target_w, round(mascot.height * target_w / mascot.width)), Image.LANCZOS)
    icon.paste(scaled, ((size - scaled.width) // 2, (size - scaled.height) // 2 + 34), scaled)
    return icon  # opaque RGB: App Store icons may not carry an alpha channel


def build_splash(mascot: Image.Image) -> Image.Image:
    size = 2732
    splash = Image.new('RGB', (size, size), PAPER)
    target_w = 560  # stays inside the centre crop of every iPhone and iPad aspect ratio
    scaled = mascot.resize((target_w, round(mascot.height * target_w / mascot.width)), Image.LANCZOS)
    splash.paste(scaled, ((size - scaled.width) // 2, (size - scaled.height) // 2), scaled)
    return splash


def main() -> None:
    mascot = keyed_mascot()
    icon = build_icon(mascot)
    icon.save(ASSETS / 'AppIcon.appiconset/AppIcon-512@2x.png', optimize=True)
    icon.resize((180, 180), Image.LANCZOS).save(ROOT / 'apps/web/public/apple-touch-icon.png', optimize=True)
    splash = build_splash(mascot)
    for name in ('splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png'):
        splash.save(ASSETS / 'Splash.imageset' / name, optimize=True)
    print('icon', icon.size, icon.mode, '| splash', splash.size, splash.mode)


if __name__ == '__main__':
    main()
