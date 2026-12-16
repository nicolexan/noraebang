# Build the title fonts in static/fonts/titles from the Google Fonts originals (all SIL OFL 1.1).
# Usage (needs fonttools + brotli):  python scripts/title-fonts.py <folder with the .ttf and -OFL.txt files>
"""Each font becomes <key>-latin.woff2 and, if it has Korean, <key>-hangul.woff2 (only downloaded
when a title uses it). Files are renamed inside, as the OFL asks for modified fonts. Prints the
letters each font has, for src/lib/title-font.svelte.ts."""
import os, shutil, sys
from fontTools import subset
from fontTools.ttLib import TTFont

SRC, OUT = sys.argv[1], "static/fonts/titles"
FONTS = {"batang": "GowunBatang", "dohyeon": "DoHyeon", "pen": "NanumPenScript", "myeongjo": "NanumMyeongjo",
         "script": "GreatVibes", "flourish": "MonsieurLaDoulaise"}
LATIN = [*range(0x20, 0x7F), *range(0xA0, 0x180), *range(0x2010, 0x2028), *range(0x2030, 0x203B), 0x20AC, 0x2122]
# The 2,350 everyday syllables (KS X 1001), plus single letters
HANGUL = [ord(bytes([a, b]).decode("euc_kr")) for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF)] + [*range(0x3131, 0x3164)]

def ranges(cps):
    out, cps = [], sorted(cps)
    for c in cps:
        if out and out[-1][1] == c - 1: out[-1][1] = c
        else: out.append([c, c])
    return out

def build(path, key, part, cps):
    font = TTFont(path)
    have = [c for c in cps if c in font.getBestCmap()]
    if len(have) < 50: return None
    o = subset.Options(); o.flavor = "woff2"; o.name_IDs = [0, 13, 14]; o.layout_features = ["*"]
    s = subset.Subsetter(o); s.populate(unicodes=have); s.subset(font)
    for i in (1, 4, 6): font["name"].setName(f"noraebang-{key}", i, 3, 1, 0x409)
    font["name"].setName("Regular", 2, 3, 1, 0x409)
    file = f"{OUT}/{key}-{part}.woff2"; subset.save_font(font, file, o)
    print(f"{file}  {os.path.getsize(file) // 1024} KB")
    return have

def show(key, have):
    esc = lambda c: f"\\u{c:04x}"
    print(key, "".join(esc(a) if a == b else f"{esc(a)}-{esc(b)}" for a, b in ranges(have)))

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for key, name in FONTS.items():
        latin = build(f"{SRC}/{name}-Regular.ttf", key, "latin", LATIN)
        build(f"{SRC}/{name}-Regular.ttf", key, "hangul", HANGUL)
        shutil.copy(f"{SRC}/{name}-Regular-OFL.txt", f"{OUT}/{key}-OFL.txt")
        show(key, latin)
    show("hand", [c for c in TTFont("static/fonts/ssshinb7-latin.woff2").getBestCmap() if c >= 0x20])
