"""Draws the app icon, an ἴσον with a γοργόν, as a brush would, and writes the Android drawable.

Run by hand after a change: pip install numpy shapely && python3 tools/icon.py
"""
import math
from pathlib import Path

import numpy as np
from shapely.affinity import affine_transform
from shapely.geometry import LineString, MultiPoint
from shapely.ops import unary_union

INK, RED = '#1D1712', '#B3261E'
TARGET = Path(__file__).parent.parent / 'android/app/src/main/res/drawable/icon.xml'
# Android may cut the 108-wide icon to any shape, but always keeps a circle of radius 33 in the middle.
CENTRE, RADIUS = 54, 31.5


def curve(points, steps=40):
    """A smooth line through the points (Catmull-Rom), each with x, y and pressure."""
    p = np.array(points, float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        for t in np.linspace(0, 1, steps, endpoint=False):
            out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out + [p[-2]])


def brush(points, width, flat, angle, dry, dry_from, seed):
    """One stroke of a flat brush held at an angle. Its hairs run dry towards the end."""
    chance = np.random.default_rng(seed)
    path = curve(points)
    n = len(path)
    along = np.array([math.cos(math.radians(angle)), math.sin(math.radians(angle))])
    across = np.array([-along[1], along[0]])
    uneven = np.interp(np.arange(n), np.linspace(0, n, 18), chance.normal(0, .05, 18))
    round_ = np.linspace(0, 2 * math.pi, 22, endpoint=False)
    prints = []
    for (x, y, press), shake in zip(path, uneven):
        r = width * max(press, .05) * (1 + shake) / 2
        prints.append([np.array([x, y]) + along * r * math.cos(k) + across * r * flat * math.sin(k) for k in round_])
    shape = unary_union([MultiPoint(a + b).convex_hull for a, b in zip(prints, prints[1:])])
    for hair in range(dry):
        side = ((hair + .5) / dry * 2 - 1) * .78
        start = int(n * (dry_from + chance.uniform(-.12, .2)))
        end = int(n * chance.uniform(.93, 1.02)) if chance.random() < .3 else n + 3
        gap = []
        for i in range(start, min(end, n)):
            way = path[min(i + 2, n - 1)][:2] - path[max(i - 2, 0)][:2]
            normal = np.array([-way[1], way[0]]) / (np.hypot(*way) + 1e-9)
            half = width * path[i][2] * (abs(normal @ along) + flat * abs(normal @ across)) / 2
            gap.append(path[i][:2] + normal * half * side * (1 + .05 * math.sin(i / 6 + hair)))
        if len(gap) < 8:
            continue
        if end > n:  # out through the tip
            way = gap[-1] - gap[-4]
            gap.append(gap[-1] + way / np.hypot(*way) * 6)
        thick = chance.uniform(.22, .42)
        shape = shape.difference(unary_union([
            LineString(gap[i:i + 3]).buffer(thick * min(1, (i + 2) / (len(gap) * .5))) for i in range(0, len(gap) - 2, 2)]))
    return unary_union([part for part in getattr(shape, 'geoms', [shape]) if part.area > .25])


def outline(shape):
    data = ''
    for part in getattr(shape.simplify(.06), 'geoms', [shape.simplify(.06)]):
        for ring in [part.exterior, *part.interiors]:
            corners = np.array(ring.coords)[:-1]
            middles = (corners + np.roll(corners, -1, 0)) / 2
            data += 'M%.1f,%.1f' % tuple(middles[-1])
            data += ''.join('Q%.1f,%.1f %.1f,%.1f' % (*c, *m) for c, m in zip(corners, middles)) + 'Z'
    return data


ison = brush([(38, 46, .5), (33.4, 46.6, .62), (28.6, 52, .5), (30.6, 60, .66), (40, 64.6, .95), (54, 64.4, 1.22),
              (68, 62.2, 1.2), (79, 62.6, .9), (85, 65, .5)], width=10.2, flat=.6, angle=-48, dry=6, dry_from=.6, seed=11)
gorgon = brush([(52.6, 51, .62), (53, 44, 1), (53.2, 36.2, 1.02), (56.5, 34.6, .8), (64, 34.6, .92), (73.5, 32.4, .35)],
               width=7.2, flat=.55, angle=-42, dry=3, dry_from=.72, seed=5)

ring = np.array(unary_union([ison, gorgon]).convex_hull.exterior.coords)
middle = (ring.min(0) + ring.max(0)) / 2
scale = RADIUS / np.hypot(*(ring - middle).T).max()
place = [scale, 0, 0, scale, *(CENTRE - middle * scale)]
paths = ''.join(f'    <path android:fillColor="{colour}" android:pathData="{outline(affine_transform(shape, place))}" />\n'
                for shape, colour in ((ison, INK), (gorgon, RED)))
TARGET.write_text(f'''<!-- An ίσον with a γοργόν, written with a brush. Made by tools/icon.py. -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp" android:height="108dp"
    android:viewportWidth="108" android:viewportHeight="108">
{paths}</vector>
''')
