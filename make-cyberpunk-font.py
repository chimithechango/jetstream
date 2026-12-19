"""Draws the Cyberpunk theme's clock lettering and writes lib/cyberpunk.woff2.

The characters are drawn here from scratch in the manner of the Cyberpunk 2077 logo: leaning slabs slashed
with a wide brush, sharp tails, thin counters and glitched scan lines. 0-9, the colon, and AM / PM.

    pip install fonttools shapely brotli
    python make-cyberpunk-font.py
"""
import os
import random

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from shapely.affinity import affine_transform, translate
from shapely.geometry import Polygon, box
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

LEAN = 0.36  # how far the top leans to the right
ROOM = {"two": 70, "three": 60, "five": 60, "nine": 30, "four": 40, "A": 60, "M": 30, "colon": 45}  # extra space in front, for feet that reach back


def P(*pts):
    return Polygon(pts).buffer(0)


def shapes():
    """Upright, 700 tall; each with the width it takes up."""
    g = {}
    g["zero"] = P((20, 600), (120, 700), (440, 712), (510, 660), (455, 95), (345, 0), (70, -12), (-40, 60)).difference(
        P((160, 560), (335, 578), (300, 150), (125, 122))), 480
    g["one"] = P((10, 535), (150, 640), (235, 790), (320, 715), (275, 130), (160, -150), (135, 90), (165, 500), (60, 470)), 300
    g["two"] = P((25, 590), (110, 700), (445, 708), (500, 640), (470, 420), (235, 150), (455, 165), (560, 95), (420, 8), (-60, -12), (-125, 45), (30, 135),
                 (315, 440), (325, 572), (130, 560)), 490
    g["three"] = P((35, 610), (110, 700), (450, 710), (510, 650), (470, 425), (395, 362), (455, 300), (425, 85), (320, 0), (-30, -14), (-115, 45), (30, 128),
                   (280, 138), (296, 282), (110, 296), (140, 408), (310, 428), (325, 572), (120, 560)), 475
    g["four"] = P((205, 790), (320, 700), (165, 285), (290, 288), (320, 500), (475, 590), (435, 292), (560, 300), (485, 160), (415, 160), (385, 30), (262, -150),
                  (275, 158), (-30, 145), (-70, 225)), 500
    g["five"] = P((75, 690), (445, 708), (590, 775), (505, 590), (215, 566), (205, 440), (390, 438), (470, 360), (430, 85), (320, 0), (-30, -14), (-115, 45), (30, 128),
                  (282, 138), (308, 312), (40, 306)), 480
    g["six"] = P((300, 800), (395, 690), (170, 440), (395, 436), (475, 360), (435, 85), (325, 0), (60, -12), (-40, 65), (5, 450)).difference(
        P((150, 318), (315, 320), (288, 138), (122, 126))), 470
    g["seven"] = P((-5, 590), (50, 706), (500, 712), (575, 640), (330, 150), (95, -165), (170, 130), (365, 572), (110, 560)), 470
    g["eight"] = P((35, 615), (120, 700), (440, 712), (505, 650), (470, 430), (395, 366), (458, 298), (430, 85), (325, 0), (60, -12), (-40, 65), (0, 290), (80, 355), (15, 425)).difference(
        P((160, 562), (328, 574), (312, 436), (144, 428))).difference(P((140, 288), (302, 292), (284, 136), (118, 124))), 475
    g["nine"] = P((35, 610), (120, 700), (430, 712), (510, 640), (465, 270), (300, 30), (90, -165), (185, 70), (315, 268), (70, 258), (0, 340)).difference(
        P((162, 562), (332, 574), (318, 392), (140, 382))), 475
    g["colon"] = P((20, 180), (150, 200), (165, 90), (55, 30), (0, 60)).union(P((35, 545), (165, 570), (185, 455), (70, 400), (15, 430))), 175
    g["A"] = P((-110, -60), (215, 700), (425, 712), (470, 100), (545, -40), (345, 10), (330, 170), (165, 165), (110, 20)).difference(P((215, 290), (325, 296), (315, 540))), 490
    g["P"] = P((30, 600), (120, 700), (440, 712), (540, 640), (480, 340), (385, 250), (190, 240), (165, 60), (20, -150), (45, 130), (65, 570)).difference(
        P((200, 562), (350, 576), (325, 375), (178, 360))), 480
    g["M"] = P((-60, -90), (60, 640), (150, 705), (235, 690), (325, 420), (450, 705), (570, 760), (620, 690), (600, 110), (505, -40), (455, 60), (440, 400), (325, 170), (235, 180), (180, 400), (120, 60)), 620
    return g


def glitch(shape, rnd):
    """Scan lines: one long cut at the same height in every character, and short flecks under it."""
    x0, _, x1, _ = shape.bounds
    cuts = [box(x0 + rnd.uniform(-20, 60), 232, x1 - rnd.uniform(0, 90), 243)]
    for y in (205, 186, 164, 92, 70, 48):
        x = x0 + rnd.uniform(0, 60)
        while x < x1:
            w = rnd.uniform(18, 110)
            if rnd.random() < 0.42:
                cuts.append(box(x, y, x + w, y + rnd.choice((6, 8, 11))))
            x += w + rnd.uniform(15, 80)
    # A slice knocked sideways, as in a broken picture.
    y = rnd.choice((372, 470, 520))
    band = box(-400, y, 1200, y + 26)
    shape = shape.difference(band).union(translate(shape.intersection(band), rnd.choice((-26, 24)), 0))
    return shape.difference(unary_union(cuts))


def outline(shape):
    pen = TTGlyphPen(None)
    for poly in getattr(shape, "geoms", [shape]):
        if poly.area < 60:
            continue
        poly = orient(poly, -1)  # outer edges run clockwise, holes the other way
        for ring in [poly.exterior, *poly.interiors]:
            pts = [(round(x), round(y)) for x, y in list(ring.coords)[:-1]]
            pen.moveTo(pts[0])
            for p in pts[1:]:
                pen.lineTo(p)
            pen.closePath()
    return pen.glyph()


CHARS = {"zero": "0", "one": "1", "two": "2", "three": "3", "four": "4", "five": "5", "six": "6", "seven": "7", "eight": "8", "nine": "9", "colon": ":"}


def main():
    rnd = random.Random(2077)
    glyphs = {".notdef": TTGlyphPen(None).glyph(), "space": TTGlyphPen(None).glyph()}
    widths = {".notdef": 400, "space": 150}
    cmap = {32: "space", 160: "space"}
    for name, (shape, width) in shapes().items():
        shape = affine_transform(glitch(shape, rnd), [1, LEAN, 0, 1, 25 + ROOM.get(name, 0), 0])
        glyphs[name] = outline(shape)
        widths[name] = width + 85 + ROOM.get(name, 0)
        for c in CHARS.get(name, name + name.lower()):
            cmap[ord(c)] = name
    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(list(glyphs))
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics({n: (w, getattr(fb.font["glyf"][n], "xMin", 0)) for n, w in widths.items()})
    fb.setupHorizontalHeader(ascent=850, descent=-200)
    fb.setupNameTable({"familyName": "Jetstream Cyberpunk", "styleName": "Regular"})
    fb.setupOS2(sTypoAscender=850, sTypoDescender=-200, usWinAscent=850, usWinDescent=200, sCapHeight=700, sxHeight=700)
    fb.setupPost()
    fb.font.flavor = "woff2"
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "lib", "cyberpunk.woff2")
    fb.save(out)
    print(out, os.path.getsize(out), "bytes")


if __name__ == "__main__":
    main()
