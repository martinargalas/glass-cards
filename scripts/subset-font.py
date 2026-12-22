"""The glass number's font, cut down to what the cards draw with it (digits, signs, units) and saved
as WOFF2: the outlines and every weight stay as they are. Needs fonttools and brotli.

    python3 scripts/subset-font.py <SF-Pro-Rounded.ttf> dist/font-sf-pro-rounded.woff2
"""
import os
import sys

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

TEXT = "0123456789.,:;+-−–—°%/ \u00a0\u202f'′CFK"

font = TTFont(sys.argv[1])
options = subset.Options(layout_features=["*"], notdef_outline=True, name_IDs=["*"])
options.drop_tables += ["MERG", "meta", "trak"]
cut = subset.Subsetter(options)
cut.populate(text=TEXT)
cut.subset(font)
# only the weight is ever set
font = instancer.instantiateVariableFont(font, {"GRAD": 400})
font.flavor = "woff2"
font.save(sys.argv[2])
print(f"{os.path.getsize(sys.argv[2])} bytes, {len(font.getGlyphOrder())} glyphs, axes {[(a.axisTag, a.minValue, a.maxValue) for a in font['fvar'].axes]}")
