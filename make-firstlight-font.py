"""Draws the 007 First Light theme's clock digits and writes lib/firstlight.woff2.

The digits are drawn here from scratch: slanted, heavy at the sides and thin at the top and bottom,
with narrow counters that lean further than the digit. Only 0-9, ":" and "." are in the font.

    pip install fonttools shapely brotli
    python make-firstlight-font.py
"""
import math
import os

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from shapely.affinity import affine_transform, rotate, translate
from shapely.geometry import MultiPoint, Polygon, box
from shapely.ops import unary_union

CAP, SLANT, GAP = 700, 0.22, 34
NIB_W, NIB_H = 79, 35  # half sizes of the oval pen: thick sides, thin top and bottom


def ellipse(cx, cy, a, b, lean=0.0, n=160):
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        y = b * math.sin(t)
        pts.append((cx + a * math.cos(t) + lean * y, cy + y))
    return Polygon(pts)


def arc(cx, cy, rx, ry, start, end, n=60):
    return [(cx + rx * math.cos(math.radians(start + (end - start) * i / n)),
             cy + ry * math.sin(math.radians(start + (end - start) * i / n))) for i in range(n + 1)]


def bez(p0, p1, p2, p3, n=40):
    out = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        out.append(tuple(u**3 * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t**3 * p3[k] for k in (0, 1)))
    return out


def stroke(path, w=NIB_W, h=NIB_H):
    nibs = [[(x + w * math.cos(2 * math.pi * i / 96), y + h * math.sin(2 * math.pi * i / 96)) for i in range(96)] for x, y in path]
    return unary_union([MultiPoint(a + b).convex_hull for a, b in zip(nibs, nibs[1:])])


def ring(cx, cy, a, b, ia, ib):
    return ellipse(cx, cy, a, b).difference(ellipse(cx, cy, ia, ib, 0.137))


def slant(shape):
    return affine_transform(shape, [1, SLANT, 0, 1, 0, 0])


def digits():
    g = {}
    g["zero"] = ring(248, 350, 248, 350, 90, 282)
    g["one"] = Polygon([(152, 0), (310, 0), (310, 700), (190, 700)] + bez((190, 700), (150, 640), (80, 600), (0, 590)) +
                       [(0, 500)] + bez((0, 500), (70, 505), (120, 520), (152, 545)))
    two = stroke(arc(246, 480, 166, 185, 180, -18) + bez((404, 423), (360, 290), (150, 190), (80, 60)))
    g["two"] = two.difference(box(-50, 330, 190, 480)).union(box(0, 0, 468, 88)).intersection(box(-50, 0, 600, 800)).difference(box(-99, 0, 0, 160))
    top = stroke(arc(236, 515, 152, 150, 180, -90)).difference(box(-50, 380, 180, 515)).difference(box(-50, 300, 165, 400))
    low = stroke(arc(236, 198, 176, 163, 90, -180)).difference(box(-50, 198, 180, 330)).difference(box(-50, 300, 165, 450))
    g["three"] = top.union(low).union(box(165, 330, 250, 396))
    g["four"] = Polygon([(0, 150), (0, 236), (228, 700), (420, 700), (420, 236), (492, 236), (492, 150), (420, 150), (420, 0), (264, 0), (264, 150)],
                        [[(264, 236), (264, 560), (100, 236)]])
    bowl = stroke(arc(232, 222, 180, 187, 128, -180)).difference(box(-50, 222, 180, 330)).difference(box(-50, 222, 170, 500))
    g["five"] = bowl.union(Polygon([(62, 700), (455, 700), (455, 604), (172, 604), (172, 350), (62, 306)]))
    six = stroke(bez((79, 230), (79, 500), (150, 665), (285, 665)) + arc(285, 530, 118, 135, 88, 0))
    g["six"] = ring(248, 222, 248, 222, 90, 154).union(six.difference(box(300, 380, 600, 530)))
    g["eight"] = ring(248, 527, 216, 173, 78, 108).union(ring(248, 193, 248, 193, 92, 128))
    g["nine"] = rotate(g["six"], 180, origin=(248, 350))
    g = {k: slant(v) for k, v in g.items()}
    # The seven has curved sides and a flag at the left of its bar.
    seven = ([(0, 0), (186, 0)] + bez((186, 0), (205, 130), (330, 270), (388, 333)) + bez((388, 333), (500, 470), (556, 590), (560, 700)) +
             [(88, 700)] + bez((88, 700), (50, 630), (25, 570), (8, 503)) + [(107, 503)] +
             bez((107, 503), (118, 550), (132, 580), (153, 607)) + [(383, 607)] +
             bez((383, 607), (355, 520), (300, 440), (245, 392)) + bez((245, 392), (90, 240), (30, 130), (0, 0)))
    g["seven"] = translate(Polygon(seven).buffer(0), 90, 0)
    g["colon"] = slant(box(0, 110, 120, 222).union(box(0, 420, 120, 532)))
    g["period"] = slant(box(0, 0, 120, 112))
    return g


WIDTH = {k: 496 for k in ("zero", "two", "three", "four", "five", "six", "seven", "eight", "nine")}
WIDTH.update(one=310, colon=120, period=120)


def outline(shape):
    pen = TTGlyphPen(None)
    for poly in getattr(shape, "geoms", [shape]):
        poly = poly.simplify(0.25)
        for ring_, clockwise in [(poly.exterior, True)] + [(r, False) for r in poly.interiors]:
            pts = list(ring_.coords)[:-1]
            if ring_.is_ccw == clockwise:
                pts.reverse()
            pts = [(round(x), round(y)) for x, y in pts]
            pts = [p for i, p in enumerate(pts) if p != pts[i - 1]]
            pen.moveTo(pts[0])
            for p in pts[1:]:
                pen.lineTo(p)
            pen.closePath()
    return pen.glyph()


def main():
    shapes = digits()
    order = [".notdef"] + list(shapes)
    chars = dict(zip("0123456789:.", ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "colon", "period"]))
    # Kept at twice the size of the drawing, so rounding to whole units doesn't roughen the curves.
    scale = 2
    glyphs = {".notdef": TTGlyphPen(None).glyph()}
    metrics = {".notdef": (500 * scale, 0)}
    for name, shape in shapes.items():
        glyphs[name] = outline(affine_transform(shape, [scale, 0, 0, scale, GAP / 2 * scale, 0]))
        metrics[name] = ((WIDTH[name] + GAP) * scale, 0)
    fb = FontBuilder(1000 * scale, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap({ord(c): n for c, n in chars.items()})
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics({n: (w, fb.font["glyf"][n].xMin if hasattr(fb.font["glyf"][n], "xMin") else 0) for n, (w, _) in metrics.items()})
    fb.setupHorizontalHeader(ascent=800 * scale, descent=-200 * scale)
    fb.setupNameTable({"familyName": "Jetstream First Light", "styleName": "Regular"})
    fb.setupOS2(sTypoAscender=800 * scale, sTypoDescender=-200 * scale, usWinAscent=800 * scale, usWinDescent=200 * scale, sCapHeight=CAP * scale)
    fb.setupPost(italicAngle=-12.4)
    fb.font.flavor = "woff2"
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "lib", "firstlight.woff2")
    fb.save(out)
    print(out, os.path.getsize(out), "bytes")


if __name__ == "__main__":
    main()
