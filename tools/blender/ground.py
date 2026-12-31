"""The trodden ground under a site, and the burn mark left by a hit. Plain pictures, no Blender: python ground.py"""
import os, numpy as np
from PIL import Image; from scipy.ndimage import gaussian_filter, map_coordinates
OUT = os.path.dirname(os.path.abspath(__file__)) + '/../../assets/models/'; rng = np.random.default_rng(4)
def cloud(n, *sizes): return sum(w * (lambda g: (g - g.min()) / (g.max() - g.min()))(gaussian_filter(rng.random((n, n)), s, mode='wrap')) for s, w in sizes) / sum(w for _, w in sizes)
st = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1)); hx = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
def mix(c, h, a): return c * (1 - np.clip(a, 0, 1)[..., None]) + hx(h) * np.clip(a, 0, 1)[..., None]
# 1024 pixels across 132 m. x runs right, z runs down, the sea is to the left.
N = 1024; x, z = np.meshgrid(*[np.linspace(-66, 66, N)] * 2); r = np.hypot(x, z); t = np.arctan2(z, x); big, mid, fine = cloud(N, (60, 1), (25, .6)), cloud(N, (14, 1), (6, .5)), cloud(N, (2.2, 1), (.8, .8))
c = np.ones((N, N, 3)) * hx('#8f8058'); c = mix(c, '#77704a', st(.45, .62, big)); c = mix(c, '#a89a72', st(.52, .72, mid) * .8); c = mix(c, '#6a5f42', st(.5, .3, fine) * .55); c = mix(c, '#7c7a3f', st(.55, .7, mid) * st(38, 58, r) * .9)
# gravel yard in the middle, a worn road round it and one leading away inland
road = np.minimum(np.abs(r - 41 - 2 * np.sin(3 * t + 1)), np.where(x > 38, np.abs(z - 6 * np.sin(x / 14)), 99)); c = mix(c, '#b3a988', st(33, 27, r + (mid - .5) * 14) * .75); c = mix(c, '#b9aa80', st(4.2, 3, road + (mid - .5) * 2) * .8)
for off in (-1.15, 1.15): c = mix(c, '#5d5238', st(.62, .3, np.abs(road - abs(off) - (mid - .5) * .8)) * (.35 + .5 * fine))
for _ in range(26):  # turning wheel marks, oil and puddles
    a, b, R, w = rng.uniform(-40, 40), rng.uniform(-40, 40), rng.uniform(6, 16), rng.uniform(0, 6.28); d = np.hypot(x - a, z - b); arc = st(.9, .4, np.abs((np.arctan2(z - b, x - a) - w + np.pi) % (2 * np.pi) - np.pi)); c = mix(c, '#5d5238', (st(.4, .15, np.abs(d - R)) + st(.4, .15, np.abs(d - R - 2))) * arc * .5)
for _ in range(18): a, b, R = rng.uniform(-34, 34), rng.uniform(-34, 34), rng.uniform(.8, 2.8); c = mix(c, '#3b372c', st(R, R * .3, np.hypot(x - a, (z - b) * rng.uniform(.7, 1.4)) + (fine - .5) * 2) * .6)
c *= (.9 + .22 * fine)[..., None]; alpha = np.maximum(st(62, 47, r + (mid - .5) * 26 + (fine - .5) * 8), st(4.6, 2.8, np.where(x > 38, road, 99) + (fine - .5) * 2) * st(65.5, 62, r))
save = lambda n, c, a: (Image.fromarray((np.clip(np.dstack([c, a]), 0, 1) * 255).astype(np.uint8)).save(OUT + n, quality=80, method=6), print(n, os.path.getsize(OUT + n) // 1024, 'KB'))
save('ground.webp', c, alpha)
n = 512; x, z = np.meshgrid(*[np.linspace(-1, 1, n)] * 2); r = np.hypot(x, z); t = np.arctan2(z, x); m, f = cloud(n, (16, 1), (6, .6)), cloud(n, (2, 1)); ray = np.interp((t + np.pi) / (2 * np.pi) * 64, np.arange(65), (lambda a: np.append(a, a[0]))(rng.random(64)))
save('scorch.webp', np.ones((n, n, 3)) * hx('#17140f') * (1 + .8 * f)[..., None], st(1, .3, r * (1.25 - .5 * ray) + (m - .5) * .5) * .92 * st(1, .9, r))
