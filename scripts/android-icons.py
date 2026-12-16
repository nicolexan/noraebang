# Regenerate the Android launcher icons + splash.
# Usage (needs Pillow):  python scripts/android-icons.py .
"""Launcher icon: the initials (design/logos/white transparent initials.png) raised out of the
app's own background colour, in light and dark (Android picks by the phone's theme), plus a plain
one-colour version for themed icons. Splash: the dog logo (design/logos/large logo.png)."""
import math, os, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps

repo = sys.argv[1]
res = os.path.join(repo, "android/app/src/main/res")
src = Image.open(os.path.join(repo, "design/logos/large logo.png")).convert("RGB")

# Ink = anything clearly darker than the white paper.
gray = ImageOps.grayscale(src)
ink = gray.point(lambda v: 255 if v < 200 else 0)
bbox = ink.getbbox()
art = src.crop(bbox)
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

# ---------------------------------------------------------------- launcher icon
DP = 16  # drawn at 16 px per dp, then scaled down for each screen density
ICON = 108 * DP
LIGHT, DARK = (233, 233, 231), (38, 39, 43)  # the app's --bg in each theme (see src/app.css)

def initials():
    """The letters as a mask on the 108dp icon canvas, inside its 66dp safe circle."""
    logo = Image.open(os.path.join(repo, "design/logos/white transparent initials.png")).convert("RGBA")
    # White letters only: the file has a thin dark shadow of its own around them.
    m = ImageChops.multiply(logo.getchannel("A"), ImageOps.grayscale(logo.convert("RGB")))
    m = m.crop(m.point(lambda v: 255 if v > 128 else 0).getbbox())
    p = m.load()
    far = max(math.hypot(x - m.width / 2, y - m.height / 2)
              for y in range(0, m.height, 2) for x in range(0, m.width, 2) if p[x, y] > 128)
    k = 29 * DP / far
    m = m.resize((round(m.width * k), round(m.height * k)), Image.LANCZOS)
    canvas = Image.new("L", (ICON, ICON), 0)
    canvas.paste(m, ((ICON - m.width) // 2, (ICON - m.height) // 2))
    return canvas

def raised(mask, base, light, light_a, dark_a):
    """Letters in the background's own colour: light from the top left, shadow to the bottom right."""
    im = Image.new("RGB", mask.size, base)
    def paint(color, m, alpha):
        im.paste(Image.new("RGB", mask.size, color), (0, 0), m.point(lambda v: int(v * alpha)))
    def cast(dp, blur):
        return ImageChops.offset(mask, round(dp * DP), round(dp * DP)).filter(ImageFilter.GaussianBlur(blur * DP))
    paint((0, 0, 0), cast(1.4, 1.2), dark_a)
    paint((0, 0, 0), cast(0.5, 0.3), dark_a * 0.6)
    paint(light, cast(-1.1, 0.9), light_a)
    paint(light, cast(-0.4, 0.2), light_a * 0.7)
    im.paste(Image.new("RGB", mask.size, base), (0, 0), mask)
    for color, d, a in ((light, 0.5, light_a * 0.8), ((0, 0, 0), -0.5, dark_a * 0.5)):
        rim = ImageChops.subtract(mask, ImageChops.offset(mask, round(d * DP), round(d * DP)))
        paint(color, ImageChops.multiply(rim.filter(ImageFilter.GaussianBlur(0.2 * DP)), mask), a)
    return im

letters = initials()
icon_light = raised(letters, LIGHT, (255, 255, 255), 1, 0.38)
icon_dark = raised(letters, DARK, (150, 153, 166), 0.8, 0.8)

def mono(size):
    """Themed (Android 13+) icon: just the letters, see-through around them."""
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    canvas.putalpha(letters.resize((size, size), Image.LANCZOS))
    return canvas

def legacy(size):
    """48dp full-bleed icon for old launchers: the middle 72dp of the light one."""
    edge = 18 * DP
    return icon_light.crop((edge, edge, ICON - edge, ICON - edge)).resize((size, size), Image.LANCZOS)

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
    # Adaptive icon layers (108dp). Only the foreground has a dark twin: a night copy of
    # ic_launcher.png itself would win over the adaptive icon.
    fg = round(108 * k)
    night = os.path.join(res, f"mipmap-night-{name}")
    os.makedirs(night, exist_ok=True)
    icon_light.resize((fg, fg), Image.LANCZOS).save(os.path.join(d, "ic_launcher_foreground.png"))
    icon_dark.resize((fg, fg), Image.LANCZOS).save(os.path.join(night, "ic_launcher_foreground.png"))
    mono(fg).save(os.path.join(d, "ic_launcher_monochrome.png"))
    # Legacy icons (before Android 8 launchers / some launchers): 48dp, full bleed.
    n = round(48 * k)
    masked(legacy(n), "rounded").save(os.path.join(d, "ic_launcher.png"))
    masked(legacy(n), "circle").save(os.path.join(d, "ic_launcher_round.png"))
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
