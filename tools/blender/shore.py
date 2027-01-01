"""What stands on the coast: every land target in the campaign, whole and wrecked, plus the guns and clutter around them.
All of it shares one set of pictures. The sea, and the missile, come from -x, so everything faces -x. y = 0 is the ground.
Each piece is built at the origin of its own plot (see `piece`), and the game puts the pieces together in src/world/coast.js."""
import math, random, numpy as np
import shapes as S
from shapes import *
PIVOT, PARENT, EMPTY, plots = {}, {}, {}, 0
burnt = None   # which plots hold wrecks, when they aren't simply the last ones (shore_west.py)
R = random.Random(11); rr = R.uniform

class piece:
    """A thing on its own plot, 90 m from its neighbours so none of them shades another."""
    def __init__(s, name): s.name = name
    def __enter__(s):
        global plots
        i = plots; plots += 1; S.now['at'] = s.at = (-180 + 90 * (i % 5), 0, -180 + 90 * (i // 5)); S.now['part'] = s.name; PIVOT[s.name] = s.at
    def __exit__(s, *a): S.now['at'] = (0, 0, 0); S.now['part'] = 'hull'
class moving:
    """A part of the piece that turns or tips about the point p."""
    def __init__(s, name, p, parent): s.name, s.p, s.parent = name, p, parent
    def __enter__(s): s.was = S.now['part']; S.now['part'] = s.name; PIVOT[s.name] = tuple(a + b for a, b in zip(S.now['at'], s.p)); PARENT[s.name] = s.parent
    def __exit__(s, *a): S.now['part'] = s.was

# ---- small parts used all over
def plan(x0, x1, w, c0=0., c1=0., z=0.): return [(x0 + c0, z - w), (x1 - c1, z - w), (x1, z - w + c1), (x1, z + w - c1), (x1 - c1, z + w), (x0 + c0, z + w), (x0, z + w - c0), (x0, z - w + c0)]
def house(paint, a, y0, b, y1, caps=(False, True)): loft([(x, y0, z) for x, z in a], [(x, y1, z) for x, z in b], paint, caps)
def door(x, y, z, nx, nz, w=1.3, h=2.3, paint='olive'):
    a = math.atan2(-nz, nx); box('black', .12, h + .25, w + .25, x, y + h / 2, z, 0, a); box(paint, .22, h, w, x, y + h / 2, z, 0, a)
def window(x, y, z, nx, nz, w=1.2, h=.8): a = math.atan2(-nz, nx); box('concrete', .3, h + .3, w + .3, x, y, z, 0, a); box('glass', .36, h, w, x, y, z, 0, a)
def lattice(paint, base, top, y0, y1, n, r=.12, cx=0., cz=0.):
    """A square mast of thin steel, base and top are its half widths."""
    q = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; at = lambda k, t: (cx + q[k][0] * (base + (top - base) * t), y0 + (y1 - y0) * t, cz + q[k][1] * (base + (top - base) * t))
    with thin():
        for k in range(4):
            m = (k + 1) % 4; cyl(paint, r, r * .8, at(k, 0), at(k, 1), 4, (False, False))
            for j in range(n): t, u = j / n, (j + 1) / n; cyl(paint, r * .5, r * .5, at(k, t), at(m, u), 3, (False, False)); cyl(paint, r * .5, r * .5, at(m, t), at(k, u), 3, (False, False)); cyl(paint, r * .55, r * .55, at(k, u), at(m, u), 3, (False, False))
def rail(paint, pts, h=1.1):
    for x, y, z in pts: strut(paint, .045, (x, y, z), (x, y + h, z))
    for k in (1, .5): strut(paint, .035, *[(x, y + h * k, z) for x, y, z in pts])
def bags(pts, h=1.1, d=.9):
    """A sandbag wall: overlapping rounded courses."""
    for a, b in zip(pts, pts[1:]):
        L = math.dist(a, b); n = max(1, round(L / 1.5)); ry = -math.atan2(b[1] - a[1], b[0] - a[0])
        for j in range(2):
            for i in range(n): t = (i + .5 + (j % 2) * .25) / n; box('sand', L / n * .98, h / 2 * 1.05, d * (1 - j * .22), a[0] + (b[0] - a[0]) * t, h / 4 + j * h / 2, a[1] + (b[1] - a[1]) * t, rr(-.03, .03), ry + rr(-.05, .05), rr(-.03, .03), .86)
def berm(a0, a1, r, w, h, n=14, cx=0., cz=0., squash=1., paint='earth'):
    """A bank of earth along an arc, from angle a0 to a1."""
    pts, faces = [], []
    for i in range(n + 1):
        t = a0 + (a1 - a0) * i / n; e = min(1, min(i, n - i) / 1.5 + .12)
        for k, y in ((-w, 0), (-w * .28, h), (w * .28, h * .96), (w, 0)):
            q = r + k * (.55 + .45 * e) + rr(-.25, .25); pts.append((cx + math.cos(t) * q, y * e * rr(.92, 1.06) - (0 if y else .3), cz + math.sin(t) * q * squash))
    for i in range(n):
        for j in range(3): faces.append((i * 4 + j, i * 4 + j + 1, i * 4 + j + 5, i * 4 + j + 4))
    up = (a1 > a0); add(pts, [f[::-1] if up else f for f in faces], paint, None); add(pts[:4], [(0, 1, 2, 3) if up else (3, 2, 1, 0)], paint, None); add(pts[-4:], [(3, 2, 1, 0) if up else (0, 1, 2, 3)], paint, None)
def rubble(n, rx, rz, size=(.5, 2.4), paint=('concrete', 'rubble', 'rubble', 'char'), cx=0., cz=0., pile=1.6):
    for _ in range(n):
        a, d = rr(0, 6.283), R.random() ** .7; s = rr(*size); box(R.choice(paint), s * rr(.7, 1.6), s * rr(.35, .9), s * rr(.6, 1.3), cx + math.cos(a) * d * rx, pile * (1 - d) ** 1.3 + s * .1, cz + math.sin(a) * d * rz, rr(-.7, .7), rr(0, 6), rr(-.7, .7), rr(.6, .95))
def heap(paint, rx, rz, h, cx=0., cz=0., n=12):
    """A lumpy mound that everything broken lies on."""
    pts = [(cx + math.cos(t) * rx * k * rr(.85, 1.1), y * rr(.8, 1.15) - (.3 if y == 0 else 0), cz + math.sin(t) * rz * k * rr(.85, 1.1)) for k, y in ((1, 0), (.72, h * .5), (.35, h * .9)) for t in [i * 6.283 / n for i in range(n)]] + [(cx, h, cz)]
    add(pts, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(2) for i in range(n)] + [(2 * n + i, 2 * n + (i + 1) % n, 3 * n) for i in range(n)], paint, None)
    for f in S.F[-(3 * n):]: f.reverse()
def ruin(outline, y0, y1, thick=.7, gap=.12, low=.15, paint='concrete'):
    """Broken walls around an outline: uneven tops, a few stretches gone."""
    for (ax, az), (bx, bz) in zip(outline, outline[1:] + outline[:1]):
        L = math.hypot(bx - ax, bz - az)
        if L < .5: continue
        n = max(1, round(L / 1.9)); nx, nz = -(bz - az) / L * thick / 2, (bx - ax) / L * thick / 2; hs = [y0 + (y1 - y0) * min(1, max(low, rr(-.1, 1.15) * rr(.5, 1))) for _ in range(n + 1)]
        for i in range(n):
            if rr(0, 1) < gap: continue
            p = lambda t, y, s: (ax + (bx - ax) * t + nx * s, y, az + (bz - az) * t + nz * s); t, u = i / n, (i + 1) / n
            loft([p(t, y0, -1), p(u, y0, -1), p(u, y0, 1), p(t, y0, 1)], [p(t, hs[i], -1), p(u, hs[i + 1], -1), p(u, hs[i + 1] - rr(0, .4), 1), p(t, hs[i] - rr(0, .4), 1)], paint, (False, True))
def bars(n, rx, rz, y=1.5, L=(2, 5)):
    """Bent steel sticking out of the wreck."""
    for _ in range(n):
        x, z = rr(-rx, rx), rr(-rz, rz); a, b = rr(0, 6.28), rr(.2, 1.3); l = rr(*L); m = (x + math.cos(a) * l * .5 * math.cos(b), y + l * .5 * math.sin(b), z + math.sin(a) * l * .5 * math.cos(b)); strut('char', .09, (x, y - 1, z), m, (m[0] + rr(-1, 1), m[1] + rr(-.6, 1), m[2] + rr(-1, 1)))
def panel_dish(wide, high, deep, face, back, nz=10, ny=5, at=(0, 0, 0), rx=0, ry=0, rz=0):
    """A big curved radar face, hollow side towards -x, with ribs behind it."""
    P = lambda i, j, d: turn((-deep * (((i / nz - .5) * 2) ** 2 * .8 + ((j / ny - .5) * 2) ** 2 * .45) + d, (j / ny - .5) * high, (i / nz - .5) * wide), at, rx, ry, rz)
    trim = lambda i, j: abs(i / nz - .5) * 2 > .82 and abs(j / ny - .5) * 2 > .55   # corners cut off
    for i in range(nz):
        for j in range(ny):
            if trim(i + .5, j + .5): continue
            a = [P(i + .03, j + .06, 0), P(i + .97, j + .06, 0), P(i + .97, j + .94, 0), P(i + .03, j + .94, 0)]; b = [P(i + .03, j + .06, .16), P(i + .97, j + .06, .16), P(i + .97, j + .94, .16), P(i + .03, j + .94, .16)]; add(a, [(0, 1, 2, 3)], face, None); add(b, [(3, 2, 1, 0)], back, None)
    for i in range(0, nz + 1, 2): lo, hi = (1, ny - 1) if i in (0, nz) else (0, ny); strut(back, .11, *[P(i, lo + (hi - lo) * k / 4, .3) for k in range(5)]); strut(back, .07, P(i, lo, .3), P(nz / 2, ny / 2, 2.2), P(i, hi, .3))
    for j in range(ny + 1): e = 1 if j in (0, ny) else 0; strut(back, .08, *[P(e + (nz - 2 * e) * k / 8, j, .22) for k in range(9)])
FLIP = -1
def round_dish(r, at, ry=0, rz=0, paint='white'):
    """A round dish looking along -x."""
    n, prof = 14, [(.02, .1), (r * .55, r * .14), (r * .9, r * .3), (r, r * .42), (r * 1.03, r * .4), (r * .92, r * .2), (r * .5, -.05), (.1, -.2)]
    pts = [turn((q * math.cos(t), y, q * math.sin(t)), at, 0, ry, math.pi / 2 + rz) for q, y in prof for t in [(i + .5) * 2 * math.pi / n for i in range(n)]]
    add(pts, [(k * n + i, (k + 1) * n + i, (k + 1) * n + (i + 1) % n, k * n + (i + 1) % n)[::FLIP] for k in range(7) for i in range(n)], paint, None)
def roof_bits(x0, x1, z0, z1, y, n=5):
    for _ in range(n): x, z = rr(x0, x1), rr(z0, z1); k = R.choice('vab'); (lathe('tin', [(.45, 0), (.45, .9), (.8, 1.0), (.8, 1.25), (.2, 1.5)], (x, y, z), 9) if k == 'v' else box('tin', rr(1.2, 2), rr(.7, 1.1), rr(1, 1.8), x, y + .45, z, 0, 0, 0, .94) if k == 'a' else box('concrete', 1.3, .5, 1.3, x, y + .25, z))
def cabin_box(x, z, ry=0, L=6, w=2.5, h=2.6, paint='olive', y=.45):
    """A steel equipment cabin on skids."""
    p = lambda a, b, c: turn((a, b, c), (x, y, z), 0, ry); q = lambda W, H, D, a, b, c, col: box(col, W, H, D, *p(a, b, c), 0, ry); q(L, h, w, 0, h / 2, 0, paint); q(L + .15, .12, w + .15, 0, h, 0, paint)
    for s in (-1, 1): q(L * .98, .45, .3, 0, -.22, s * w * .35, 'black'); q(.12, h, .12, -L / 2, h / 2, s * w / 2, paint); q(.12, h, .12, L / 2, h / 2, s * w / 2, paint)
    q(.1, 1.9, .9, -L / 2 - .03, 1.1, 0, 'black'); q(1.2, .8, .1, L * .2, h * .62, w / 2 + .02, 'dark'); q(1.2, .8, .1, L * .2, h * .62, -w / 2 - .02, 'dark'); q(1.0, .5, .9, -L * .2, h + .25, 0, 'tin')
def truck(x, z, ry=0, load=True):
    p = lambda a, b, c: turn((a, b, c), (x, 0, z), 0, ry); q = lambda W, H, D, a, b, c, col, t=1.: box(col, W, H, D, *p(a, b, c), 0, ry, 0, t)
    q(7.2, .35, 1.1, 0, 1.0, 0, 'black'); q(1.5, 1.0, 2.0, -3.0, 1.55, 0, 'olive', .92); q(1.7, 1.75, 2.35, -1.55, 1.95, 0, 'olive', .9); q(.1, .65, 1.9, -2.33, 2.3, 0, 'glass'); q(1.0, .6, 2.3, -1.5, 2.3, 0, 'glass'); q(.2, .4, 2.3, -3.85, 1.0, 0, 'black'); q(4.4, .5, 2.4, 1.6, 1.4, 0, 'olive')
    if load: a = [(-.6, -1.2), (3.8, -1.2), (3.8, 1.2), (-.6, 1.2)]; loft([p(i, 1.6, k) for i, k in a], [p(i, 2.7, k) for i, k in a], 'canvas', (False, False)); loft([p(i, 2.7, k) for i, k in a], [p(i, 3.25, k * .55) for i, k in a], 'canvas', (False, True))
    for a in (-2.7, 1.2, 2.7):
        for s in (-1, 1): cyl('black', .58, .58, p(a, .58, s * .8), p(a, .58, s * 1.2), 9)
def drums(x, z, n=7):
    for i in range(n): a, b = x + (i % 3) * .75 + rr(-.1, .1), z + (i // 3) * .8 + rr(-.1, .1); cyl(R.choice(['olive', 'olive', 'red', 'tin']), .33, .33, (a, 0, b), (a, .95, b), 8, (False, True))
def crates(x, z, n=5):
    for i in range(n): s = rr(.9, 1.5); box('wood', s * 1.3, s * .8, s, x + (i % 3) * 1.7 + rr(-.2, .2), s * .4 + (1.0 if i > 2 else 0), z + rr(-.4, .4), 0, rr(-.3, .3))
def missile(p, a, L=6.6, r=.26):
    """One of their air defence missiles lying along direction a (radians up from -x), starting at p."""
    d = (-math.cos(a), math.sin(a), 0); u = (math.sin(a), math.cos(a), 0); at = lambda t, k=0, s=0: (p[0] + d[0] * t + u[0] * k, p[1] + d[1] * t + u[1] * k, p[2] + s)
    cyl('white', r, r, at(0), at(L * .72), 9); cyl('white', r, r * .5, at(L * .72), at(L * .9), 9, (False, False)); cyl('red', r * .5, .04, at(L * .9), at(L), 9); cyl('dark', r * 1.03, r * 1.03, at(L * .5), at(L * .53), 9, (False, False))
    for k, s in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        for t0, t1, h in ((.0, 1.3, .62), (L * .36, L * .6, .42)):
            q = [at(t0, k * r * .9, s * r * .9), at(t1, k * r * .9, s * r * .9), at(t0 + .25, k * (r + h), s * (r + h)), at(t0, k * (r + h), s * (r + h))]; e = .03; w = [(x + (e * u[0] if s else 0), y + (e * u[1] if s else 0), z + (e if k else 0)) for x, y, z in q]
            loft(q, w, 'olive')

# ---- the targets
def radar_post():
    # two storeys of concrete with the works inside, and the big dish on a steel tower at the front
    house('concrete', plan(5, 24, 9, .4, .4), 0, plan(5, 24, 9, .4, .4), 4.6); house('concrete', plan(4.6, 24.4, 9.4, .4, .4), 4.5, plan(4.6, 24.4, 9.4, .4, .4), 5.2); house('concrete', plan(9, 22, 5.5, .3, .3, 1.5), 5.2, plan(9, 22, 5.5, .3, .3, 1.5), 8.6); house('concrete', plan(8.6, 22.4, 5.9, .3, .3, 1.5), 8.5, plan(8.6, 22.4, 5.9, .3, .3, 1.5), 9.1)
    for z in (-6.5, -3.5, 3.5, 6.5): window(5, 2.6, z, -1, 0, 1.6, .9)
    for z in (-2, 1.5, 5): window(9, 7.1, z, -1, 0, 2, .8)
    for x in (9, 13, 17, 21):
        for s in (-1, 1): window(x, 2.6, s * 9, 0, s, 1.6, .9)
    door(5, 0, 0, -1, 0, 1.8, 2.6); door(15, 0, -9.05, 0, -1, 3.2, 3.2, 'olive'); box('concrete', 2.2, .3, 4, 4.2, 3.2, 0)
    lathe('white', [(2.0, 0), (2.7, .8), (2.95, 2), (2.7, 3.2), (1.9, 4.2), (.9, 4.8), (.1, 5)], (17, 9.1, 3), 16); roof_bits(6, 22, -8, -5.5, 5.2, 4); roof_bits(10, 13.5, -2, 5, 9.1, 3)
    for z in (-7.8, 7.8): strut('tin', .06, (22.5, 5.2, z), (22.8, 16, z))
    rail('yellow', [(x, 5.2, -9.2) for x in (5, 9, 13, 17, 21, 24.2)])
    # tower
    box('concrete', 10, 1.2, 10, 0, .5, 0, taper=.92); lattice('sand', 3.6, 2.2, 1, 14.4, 4, .26); box('sand', 7, .45, 7, 0, 14.6, 0); rail('yellow', [(-3.4, 14.8, -3.4), (0, 14.8, -3.4), (3.4, 14.8, -3.4), (3.4, 14.8, 0), (3.4, 14.8, 3.4), (0, 14.8, 3.4), (-3.4, 14.8, 3.4), (-3.4, 14.8, 0), (-3.4, 14.8, -3.4)])
    cyl('gunmetal', 1.7, 1.5, (0, 14.8, 0), (0, 16.4, 0), 14); box('tin', 1.4, 13, .8, 3.0, 8, 0, 0, 0, .1); [strut('sand', .06, (3.9, 1, k), (2.6, 14.6, k)) for k in (-1.6, -1.0)]
    [box('gunmetal', .06, .06, .6, 3.9 - 1.3 * i / 15, 1 + 13.6 * i / 15, -1.3) for i in range(1, 15)]
    with moving('dish', (0, 16.4, 0), 'radar_post'):
        cyl('gunmetal', 1.6, 1.3, (0, 16.4, 0), (0, 17.6, 0), 14); box('sand', 2.6, 2.6, 3, .6, 18.6, 0, taper=.8); panel_dish(17, 7.6, 2.2, 'white', 'sand', at=(-1.2, 20.6, 0), rz=.08); strut('red', .16, (-1.2, 17.4, 0), (-6.6, 19.2, 0)); strut('red', .09, (-1.4, 18, 2.4), (-6.6, 19.3, 0), (-1.4, 18, -2.4)); box('red', .9, .9, 2.2, -6.8, 19.5, 0, 0, 0, .3); box('black', .1, .7, 1.9, -6.3, 19.65, 0, 0, 0, .3); box('gunmetal', 2.2, 1.6, 2, 2.9, 19.2, 0)
def jammer():
    # curtains of aerials facing the sea, a slab that turns, and cabins full of heat
    for s in (-1, 1):
        z = s * 13; a = lambda y, k: (-6 + y * .2, y, z + k)
        loft([a(3, -7), a(3, 7), a(13.5, 7), a(13.5, -7)], [(x + .4, y - .08, k) for x, y, k in (a(3, -7), a(3, 7), a(13.5, 7), a(13.5, -7))], 'sand')
        for i in range(7):
            for j in range(5): box('white', .5, 1.5, 1.45, -6.15 + (4.05 + j * 2.1) * .2, 4.05 + j * 2.1, z - 6 + i * 2, 0, 0, -.2)
        for k in (-6.5, 0, 6.5): strut('olive', .18, (-5.6, 0, z + k), a(13.4, k)); strut('olive', .16, (4.5, 0, z + k), (a(11, k)[0] + .4, 11, z + k)); box('concrete', 2, .8, 2, 4.5, .3, z + k); box('concrete', 2, .8, 2, -5.6, .3, z + k)
    house('concrete', plan(4, 18, 6, .3, .3), 0, plan(4, 18, 6, .3, .3), 4.4); house('concrete', plan(3.6, 18.4, 6.4, .3, .3), 4.3, plan(3.6, 18.4, 6.4, .3, .3), 4.9); door(4, 0, 0, -1, 0, 1.8, 2.6); [window(4, 2.6, z, -1, 0, 1.4, .7) for z in (-4, 4)]
    for x in (8, 14):
        for z in (-3.4, 3.4): cyl('tin', 1.5, 1.5, (x, 4.9, z), (x, 6.2, z), 14, (False, False)); cyl('black', 1.35, 1.35, (x, 4.9, z), (x, 6.0, z), 12); [box('tin', 2.8, .12, .18, x, 6.1, z, 0, a) for a in (0, .785, 1.57, 2.356)]
    lattice('sand', 2.4, 1.5, 0, 14, 5, .2); box('sand', 4.6, .4, 4.6, 0, 14.1, 0)
    with moving('jam_head', (0, 14.3, 0), 'jammer'):
        cyl('gunmetal', 1, .9, (0, 14.3, 0), (0, 15.6, 0), 12); box('sand', 1.4, 6.2, 9.4, .4, 18.6, 0); box('red', .16, 5.6, .5, -.36, 18.6, 0)
        for i in range(8):
            for j in range(5): box('white', .4, .85, .85, -.45, 16.4 + j * 1.1, (i - 3.5) * 1.13 + (0), 0, 0, 0, .7)
        [box('gunmetal', .5, .5, 8.8, 1.3, y, 0) for y in (16.8, 18.6, 20.4)]
def mast():
    # a tall red and white transmitter mast held up by wires, and its hut
    for i in range(6): lattice('red' if i % 2 == 0 else 'white', .95 - i * .06, .89 - i * .06, 1 + i * 6, 7 + i * 6, 3, .15)
    box('concrete', 4, 1.4, 4, 0, .5, 0, taper=.85); cyl('red', .1, .05, (0, 37, 0), (0, 42, 0), 5)
    for y in (18.8, 30.8, 36.8): box('gunmetal', 1.9, .3, 1.9, 0, y, 0)
    for k in range(3):
        a = k * 2.094 + .5; c, s = math.cos(a), math.sin(a); box('concrete', 2.4, 1.4, 2.4, c * 19, .5, s * 19, 0, -a, 0, .8); [strut('gunmetal', .05, (c * .7, y, s * .7), (c * 19, 1.1, s * 19)) for y in (18.8, 36.8)]
        round_dish(1.3, (math.cos(a) * -1.5 - .4, 27 + k * 2.4, math.sin(a) * 1.5), (k - 1) * .8)
    for y in (24, 33): [strut('white', .07, (0, y, 0), (d[0] * 4.4, y, d[1] * 4.4)) for d in ((0, 1), (0, -1), (-1, 0))]
    house('concrete', plan(6, 15, 4, .2, .2), 0, plan(6, 15, 4, .2, .2), 3.6); house('tin', plan(5.5, 15.5, 4.5, .2, .2), 3.5, plan(5.5, 15.5, 4.5, .2, .2), 4.0); door(6, 0, -1, -1, 0); window(6, 2, 2, -1, 0); box('tin', 1.6, 2, 5, 16, 1, 0); strut('black', .16, (6, 3.2, 0), (1, 3.2, 0), (.9, 6, 0))
def bunker(gun=True):
    # a low concrete fort: sloped walls, a gun looking out to sea, slits either side, earth banked round the back
    A = plan(-15, 15, 17, 6, 5); B = plan(-12.6, 13.5, 14.6, 5.4, 4.6); house('concrete', A, -.2, B, 6.4); C = plan(-14, 14.2, 16, 5.8, 4.8); house('concrete', C, 6.3, C, 7.5, (True, True)); D = plan(-8, 9, 9.6, 3.4, 3.4); house('concrete', plan(-9, 10, 10.6, 3.6, 3.6), 7.5, D, 9.8); house('concrete', plan(-4.4, 5, 5.4, 2, 2), 9.8, plan(-3.8, 4.4, 4.8, 1.9, 1.9), 10.8)
    for z, w in ((-9.2, 5), (9.2, 5)): box('concrete', 1.6, 2.4, w + 1.4, -13.9, 4.2, z, 0, 0, -.34); box('black', 1.9, .95, w, -14.05, 4.25, z, 0, 0, -.34)
    for s in (-1, 1): box('black', 6, .8, .9, -1, 4.6, s * 15.4); box('concrete', 7, .5, 1.6, -1, 5.3, s * 15.6)
    # gun port and gun
    box('concrete', 3, 4.6, 7.4, -13.8, 3.6, 0, 0, 0, -.2); box('black', 3.2, 2.9, 5.4, -14.1, 3.7, 0, 0, 0, -.2)
    box('gunmetal', 2.4, 2.3, 3.2, -14.6, 3.7, 0, taper=.8); cyl('gunmetal', .62, .5, (-15.4, 3.9, 0), (-18.4, 4.35, 0), 11); cyl('gunmetal', .36, .29, (-18.3, 4.33, 0), (-25.6, 5.45, 0), 10); cyl('gunmetal', .46, .46, (-25.2, 5.39, 0), (-26.5, 5.58, 0), 10)
    # roof: steel lookout, vents, hatch, aerials
    lathe('gunmetal', [(1.7, 0), (1.7, .8), (1.35, 1.5), (.7, 1.9), (.1, 2)], (-1.5, 10.7, 0), 14); box('black', .5, .3, 2, -2.95, 11.6, 0); [lathe('tin', [(.6, 0), (.6, 1.3), (1.1, 1.4), (1.1, 1.8), (.3, 2.2)], (x, 7.5, z), 10) for x, z in ((10, -11), (10, 11), (-8, 12.6), (-8, -12.6))]
    box('concrete', 2.6, .8, 2.6, 6.5, 10.1, -5.4); box('olive', 2, .25, 2, 6.5, 10.6, -5.4); strut('red', .15, (7, 9.8, 5), (7, 22, 5)); strut('red', .06, (7, 19, 5), (3, 9.8, 7.5)); strut('red', .06, (7, 19, 5), (9, 9.8, 1)); [strut('red', .05, (7, y, 3.8), (7, y, 6.2)) for y in (18, 20, 21.6)]
    door(15.1, 0, 0, 1, 0, 3.4, 3.4, 'olive'); [box('concrete', 5, 4.4, 1, 17, 2, s * 3.2, taper=.95) for s in (-1, 1)]
    berm(.42, 2.0, 21.5, 5.4, 5, 12); berm(-.42, -2.0, 21.5, 5.4, 5, 12)
def vault():
    # a command post buried under a hill: only the portal, the roof slab and the vents show
    n = 26; ring = lambda k, y, j: [((3 + math.cos(t) * 25 * k * rr(.97, 1.03)) if math.cos(t) > -.62 else max(3 + math.cos(t) * 25 * k, -11.5 + y * .5), y * rr(.95, 1.05) - (.3 if y == 0 else 0), math.sin(t) * 27 * k * rr(.97, 1.03)) for t in [i * 6.283 / n for i in range(n)]]
    L = [ring(1, 0, 0), ring(.86, 4.4, 1), ring(.66, 8.4, 2), ring(.42, 10.6, 3)]; pts = sum(L, []); add(pts, [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(3) for i in range(n)] + [tuple(range(3 * n, 4 * n))[::-1]], 'earth', None)
    box('concrete', 13, 1.6, 15, 5, 11, 0, taper=.95); box('concrete', 9, .5, 11, 5, 12, 0, taper=.96); [lathe('concrete', [(1.3, 0), (1.3, 1.6), (1.9, 1.7), (1.9, 2.3), (.4, 2.7)], (x, y, z), 12) for x, y, z in ((14, 9.4, 9), (14, 9.4, -9), (-1, 9.5, 11.5))]
    # portal
    box('concrete', 5, 8.6, 17, -12, 4.2, 0, 0, 0, -.06); box('concrete', 6, 1.2, 18.4, -12.4, 8.9, 0); box('black', 1, 6, 9.6, -14.5, 3, 0)
    for s in (-1, 1): box('olive', .7, 5.8, 4.6, -14.85, 2.95, s * 2.36); [box('gunmetal', .3, .5, 4.3, -15.3, y, s * 2.36) for y in (1.2, 3, 4.8)]; loft([(-14, 0, s * 8.5), (-24, 0, s * 13), (-24, 0, s * 14.4), (-13, 0, s * 10.4)], [(-14, 8, s * 8.5), (-24, 2.2, s * 13), (-24, 2.2, s * 14.4), (-13, 8, s * 10.4)], 'concrete'); berm(0, 1.0, 11, 4, 4, 5, -20, s * 24, 1); [box('yellow' if i % 2 else 'black', .15, .8, .8, -14.72, 6.6, s * (.45 + i * .85)) for i in range(5)]
    box('concrete', 10, .3, 13, -19, .1, 0); [box('concrete', 1, 1.1, 2.2, -25, .5, z, taper=.7) for z in (-6, -2, 2, 6)]
    lattice('sand', .9, .5, 10, 24, 5, .13, 11, 0); [round_dish(1.6, (10, 18 + i * 3.4, 0), (i - .5) * 1.4) for i in range(2)]; [strut('sand', .06, (11, 19, 0), (11 + a, 9.6, b)) for a, b in ((6, 5), (6, -5), (-5, 5), (-5, -5))]
def battery():
    # the eyes of a missile site: a cabin dug in behind a bank, with twin dishes that follow what they are about to hit
    berm(1.9, 4.38, 15, 5.2, 4.2, 14); box('concrete', 15, .8, 13, 3, .3, 0, taper=.97)
    house('olive', plan(-4, 4, 3, .4, .4), .7, plan(-4, 4, 3, .4, .4), 5.2); box('olive', 8.4, .3, 6.4, 0, 5.3, 0); [box('tin', 1.8, 1.8, .2, x, 3.2, s * 3.02) for x in (-2, 1.6) for s in (-1, 1)]; door(4, .7, 0, 1, 0, 1.4, 2.4, 'black')
    for s in (-1, 1): strut('olive', .2, (-3.5, 5.2, s * 2.8), (0, .4, s * 7)); box('gunmetal', 1.6, .3, 1.6, 0, .8, s * 7)
    cyl('gunmetal', 1.8, 1.6, (0, 5.4, 0), (0, 6.6, 0), 14)
    cabin_box(9, -7, .2, 8, 3, 3.2, 'sand', .9); cabin_box(9.5, 7, -.1, 7, 2.8, 3, 'olive', .9); box('tin', 3.4, 1.9, 2, 14, 1.8, 0); strut('black', .12, (9, 1, -5.4), (4, 1, -2)); strut('black', .12, (9, 1, 5.4), (4, 1, 2)); bags([(-3, -12), (4, -13.4), (12, -12)]); bags([(-3, 12), (4, 13.4), (12, 12)])
    lattice('olive', .7, .4, .8, 15, 5, .11, 15, -5); box('white', .5, 1.6, 4.4, 15, 15.6, -5)
    with moving('tracker', (0, 6.6, 0), 'battery'):
        cyl('gunmetal', 1.5, 1.5, (0, 6.6, 0), (0, 7.2, 0), 14); box('olive', 2.4, 2.8, 2, .5, 8.5, 0, taper=.85)
        for s in (-1, 1): cyl('gunmetal', .4, .4, (0, 9.6, s * .6), (0, 9.6, s * 2.6), 9); round_dish(2.7, (-.7, 9.7, s * 3.3)); cyl('gunmetal', 1.1, .7, (-.5, 9.7, s * 3.3), (1.3, 9.7, s * 3.3), 11); strut('gunmetal', .07, (-1.8, 11.8, s * 3.3), (-3.1, 9.7, s * 3.3), (-1.8, 7.6, s * 3.3)); cyl('red', .28, .2, (-2.8, 9.7, s * 3.3), (-3.5, 9.7, s * 3.3), 8)
        box('white', .8, 1.0, 5.4, 0, 12.6, 0); cyl('gunmetal', .25, .25, (.2, 9.8, 0), (.2, 12.2, 0), 8)
def launcher():
    box('concrete', 9, .5, 9, 0, .1, 0, taper=.94); [box('olive', 9.5, .45, .7, 0, .6, 0, 0, a) for a in (.785, -.785)]; bags([(5.5, -5), (6.5, 0), (5.5, 5)], 1.6); cyl('gunmetal', 1.3, 1.1, (0, .5, 0), (0, 1.5, 0), 12)
    with moving('launcher_turn', (0, 1.5, 0), 'launcher'):
        cyl('olive', 1.3, 1.3, (0, 1.5, 0), (0, 1.9, 0), 12); a = .62; [box('olive', 1.1, 2.0, .4, .7, 2.6, s * .95, taper=.7) for s in (-1, 1)]; at = lambda t, k=0: (2.6 - math.cos(a) * t + math.sin(a) * k, 2.2 + math.sin(a) * t + math.cos(a) * k)
        for z, k in ((-1.35, .55), (0, 1.15), (1.35, .55)): x, y = at(2.6, k - .52); box('olive', 5.6, .3, .34, x, y, z, 0, 0, -a); missile((*at(-.9, k - .1), z), a)
        for t in (1, 4): x, y = at(t, .0); box('olive', .5, .4, 3.4, x, y, 0, 0, 0, -a)
        strut('gunmetal', .13, (-.4, 2, .4), (*at(4, 0), .4)); strut('gunmetal', .13, (-.4, 2, -.4), (*at(4, 0), -.4))
def aagun():
    lathe('concrete', [(6.9, -.2), (6.3, 1.8), (5.4, 1.8), (5.3, .3)], (0, 0, 0), 16)
    for L in (S.F, S.PAINT, S.PART, S.THIN): del L[-2:]   # leave the pit open: no lid, no floor
    for f in S.F[-16:]: f.reverse()   # its inner wall faces inwards
    add([(5.4 * math.cos(t), .3, 5.4 * math.sin(t)) for t in [(i + .5) * 6.2832 / 16 for i in range(16)]], [tuple(range(16))[::-1]], 'concrete', None)
    bags([(5.9 * math.cos(t), 5.9 * math.sin(t)) for t in [2.2 + i * .47 for i in range(5)]], .1); [box('sand', 1.5, .5, .9, 5.85 * math.cos(t), 2.05, 5.85 * math.sin(t), 0, -t + 1.57, 0, .85) for t in [i * .37 for i in range(17)] if not 2.75 < t < 3.55]
    box('olive', 1.4, .8, .9, 3.6, .7, 2.4); box('olive', 1.4, .8, .9, 3.8, .7, -2.2); cyl('gunmetal', 1.6, 1.4, (0, .3, 0), (0, 1.4, 0), 14)
    with moving('aagun_turn', (0, 1.4, 0), 'aagun'):
        cyl('olive', 1.9, 1.9, (0, 1.4, 0), (0, 1.75, 0), 14); [box('olive', 2, 2.1, .3, .4, 2.7, s * 1.0, taper=.6) for s in (-1, 1)]; [box('olive', .16, 2.3, 1.5, -1.5, 3.1, s * 1.55, 0, 0, .25) for s in (-1, 1)]; box('olive', .16, 1.0, 1.8, -1.35, 2.3, 0, 0, 0, .25); box('black', .7, .5, .7, 1.5, 2.2, 1.3); box('black', .7, .5, .7, 1.5, 2.2, -1.3)
        with moving('aagun_tip', (.2, 3.5, 0), 'aagun_turn'):
            box('gunmetal', 3, .7, 1.5, .5, 3.5, 0); [(cyl('gunmetal', .2, .17, (-.8, 3.6, z), (-3.4, 3.6, z), 9), cyl('gunmetal', .12, .1, (-3.3, 3.6, z), (-7.4, 3.6, z), 8), cyl('gunmetal', .2, .26, (-7.2, 3.6, z), (-8, 3.6, z), 9), box('olive', 1, 1, .45, .6, 4.1, z)) for z in (-.45, .45)]
def coastgun():
    # a gun battery: two turrets on a concrete deck, and the tower that finds the range for them
    house('concrete', plan(-13, 11, 20, 5, 3), -.2, plan(-11.4, 10, 18.4, 4.6, 2.8), 3.4)
    for s in (-1, 1):
        z = s * 10.4; cyl('concrete', 6, 5.7, (-3, 3.4, z), (-3, 4.5, z), 18); cyl('gunmetal', 4.3, 4.2, (-3, 4.5, z), (-3, 5.0, z), 18)
        q = lambda y, x0, x1, w, c: [(-3 + a, y, z + b) for a, b in plan(x0, x1, w, c, 1)]; loft(q(5, -4.3, 4.2, 3.3, 1.6), q(7, -3.8, 4.0, 3.1, 1.5), 'olive', (False, False)); loft(q(7, -3.8, 4.0, 3.1, 1.5), q(8.6, -1.4, 3.2, 2.2, 1.0), 'olive', (False, True)); box('gunmetal', .8, .5, 5.4, 0, 8.2, z); lathe('olive', [(.7, 0), (.7, .5), (.3, .8)], (-2, 8.5, z + 1), 9)
        for k in (-1.1, 1.1): box('black', 1, 1.5, .9, -6.7, 6.5, z + k, 0, 0, -.3); cyl('gunmetal', .42, .34, (-6.8, 6.6, z + k), (-9.6, 7.2, z + k), 10); cyl('gunmetal', .25, .2, (-9.5, 7.18, z + k), (-15.6, 8.5, z + k), 9); cyl('gunmetal', .33, .33, (-15.3, 8.43, z + k), (-16.3, 8.65, z + k), 9)
    house('concrete', plan(2, 9, 3.4, .8, .8), 3.4, plan(2.6, 8.6, 3, .7, .7), 13.4); house('concrete', plan(.6, 9.2, 4.2, 1.6, .8), 13.4, plan(.6, 9.2, 4.2, 1.6, .8), 14.4); house('black', plan(1.2, 8.8, 3.8, 1.5, .8), 14.4, plan(1.2, 8.8, 3.8, 1.5, .8), 15.3); house('concrete', plan(.2, 9.6, 4.6, 1.7, .8), 15.3, plan(.2, 9.6, 4.6, 1.7, .8), 16.3); [box('concrete', .5, 1, .5, 1.3, 14.85, z) for z in (-2.2, 0, 2.2)]
    cyl('olive', .8, .8, (4.5, 16.3, 0), (4.5, 17.4, 0), 12); cyl('olive', .55, .55, (4.5, 17.8, -3.6), (4.5, 17.8, 3.6), 11); [box('olive', 1.3, 1.3, .9, 4.4, 17.8, s * 3.5) for s in (-1, 1)]; strut('red', .1, (7.6, 16.3, 2.6), (7.6, 25, 2.6))
    [window(2.3, y, z, -1, 0, .5, 1.1) for y, z in ((7, 0), (10.5, 0))]; door(9, 3.4, 0, 1, 0); bags([(-13.6, -5), (-14.6, 0), (-13.6, 5)], 1.6); crates(6, -14.5, 5); crates(6, 13, 4)
    for s in (-1, 1): berm(s * .35, s * 1.25, 21, 4, 3.4, 8, 0, 0, 1.05)
def cabin():
    # the recording cabin: boards, a tin roof, and far more aerial than any fisherman needs
    house('wood', plan(-6, 7, 4), .5, plan(-6, 7, 4), 4.0); box('concrete', 13.6, .8, 8.6, .5, .2, 0); [add([(x, 4, -4), (x, 4, 4), (x, 6.8, 0)], [(0, 1, 2) if s < 0 else (2, 1, 0)], 'wood', None) for x, s in ((-6, -1), (7, 1))]
    for s in (-1, 1): loft([(-7, 3.5, s * 4.9), (8, 3.5, s * 4.9), (8, 6.95, 0), (-7, 6.95, 0)], [(-7, 3.7, s * 4.9), (8, 3.7, s * 4.9), (8, 7.2, 0), (-7, 7.2, 0)], 'tin')
    door(-6, .5, 1.5, -1, 0, 1.2, 2.2, 'wood'); window(-6, 2.6, -1.8, -1, 0, 1.6, 1.1); [window(x, 2.5, s * 4, 0, s, 1.3, 1.0) for x in (-3, 1.5) for s in (-1, 1)]; cyl('tin', .3, .3, (4.5, 5, 2), (4.5, 8.8, 2), 8); lathe('tin', [(.5, 0), (.5, .15), (.1, .5)], (4.5, 8.8, 2), 8)
    house('wood', plan(-9, -6, 3.2), .4, plan(-9, -6, 3.2), .7); [strut('wood', .12, (-8.7, .5, z), (-8.7, 3.6, z)) for z in (-3, 0, 3)]; box('tin', 3.6, .15, 7, -7.6, 3.75, 0, 0, 0, .1)
    for z in (-13, 13): lattice('wood', .5, .35, 0, 16, 5, .12, 3, z); [strut('gunmetal', .05, (3, 15.6, z), (3 + a, 0, z + math.copysign(b, z))) for a, b in ((-6, 3), (6, 3))]
    for x in (2.4, 3, 3.6): strut('gunmetal', .05, (x, 15.6, -13), (x, 14.6, 0), (x, 15.6, 13))
    [box('white', .3, .7, .3, 3, 15.2, z) for z in (-12, 12, 0)]; strut('gunmetal', .06, (3, 14.6, 0), (3, 7.2, 0)); cyl('gunmetal', .16, .14, (0, 7, -1), (0, 10, -1), 7); round_dish(1.8, (-.3, 10.2, -1), .25, -.3); cabin_box(12, -5, 1.57, 4, 2, 2, 'tin'); drums(10, 3, 5); crates(-3, 6.5, 4)
def shed():
    # a long tin shed full of filing cabinets
    n = 9; box('concrete', 15, .5, 46, 0, .1, 0); house('tin', plan(-6.5, 6.5, 22), .3, plan(-6.5, 6.5, 22), 5.2)
    for s in (-1, 1): add([(-6.5, 5.2, s * 22), (6.5, 5.2, s * 22), (0, 8.4, s * 22)], [(0, 1, 2) if s > 0 else (2, 1, 0)], 'tin', None); loft([(s * 7.2, 4.9, -22.8), (s * 7.2, 4.9, 22.8), (0, 8.5, 22.8), (0, 8.5, -22.8)], [(s * 7.2, 5.15, -22.8), (s * 7.2, 5.15, 22.8), (0, 8.75, 22.8), (0, 8.75, -22.8)], 'red')
    for i in range(n): z = -20 + i * 5; [box('concrete', .5, 5, .6, s * 6.65, 2.6, z) for s in (-1, 1)]; (window(-6.6, 3.4, z + 2.5, -1, 0, 2.6, 1.1) if i < n - 1 and i != 4 else None); (window(6.6, 3.4, z + 2.5, 1, 0, 2.6, 1.1) if i < n - 1 else None)
    box('black', .3, 4, 4.6, -6.7, 2.3, 2.5); box('olive', .3, 4, 2.4, -6.95, 2.3, .4); box('olive', .3, 4, 2.4, -6.95, 2.3, 6.3); box('gunmetal', .3, .3, 9.6, -7, 4.4, 3); door(-6.5, .3, -14.9 + 2.4, -1, 0, 1.2, 2.2)
    [lathe('tin', [(.5, 0), (.5, .8), (.95, .9), (.95, 1.3), (.2, 1.7)], (0, 8.5, z), 9) for z in (-15, -5, 5, 15)]; crates(-10, -8, 5); crates(-10.5, 11, 4); drums(9, -16, 7); truck(-13, 3.5, 1.57)
def decoy():
    # a fake: poles, boards and canvas in the shape of a battery, with stoves lit to look warm
    lattice('wood', 2.6, 2.0, 0, 11, 3, .22); cyl('wood', 5.4, 5.4, (-1.6, 14, 0), (-1.3, 14, 0), 14); [box('wood', .25, 10.4, .3, -1.0, 14, z) for z in (-2.6, 0, 2.6)]; strut('wood', .16, (-1, 17.5, 0), (3, 10.5, 0)); strut('wood', .16, (-1, 10.6, 2.2), (1.8, 10.6, 1.8))
    house('canvas', plan(5, 14, 4), 0, plan(5, 14, 4), 3); house('canvas', plan(5, 14, 4), 3, plan(5.4, 13.6, .5), 5.2); [strut('wood', .12, (x, 0, s * 4.4), (x, 3.1, s * 4)) for x in (5, 9.5, 14) for s in (-1, 1)]
    for z in (-14, 14):
        [strut('wood', .2, (-6, 0, z + s * 1.6), (-9, 3.4, z + s * 1.6), (-12, 0, z + s * 1.6)) for s in (-1, 1)]; [cyl('wood', .4, .4, (-5, 1, z + k), (-11.6, 5.6, z + k), 7) for k in (-1.4, 0, 1.4)]
    for x, z in ((-3, 6), (7, -7), (-6, -6)): cyl('char', .55, .55, (x, 0, z), (x, 1.2, z), 9); cyl('red', .42, .42, (x, 1.1, z), (x, 1.26, z), 8)
    crates(8, 7.5, 5); bags([(-13, -5), (-14, 0), (-13, 5)], 1.0)

# ---- the same places after a hit
def radar_wreck():
    heap('rubble', 13, 12, 1.6, 9, 0); ruin(plan(5, 24, 9, .4, .4), 0, 5.4, .7, .15); ruin(plan(10, 21, 5, .3, .3, 1.5), 1, 8, .6, .35); rubble(46, 13, 11, cx=13); bars(12, 9, 8); box('concrete', 9, .6, 8, 17, 3.2, -3, .25, .2, .4); box('concrete', 7, .6, 6, 9, 2.6, 5, -.4, .5, -.3)
    box('concrete', 10, 1.2, 10, 0, .5, 0, taper=.92); lattice('char', 3.6, 3.1, 1, 5.4, 2, .26)
    # the tower has folded over towards the sea, and the dish lies face down in front of it
    k = len(S.V); lattice('char', 2.9, 2.2, 0, 10, 3, .24)
    for i in range(k, len(S.V)): v = [a - b for a, b in zip(S.V[i], S.now['at'])]; S.V[i] = tuple(a + b for a, b in zip(turn(v, (-2.4, 4.6, .8), .1, .1, 1.95), S.now['at']))
    panel_dish(17, 7.6, 2.2, 'char', 'char', at=(-14.5, 3.0, 2), rx=.25, ry=.35, rz=1.05); strut('char', .16, (-12, 2, 0), (-17, 5.4, 3)); box('char', 2.6, 2.6, 3, -11, 1.4, 1, .4, .5, .8); rubble(14, 8, 7, (.4, 1.3), cx=-10)
def jammer_wreck():
    heap('rubble', 11, 9, 1.6, 9, 0); ruin(plan(4, 18, 6, .3, .3), 0, 5, .7, .2); rubble(34, 11, 9, cx=10); bars(12, 9, 6)
    for s, a, y in ((-1, .9, 2.5), (1, -1.25, 1.6)): box('char', .4, 10.5, 13.5, -3 if s < 0 else -9, 3.2 if s < 0 else 1.5, s * 14, s * .2, .12 * s, a); [strut('char', .18, (-5.6, 0, s * 13 + k), (-5 + rr(-1, 1), rr(3, 7), s * 13 + k + rr(-1, 1))) for k in (-6.5, 0, 6.5)]; rubble(12, 7, 8, (.4, 1.2), ('char', 'rubble', 'white'), -6, s * 13)
    lattice('char', 2.4, 1.9, 0, 6.5, 2, .2); strut('char', .2, (1.9, 6.4, 1.9), (4, 9, 2.6)); strut('char', .2, (-1.9, 6.4, -1.9), (-4, 7.8, -3)); box('char', 1.4, 6.2, 9.4, -6.5, 2, 0, .5, .4, 1.1)
def mast_wreck():
    box('concrete', 4, 1.4, 4, 0, .5, 0, taper=.85); lattice('char', .95, .9, 1, 7, 3, .15)
    # the rest of the mast lies across the ground, bent where it landed
    for y0, L, at, a in ((0, 16, (.5, 7, .4), (0, .5, 2.0)), (0, 12, (-14, 1.0, 8), (.1, .75, 1.6))):
        k = len(S.V); lattice('char' if L > 12 else 'red', .85, .7, 0, L, 7, .15)
        for i in range(k, len(S.V)): v = [p - q for p, q in zip(S.V[i], S.now['at'])]; S.V[i] = tuple(p + q for p, q in zip(turn(v, at, *a), S.now['at']))
    for k in range(3): a = k * 2.094 + .5; box('concrete', 2.4, 1.4, 2.4, math.cos(a) * 19, .5, math.sin(a) * 19, 0, -a, 0, .8)
    heap('rubble', 6, 5, 1, 10.5, 0); ruin(plan(6, 15, 4, .2, .2), 0, 3.6, .5, .2); rubble(22, 7, 6, (.4, 1.4), cx=10); bars(8, 5, 4)
    round_dish(1.3, (-9, 1.2, 3), 1, 1.2, 'char'); rubble(8, 5, 5, (.3, .9), ('char',), -8, 4)
def bunker_wreck():
    # roof caved in: the outer walls stand, with a hole full of slabs where the middle was
    A = plan(-15, 15, 17, 6, 5); B = plan(-13.4, 13.9, 15.4, 5.6, 4.7); n = 0
    house('concrete', A, -.2, B, 4.0, (False, False)); loft([(x, .3, z) for x, z in plan(-13, 13.3, 14.9, 5.4, 4.5)], [(x, 4.1, z) for x, z in plan(-12, 12.6, 14, 5.2, 4.3)], 'char', (False, False), -1); ruin(plan(-12.6, 13.2, 14.6, 5.4, 4.5), 3.6, 8.2, 1.9, .12, .1); heap('rubble', 14.6, 15.6, 2.6); rubble(60, 12, 13, (.8, 3.2), pile=2.4)
    for x, z, a, b, c in ((-5, -6, .5, .3, -.35), (4, 6, -.45, .9, .4), (5, -7, .35, 1.4, .5), (-6, 5, -.2, 2.1, .6), (1, 0, .3, .5, -.5)): box('concrete', rr(7, 10), 1.3, rr(6, 9), x, 4, z, a, b, c)
    bars(26, 10, 11, 3.4, (2.5, 6)); box('concrete', 3, 4.6, 7.4, -13.6, 2.9, 0, .1, 0, .15); cyl('char', .55, .5, (-13, 3, .4), (-16.4, 2.6, .8), 11); cyl('char', .36, .3, (-16.3, 2.6, .8), (-23, .7, 2.1), 10); lathe('char', [(1.7, 0), (1.7, .8), (1.35, 1.5), (.7, 1.9), (.1, 2)], (3, 5.2, 4), 12, .9, 0, .5)
    berm(.42, 2.0, 21.5, 5.4, 4.6, 12); berm(-.42, -2.0, 21.5, 5.4, 4.6, 12)
def vault_wreck():
    n = 26; ring = lambda k, y, j=0: [((3 + math.cos(t) * 25 * k * rr(.95, 1.05)) if math.cos(t) > -.62 else max(3 + math.cos(t) * 25 * k, -11.5 + max(y, 0) * .5), y * rr(.85, 1.12) - (.3 if y == 0 else 0), math.sin(t) * 27 * k * rr(.95, 1.05)) for t in [i * 6.283 / n for i in range(n)]]
    L = [ring(1, 0), ring(.86, 4.2), ring(.66, 8.2), ring(.52, 8.8), ring(.36, 4.2), ring(.2, 2.4)]; pts = sum(L, []); add(pts, [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(5) for i in range(n)] + [tuple(range(5 * n, 6 * n))[::-1]], 'earth', None)
    rubble(44, 11, 11, (.8, 3.4), cx=3, pile=1.5); [box('concrete', rr(5, 8), 1.4, rr(5, 7), 3 + x, 5.4, z, a, b, c) for x, z, a, b, c in ((-6, 3, .3, .2, .7), (5, -5, -.6, .5, -.3), (4, 7, .8, 1, .2), (-3, -7, -.8, .2, .3))]; bars(22, 9, 9, 5, (2.5, 6))
    box('concrete', 5, 6, 6, -12, 2.8, -6.4, 0, 0, -.06); box('concrete', 5, 7.4, 5, -12, 3.5, 6.6, .08, 0, -.02); box('concrete', 6, 1.4, 17, -13.4, 6.2, .6, .22, .06, .3); box('black', 1, 5, 7, -12.6, 2.4, 0); box('char', .7, 5.8, 4.6, -18, .9, -3, .2, .4, 1.4); box('char', .7, 5.8, 4.6, -15.6, 2.4, 3, .1, .2, .45)
    for s in (-1, 1): loft([(-14, 0, s * 8.5), (-24, 0, s * 13), (-24, 0, s * 14.4), (-13, 0, s * 10.4)], [(-14, 6.4, s * 8.5), (-24, 2.2, s * 13), (-24, 2.2, s * 14.4), (-13, 7, s * 10.4)], 'concrete'); berm(0, 1.0, 11, 4, 4, 5, -20, s * 24, 1)
    box('concrete', 10, .3, 13, -19, .1, 0); rubble(16, 7, 6, (.5, 1.8), cx=-18, pile=.6)
def battery_wreck():
    berm(1.9, 4.38, 15, 5.2, 4.0, 14); box('concrete', 15, .8, 13, 3, .3, 0, taper=.97); heap('char', 7, 6, 1.2, 2, 0); ruin(plan(-4, 4, 3), .7, 4.6, .25, .2, .1, 'char'); rubble(30, 9, 8, (.4, 1.6), ('char', 'rubble', 'olive', 'char'), 3); bars(14, 6, 5)
    box('char', 2.4, 2.8, 2, -3.5, 2.2, -2, .5, .4, .8); round_dish(2.7, (-6.2, 1.9, -4.5), .6, .9, 'char'); round_dish(2.7, (-1, 5.2, 3), -.7, -.7, 'char'); cabin_box(9, -7, .5, 8, 3, 2.4, 'char', .6); ruin(plan(6, 13, 1.5, 0, 0, 7), .7, 3.2, .2, .15, .1, 'char'); bags([(-3, -12), (4, -13.4), (12, -12)]); bags([(-3, 12), (4, 13.4)]); strut('char', .14, (15, .8, -5), (13.6, 6, -4), (8, 7.4, 1))
def coastgun_wreck():
    house('concrete', plan(-13, 11, 20, 5, 3), -.2, plan(-11.4, 10, 18.4, 4.6, 2.8), 3.2); [cyl('concrete', 6, 5.7, (-3, 3.2, z), (-3, 4.2, z), 18) for z in (-10.4, 10.4)]
    q = lambda y, x0, x1, w, c, z: [turn((a, y, b), (-3, 4.2, z), .16, .5, .22) for a, b in plan(x0, x1, w, c, 1)]; loft(q(.2, -4.3, 4.2, 3.3, 1.6, -10.4), q(2, -3.8, 4, 3.1, 1.5, -10.4), 'char', (False, False)); loft(q(2, -3.8, 4, 3.1, 1.5, -10.4), q(3.4, -1.4, 3.2, 2.2, 1, -10.4), 'char')
    [cyl('char', .4, .2, (-6.6, 5.4, -10.4 + k), (-15, 2.2 + k * .3, -7.4 + k * 1.3), 9) for k in (-1, 1)]; ruin(plan(-7, 1, 3.2, 1.4, 1, 10.4), 4.2, 7.4, .35, .3, .1, 'char'); heap('char', 5, 5, 1.8 + 3, -3, 10.4); [cyl('char', .4, .2, (-5, 5.4, 10 + k), (-13.6, 3.2 - k * .6, 14 + k * 2), 9) for k in (-1, 1)]
    ruin(plan(2, 9, 3.4, .8, .8), 3.2, 10.6, .8, .1, .25); heap('rubble', 7, 8, 4.4, 5, 0); rubble(44, 9, 13, (.6, 2.4), pile=3.6, cx=4); bars(18, 7, 9, 4.6, (2.5, 6)); house('concrete', [turn((a, 0, b), (15, 1.2, -4), 0, .6)[::2] for a, b in plan(-4, 4, 4, 1.5, .8)], 0, [turn((a, 0, b), (15, 1.2, -4), 0, .6)[::2] for a, b in plan(-4, 4, 4, 1.5, .8)], 2.4)
    for s in (-1, 1): berm(s * .35, s * 1.25, 21, 4, 3.2, 8, 0, 0, 1.05)
def cabin_wreck():
    box('concrete', 13.6, .8, 8.6, .5, .2, 0); heap('char', 6.5, 4.4, 1.1, .5, 0); ruin(plan(-6, 7, 4), .5, 3.4, .22, .3, .08, 'char'); rubble(26, 7, 5, (.4, 1.5), ('char', 'char', 'wood', 'tin'), .5); [strut('char', .16, (x, .6, s * 3.8), (x + rr(-.6, .6), rr(2.5, 5), s * rr(1.5, 3))) for x in (-5.5, -2, 2, 6) for s in (-1, 1)]; box('tin', 6, .16, 4.4, 3, 1.9, 2.4, .5, .3, .2); box('tin', 5, .16, 4, -3.5, 1.7, -2.6, -.6, -.2, -.1)
    cyl('tin', .3, .3, (4.5, .6, 2), (4.7, 7.6, 2.2), 8); lattice('wood', .5, .35, 0, 16, 5, .12, 3, -13); lattice('char', .5, .45, 0, 4, 2, .12, 3, 13); strut('gunmetal', .05, (3, 15.6, -13), (3, 5, -7), (3, .6, 0), (4, .3, 9)); round_dish(1.8, (-6, 1.0, -6), .7, .8, 'char'); cabin_box(12, -5, 1.57, 4, 2, 2, 'char')
def shed_wreck():
    box('concrete', 15, .5, 46, 0, .1, 0); heap('char', 6, 21, 1.3); ruin(plan(-6.5, 6.5, 22), .3, 5.4, .3, .22, .08, 'tin')
    for i in range(9):  # bare roof frames, some down
        z = -20 + i * 5
        if i in (3, 4): strut('char', .2, (-6.5, .4, z), (-2, 2.2, z + 1.5), (4, 1.2, z + 2)); continue
        for s in (-1, 1): box('char', .5, 5, .5, s * 6.6, 2.7, z)
        strut('char', .2, (-6.5, 5.2, z), (rr(-.5, .5), 8.2 - (1.5 if i in (2, 5) else 0), z), (6.5, 5.2, z))
    for z, a in ((-14, .5), (9, -.6), (17, .45)): box('red', 6.6, .18, 7, 2.6 * (1 if a > 0 else -1), 3.6, z, .1, .1, a)
    rubble(50, 6, 21, (.4, 1.5), ('char', 'char', 'tin', 'rubble')); [box('sand', .6, 1.4, .5, rr(-5, 5), 1.6, rr(-19, 19), rr(-1, 1), rr(0, 3), rr(-1, 1)) for _ in range(14)]
    for _ in range(26): x, z = rr(-14, 12), rr(-24, 24); add([(x, .4, z), (x + .7, .42, z + .1), (x + .6, .5, z + .7), (x - .1, .45, z + .6)], [(3, 2, 1, 0)], 'white', None)   # paper, everywhere
def decoy_wreck():
    heap('char', 5, 5, .7); [strut('char', .22, (x, 0, z), (x + rr(-1, 1), rr(1.5, 5), z + rr(-1, 1))) for x in (-2.6, 2.6) for z in (-2.6, 2.6)]; cyl('char', 5.2, 5.2, (-7, .7, 1), (-7.2, 1.0, 1.05), 14); rubble(24, 9, 9, (.4, 1.6), ('wood', 'char', 'canvas'), 1); [strut('wood', .14, (rr(-6, 12), .3, rr(-8, 8)), (rr(-6, 12), rr(.3, 2), rr(-8, 8))) for _ in range(16)]; box('canvas', 7, .2, 6, 10, .5, 1, .1, .2, .06)

# ---- clutter to stand around
def stuff():
    with piece('prop_truck'): truck(0, 0)
    with piece('prop_cabin'): cabin_box(0, 0, 0, 7, 2.8, 2.9, 'sand')
    with piece('prop_power'): box('olive', 5, 2.2, 2.2, 0, 1.7, 0); box('black', 4.6, .5, 1.2, 0, .5, 0); [cyl('black', .5, .5, (x, .5, s * .7), (x, .5, s * 1.15), 9) for x in (-1.4, 1.4) for s in (-1, 1)]; [box('dark', 1.6, 1.2, .08, x, 1.8, s * 1.12) for x in (-1.2, 1.2) for s in (-1, 1)]; cyl('tin', .16, .16, (1.6, 2.8, .4), (1.6, 3.9, .4), 7); drums(3.4, -1, 6)
    with piece('prop_stores'): crates(-3, 0, 6); drums(2.6, -1, 7); bags([(-4, -2.4), (3, -2.8)], 1.1)
    with piece('prop_tent'): house('canvas', plan(-5, 5, 3.4), 0, plan(-5, 5, 3.2), 1.9, (False, False)); a = [(-5, 1.9, -3.2), (5, 1.9, -3.2), (5, 1.9, 3.2), (-5, 1.9, 3.2)]; loft(a, [(-4.8, 4.1, -.1), (4.8, 4.1, -.1), (4.8, 4.1, .1), (-4.8, 4.1, .1)], 'canvas', (False, True)); box('black', .1, 1.9, 1.5, -5.05, 1, 0); [strut('gunmetal', .04, (x, 2, s * 3.2), (x, 0, s * 5)) for x in (-5, -1.7, 1.7, 5) for s in (-1, 1)]
    with piece('prop_tower'): lattice('wood', 1.7, 1.4, 0, 9, 3, .16); box('wood', 4, .3, 4, 0, 9.1, 0); house('wood', plan(-1.9, 1.9, 1.9), 9.2, plan(-1.9, 1.9, 1.9), 10.3); [strut('wood', .12, (a * 1.8, 10.2, b * 1.8), (a * 1.8, 12, b * 1.8)) for a in (-1, 1) for b in (-1, 1)]; loft([(-2.6, 12, -2.6), (2.6, 12, -2.6), (2.6, 12, 2.6), (-2.6, 12, 2.6)], [(-.2, 13.3, -.2), (.2, 13.3, -.2), (.2, 13.3, .2), (-.2, 13.3, .2)], 'tin'); lathe('gunmetal', [(.5, 0), (.6, .2), (.6, .8), (.4, .9)], (-2.2, 10.9, 0), 9, 0, 0, math.pi / 2)

WHOLE = [radar_post, jammer, mast, bunker, vault, battery, launcher, aagun, coastgun, cabin, shed, decoy]
WRECKS = [radar_wreck, jammer_wreck, mast_wreck, bunker_wreck, vault_wreck, battery_wreck, coastgun_wreck, cabin_wreck, shed_wreck, decoy_wreck]
def build():
    global FIXED
    for f in WHOLE + WRECKS:
        with piece(f.__name__): f()
    stuff(); FIXED = [p for p in PIVOT if p not in PARENT]
LOOK = dict(span=300, ground=True)
def sharp(vs): return False
def density(name, paint):
    """How finely each thing is painted. Wrecks and earth banks can be blurry, things seen close can't."""
    return .3 if paint == 'earth' else .45 if 'wreck' in name else 1.5 if name.startswith(('aagun', 'launcher', 'prop', 'tracker', 'dish')) else .85 if name in ('shed', 'bunker', 'coastgun') else 1
def weather(P):
    """Sun, salt, drips and soot. P is paint.py itself: x, y, z and the noise of every pixel, and mix() to paint with."""
    step, mix, tone, is_, big, mid, fine, x, y, z, ny = P.step, P.mix, P.tone, P.is_, P.big, P.mid, P.fine, P.x, P.y, P.z, P.ny
    wall, flat = np.abs(ny) < .55, ny > .7; plot = (np.round((z + 180) / 90) * 5 + np.round((x + 180) / 90)).astype(int); wreck = np.isin(plot, burnt or range(len(WHOLE), len(WHOLE) + len(WRECKS)))
    con, metal, tin, wood = is_('concrete'), is_('olive', 'sand', 'white', 'red', 'gunmetal', 'yellow'), is_('tin'), is_('wood')
    hs = lambda k, f: P.noise(x * f, y * .06 + k, z * f, k); runs = step(.6, .85, hs(1, 1.6) * .55 + hs(2, 4.6) * .45 + (mid - .5) * .4)
    # concrete: poured between boards, then rained on for years
    seam, a, b = P.grid(P.along, y, 2.6, 1.25, .05, 0); tone(np.where(con & wall, (P.cell(a, b, 0) - .5) * .13, 0)); mix('#6f6c60', con * wall * seam * .45); P.H += np.where(con & wall, -seam * .7 + fine * .3, 0)
    slab, a, b = P.grid(x, z, 4.2, 4.2, .07, 0); mix('#5d5a4e', con * flat * slab * .5); tone(np.where(con & flat, (P.cell(a, b, 1) - .5) * .12, 0))
    mix('#57564b', con * wall * runs * .55); mix('#4e4f3e', con * flat * step(.45, .7, mid) * .4); mix('#cbc7b6', con * step(.62, .8, P.fbm(.5, 3, 3)) * .5); mix('#8a5a3a', con * wall * step(.72, .9, hs(3, 2.7)) * step(.45, .6, big) * .6)
    # painted steel: two-tone camouflage on the army green, chips and rust everywhere
    mix('#3c4431', is_('olive') * step(.5, .53, P.fbm(.3, 2, 2)) * .85); mix('#8b7d55', is_('olive') * step(.60, .63, P.fbm(.27, 4, 2)) * .8)
    mix('#e4e2d4', is_('white') * step(.5, .8, mid) * .35); mix('#6b6a5c', is_('white') * runs * wall * .35)
    # corrugated tin and boards
    wave = np.sin((np.where(np.abs(P.nx) > np.abs(P.nz), z, np.where(flat | (np.abs(ny) > .4), z, x))) * 2 * np.pi / .42); P.H += np.where(tin, wave * .8, 0); tone(np.where(tin, wave * .07, 0))
    q = np.where(np.abs(P.nx) > np.abs(P.nz), z, x) / .32; gap = np.abs(q - np.round(q)); tone(np.where(wood, (P.G[1][np.round(q).astype(int) % 48, (plot * 7) % 48, 3] - .5) * .4, 0)); mix('#2e2a22', wood * step(.08, .02, gap) * .8); P.H += np.where(wood, -step(.08, .02, gap), 0); mix('#8d8877', wood * step(.45, .7, P.fbm(.9, 2, 3, .2)) * .5)
    tone(np.where(is_('canvas'), (P.noise(x * .9, y * .9, z * .9, 2) - .5) * .35, 0)); mix('#5a5c38', is_('earth') * step(.4, .6, mid)); mix('#97895a', is_('earth') * step(.52, .72, fine) * .5); tone(np.where(is_('earth', 'rubble'), (fine - .5) * .5, 0))
    rust = np.clip(step(.58, .68, P.fbm(.5, 3, 5) * .6 + fine * .4 + tin * .05 + is_('gunmetal') * .02) + step(.3, .7, P.wear * 2.2 * (.35 + fine)) * step(.42, .58, mid) * .9, 0, 1) * (metal | tin | is_('dark')); R_ = P.hexc('#6e3a20')[None] * (.65 + .8 * fine[:, None])
    mix(R_, metal * wall * runs * .35 + tin * wall * runs * .5); mix(R_, rust * np.where(is_('white'), .55, .9))
    mix('#77564a', is_('red') * step(.35, .7, mid) * .55)
    tone((big - .5) * .25 + (fine - .5) * .12)
    # mud splashed up from the ground, and shade in the corners
    mix('#6b5e40', ~is_('earth', 'glass') * step(1.3, .1, y + (mid - .5)) * wall * .6)
    # fire: soot thickest low down and in blotches, ash on top
    burn = wreck * np.clip(step(.34, .6, P.fbm(.22, 1, 4) + (4 - y) * .02) * .8 + .15, 0, 1) * np.where(is_('earth'), .55, np.where(is_('white'), .3, 1)); mix('#1b1a18', burn * .85); mix('#8b8578', wreck * flat * step(.55, .75, P.fbm(.9, 2, 4)) * .5); mix('#7a3b1c', (wreck & is_('char')) * step(.58, .7, P.fbm(.8, 3, 4)) * .6)
    s = np.clip(P.shade, 0, 1); P.c = P.c * 1.1 * (.6 + .4 * s)[:, None]; P.rough = np.clip(P.rough + rust * .25 + burn * .2 + (fine - .5) * .15, .1, 1)
