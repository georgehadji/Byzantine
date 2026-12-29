"""Writes web/ez-metrics.ts: the size of every glyph in the EZ fonts. Needs `pip install fonttools`.

Run it again only if the fonts in web/fonts/ change: python3 tools/ez-metrics.py
"""
import json
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.ttLib import TTFont

web = Path(__file__).parent.parent / 'web'
out = ['// Made by tools/ez-metrics.py from the fonts in web/fonts/. In units of 1/2048 of the type size.',
       '/** Advance, then left, bottom, right and top of the ink, by the key that types the glyph. */',
       'export type Metrics = [advance: number, left: number, bottom: number, right: number, top: number];',
       '', 'export const METRICS = {']
for name in ('psaltica', 'fthora', 'special-1', 'special-2'):
    font = TTFont(web / 'fonts' / f'ez-{name}.ttf')
    glyphs = font.getGlyphSet()
    symbols = next(t for t in font['cmap'].tables if t.platformID == 3).cmap
    out.append(f"  '{name}': {{")
    for code, glyph in sorted(symbols.items()):
        pen = BoundsPen(glyphs)
        glyphs[glyph].draw(pen)
        if pen.bounds and code < 0xF07F:
            box = [font['hmtx'][glyph][0], *map(round, pen.bounds)]
            out.append(f"    {json.dumps(chr(code - 0xF000))}: {box},")
    out.append('  },')
out.append("} satisfies Record<string, Record<string, Metrics>>;")
(web / 'ez-metrics.ts').write_text('\n'.join(out) + '\n')
