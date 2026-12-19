"""Draws the Red Dead Redemption 2 theme's lettering and writes lib/frontier.woff2.

The letters are drawn here from scratch to look like worn woodblock print: tall, heavy and narrow, with
flared stems and ragged edges. A-Z (also used for a-z), 0-9 and some punctuation.

    pip install fonttools shapely brotli
    python make-frontier-font.py
"""
import math
import os
import random

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from shapely.affinity import rotate, scale, translate
from shapely.geometry import LineString, Point, Polygon, box
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

W, S, H, GAP = 370, 138, 104, 40  # letter width, stem, bar height, space between letters


def stem(x=0, y0=0, y1=700, s=S):
    """An upright that flares at both ends."""
    n, f = 20, 13
    edge = [(f * abs(2 * i / n - 1) ** 3, y0 + (y1 - y0) * i / n) for i in range(n + 1)]
    return Polygon([(x - e, y) for e, y in edge] + [(x + s + e, y) for e, y in reversed(edge)])


def bar(x0, x1, y0, h=H, lean=12):
    """A crossbar whose end is cut at a slant."""
    return Polygon([(x0, y0), (x1 - lean, y0), (x1 + lean, y0 + h), (x0, y0 + h)])


def round_box(x0, y0, x1, y1, r):
    r = min(r, (x1 - x0) / 2 - 1, (y1 - y0) / 2 - 1)
    return box(x0 + r, y0 + r, x1 - r, y1 - r).buffer(r)


def ring(x0, y0, x1, y1, r=125):
    return round_box(x0, y0, x1, y1, r).difference(round_box(x0 + S, y0 + H, x1 - S, y1 - H, 46))


def line(*pts, w=S):
    """A slanting stroke, cut level at the top and bottom of the letter."""
    return LineString(pts).buffer(w / 2, cap_style="square", join_style="mitre").intersection(box(-200, 0, 900, 700))


def flip(shape, w=W):
    return translate(scale(shape, -1, 1, origin=(0, 0)), w, 0)


def letters():
    g = {}
    o = ring(0, 0, W, 700)
    r = W - S  # left edge of the right stem
    bowl = ring(-60, 320, W, 700).intersection(box(S / 2, 0, 900, 700))
    g["A"] = unary_union([line((66, -20), (158, 700)), line((W - 66, -20), (W - 158, 700)), box(100, 150, W - 100, 240), box(105, 600, W - 105, 700)])
    g["B"] = unary_union([stem(), ring(-60, 300, W - 12, 700).intersection(box(60, 0, 900, 900)), ring(-60, 0, W + 8, 402).intersection(box(60, 0, 900, 900))])
    g["C"] = o.difference(box(r - 10, 262, 900, 446))
    g["D"] = unary_union([stem(), ring(-60, 0, W, 700, 150).intersection(box(60, 0, 900, 900))])
    g["E"] = unary_union([stem(), bar(60, 330, 700 - H), bar(60, 285, 302, 98), bar(60, 338, 0, H, -12)])
    g["F"] = unary_union([stem(), bar(60, 330, 700 - H), bar(60, 285, 290, 98)])
    g["G"] = unary_union([o.difference(box(r - 10, 355, 900, 470)), box(195, 262, W, 358), stem(r, 0, 340)])
    g["H"] = unary_union([stem(), stem(r), box(80, 300, r + 30, 402)])
    g["I"] = stem()
    g["J"] = unary_union([stem(r, 150), ring(0, 0, W, 420).intersection(box(0, 0, W, 235))])
    g["K"] = unary_union([stem(), line((100, 330), (W - 45, 760)), line((150, 420), (W - 30, -60))])
    g["L"] = unary_union([stem(), bar(60, 322, 0, H, -12)])
    g["M"] = unary_union([stem(), stem(520 - S), line((70, 700), (260, 215), w=118), line((450, 700), (260, 215), w=118)]).difference(box(-99, 700, 900, 900))
    g["N"] = unary_union([stem(), stem(r), line((55, 720), (W - 55, -20), w=128)])
    g["O"] = o
    g["P"] = unary_union([stem(), ring(-60, 262, W, 700).intersection(box(60, 0, 900, 900))])
    g["Q"] = unary_union([o, LineString([(215, 170), (385, -50)]).buffer(52, cap_style="flat")])
    g["R"] = unary_union([g["P"], line((215, 330), (W - 50, -60))])
    g["S"] = unary_union([ring(0, 302, W - 4, 700).difference(box(r - 20, 250, 900, 505)), ring(0, 0, W, 402).difference(box(-99, 195, S + 20, 450)), box(120, 302, 250, 402)])
    g["T"] = unary_union([stem((W - S) / 2), box(-4, 700 - H, W + 4, 700), Polygon([(-4, 700), (-4, 560), (40, 600), (40, 700)]), Polygon([(W + 4, 700), (W + 4, 560), (W - 40, 600), (W - 40, 700)])])
    g["U"] = unary_union([stem(0, 130), stem(r, 130), o.intersection(box(0, 0, W, 240))])
    g["V"] = unary_union([line((56, 720), (165, -20)), line((W - 56, 720), (W - 165, -20))])
    g["W"] = unary_union([line((60, 720), (140, -20), w=124), line((270, 560), (160, -20), w=104), line((270, 560), (380, -20), w=104), line((480, 720), (400, -20), w=124)])
    g["X"] = unary_union([line((45, 740), (W - 45, -40)), line((W - 45, 740), (45, -40))])
    g["Y"] = unary_union([line((40, 740), (185, 330)), line((W - 40, 740), (185, 330)), stem((W - S) / 2, 0, 380)])
    g["Z"] = unary_union([box(8, 700 - H, W - 4, 700), box(0, 0, W, H), line((62, 40), (W - 66, 660))])

    g["zero"] = o
    g["one"] = unary_union([stem(82), Polygon([(90, 700), (150, 700), (150, 590), (0, 505), (0, 600)]), box(10, 0, 292, 78)])
    g["two"] = unary_union([ring(0, 300, W, 700).difference(box(-99, 250, 205, 500)), line((66, 40), (W - 70, 420)), box(0, 0, W, H)]).difference(box(-99, 105, 12, 490))
    g["three"] = unary_union([ring(0, 302, W - 6, 700), ring(0, 0, W, 402)]).difference(box(-99, 205, S + 10, 500)).union(box(125, 302, 240, 402))
    g["four"] = unary_union([stem(r - 42), line((190, 720), (56, 200), w=124), box(0, 140, W + 6, 240)])
    g["five"] = unary_union([box(14, 700 - H, W - 22, 700), stem(14, 330, 690), ring(0, 0, W, 452).difference(box(-99, 200, S + 10, 352))])
    g["six"] = unary_union([ring(0, 0, W, 420), o.difference(box(r - 10, 180, 900, 515)).difference(box(S, 0, 900, 420))])
    g["seven"] = unary_union([box(0, 700 - H, W, 700), Polygon([(0, 700), (0, 550), (44, 596), (44, 700)]), line((150, -20), (W - 72, 640))])
    g["eight"] = unary_union([ring(12, 302, W - 12, 700), ring(0, 0, W, 402)])
    g["nine"] = rotate(g["six"], 180, origin=(W / 2, 350))
    dot = round_box(0, 0, 142, 142, 26)
    g["period"] = dot
    g["colon"] = translate(dot, 0, 70).union(translate(dot, 0, 400))
    g["comma"] = unary_union([dot, Polygon([(50, 40), (142, 60), (80, -110), (10, -110)])])
    g["exclam"] = unary_union([dot, Polygon([(-8, 700), (150, 700), (108, 205), (34, 205)])])
    g["question"] = unary_union([ring(0, 300, W, 700).difference(box(-99, 250, 190, 500)), box(120, 205, 250, 402), translate(dot, 114, 0)])
    g["quotesingle"] = Polygon([(0, 700), (126, 700), (96, 470), (30, 470)])
    g["hyphen"] = box(0, 292, 230, 400)
    g["bracketleft"] = box(0, -40, 200, 740).difference(box(112, 50, 300, 650))
    g["bracketright"] = flip(g["bracketleft"], 200)
    g["slash"] = Polygon([(0, -40), (124, -40), (290, 740), (166, 740)])
    g["plus"] = unary_union([box(0, 295, 330, 400), box(112, 182, 218, 512)])
    g["ampersand"] = unary_union([g["eight"], LineString([(190, 330), (430, 10)]).buffer(56, cap_style="flat")])
    return g


CHARS = {"zero": "0", "one": "1", "two": "2", "three": "3", "four": "4", "five": "5", "six": "6", "seven": "7", "eight": "8", "nine": "9",
         "period": ".", "colon": ":", "comma": ",", "exclam": "!", "question": "?", "quotesingle": "'\u2019", "hyphen": "-\u2013",
         "bracketleft": "[(", "bracketright": "])", "slash": "/", "plus": "+", "ampersand": "&"}


def wear(shape, seed):
    """Ragged edges and a few nicks, as if printed from an old block."""
    rnd = random.Random(seed)
    waves = [(rnd.uniform(.012, .03), rnd.uniform(0, 6.3), rnd.uniform(1.5, 3.2)) for _ in range(4)]

    def rough(ring_):
        out, step = [], 11
        for i in range(int(ring_.length / step)):
            p = ring_.interpolate(i * step)
            n = sum(a * math.sin(f * (p.x * 1.3 + p.y) + q) for f, q, a in waves) * .55
            out.append((p.x + n + rnd.uniform(-2.6, 2.6), p.y - n * .7 + rnd.uniform(-2.6, 2.6)))
        return out

    parts = []
    for poly in getattr(shape, "geoms", [shape]):
        parts.append(Polygon(rough(poly.exterior), [rough(r) for r in poly.interiors]).buffer(0))
    shape = unary_union(parts)
    nicks = []
    for poly in getattr(shape, "geoms", [shape]):
        for _ in range(int(poly.exterior.length / 420)):
            p = poly.exterior.interpolate(rnd.uniform(0, 1), normalized=True)
            a, b = rnd.uniform(8, 17), rnd.uniform(3, 7)
            nicks.append(rotate(scale(Point(p.x, p.y).buffer(1, 3), a, b), rnd.uniform(0, 180)))
    return shape.difference(unary_union(nicks)) if nicks else shape


def outline(shape):
    pen = TTGlyphPen(None)
    for poly in getattr(shape, "geoms", [shape]):
        if poly.area < 120:
            continue
        poly = orient(poly.simplify(.8), -1)  # outer edges run clockwise, holes the other way
        for ring_ in [poly.exterior, *poly.interiors]:
            pts = [(round(x), round(y)) for x, y in list(ring_.coords)[:-1]]
            pen.moveTo(pts[0])
            for p in pts[1:]:
                pen.lineTo(p)
            pen.closePath()
    return pen.glyph()


def main():
    glyphs = {".notdef": TTGlyphPen(None).glyph(), "space": TTGlyphPen(None).glyph()}
    widths = {".notdef": 400, "space": 190}
    cmap = {32: "space", 160: "space"}
    for name, shape in letters().items():
        left, _, right, _ = shape.bounds
        glyphs[name] = outline(translate(wear(shape, name), GAP / 2 - left, 0))
        widths[name] = round(right - left) + GAP
        for c in CHARS.get(name, name + name.lower()):
            cmap[ord(c)] = name
    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(list(glyphs))
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics({n: (w, getattr(fb.font["glyf"][n], "xMin", 0)) for n, w in widths.items()})
    fb.setupHorizontalHeader(ascent=800, descent=-200)
    fb.setupNameTable({"familyName": "Jetstream Frontier", "styleName": "Regular"})
    fb.setupOS2(sTypoAscender=800, sTypoDescender=-200, usWinAscent=800, usWinDescent=200, sCapHeight=700, sxHeight=700)
    fb.setupPost()
    fb.font.flavor = "woff2"
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "lib", "frontier.woff2")
    fb.save(out)
    print(out, os.path.getsize(out), "bytes")


if __name__ == "__main__":
    main()
