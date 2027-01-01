# Works out real rolling smoke, fire and water in 3D, films it, and packs the film into two pictures the game can play back.
#   python3 -m venv /tmp/fx && /tmp/fx/bin/pip install numpy scipy numba pillow
#   /tmp/fx/bin/python tools/fx/bake.py sim burst      one film: burst, blaze, smoke or spray (a few minutes each)
#   /tmp/fx/bin/python tools/fx/bake.py pack           joins the films into assets/fx/a.jpg and b.jpg (pack blaze: only the big explosion's own two)
#
# Every frame is stored six times over: how it looks lit from the right, the left and above (picture a, red green blue),
# from below, how thick it is, and how hot (picture b). The game mixes those by where the sun and the fires are, so one
# film works at dawn, at night, and next to a burning engine.
import sys, os
import numpy as np
import numba as nb
from scipy import fft, ndimage
from PIL import Image

WORK = os.environ.get('FX_WORK', '/tmp/fxwork')
OUT = os.path.join(os.path.dirname(__file__), '../../assets/fx')
os.makedirs(WORK, exist_ok=True)


@nb.njit(parallel=True, fastmath=True, cache=True)
def carry(f, u, v, w, dt, out):
    X, Y, Z = f.shape
    for i in nb.prange(X):
        for j in range(Y):
            for k in range(Z):
                x = min(max(i - dt * u[i, j, k], 0.0), X - 1.001)
                y = min(max(j - dt * v[i, j, k], 0.0), Y - 1.001)
                z = min(max(k - dt * w[i, j, k], 0.0), Z - 1.001)
                a, b, c = int(x), int(y), int(z)
                x -= a; y -= b; z -= c
                out[i, j, k] = (
                    ((f[a, b, c] * (1 - z) + f[a, b, c + 1] * z) * (1 - y) + (f[a, b + 1, c] * (1 - z) + f[a, b + 1, c + 1] * z) * y) * (1 - x)
                    + ((f[a + 1, b, c] * (1 - z) + f[a + 1, b, c + 1] * z) * (1 - y) + (f[a + 1, b + 1, c] * (1 - z) + f[a + 1, b + 1, c + 1] * z) * y) * x)


@nb.njit(parallel=True, fastmath=True, cache=True)
def mend(f, a, b, out):
    X, Y, Z = f.shape
    for i in nb.prange(X):
        for j in range(Y):
            for k in range(Z):
                lo = hi = a[i, j, k]
                for x in range(max(0, i - 1), min(X, i + 2)):
                    for y in range(max(0, j - 1), min(Y, j + 2)):
                        for z in range(max(0, k - 1), min(Z, k + 2)):
                            q = a[x, y, z]
                            lo = min(lo, q); hi = max(hi, q)
                out[i, j, k] = min(hi, max(lo, a[i, j, k] + 0.5 * (f[i, j, k] - b[i, j, k])))


def sharp_carry(f, u, v, w, dt):
    """Moves f along with the air, and puts back the detail that moving it blurs away (MacCormack)."""
    f = f.astype(np.float32)
    a, b, c = np.empty_like(f), np.empty_like(f), np.empty_like(f)
    carry(f, u, v, w, dt, a)
    carry(a, u, v, w, -dt, b)
    mend(f, a, b, c)
    return c


class Air:
    def __init__(s, shape, seed):
        s.n = shape
        s.r = np.random.default_rng(seed)
        s.u, s.v, s.w = (np.zeros(shape, np.float32) for _ in range(3))
        kx, ky, kz = (2 * np.pi * fft.fftfreq(n) for n in shape[:2]), None, None
        kx, ky = [2 * np.pi * np.fft.fftfreq(n).astype(np.float32) for n in shape[:2]]
        kz = 2 * np.pi * np.fft.rfftfreq(shape[2]).astype(np.float32)
        s.kx, s.ky, s.kz = kx[:, None, None], ky[None, :, None], kz[None, None, :]
        s.k2 = s.kx**2 + s.ky**2 + s.kz**2
        s.k2[0, 0, 0] = 1

    def settle(s, swell=None):
        """Makes the air flow round itself instead of piling up. swell: where it is being pushed apart."""
        F = [fft.rfftn(q, workers=4) for q in (s.u, s.v, s.w)]
        d = 1j * (s.kx * F[0] + s.ky * F[1] + s.kz * F[2])
        if swell is not None:
            d -= fft.rfftn(swell, workers=4)
        p = -d / s.k2
        s.u, s.v, s.w = [fft.irfftn(f - 1j * k * p, s.n, workers=4).astype(np.float32) for f, k in zip(F, (s.kx, s.ky, s.kz))]

    def swirl(s, e):
        """Feeds the small curls that the grid would otherwise lose."""
        g = lambda f, a: (np.roll(f, -1, a) - np.roll(f, 1, a)) * 0.5
        wx, wy, wz = g(s.w, 1) - g(s.v, 2), g(s.u, 2) - g(s.w, 0), g(s.v, 0) - g(s.u, 1)
        m = np.sqrt(wx**2 + wy**2 + wz**2)
        nx, ny, nz = g(m, 0), g(m, 1), g(m, 2)
        l = np.sqrt(nx**2 + ny**2 + nz**2) + 1e-4
        nx /= l; ny /= l; nz /= l
        s.u += e * (ny * wz - nz * wy)
        s.v += e * (nz * wx - nx * wz)
        s.w += e * (nx * wy - ny * wx)

    def noise(s, lo, hi, fall=1.7):
        k = np.sqrt(s.k2) * s.n[0] / (2 * np.pi)
        a = np.where((k > lo) & (k < hi), k**-fall, 0)
        f = fft.irfftn(fft.rfftn(s.r.standard_normal(s.n).astype(np.float32), workers=4) * a, s.n, workers=4)
        return (f / f.std()).astype(np.float32)

    def move(s, dt, *fields):
        u, v, w = s.u, s.v, s.w
        s.u, s.v, s.w = (sharp_carry(q, u, v, w, dt) for q in (u, v, w))
        return [np.maximum(0, sharp_carry(q, u, v, w, dt)) for q in fields]


def film(dens, hot, size, glow=1.0, thick=1.0):
    """One frame, looking along z. Returns six pictures: right, left, top, bottom, cover, heat."""
    d = np.maximum(dens, 0) * thick
    light = []
    for ax, back in ((0, True), (0, False), (1, True), (1, False)):
        t = np.cumsum(d[::-1] if (ax == 0 and back) else d[:, ::-1] if (ax == 1 and back) else d, axis=ax)
        t = t[::-1] if (ax == 0 and back) else t[:, ::-1] if (ax == 1 and back) else t
        # Light that has bounced about inside reaches much deeper than straight light does.
        q = 0.72 * np.exp(-t * 0.95) + 0.28 * np.exp(-t * 0.14)
        light.append(ndimage.gaussian_filter(q, 1.0))
    through = np.exp(-(np.cumsum(d, axis=2) - d * 0.5))
    a = through * (1 - np.exp(-d))
    cover = 1 - np.exp(-d.sum(2))
    pics = [(l * a).sum(2) / np.maximum(a.sum(2), 1e-4) for l in light]
    heat = (through * hot * glow).sum(2)
    out = []
    for q in pics + [cover, heat]:
        q = np.flipud(q.T)
        out.append(np.asarray(Image.fromarray(q.astype(np.float32)).resize(size, Image.LANCZOS)))
    return np.stack(out)


def burst(frames=32):
    """A fireball: fuel thrown outwards, burning as it goes, then rolling up into dark smoke."""
    n = (128, 128, 128)
    A = Air(n, 5)
    x, y, z = np.meshgrid(*[np.arange(q, dtype=np.float32) - q / 2 for q in n], indexing='ij')
    y = y + 25
    r = np.sqrt(x**2 + y**2 + z**2)
    lump = A.noise(2, 9, 1.2)
    ball = np.clip((12 + lump * 3.2 - r) / 3, 0, 1).astype(np.float32)
    # Lobes flung out in odd directions, so it isn't a tidy sphere.
    for _ in range(9):
        a, b = A.r.uniform(0, 6.28), A.r.uniform(-0.35, 1)
        c = np.sqrt(1 - b * b)
        q = A.r.uniform(9, 15)
        ball = np.maximum(ball, np.clip((A.r.uniform(3.5, 6.5) - np.sqrt((x - q * c * np.cos(a))**2 + (y - q * b)**2 + (z - q * c * np.sin(a))**2)) / 2, 0, 1))
    patchy = np.clip(1 + 0.6 * A.noise(3, 16, 1.1), 0.25, 2.4)
    fuel, heat, soot = ball * patchy, ball * 1.0, ball * 0.0
    sp = 6.0 * np.exp(-((r / 17)**2)) * (1 + 0.45 * A.noise(3, 14, 1.0))
    A.u, A.v, A.w = [(sp * q / (r + 1)).astype(np.float32) for q in (x, y + 2, z)]
    out = []
    marks = (np.linspace(0, 1, frames)**1.45 * 150).astype(int) + 2
    for t in range(marks[-1] + 1):
        burn = fuel * 0.05
        fuel = fuel - burn
        heat = np.minimum(1.5, heat + burn * 2.2)
        soot = soot + burn * 1.5
        A.v += (0.05 * heat + 0.004 * np.minimum(soot, 1)) * (1 if t > 6 else 0.2)
        A.swirl(0.32 if t < 60 else 0.22)
        A.settle(burn * (2.5 if t < 26 else 0.7))
        drag = 0.982 if t < 40 else 0.99
        A.u *= drag; A.v *= drag; A.w *= drag
        fuel, heat, soot = A.move(1.0, fuel, heat, soot)
        heat *= 0.978 if t < 26 else 0.968
        heat = np.maximum(0, heat - 0.003)
        soot *= 0.9985
        if t in marks:
            T = np.clip(heat, 0, 1.5)
            thin = 1 if t < 90 else 1 - 0.4 * (t - 90) / 62
            out.append(film(soot * 0.34 * thin + fuel * 0.16, T**1.7 * (0.045 + 0.2 * np.minimum(1, soot)), (256, 256), 1.0))
            print('burst', len(out), t, float(heat.max()), float(out[-1][5].max()), flush=True)
    return np.stack(out)


class Yard(Air):
    """Air over flat ground: it can slide along the floor of the box but never go through it."""

    def __init__(s, shape, seed):
        super().__init__(shape, seed)
        X, Y, Z = shape
        s.K = (2 * np.pi * np.fft.fftfreq(X).astype(np.float32)[:, None, None], (np.pi * np.arange(Y, dtype=np.float32) / Y)[None, :, None], 2 * np.pi * np.fft.rfftfreq(Z).astype(np.float32)[None, None, :])
        s.K2 = s.K[0]**2 + s.K[1]**2 + s.K[2]**2
        s.K2[0, 0, 0] = 1

    def noise(s, *a):
        # Always worked out on the small grid, so a quick trial (GRID=96) and the real thing are the same explosion.
        if s.n[0] == 96:
            return super().noise(*a)
        small = Air((96, 96, 96), 0)
        small.r = s.r
        return ndimage.zoom(small.noise(*a), s.n[0] / 96, order=1, grid_mode=True, mode='grid-wrap').astype(np.float32)

    def settle(s, swell=None):
        # Level and sideways speeds are sums of cosines up the box, the climbing speed of sines, which are nothing at the floor.
        flat = lambda q: fft.rfftn(fft.dct(q, axis=1, workers=4), axes=(0, 2), workers=4)
        back = lambda q: fft.irfftn(q, (s.n[0], s.n[2]), axes=(0, 2), workers=4)
        kx, ky, kz = s.K
        U, W = flat(s.u), flat(s.w)
        V = np.roll(fft.rfftn(fft.dst(s.v, axis=1, workers=4), axes=(0, 2), workers=4), 1, axis=1)
        V[:, 0] = 0
        d = 1j * kx * U + ky * V + 1j * kz * W
        if swell is not None:
            d -= flat(swell)
        p = -d / s.K2
        s.u = fft.idct(back(U - 1j * kx * p), axis=1, workers=4).astype(np.float32)
        s.w = fft.idct(back(W - 1j * kz * p), axis=1, workers=4).astype(np.float32)
        s.v = fft.idst(back(np.roll(V + ky * p, -1, axis=1)), axis=1, workers=4).astype(np.float32)


def blaze(frames=36, N=192, seed=5):
    """A whole explosion on the ground in one piece: it bursts out low and wide, throws up arms of burning fuel, and the
    hot middle climbs out of it and rolls over, dragging a stem of smoke behind it."""
    n, g = (N, N, N), N / 192
    A = Yard(n, seed)
    x, y, z = np.meshgrid((np.arange(N, dtype=np.float32) - N / 2) / g, (np.arange(N, dtype=np.float32) + 0.5) / g, (np.arange(N, dtype=np.float32) - N / 2) / g, indexing='ij')
    lump, r = A.noise(3, 14, 1.2), np.sqrt(x**2 + (1.3 * (y - 7))**2 + z**2)
    ball = np.clip((19 + lump * 4.5 - r) / 3, 0, 1).astype(np.float32)
    sp = 9 * np.exp(-((r / 26)**2)) * np.clip(1 + 0.55 * A.noise(2, 9, 1.0), 0.1, 3)
    A.u, A.v, A.w = [(sp * q / (r + 1)).astype(np.float32) for q in (x, 0.95 * (y - 2), z)]
    # Arms: lumps of fuel already on their way out, each with its own speed. Joined to the middle, never apart from it.
    for i in range(17):
        a, b = i * 2.4 + A.r.uniform(-0.4, 0.4), A.r.uniform(0.2, 1.45)
        c, q, w = np.cos(b), A.r.uniform(12, 20), A.r.uniform(4.5, 8)
        k = np.exp(-(((x - q * c * np.cos(a))**2 + (y - 6 - q * np.sin(b))**2 + (z - q * c * np.sin(a))**2) / w**2)).astype(np.float32)
        ball = np.maximum(ball, np.clip(k * 2.2 - 0.6, 0, 1))
        v = A.r.uniform(3, 7 + 7 * np.sin(b)) * k
        A.u += v * c * np.cos(a); A.v += v * np.sin(b); A.w += v * c * np.sin(a)
    patchy = np.clip(1 + 0.6 * A.noise(4, 24, 1.1), 0.25, 2.4)
    fuel, heat, soot = ball * patchy, ball * 1.0, ball * 0.0
    for q in 'uvw':
        setattr(A, q, (getattr(A, q) * g).astype(np.float32))
    out = []
    marks = (np.linspace(0, 1, frames)**1.5 * 190).astype(int) + 1
    for i in range(1, frames):
        marks[i] = max(marks[i], marks[i - 1] + 1)
    for t in range(marks[-1] + 1):
        burn = fuel * 0.045
        fuel = fuel - burn
        heat = np.minimum(1.5, heat + burn * 2.2)
        soot = soot + burn * 1.5
        A.v += g * (0.045 * heat + 0.004 * np.minimum(soot, 1)) * min(1, t / 30)
        A.swirl(0.34 if t < 50 else 0.16)
        A.settle(burn * (5.0 if t < 24 else 1.1))
        drag = 0.97 if t < 30 else 0.99
        A.u *= drag; A.v *= drag; A.w *= drag
        fuel, heat, soot = A.move(1.0, fuel, heat, soot)
        heat *= 0.981 if t < 30 else 0.971
        heat = np.maximum(0, heat - 0.003)
        soot *= 0.9985
        if t in marks:
            T = np.clip(heat, 0, 1.5)
            thin = 1 if t < 110 else 1 - 0.45 * (t - 110) / 80
            out.append(film((soot * 0.3 * thin + fuel * 0.16) / g, T**1.7 * (0.045 + 0.2 * np.minimum(1, soot)) / g, (288, 288), 1.0))
            print('blaze', len(out), t, float(heat.max()), float(out[-1][5].max()), flush=True)
    return np.stack(out)


def smoke(frames=32, seed=11):
    """A soft puff of gas that rolls, spreads and thins out."""
    n = (128, 128, 128)
    A = Air(n, seed)
    x, y, z = np.meshgrid(*[np.arange(q, dtype=np.float32) - q / 2 for q in n], indexing='ij')
    r = np.sqrt(x**2 + y**2 + z**2)
    lump = A.noise(1.5, 8, 1.1)
    d = np.clip((17 + lump * 5 - r) / 5, 0, 1).astype(np.float32)
    A.u, A.v, A.w = [(2.0 * A.noise(2, 9, 1.4) * np.exp(-((r / 34)**2)) + 1.5 * q / (r + 3) * np.exp(-((r / 24)**2))).astype(np.float32) for q in (x, y, z)]
    out = []
    marks = (np.linspace(0, 1, frames)**1.15 * 66).astype(int) + 9
    for t in range(marks[-1] + 1):
        A.swirl(0.3)
        A.settle(d * (0.05 if t < 30 else 0.012))
        A.u *= 0.986; A.v *= 0.986; A.w *= 0.986
        d, = A.move(1.0, d)
        if t in marks:
            out.append(film(d * 0.2 * (1 - 0.3 * t / marks[-1]), d * 0, (128, 128)))
            print('smoke', len(out), t, float(d.sum()), float(out[-1][4].max()), flush=True)
    return np.stack(out)


@nb.njit(fastmath=True, cache=True)
def drop(g, px, py, pz, m):
    X, Y, Z = g.shape
    for i in range(len(px)):
        a, b, c = int(px[i]), int(py[i]), int(pz[i])
        if 0 < a < X - 1 and 0 < b < Y - 1 and 0 < c < Z - 1:
            g[a, b, c] += m[i]


def spray(frames=32, seed=3):
    """A column of water thrown up by something hitting the sea: fingers of heavy drops, and mist hanging behind."""
    n = (128, 128, 128)
    r = np.random.default_rng(seed)
    N = 1500000
    jets = 70
    ja, jt = r.uniform(0, 6.28, jets), np.abs(r.normal(0, 0.2, jets))
    js = r.uniform(0.35, 1.0, jets)**1.2 * np.exp(-(jt / 0.3)**2)
    i = r.integers(0, jets, N)
    late = r.beta(1.0, 2.4, N) * 0.42
    s = js[i] * r.beta(2.2, 1.2, N)
    a, t0 = ja[i] + r.normal(0, 0.12, N), jt[i] + r.normal(0, 0.016, N)
    v = s * np.array(1.0)
    vx, vy, vz = v * np.sin(t0) * np.cos(a), v * np.cos(t0), v * np.sin(t0) * np.sin(a)
    base = r.uniform(0, 1, N)**.5 * 7
    x0, z0 = base * np.cos(a), base * np.sin(a)
    fine = r.random(N)**2  # 0 is a heavy drop, 1 is mist that the air stops
    A = Air(n, seed)
    nu, nw = A.noise(2, 12, 1.2), A.noise(2, 12, 1.2)
    out = []
    for f in range(frames):
        t = np.maximum(0, 0.05 + 1.75 * (f / (frames - 1))**0.9 - late)
        k = 0.35 + 2.4 * fine
        go = (1 - np.exp(-k * t)) / k
        fall = (t - go) / k * 1.5 * (1 - 0.72 * fine)
        px = 64 + x0 + 360 * vx * go * 1.5
        pz = 64 + z0 + 360 * vz * go * 1.5
        py = 3 + 360 * vy * go - 360 * fall
        cx, cy, cz = [np.clip(q, 0, 127).astype(int) for q in (px, py, pz)]
        px = px + nu[cx, cy, cz] * t * 3.5
        pz = pz + nw[cx, cy, cz] * t * 3.5
        g = np.zeros(n, np.float32)
        live = (t > 0) & (py > 1) & (py < 126)
        drop(g, px[live], py[live], pz[live], ((0.5 + fine * 0.5) * np.exp(-t * 0.5))[live].astype(np.float32))
        g = 0.8 * g + 0.3 * ndimage.gaussian_filter(g, 1.6)
        g = ndimage.gaussian_filter(g, 0.55)
        out.append(film(g * 0.22, g * 0, (128, 128)))
        print('spray', f, float(g.max()), float(out[-1][4].mean()), flush=True)
    return np.stack(out)


def sheet(name):
    """A contact sheet to check a film by eye: lit from the upper right, over grey, with the fire on top."""
    F = np.load(f'{WORK}/{name}.npy')
    n, _, h, w = F.shape
    cols = 8
    S = np.zeros((h * ((n + cols - 1) // cols), w * cols, 3))
    for i, (R, L, U, D, a, q) in enumerate(F):
        lit = (0.55 * R + 0.15 * L + 0.6 * U + 0.12 * D)[..., None] * (np.array([0.42, 0.4, 0.38]) if name in ('burst', 'blaze') else 1)
        T = np.clip(q, 0, 3)[..., None]
        fire = np.clip(np.concatenate([T * 2.6, T**1.7 * 1.35, T**2.8 * 0.6], 2), 0, 1.5)
        c = np.array([0.42, 0.5, 0.55]) * (1 - np.clip(a, 0, 1)[..., None]) + lit * np.clip(a, 0, 1)[..., None] + fire
        S[(i // cols) * h:(i // cols + 1) * h, (i % cols) * w:(i % cols + 1) * w] = c
    Image.fromarray((np.clip(S, 0, 1)**0.8 * 255).astype(np.uint8)).save(f'{WORK}/{name}.jpg', quality=88)


def pack():
    """2048 by 1024. Top half: 16 frames of the burst at 256. Then 32 of smoke and 32 of spray, at 128."""
    A, B = np.zeros((1024, 2048, 3)), np.zeros((1024, 2048, 3))
    def put(name, y0, size, pick=range(32)):
        F = np.load(f'{WORK}/{name}.npy')
        cols = 2048 // size
        for i, f in enumerate(pick):
            p, y, x = F[f], y0 + (i // cols) * size, (i % cols) * size
            # Fade the last few pixels, so frames never bleed into each other.
            e = np.minimum(1, np.minimum(np.arange(size), np.arange(size)[::-1]) / (size / 14))
            edge = e[:, None] * e[None, :]
            if name == 'spray':
                edge = np.minimum(1, np.arange(size) / (size / 14))[:, None] * e[None, :]
            A[y:y + size, x:x + size] = np.stack([p[0], p[1], p[2]], -1)
            B[y:y + size, x:x + size] = np.stack([p[3], p[4] * edge, np.sqrt(np.clip(p[5] / 3, 0, 1)) * edge], -1)
    put('burst', 0, 256, [0, 2, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 21, 25, 31])
    put('smoke', 512, 128)
    put('spray', 768, 128)
    os.makedirs(OUT, exist_ok=True)
    for q, name in ((A, 'a'), (B, 'b')):
        Image.fromarray((np.clip(q, 0, 1) * 255).astype(np.uint8)).save(f'{OUT}/{name}.jpg', quality=70, subsampling=0, optimize=True)

    if os.path.exists(f'{WORK}/blaze.npy'):
        pack_blaze()


def pack_blaze():
    """The whole explosion has two pictures of its own, 6 by 6 frames, fetched once you are playing. small: for phones."""
    F = np.load(f'{WORK}/blaze.npy')
    size = F.shape[-1]
    e = np.minimum(1, np.minimum(np.arange(size), np.arange(size)[::-1]) / (size / 12))
    edge = np.minimum(1, np.arange(size) / (size / 12))[:, None] * e[None, :]
    A, B = np.zeros((size * 6, size * 6, 3)), np.zeros((size * 6, size * 6, 3))
    for i, p in enumerate(F[:36]):
        at = np.s_[i // 6 * size:(i // 6 + 1) * size, i % 6 * size:(i % 6 + 1) * size]
        A[at] = np.stack([p[0], p[1], p[2]], -1)
        B[at] = np.stack([p[3], p[4] * edge, np.sqrt(np.clip(p[5] / 3, 0, 1)) * edge], -1)
    for q, name in ((A, 'blast-a'), (B, 'blast-b')):
        im = Image.fromarray((np.clip(q, 0, 1) * 255).astype(np.uint8))
        im.save(f'{OUT}/{name}-big.webp', quality=72, method=6)
        im.resize((size * 3, size * 3), Image.LANCZOS).save(f'{OUT}/{name}.webp', quality=72, method=6)


if __name__ == '__main__':
    what = sys.argv[1:]
    if what == ['pack', 'blaze']:
        pack_blaze()
    elif what[0] == 'pack':
        pack()
    else:
        for q in what[1:]:
            F = {'burst': burst, 'blaze': lambda: blaze(N=int(os.environ.get('GRID', 192)), seed=int(os.environ.get('SEED', 5))), 'smoke': lambda: smoke(seed=23), 'spray': spray}[q]()
            np.save(f'{WORK}/{q}.npy', F.astype(np.float32))
            sheet(q)
