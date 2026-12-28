"""P360: one small picture for each row of a round, the end of the probe that decided it (a failed one first). python3 testing/v6/p360/pictures.py <P360_OUT> <folder of the round>/evidence"""
import glob, os, sys
from PIL import Image
OUT, TO = sys.argv[1:3]; os.makedirs(f'{TO}/pictures', exist_ok=True); n = size = 0
for f in sorted(glob.glob(f'{OUT}/*.pictures')):
    src, best = os.path.basename(f)[:-9], {}
    for line in open(f):
        row, ok, png = line.rstrip('\n').split('\t')
        if os.path.exists(png) and (row not in best or (ok == 'FAIL' and best[row][0] == 'PASS')): best[row] = (ok, png)
    for row, (_, png) in best.items():
        im = Image.open(png).convert('RGB'); im = im.resize((round(im.width * .72), round(im.height * .72)), Image.LANCZOS).quantize(64); p = f'{TO}/pictures/{src}-{row}.png'; im.save(p, optimize=True); n += 1; size += os.path.getsize(p)
print(n, 'pictures,', round(size / 1024), 'KB')
