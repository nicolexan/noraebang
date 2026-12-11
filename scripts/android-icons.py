# Regenerate the Android launcher icons + splash from design/logos/large logo.png.
# Usage (needs Pillow):  python scripts/android-icons.py .
"""Android launcher icons + splash from design/logos/large logo.png (white bg, black ink)."""
import math, os, sys
from PIL import Image, ImageDraw, ImageOps

repo = sys.argv[1]
res = os.path.join(repo, "android/app/src/main/res")
src = Image.open(os.path.join(repo, "design/logos/large logo.png")).convert("RGB")

# Ink = anything clearly darker than the white paper.
gray = ImageOps.grayscale(src)
ink = gray.point(lambda v: 255 if v < 200 else 0)
bbox = ink.getbbox()
art = src.crop(bbox)
art_gray = gray.crop(bbox)
ink_c = ink.crop(bbox)
w, h = art.size
cx, cy = w / 2, h / 2
# Farthest ink pixel from the art's centre: fitting that inside a circle keeps every bit visible.
px = ink_c.load()
r_ink = max(math.hypot(x - cx, y - cy) for y in range(0, h, 2) for x in range(0, w, 2) if px[x, y])

def place(size, radius, bg=(255, 255, 255, 255)):
    """Canvas `size` with the art centred, scaled so its ink fits in a circle of `radius` px."""
    W, H = size if isinstance(size, tuple) else (size, size)
    s = radius / r_ink
    a = art.resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS).convert("RGBA")
    canvas = Image.new("RGBA", (W, H), bg)
    canvas.alpha_composite(a, (round(W / 2 - cx * s), round(H / 2 - cy * s)))
    return canvas

def mono(size, radius):
    """Themed (Android 13+) icon: the ink only, as alpha."""
    s = radius / r_ink
    g = art_gray.resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS)
    alpha = g.point(lambda v: max(0, min(255, (230 - v) * 255 // 130)))
    layer = Image.new("RGBA", g.size, (0, 0, 0, 255))
    layer.putalpha(alpha)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    canvas.alpha_composite(layer, (round(size / 2 - cx * s), round(size / 2 - cy * s)))
    return canvas

def masked(img, shape):
    m = Image.new("L", img.size, 0)
    d = ImageDraw.Draw(m)
    n = img.size[0]
    if shape == "circle":
        d.ellipse((0, 0, n - 1, n - 1), fill=255)
    else:
        d.rounded_rectangle((0, 0, n - 1, n - 1), radius=n * 0.18, fill=255)
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    out.paste(img, (0, 0), m)
    return out

dens = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}
for name, k in dens.items():
    d = os.path.join(res, f"mipmap-{name}")
    # Adaptive icon layers: 108dp canvas, safe circle 66dp across (radius 33dp; 31 leaves a margin).
    fg = round(108 * k)
    place(fg, 31 * k).save(os.path.join(d, "ic_launcher_foreground.png"))
    mono(fg, 31 * k).save(os.path.join(d, "ic_launcher_monochrome.png"))
    # Legacy icons (before Android 8 launchers / some launchers): 48dp, full bleed.
    n = round(48 * k)
    masked(place(n, n * 0.40), "rounded").save(os.path.join(d, "ic_launcher.png"))
    masked(place(n, n * 0.40), "circle").save(os.path.join(d, "ic_launcher_round.png"))
    # Android 12+ splash icon: 288dp canvas, shown inside a 192dp circle (radius 96; 90 margin).
    sd = os.path.join(res, f"drawable-{name}")
    os.makedirs(sd, exist_ok=True)
    sp = round(288 * k)
    place(sp, 90 * k, bg=(255, 255, 255, 0)).save(os.path.join(sd, "splash_icon.png"))

# Android 8-11 splash: the whole window, white with the logo in the middle.
for folder in os.listdir(res):
    f = os.path.join(res, folder, "splash.png")
    if os.path.exists(f):
        W, H = Image.open(f).size
        place((W, H), min(W, H) * 0.26).convert("RGB").save(f)

print("ink radius", round(r_ink), "art", art.size)
