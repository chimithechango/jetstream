"""Draws the Minecraft theme's pixel font and writes lib/blocks.woff2.

The letters are drawn below as pixels, on the same kind of 5 by 7 grid the game's text uses.
Each letter is as wide as its pixels, plus one empty column. Anything not here falls back to Pixelify Sans.

    pip install fonttools shapely brotli
    python make-blocks-font.py
"""
import os

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from shapely.geometry import box
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

PX = 100  # one pixel; ten to the em

# The characters of each sheet, then nine rows: seven above the baseline and two below. Cells are six wide.
SHEETS = [
    ("ABCDEFGHI", """
 ###  ####   ###  ####  ##### #####  ###  #   # ###
#   # #   # #   # #   # #     #     #     #   #  #
#   # #   # #     #   # #     #     #     #   #  #
##### ####  #     #   # ###   ###   #  ## #####  #
#   # #   # #     #   # #     #     #   # #   #  #
#   # #   # #   # #   # #     #     #   # #   #  #
#   # ####   ###  ####  ##### #      ###  #   # ###

"""),
    ("JKLMNOPQR", """
    # #   # #     #   # #   #  ###  ####   ###  ####
    # #  #  #     ## ## ##  # #   # #   # #   # #   #
    # # #   #     # # # # # # #   # #   # #   # #   #
    # ##    #     #   # #  ## #   # ####  #   # ####
    # # #   #     #   # #   # #   # #     #   # # #
#   # #  #  #     #   # #   # #   # #     #  #  #  #
 ###  #   # ##### #   # #   #  ###  #      ## # #   #

"""),
    ("STUVWXYZ", """
 ###  ##### #   # #   # #   # #   # #   # #####
#       #   #   # #   # #   #  # #   # #      #
#       #   #   # #   # #   #  # #   # #     #
 ###    #   #   # #   # #   #   #     #     #
    #   #   #   #  # #  # # #  # #    #    #
    #   #   #   #  # #  ## ## #   #   #   #
####    #    ###    #   #   # #   #   #   #####

"""),
    ("abcdefghi", """
      #               #         ##        #     #
      #               #        #          #
 ###  ####   ###   ####  ###  ####   #### ####  #
    # #   # #     #   # #   #  #    #   # #   # #
 #### #   # #     #   # #####  #    #   # #   # #
#   # #   # #     #   # #      #     #### #   # #
 #### ####   ###   ####  ####  #        # #   # #
                                    #   #
                                     ###
"""),
    ("jklmnopqr", """
   #  #     #
      #     #
   #  #  #  #     ## #  ####   ###  ####   #### # ##
   #  # #   #     # # # #   # #   # #   # #   # ##  #
   #  ##    #     # # # #   # #   # #   # #   # #
   #  # #   #     # # # #   # #   # ####   #### #
   #  #  #   #    #   # #   #  ###  #         # #
#  #                                #         #
 ##                                 #         #
"""),
    ("stuvwxyz", """
       #
       #
 #### ###   #   # #   # #   # #   # #   # #####
#      #    #   # #   # #   #  # #  #   #    #
 ###   #    #   # #   # # # #   #   #   #   #
    #  #    #   #  # #  # # #  # #   ####  #
####    ##   ####   #    # #  #   #     # #####
                                    #   #
                                     ###
"""),
    ("0123456789", """
 ###    #    ###   ###     ## #####   ### #####  ###   ###
#   #  ##   #   # #   #   # # #      #        # #   # #   #
#  ##   #       #     #  #  # ####  #         # #   # #   #
# # #   #     ##    ##  #   #     # ####     #   ###   ####
##  #   #    #        # #####     # #   #   #   #   #     #
#   #   #   #     #   #     # #   # #   #   #   #   #    #
 ###  ##### #####  ###      #  ###   ###    #    ###   ##

"""),
    (".,:;!?'\"", """
                        #      ###  #     # #
            #     #     #     #   # #     # #
            #     #     #         # #
                        #       ##
                        #       #
#     #     #     #
#     #     #     #     #       #
      #           #

"""),
    ("()[]{}<>", """
  #   #     ###   ###     #   #        #  #
 #     #    #       #    #     #      #    #
#       #   #       #    #     #     #      #
#       #   #       #   #       #   #        #
#       #   #       #    #     #     #      #
 #     #    #       #    #     #      #    #
  #   #     ###   ###     #   #        #  #

"""),
    ("-_+=/\\*|~", """
                            #  #          #
                           #   #    # #   #    ##  #
              #   #####    #    #    #    #   #  ##
              #           #     #   # #   #
#####       #####         #      #        #
              #   #####  #       #        #
              #          #        #       #
      #####                               #

"""),
    ("\u2026\u00b7\u2022\u00d7\u00b0", """
                         ##
                        #  #
            ##    #   # #  #
      #     ##     # #   ##
            ##      #
                   # #
# # #             #   #

"""),
]
# The odd ones that don't fit the six-wide cells.
WIDE = {
    "@": [" #### ", "#    #", "# ## #", "# ## #", "# ####", "#     ", " #### "],
    "#": [" # # ", " # # ", "#####", " # # ", "#####", " # # ", " # # "],
    "$": ["  #  ", " ####", "#    ", " ### ", "    #", "#### ", "  #  "],
    "%": ["#   #", "#  # ", "   # ", "  #  ", " #   ", " #  #", "#   #"],
    "&": ["  #  ", " # # ", "  #  ", " ## #", "# ## ", "#  # ", " ## #"],
    "^": ["  #  ", " # # ", "#   #"],
    "`": ["# ", " #"],
}
SAME = {"-": "\u2013\u2014", "'": "\u2019\u2018", '"': "\u201c\u201d"}


def cells():
    out = dict(WIDE)
    for chars, art in SHEETS:
        rows = art[1:].split("\n")
        for i, c in enumerate(chars):
            if c not in out:
                out[c] = [r[i * 6:i * 6 + 6] for r in rows[:9]]
    return out


def glyph(rows):
    on = [(x, y) for y, r in enumerate(rows) for x, v in enumerate(r) if v == "#"]
    left = min(x for x, _ in on)
    shape = unary_union([box((x - left) * PX, (6 - y) * PX, (x - left + 1) * PX, (7 - y) * PX) for x, y in on])
    pen = TTGlyphPen(None)
    for poly in getattr(shape, "geoms", [shape]):
        poly = orient(poly.simplify(0), -1)  # outer edges run clockwise, holes the other way
        for ring in [poly.exterior, *poly.interiors]:
            pts = [(round(x), round(y)) for x, y in list(ring.coords)[:-1]]
            pen.moveTo(pts[0])
            for p in pts[1:]:
                pen.lineTo(p)
            pen.closePath()
    return pen.glyph(), (max(x for x, _ in on) - left + 2) * PX


def main():
    glyphs = {".notdef": TTGlyphPen(None).glyph(), "space": TTGlyphPen(None).glyph()}
    widths = {".notdef": 600, "space": 4 * PX}
    cmap = {32: "space", 160: "space"}
    for c, rows in cells().items():
        name = f"uni{ord(c):04X}"
        glyphs[name], widths[name] = glyph(rows)
        for code in c + SAME.get(c, ""):
            cmap[ord(code)] = name
    fb = FontBuilder(10 * PX, isTTF=True)
    fb.setupGlyphOrder(list(glyphs))
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics({n: (w, getattr(fb.font["glyf"][n], "xMin", 0)) for n, w in widths.items()})
    fb.setupHorizontalHeader(ascent=900, descent=-250)
    fb.setupNameTable({"familyName": "Jetstream Blocks", "styleName": "Regular"})
    fb.setupOS2(sTypoAscender=900, sTypoDescender=-250, usWinAscent=900, usWinDescent=250, sCapHeight=700, sxHeight=500)
    fb.setupPost()
    fb.font.flavor = "woff2"
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "lib", "blocks.woff2")
    fb.save(out)
    print(out, os.path.getsize(out), "bytes")


if __name__ == "__main__":
    main()
