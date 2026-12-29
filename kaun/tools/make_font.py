"""Makes fonts/hand.woff2 from Delius Swash Caps (SIL OFL): wider letters, and the plain
capital I of Delius, because the swash I looks like a J. Usage: make_font.py swash.woff2 plain.woff2 out.woff2"""
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen

swash, plain = TTFont(sys.argv[1]), TTFont(sys.argv[2])
WIDE = 1.12
def scaled(font, name, sx, sy):
    gs = font.getGlyphSet(); pen = TTGlyphPen(None)
    from fontTools.pens.recordingPen import DecomposingRecordingPen
    rec = DecomposingRecordingPen(gs); gs[name].draw(rec)
    rec.replay(TransformPen(pen, (sx, 0, 0, sy, 0, 0)))
    return pen.glyph()
new = {n: scaled(swash, n, WIDE, 1) for n in swash.getGlyphOrder()}
i_to, i_from = swash.getBestCmap()[0x49], plain.getBestCmap()[0x49]
k = swash["head"].unitsPerEm / plain["head"].unitsPerEm
new[i_to] = scaled(plain, i_from, WIDE * k, k)
adv = {n: round(swash["hmtx"][n][0] * WIDE) for n in new}
adv[i_to] = round(plain["hmtx"][i_from][0] * WIDE * k)
for n, g in new.items():
    swash["glyf"][n] = g
for n in new:
    g = swash["glyf"][n]; g.recalcBounds(swash["glyf"])
    swash["hmtx"][n] = (adv[n], getattr(g, "xMin", 0) or 0)
for t in ("GPOS", "kern", "fpgm", "prep", "cvt ", "gasp", "hdmx", "LTSH", "VDMX"):
    if t in swash: del swash[t]
for r in swash["name"].names:
    if r.nameID in (1, 3, 4, 6, 16): r.string = "KaunHand"
swash.flavor = "woff2"; swash.save(sys.argv[3])
