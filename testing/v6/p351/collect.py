"""P363: puts the output of a round where the report looks for it: collect.py <folder of the round> <mark> <folder of the probes> <lane folder>. Pictures become small JPGs."""
import re, shutil, sys
from pathlib import Path
from PIL import Image
S, M, PR = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3])
E = Path(sys.argv[4]) / 'evidence'; E.mkdir(parents=True, exist_ok=True)
def small(a, b): Image.open(a).convert('RGB').save(E / f'{b}.jpg', quality=70)
for sub in ('gymnastics', 'drawing', 'phonetics', 'football'):
    for k in ('accept', 'voice', 'walk2', 'walk3'): shutil.copy(S / f'{M}-{sub}/{k}.txt', E / f'{sub}-{k}.txt')
    for n in ('video-check', 'b1-rehans-parent', 'c1-history', 'v1-check', 'v6-class', 'w2-saved', 'w4-home'): small(S / f'{M}-{sub}/shots/{n}.png', f'{sub}-{n}')
shutil.copy(S / f'{M}-kept/kept.txt', E); small(S / f'{M}-kept/shots/k1-saved.png', 'k1-saved')
shutil.copy(S / f'{M}-bar/bar.txt', E); [small(S / f'{M}-bar/shots/{n}.png', n) for n in ('bar-320', 'bar-320-large', 'bar-430-large')]
if (S / f'{M}-hosted').is_dir(): shutil.copy(S / f'{M}-hosted/hosted.txt', E); [small(S / f'{M}-hosted/shots/{n}.png', n) for n in ('h1-request', 'h2-offline', 'h6-recording', 'h7-waits')]
if (S / f'{M}-train').is_dir(): shutil.copy(S / f'{M}-train/train.txt', E); [small(S / f'{M}-train/shots/{n}.png', n) for n in ('t2-saved', 't3-ended')]
shutil.copy(S / f'{M}-race.txt', E / 'race.txt')
for k in ('db', 'back', 'memory', 'sorting', 'safety'): shutil.copy(PR / f'{k}.txt', E)
