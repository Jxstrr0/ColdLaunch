"""Bakes the two pictures the sea and the sky are painted with. Both repeat without a seam.

    python tools/fx/sea.py          # needs numpy, scipy and pillow; about half a minute

assets/fx/foam.webp  red: foam as a height map. Keep what is above a level and you get thick froth, then lace, then flecks,
                     and the level is the share of water left bare. green: bubbles, for its light and dark. blue: old foam, in
                     shreds.
assets/fx/sky.webp   red: heaped cloud, again as a level. green: the same without its small detail, for light and shade.
                     blue: thin high cloud, combed by the wind."""
import os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
R, OUT = np.random.default_rng(5), os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/fx/')

def cloud(n, low, fall, high=None, stretch=(1, 1)):
    """Repeating noise with waves from low upwards, each octave fainter by fall."""
    f = np.fft.fftfreq(n, 1 / n); fy, fx = np.meshgrid(f * stretch[1], f * stretch[0], indexing='ij'); k = np.hypot(fx, fy)
    a = np.where(k >= low, np.maximum(k, 1) ** -fall, 0) * np.exp(-(k / (high or n / 3)) ** 2)
    v = np.fft.ifft2(np.fft.fft2(R.standard_normal((n, n))) * a).real; return v / v.std()
def cells(n, count, warp=None):
    """Distance to the nearest and second nearest of some scattered points, in units of their usual spacing."""
    p = R.random((count, 2)); y, x = np.mgrid[0:n, 0:n] / n; q = np.stack([x, y], -1)
    if warp is not None: q = (q + warp) % 1
    d, _ = cKDTree(p, boxsize=1).query(q.reshape(-1, 2) % 1, k=2); return (d * count ** .5).reshape(n, n, 2)
def swirl(n, low, fall, size):
    v = cloud(n, low, fall); gy, gx = np.gradient(v); w = np.stack([gy, -gx], -1); return w / w.std() * size
def level(v):
    """Spread the values evenly from 0 to 1, so a level is also a share of the picture."""
    o = np.empty(v.size); o[np.argsort(v, axis=None)] = np.linspace(0, 1, v.size); return o.reshape(v.shape)
def save(name, *c, q=86): Image.fromarray((np.stack(c, -1).clip(0, 1) * 255).round().astype('u1')).save(OUT + name, 'WEBP', quality=q, method=6); print(name, os.path.getsize(OUT + name) // 1024, 'kB')
def move(v, w): n = len(v); y, x = np.mgrid[0:n, 0:n]; return map_coordinates(v, [y + w[..., 1] * n, x + w[..., 0] * n], order=1, mode='grid-wrap')

n = 512
bend = swirl(n, 2, 3.4, .03) + swirl(n, 8, 3.6, .008)
web = lambda count, thin: np.exp(-np.ptp(cells(n, count, bend), axis=-1) / thin)   # bright where two bubbles' walls meet
patch = cloud(n, 2, 2.4)
lace = web(60, .16) * 1.1 + web(260, .2) * .9 + web(1100, .28) * .55 + web(4200, .4) * .25
foam = level(gaussian_filter(lace + .3 * patch + .1 * cloud(n, 8, 2), .7, mode='wrap'))
bubbles = level(gaussian_filter(.8 * web(2600, .4) + .5 * web(7000, .5) + .3 * cloud(n, 6, 2), .6, mode='wrap'))
n = 1024
heap = lambda count, w: 1 - np.minimum(cells(n, count, w)[..., 0], 1.3) / 1.3
w = swirl(n, 3, 3.2, .014)
billow = heap(26, w) * 1.0 + heap(130, w) * .5 + heap(620, w) * .25 + heap(2900, w) * .12
v = billow / billow.std() * .75 + cloud(n, 2, 1.75) * .8 + cloud(n, 24, 1.5) * .12
comb = move(cloud(n, 2, 1.9, stretch=(1, 4)) + .35 * cloud(n, 8, 1.4, stretch=(1, 9)), swirl(n, 2, 3.6, .045))
save('sky.webp', level(v), level(gaussian_filter(v, 14, mode='wrap')), level(comb), q=82)

# Last, so that the cloud comes out of the same throws of the dice as before.
n = 512
# Old foam: a little everywhere, with no spot standing out, or it would show as one fleck to each repeat.
raw = gaussian_filter(web(150, .2) + web(700, .3) * .8 + web(3000, .4) * .5 + .3 * cloud(n, 10, 1.6), .7, mode='wrap'); blur = lambda v: gaussian_filter(v, 22, mode='wrap'); raw -= blur(raw)
shreds = level(raw / blur(raw ** 2) ** .5 + .25 * cloud(n, 3, 1.5))
save('foam.webp', foam, bubbles, shreds, q=80)
