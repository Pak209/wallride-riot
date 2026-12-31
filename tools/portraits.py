#!/usr/bin/env python3
"""Cuts the portraits out of the pictures the models were made from.

    python3 tools/portraits.py REFS [OUT]    (OUT: faces)

REFS is the folder with kiri-ref.png, bo-ref.png, juno-ref.png, vale-ref.png
and townsfolk/ (not in git: ~/Projects/wallride-riot-files/refs). Needs Pillow,
numpy and scipy. The figures stand before plain grey: what of it can be reached
from the edge of the picture goes, a hair's breadth of the figure with it, and
the rest is made small, which also smooths the edge.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd

SIZE = 320
# File: picture, how far above the hair the square begins and its side, both in
# parts of the whole picture; how far from grey a point is still ground; and
# whether ground also shows through gaps in the hair.
WHO = {
    "kiri.webp": ("kiri-ref.png", 0.008, 0.215, 13, True),
    "bo.webp": ("bo-ref.png", 0.02, 0.215, 13, False),
    "juno.webp": ("juno-ref.png", 0.016, 0.205, 13, True),
    "vale.webp": ("vale-ref.png", 0.012, 0.205, 7, False),
    "dez.webp": ("townsfolk/mechanic.png", 0.016, 0.205, 13, False),
    "hoshi.webp": ("townsfolk/cook.png", 0.016, 0.195, 13, False),
}


def cut(path, above, side, near, gaps):
    pic = Image.open(path).convert("RGB")
    w = pic.width
    # Head and shoulders are all that is looked at.
    x0, y1 = int(w * 0.3), int(w * 0.32)
    rgb = np.asarray(pic.crop((x0, 0, w - x0, y1))).astype(float)
    grey = np.median(rgb[: w // 90].reshape(-1, 3), 0)
    off = nd.gaussian_filter(np.abs(rgb - grey).max(2), w / 2880)
    marks, n = nd.label(off < near)
    edge = np.unique(np.concatenate([marks[0], marks[:, 0], marks[:, -1]]))
    ground = np.isin(marks, edge[edge > 0])
    if gaps:
        ids = range(1, n + 1)
        big = nd.sum(marks > 0, marks, ids) > (w / 420) ** 2
        plain = nd.mean(off, marks, ids) < 8
        ground |= np.isin(marks, 1 + np.nonzero(big & plain)[0])
    body = nd.binary_opening(~ground, iterations=2)
    parts, n = nd.label(body)
    body = parts == 1 + np.argmax(nd.sum(body, parts, range(1, n + 1)))
    body = nd.binary_erosion(body, iterations=max(2, round(w / 1100)))
    top = np.argmax(body.any(1))
    cols = np.nonzero(body[top : top + int(w * 0.09)].any(0))[0]
    s = int(side * w)
    left, up = int((cols[0] + cols[-1] - s) / 2), int(top - above * w)
    rgba = Image.fromarray(np.dstack([rgb, body * 255]).astype(np.uint8))
    # Shrunk with its alpha multiplied in, so that no grey bleeds in.
    small = rgba.crop((left, up, left + s, up + s)).convert("RGBa")
    return small.resize((SIZE, SIZE), Image.LANCZOS).convert("RGBA")


refs, out = Path(sys.argv[1]), Path(sys.argv[2] if len(sys.argv) > 2 else "faces")
for name, (src, *how) in WHO.items():
    (out / name).parent.mkdir(parents=True, exist_ok=True)
    cut(refs / src, *how).save(out / name, quality=88, method=6)
    print(name, (out / name).stat().st_size)
