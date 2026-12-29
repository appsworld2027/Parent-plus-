# Makes assets/fonts/web/PlusJakartaSans.woff2 from the TTF files of the phone app: one file with every weight from 400 to 800 and every character.
#   python3 -m venv v && v/bin/pip install fonttools brotli && v/bin/python testing/v6/p373/make-letters.py      (from the root of the repository)
# It first checks that 500, 600 and 700 lie exactly between 400 and 800 (at most one unit of 1000 beside it, by rounding), so nothing looks different.
from fontTools import subset, varLib
from fontTools.designspaceLib import AxisDescriptor, DesignSpaceDocument, SourceDescriptor
from fontTools.ttLib import TTFont

NAMES = {400: '400Regular', 500: '500Medium', 600: '600SemiBold', 700: '700Bold', 800: '800ExtraBold'}
font = lambda w: TTFont(f'assets/fonts/PlusJakartaSans_{NAMES[w]}.ttf')
fonts = {w: font(w) for w in NAMES}
for name in fonts[400].getGlyphOrder():
    at = {w: f['glyf'][name].getCoordinates(f['glyf'])[0] for w, f in fonts.items()}
    for w, points in at.items():
        for p, a, b in zip(points, at[400], at[800], strict=True):
            for i in (0, 1): assert abs(p[i] - (a[i] + (w - 400) / 400 * (b[i] - a[i]))) <= 1, (name, w)
doc, axis = DesignSpaceDocument(), AxisDescriptor()
axis.name, axis.tag, axis.minimum, axis.default, axis.maximum = 'Weight', 'wght', 400, 400, 800
doc.addAxis(axis)
for w in (400, 800):
    source = SourceDescriptor()
    source.font, source.location, source.name = font(w), {'Weight': w}, NAMES[w]
    source.familyName, source.styleName = 'Plus Jakarta Sans', NAMES[w]
    del source.font['STAT']
    doc.addSource(source)
made = varLib.build(doc, exclude=['MVAR', 'STAT'])[0]
made.save('/tmp/letters.ttf')
made, options = TTFont('/tmp/letters.ttf'), subset.Options()
options.layout_features, options.name_IDs, options.notdef_outline, options.hinting = ['*'], ['*'], True, True
s = subset.Subsetter(options)
s.populate(unicodes=set(made.getBestCmap()))
s.subset(made)
made.flavor = 'woff2'
made.save('assets/fonts/web/PlusJakartaSans.woff2')
