"""Draws the Doom theme's lettering and writes lib/doom.woff2.

The letters are drawn here from scratch in the manner of the Doom logo: heavy slabs with cut corners,
spurs on the outer tops, slanted feet and narrow slots. A-Z (also used for a-z), 0-9 and some punctuation.

    pip install fonttools shapely brotli
    python make-doom-font.py
"""
import os

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from shapely.affinity import rotate, scale, translate
from shapely.geometry import Polygon, box
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

W, S, GAP, R = 400, 145, 54, 255  # letter width, stem, space between letters, right edge of the slot


def P(*pts):
    return Polygon(pts).buffer(0)


def flip(shape, w=W):
    """Left to right."""
    return translate(scale(shape, -1, 1, origin=(0, 0)), w, 0)


def turn(shape, w=W):
    return rotate(shape, 180, origin=(w / 2, 350))


def stem(x=0):
    return P((x - 32, 700), (x + S, 700), (x + S, 48), (x, 0), (x, 640))


def slot(y0, y1, cut=48):
    return P((S, y0 + cut), (S, y1 - cut), (S + 55, y1), (R, y1 - cut), (R, y0 + cut), (S + 55, y0))


def rslot(y0, y1, cut=42):
    return P((S, y0), (S, y1), (R - cut, y1), (R, y1 - cut), (R, y0 + cut), (R - cut, y0))


def letters():
    g = {}
    ring = P((0, 115), (0, 585), (115, 700), (285, 700), (400, 585), (400, 115), (285, 0), (115, 0))
    o = ring.difference(slot(95, 605))
    left = P((-32, 700), (S, 700), (S, 0), (-32, 0), (0, 58), (0, 642))
    g["A"] = P((0, 0), (0, 530), (105, 700), (295, 700), (400, 530), (400, 0), (R, 48), (R, 190), (S, 190), (S, 48)).difference(slot(300, 600))
    g["B"] = P((-32, 700), (285, 700), (390, 600), (390, 430), (335, 362), (400, 290), (400, 110), (290, 0), (-32, 0), (0, 58), (0, 642)).difference(rslot(415, 590)).difference(rslot(112, 305))
    g["C"] = o.difference(P((R - 60, 270), (R - 60, 430), (450, 462), (450, 238)))
    g["D"] = P((-32, 700), (265, 700), (400, 565), (400, 135), (265, 0), (-32, 0), (0, 58), (0, 642)).difference(rslot(115, 585, 60))
    g["E"] = left.union(P((0, 700), (375, 700), (335, 575), (0, 575))).union(P((0, 418), (305, 418), (270, 296), (0, 296))).union(P((0, 125), (345, 125), (385, 0), (0, 0)))
    g["F"] = stem().union(P((0, 700), (375, 700), (335, 575), (0, 575))).union(P((0, 410), (305, 410), (270, 285), (0, 285)))
    g["G"] = g["C"].difference(box(R, 240, 450, 470)).union(P((215, 375), (400, 375), (400, 0), (R, 48), (R, 265), (245, 265)))
    g["H"] = stem().union(flip(stem())).union(box(0, 290, W, 415))
    g["I"] = stem()
    g["J"] = flip(P((0, 115), (0, 640), (-32, 700), (S, 700), (S, 95), (115, 0))).union(P((400, 115), (285, 0), (115, 0), (0, 115), (0, 250), (S, 215), (S, 143), (200, 95), (400, 143)))
    g["K"] = stem().union(P((100, 300), (262, 700), (425, 700), (285, 372), (425, 0), (262, 48), (175, 290)))
    g["L"] = left.union(P((0, 130), (330, 130), (375, 0), (0, 0)))
    g["M"] = stem().union(flip(stem(), 560)).union(P((S - 30, 700), (280, 400), (445, 700), (445, 455), (280, 130), (S - 30, 455)))
    g["N"] = stem().union(flip(stem())).union(P((60, 700), (S, 700), (340, 235), (340, 0), (R, 48), (60, 540)))
    g["O"] = o
    g["P"] = stem().union(P((0, 700), (285, 700), (400, 590), (400, 350), (285, 240), (0, 240)).difference(rslot(355, 585)))
    g["Q"] = o.union(P((215, 215), (320, 175), (450, -70), (300, -30)))
    g["R"] = g["P"].union(P((160, 250), (310, 265), (420, 0), (262, 48)))
    s_top = P((0, 585), (115, 700), (365, 700), (400, 565), (200, 575), (S, 545), (S, 470), (400, 300), (400, 115), (285, 0), (35, 0), (0, 135), (200, 125), (R, 155), (R, 230), (0, 400))
    g["S"] = s_top
    g["T"] = P((-20, 700), (420, 700), (385, 570), (200 + S / 2, 570), (200 + S / 2, 48), (200 - S / 2, 0), (200 - S / 2, 570), (15, 570))
    g["U"] = P((-32, 700), (S, 700), (S, 143), (200, 95), (R, 143), (R, 700), (432, 700), (400, 640), (400, 115), (285, 0), (115, 0), (0, 115), (0, 640))
    g["V"] = P((-32, 700), (S, 700), (S, 330), (200, 190), (R, 330), (R, 700), (432, 700), (400, 640), (400, 290), (265, 0), (135, 0), (0, 290), (0, 640))
    g["W"] = turn(g["M"], 560)
    g["X"] = P((-25, 700), (140, 700), (200, 520), (260, 700), (425, 700), (290, 355), (425, 0), (260, 48), (200, 190), (140, 48), (-25, 0), (110, 355))
    g["Y"] = P((-32, 700), (S - 10, 700), (200, 490), (R + 10, 700), (432, 700), (200 + S / 2, 310), (200 + S / 2, 48), (200 - S / 2, 0), (200 - S / 2, 310))
    g["Z"] = P((0, 700), (395, 700), (395, 560), (185, 130), (355, 130), (395, 0), (0, 0), (0, 130), (205, 570), (45, 570))

    g["zero"] = o
    g["one"] = P((-10, 540), (95, 700), (225, 700), (225, 48), (80, 0), (80, 520))
    g["two"] = P((0, 585), (115, 700), (285, 700), (400, 585), (400, 400), (205, 130), (355, 130), (395, 0), (0, 0), (0, 125), (R, 430), (R, 557), (200, 605), (S, 557), (S, 485), (0, 450))
    g["three"] = P((0, 585), (115, 700), (285, 700), (400, 585), (400, 440), (340, 358), (400, 285), (400, 115), (285, 0), (115, 0), (0, 115), (0, 250), (S, 215), (S, 143), (200, 95), (R, 143), (R, 250), (200, 300), (135, 300), (135, 415), (200, 415), (R, 460), (R, 557), (200, 605), (S, 557), (S, 485), (0, 450))
    g["four"] = flip(stem()).union(P((40, 700), (190, 700), (S, 340), (S, 290), (400, 290), (400, 165), (0, 165), (0, 340)))
    g["five"] = P((0, 700), (375, 700), (335, 575), (S, 575), (S, 450), (285, 450), (400, 335), (400, 115), (285, 0), (115, 0), (0, 115), (0, 230), (S, 200), (S, 143), (200, 95), (R, 143), (R, 285), (200, 335), (0, 335))
    g["six"] = ring.difference(slot(95, 340)).difference(P((S, 440), (S, 557), (200, 605), (R, 557), (R, 510), (450, 545), (450, 415), (285, 440)))
    g["seven"] = P((-20, 700), (400, 700), (400, 560), (245, 48), (90, 0), (235, 570), (15, 570))
    g["eight"] = P((0, 115), (0, 285), (60, 360), (10, 440), (10, 590), (115, 700), (285, 700), (390, 590), (390, 440), (340, 360), (400, 285), (400, 115), (285, 0), (115, 0)).difference(slot(415, 610)).difference(slot(92, 310))
    g["nine"] = turn(g["six"])
    dot = P((0, 140), (140, 140), (140, 30), (110, 0), (0, 0))
    g["period"] = dot
    g["colon"] = translate(dot, 0, 90).union(translate(dot, 0, 410))
    g["comma"] = P((0, 140), (140, 140), (140, 30), (40, -110), (0, -110))
    g["exclam"] = dot.union(P((-15, 700), (155, 700), (125, 200), (30, 235)))
    g["question"] = P((0, 585), (115, 700), (285, 700), (400, 585), (400, 400), (270, 280), (270, 200), (130, 235), (130, 330), (R, 440), (R, 557), (200, 605), (S, 557), (S, 485), (0, 450)).union(translate(dot, 130, 0))
    g["quotesingle"] = P((0, 700), (130, 700), (100, 470), (35, 500))
    g["hyphen"] = P((0, 415), (250, 415), (225, 290), (0, 290))
    g["bracketleft"] = P((0, 740), (215, 740), (185, 630), (130, 630), (130, 70), (185, 70), (215, -40), (0, -40))
    g["bracketright"] = flip(g["bracketleft"], 215)
    g["slash"] = P((0, -40), (135, 0), (300, 740), (165, 740))
    g["plus"] = box(0, 290, 360, 410).union(box(120, 170, 240, 530))
    g["ampersand"] = g["eight"].union(P((170, 330), (300, 330), (470, 0), (310, 30)))
    return g


CHARS = {"zero": "0", "one": "1", "two": "2", "three": "3", "four": "4", "five": "5", "six": "6", "seven": "7", "eight": "8", "nine": "9",
         "period": ".", "colon": ":", "comma": ",", "exclam": "!", "question": "?", "quotesingle": "'\u2019", "hyphen": "-\u2013",
         "bracketleft": "[(", "bracketright": "])", "slash": "/", "plus": "+", "ampersand": "&"}
WIDTH = {"I": S, "M": 560, "W": 560, "one": 225, "period": 140, "colon": 140, "comma": 140, "exclam": 140, "quotesingle": 130, "hyphen": 250,
         "bracketleft": 215, "bracketright": 215, "slash": 300, "plus": 360, "ampersand": 450, "E": 375, "F": 365, "L": 365}


def outline(shape):
    pen = TTGlyphPen(None)
    shape = unary_union([shape])
    for poly in getattr(shape, "geoms", [shape]):
        if poly.area < 50:
            continue
        poly = orient(poly, -1)  # outer edges run clockwise, holes the other way
        for ring in [poly.exterior, *poly.interiors]:
            pts = [(round(x), round(y)) for x, y in list(ring.coords)[:-1]]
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
        glyphs[name] = outline(translate(shape, GAP / 2, 0))
        widths[name] = WIDTH.get(name, W) + GAP
        for c in CHARS.get(name, name + name.lower()):
            cmap[ord(c)] = name
    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(list(glyphs))
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics({n: (w, getattr(fb.font["glyf"][n], "xMin", 0)) for n, w in widths.items()})
    fb.setupHorizontalHeader(ascent=800, descent=-200)
    fb.setupNameTable({"familyName": "Jetstream Doom", "styleName": "Regular"})
    fb.setupOS2(sTypoAscender=800, sTypoDescender=-200, usWinAscent=800, usWinDescent=200, sCapHeight=700, sxHeight=700)
    fb.setupPost()
    fb.font.flavor = "woff2"
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "lib", "doom.woff2")
    fb.save(out)
    print(out, os.path.getsize(out), "bytes")


if __name__ == "__main__":
    main()
