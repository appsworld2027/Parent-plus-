#!/usr/bin/env python3
"""Pixel diff of Coach Plus V3 prototype captures vs the current app (Track N, 2 Dec 2026).
Input: docs/product/coach-plus/ui-parity/px/{v3,cur}-<screen>.png (from e2e/ui-parity-pixel.spec.ts, 390x844, scale 1).
Output: px/diff-<screen>.png (V3 | current | diff, masked areas grey), px/results.json, a markdown table on stdout.
A pixel differs when any RGB channel differs by more than THRESH (anti-aliasing and font smoothing stay below it).
Masks: Expo dev bolt (bottom-left, dev only) on both sides; the date line under the greeting (dynamic text).
Run: python3 scripts/ui-pixel-diff.py
"""
import json, os, sys
import numpy as np
from PIL import Image

D = 'docs/product/coach-plus/ui-parity/px'
THRESH = 24
BAND = 84  # ~10 horizontal bands per 844px screen
BOLT = ('Expo dev bolt', (8, 796, 52, 840))
DATE = ('date line', (0, 108, 390, 150))
# name, source screenshot, crop (x0,y0,x1,y1) or None, extra masks
SCREENS = [
    ('today', 'today', None, [BOLT, DATE]),
    ('schedule', 'schedule', None, [BOLT]),
    ('post', 'post', None, [BOLT]),
    ('students', 'students', None, [BOLT]),
    ('student-profile', 'student-s0', None, [BOLT]),
    ('fees', 'fees', None, [BOLT]),
    ('invoice', 'inv-i0', None, [BOLT]),
    ('menu', 'more', None, [BOLT]),
    ('top-bar', 'today', (0, 0, 390, 76), []),
    ('bottom-nav', 'today', (0, 768, 390, 844), [BOLT]),
]

def load(p):
    return Image.open(p).convert('RGB')

def run():
    rows = []
    for name, src, crop, masks in SCREENS:
        a, b = load(f'{D}/v3-{src}.png'), load(f'{D}/cur-{src}.png')
        w, h = min(a.width, b.width), min(a.height, b.height)
        A, B = np.asarray(a.crop((0, 0, w, h))).astype(int), np.asarray(b.crop((0, 0, w, h))).astype(int)
        keep = np.ones((h, w), bool)
        for _, (x0, y0, x1, y1) in masks:
            keep[y0:y1, x0:x1] = False
        if crop:
            c = np.zeros((h, w), bool); x0, y0, x1, y1 = crop; c[y0:y1, x0:x1] = True; keep &= c
        diff = (np.abs(A - B).max(axis=2) > THRESH) & keep
        total = int(keep.sum())
        ratio = diff.sum() / total
        # background-agnostic measure: ignore pixels that are plain page background in BOTH images
        bg = np.array([A[2, 2], B[2, 2]])
        both_bg = (np.abs(A - bg[0]).max(axis=2) <= 6) & (np.abs(B - bg[1]).max(axis=2) <= 6)
        content = keep & ~both_bg
        cratio = (diff & content).sum() / max(1, int(content.sum()))
        bands = []
        for y in range(0, h, BAND):
            k = keep[y:y + BAND]
            if k.sum():
                bands.append((y, min(y + BAND, h), float(diff[y:y + BAND][k].sum() / k.sum())))
        top = sorted(bands, key=lambda t: -t[2])[:3]
        vis = np.zeros((h, w, 3), np.uint8); vis[...] = 255
        vis[diff] = (230, 40, 40)
        pa = np.asarray(a.crop((0, 0, w, h))).copy(); pb = np.asarray(b.crop((0, 0, w, h))).copy()
        for arr in (pa, pb):
            arr[~keep] = 128
        sheet = np.concatenate([pa, pb, vis], axis=1)
        Image.fromarray(sheet).save(f'{D}/diff-{name}.png')
        rows.append({'screen': name, 'ratio': round(float(ratio), 4), 'content_ratio': round(float(cratio), 4),
                     'pixels': total, 'top_bands': [(y0, y1, round(r, 3)) for y0, y1, r in top],
                     'masked': [m[0] for m in masks]})
    json.dump(rows, open(f'{D}/results.json', 'w'), indent=1)
    print('| Screen | Differing pixels (all) | Differing pixels (content only) | Worst bands (y range: ratio) | Masked |')
    print('|---|---|---|---|---|')
    for r in rows:
        tb = '; '.join(f'{a}-{b}: {c:.0%}' for a, b, c in r['top_bands'])
        print(f"| {r['screen']} | {r['ratio']:.1%} | {r['content_ratio']:.1%} | {tb} | {', '.join(r['masked']) or 'none'} |")

if __name__ == '__main__':
    run()
