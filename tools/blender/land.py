"""The grain of the ground, as one picture that repeats: red is grass, green is rock, blue is sand and gravel. python land.py"""
import os, numpy as np
from PIL import Image; from scipy.ndimage import gaussian_filter, map_coordinates
OUT = os.path.dirname(os.path.abspath(__file__)) + '/../../assets/models/'; N = 512; rng = np.random.default_rng(8)
def flat(a): a = a - a.mean(); return np.clip(a / (3.2 * a.std()), -1, 1) * .5 + .5
def cloud(sx, sy=None): return flat(gaussian_filter(rng.random((N, N)), (sy or sx, sx), mode='wrap'))
def cells(n):
    """Distance to the nearest and second nearest of n scattered points, wrapped round the edges."""
    p = rng.random((n, 2)) * N; y, x = np.mgrid[:N, :N]; best = np.full((N, N), 1e9); two = best.copy(); who = np.zeros((N, N))
    for i, (a, b) in enumerate(p): dx = (x - a + N / 2) % N - N / 2; dy = (y - b + N / 2) % N - N / 2; d = np.hypot(dx, dy); c = d < best; two = np.where(c, best, np.minimum(two, d)); who = np.where(c, i, who); best = np.minimum(best, d)
    return best, two, rng.random(n)[who.astype(int)]
grass = flat(cloud(1.1, 2.6) * .55 + cloud(.8) * .3 + cloud(7) * .5 + cloud(26) * .35)
# rock: tilted beds of stone, split by cracks. y runs up the cliff
b, t, k = cells(150); b2, t2, k2 = cells(24); warp = (cloud(30) - .5) * 70; y, x = np.mgrid[:N, :N]; bed = np.sin((y + warp) / N * 2 * np.pi * 7) * .5 + np.sin((y + warp * 1.5) / N * 2 * np.pi * 19) * .4 + np.sin((y + warp * .7) / N * 2 * np.pi * 43) * .2
crack = np.exp(-(t - b) / 1.8) * .35 * (cloud(12) > .5) + np.exp(-(t2 - b2) / 4) * .6; rock = flat(bed * .55 + (k - .5) * .3 + (k2 - .5) * .35 - crack + (cloud(1.4) - .5) * .7 + (cloud(16, 3) - .5) * 1.1)
b, t, k = cells(420); peb = np.clip(1 - b / 7, 0, 1) * (k > .55); sand = flat(cloud(.8) * .5 + cloud(5) * .3 + cloud(30) * .4 + peb * (k * 1.2 - .35))
im = Image.fromarray((np.dstack([grass, rock, sand]) * 255).astype(np.uint8)); im.save(OUT + 'land.webp', quality=82, method=6); im.save('/tmp/land.png'); print(os.path.getsize(OUT + 'land.webp') // 1024, 'KB')
