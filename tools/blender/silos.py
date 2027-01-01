"""The launch cells set into the deck of every ship you serve on: armoured lids, their hinges and rams, and the shaft below.
One file a side, so a lid is as sharp as it can be and each ship only says where hers sit.

    $B tools/blender/silos.py red blue        # assets/models/silos_red.glb and silos_blue.glb (about three minutes each)
    $B tools/blender/silos.py red 512         # small and rough, to try something
    python tools/blender/squeeze.py assets/models/silos_red.glb assets/models/silos_blue.glb
    python tools/blender/split.py silos_red silos_blue
    node tools/fleetlook.mjs /tmp/look 1 lidsboat,lidscruiser,lids,lidsthorn

src/world/silo.js puts them on the ships and moves them. KINDS in src/data/silos.js must agree with the hinges and rams here.
A cell stands on its own middle, deck top at y = 0. A lid stands on its hinge and lies along +x when it is shut. The cruiser's
side tubes are the same, lying down: the mouth is at x = 0 and it opens towards +x.
The bottom row of the picture is 16 squares: the numbers 1 to 12, a lamp, rubber, bright steel and dark steel.
"""
import math, os, sys, time
import bpy
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from fleet_shapes import Ship, V
from fleet_paint import rgb, OUT

ROW = 1 / 16
SWATCH = {'number': 0, 'lamp': 12, 'rubber': 13, 'bright': 14, 'dull': 15}
DEEP = 6.2  # how far down a shaft goes
RED = {'deck': '#7c8986', 'lid': '#8d9a97', 'longlid': '#a23a27', 'cap': '#9c3a28', 'steel': '#566063', 'iron': '#3b4244', 'liner': '#858b7e',
       'shaft': '#77866f', 'hazard': '#c9982a', 'stripe': '#1d1f1f', 'yellow': '#c9982a', 'burnt': '#3a3330', 'white': '#c9cbbd', 'grip': '#4d5655'}
BLUE = {'deck': '#78858a', 'lid': '#b7bfbf', 'longlid': '#2d5579', 'biglid': '#1b3556', 'steel': '#6a767b', 'iron': '#33393c', 'liner': '#a9b0ae',
        'shaft': '#b9c0bd', 'hazard': '#d3a92f', 'stripe': '#22262a', 'yellow': '#d3a92f', 'burnt': '#3f3b39', 'white': '#d9dcd8', 'grip': '#414b50'}
PLAIN = {'number': '#c9cbbd', 'lamp': '#ffe0a0', 'rubber': '#17191a', 'bright': '#aab2b4', 'dull': '#565f61'}


def frame(p, paint, x, z, a, b, y, high, lean=0., cut='b'):
    """A square frame lying flat round (x, z): a is half its opening, b half its outside. lean slopes the outside in towards the top."""
    for i in range(4):
        t = i * math.pi / 2
        c, s = round(math.cos(t)), round(math.sin(t))
        at = lambda u, h, v: V(x + u * c - v * s, y + h, z + u * s + v * c)
        q = [at(a, 0, -a), at(b, 0, -b), at(b, 0, b), at(a, 0, a), at(a, high, -a), at(b - lean, high, lean - b), at(b - lean, high, b - lean), at(a, high, a)]
        v = [p.bm.verts.new(k) for k in q]
        for k, f in (('b', (0, 1, 2, 3)), ('t', (7, 6, 5, 4)), ('o', (1, 5, 6, 2)), ('i', (3, 7, 4, 0))):
            if k not in cut: p.facing.append(p.bm.faces.new([v[j] for j in f]))
        p._done(v, paint)


def quad(p, paint, pts):
    """One flat face, seen from the side its points run anticlockwise round. Numbers fill it from the first point, left to right."""
    f = p.bm.faces.new([p.bm.verts.new(V(*q)) for q in pts])
    f.material_index = p.ship.paint(paint)
    p.facing.append(f)


def number(p, x, y, size, under=False):
    """Where the cell's number goes, read from off the bow. under: on the inside, read when the lid stands open."""
    a, b = size / 2, size / 2
    if under: quad(p, 'number', [(x - a, y, b), (x - a, y, -b), (x + a, y, -b), (x + a, y, b)])
    else: quad(p, 'number', [(x + a, y, b), (x + a, y, -b), (x - a, y, -b), (x - a, y, b)])


def bolts(p, pts, y, r=.05, paint='dull', high=.045):
    for x, z in pts: p.tube(paint, (x, y, z), (x, y + high, z), r, r * .85, n=6, smooth=False, caps='b')


def round_shaft(p, r, y0, deep, way='y', n=28):
    """The inside of a tube, with its hoops and rails. way: y goes down from y0, x goes back from it."""
    at = (lambda d, u, v: (u, y0 - d, v)) if way == 'y' else (lambda d, u, v: (y0 - d, u, v))
    ring = lambda d, q: [p.bm.verts.new(V(*at(d, q * math.cos(t), q * math.sin(t)))) for t in [2 * math.pi * (i + .5) / n for i in range(n)]]
    def skin(a, b, paint, soft=True):
        i = p.ship.paint(paint)
        for k in range(n):
            vs = (a[k], b[k], b[(k + 1) % n], a[(k + 1) % n])
            f = p.bm.faces.new(vs if way == 'y' else vs[::-1])
            f.normal_update()
            mid = f.calc_center_median()
            c = V(*at(0, 0, 0))
            axis = (V(*at(1, 0, 0)) - c)
            out = (mid - c) - axis * (mid - c).dot(axis)
            if soft and f.normal.dot(out) > 0: f.normal_flip()
            f.material_index, f.smooth = i, soft
            p.facing.append(f)
    # Smooth wall, a hoop, smooth wall, and so on down into the dark
    d, was = 0, ring(0, r)
    for k, step in enumerate((.5, .9, 1.1, 1.3, 1.5)):
        low = ring(min(deep, d + step), r)
        skin(was, low, 'shaft')
        h = [ring(d + step, r - .05), ring(d + step + .12, r - .05), ring(d + step + .12, r)]
        skin(low, h[0], 'dull', False), skin(h[0], h[1], 'steel'), skin(h[1], h[2], 'dull', False)
        d, was = d + step + .12, h[2]
    low = ring(deep, r)
    skin(was, low, 'burnt')
    f = p.bm.faces.new(low)
    f.normal_update()
    if f.normal.dot(V(*at(1, 0, 0)) - V(*at(0, 0, 0))) > 0: f.normal_flip()
    f.material_index = p.ship.paint('burnt')
    p.facing.append(f)
    for i in range(4):  # guide rails, standing on the wall
        t = math.pi / 4 + i * math.pi / 2
        a, b = [at(d, (r - .045) * math.cos(t), (r - .045) * math.sin(t)) for d in (.06, deep)]
        p.tube('bright', b, a, .055, n=5, caps='b')


def square_shaft(p, a, y0, deep):
    """The inside of a square cell: ribbed walls, a rail in each corner."""
    hoops, d = [], .55
    while d < deep - .5: hoops.append(d); d += 1.05
    for i in range(4):
        t = i * math.pi / 2
        c, s = round(math.cos(t)), round(math.sin(t))
        at = lambda u, y, v: (u * c - v * s, y, u * s + v * c)
        edges = [0] + hoops + [deep]
        for top, low in zip(edges, edges[1:]):
            quad(p, 'burnt' if low == deep else 'shaft', [at(a, y0 - low, a), at(a, y0 - low, -a), at(a, y0 - top, -a), at(a, y0 - top, a)][::-1])
        for h in hoops:
            q = a - .05
            quad(p, 'steel', [at(q, y0 - h - .1, q), at(q, y0 - h - .1, -q), at(q, y0 - h, -q), at(q, y0 - h, q)][::-1])
            quad(p, 'steel', [at(q, y0 - h, q), at(q, y0 - h, -q), at(a, y0 - h, -a), at(a, y0 - h, a)][::-1])
        for v in (-.34 * a, .34 * a):  # upright stiffeners
            b = a - .035
            for u, w in ((-.05, .05),): quad(p, 'steel', [at(b, y0 - deep, v + w), at(b, y0 - deep, v + u), at(b, y0 - .03, v + u), at(b, y0 - .03, v + w)][::-1])
        x, _, z = at(a - .07, 0, a - .07)
        p.tube('bright', (x, y0 - deep, z), (x, y0 - .05, z), .06, n=5, caps='b')
    quad(p, 'burnt', [(-a, y0 - deep, a), (a, y0 - deep, a), (a, y0 - deep, -a), (-a, y0 - deep, -a)])


def strip_light(p, x, y, z, long, along='z'):
    """A caged lamp just inside the rim."""
    l = (.09, .09, long) if along == 'z' else (long, .09, .09)
    p.box('lamp', x, y, z, *l)
    for d in (-.5, 0, .5):
        p.box('iron', x + (d * long if along == 'x' else 0), y - .03, z + (d * long if along == 'z' else 0), *((.14, .15, .04) if along == 'z' else (.04, .15, .14)))


def hinge(p, x, y, z, wide=.34, r=.11):
    """The half that is bolted to the deck: two cheeks and a pin."""
    for d in (-1, 1): p.box('steel', x - .02, 0, z + d * wide / 2, .42, y + .1, .09, top=(.5, 1), cut='b')
    p.tube('bright', (x, y, z - wide / 2 - .08), (x, y, z + wide / 2 + .08), r * .55, n=8)
    p.box('steel', x - .05, 0, z, .5, .07, wide + .34, cut='b')
    bolts(p, [(x - .22, z + d * (wide / 2 + .11)) for d in (-1, 1)] + [(x + .12, z + d * (wide / 2 + .11)) for d in (-1, 1)], .07, .04)


def red():
    s = Ship('silos_red', {**RED, **PLAIN})
    s.order = []
    A, R, X = 1.06, 1.03, -1.24
    # --- the cell: a bolted plate, a thick striped rim with a rubber seal, and a round tube going down
    c = s.part('cell', (8, 0, 0))
    frame(c, 'deck', 0, 0, 1.2, 1.35, 0, .05)
    for x in (-1, 1): c.box('deck', x * 1.425, 0, 0, .15, .05, 2.7, cut='b')
    frame(c, 'hazard', 0, 0, A + .08, 1.24, .0, .25, lean=.05, cut='bi')
    frame(c, 'rubber', 0, 0, A + .02, A + .09, .2, .075, cut='bo')
    frame(c, 'steel', 0, 0, A - .03, A + .03, -.28, .5, cut='bo')
    # from the square mouth in to the round tube
    n, out, ins = 28, [], []
    for i in range(n):
        t = 2 * math.pi * (i + .5) / n
        k = (A - .02) / max(abs(math.cos(t)), abs(math.sin(t)))
        out.append(V(k * math.cos(t), -.2, k * math.sin(t))), ins.append(V(R * math.cos(t), -.26, R * math.sin(t)))
    out, ins = [c.bm.verts.new(q) for q in out], [c.bm.verts.new(q) for q in ins]
    for i in range(n):
        f = c.bm.faces.new((out[i], ins[i], ins[(i + 1) % n], out[(i + 1) % n]))
        f.normal_update()
        if f.normal.z < 0: f.normal_flip()
        f.material_index = s.paint('hazard')
        c.facing.append(f)
    round_shaft(c, R, -.26, DEEP)
    for x in (-1, 1): strip_light(c, x * (A - .1), -.12, 0, .7)
    bolts(c, [(x, z) for x in (-1.4, 1.38) for z in (-1.08, -.72, .72, 1.08)] + [(1.38, q) for q in (-.36, 0, .36)], .05)
    for z in (-.62, .62): hinge(c, X, .3, z)
    for z in (-.5, .5):  # clamps that hold the lid down
        c.box('steel', 1.36, .04, z, .26, .26, .3, top=(.6, .9), cut='b'), c.tube('bright', (1.3, .24, z - .18), (1.3, .24, z + .18), .05, n=6)
    for z in (-1, 1):  # feet of the rams
        c.box('steel', .7, .03, z * 1.3, .36, .1, .2, cut='b'), c.box('iron', .7, .08, z * 1.37, .18, .12, .06, top=(.6, 1), cut='b')
    c.box('steel', -1.42, .04, 0, .22, .3, .5, top=(.9, .92), cut='b'), c.tube('dull', (-1.42, .2, .25), (-1.42, .2, 1.3), .04, n=6), c.tube('dull', (-1.42, .2, -.25), (-1.42, .2, -1.3), .04, n=6)

    # --- the lids. Short: two straps and a flat plate. Long: thicker, red, with an eight-sided boss and four straps
    for name, paint, high in (('lid_s', 'lid', .2), ('lid_l', 'longlid', .27)):
        p = s.part(name, (16 if name == 'lid_s' else 24, 0, 0))
        m, h = -X, 1.2
        cut = lambda k, e=.26: [(m + a * k, b * k) for a, b in ((-h, -h + e), (-h + e, -h), (h - e, -h), (h, -h + e), (h, h - e), (h - e, h), (-h + e, h), (-h, h - e))]
        p.prism(paint, cut(1), 0, high * .62, mid=(m, 0))
        p.prism(paint, cut(.99), high * .62, high, top=.93, mid=(m, 0))
        t = high
        if name == 'lid_s':
            p.prism('grip', [(m + a * .74, b * .74) for a, b in ((-1, -.8), (-.8, -1), (.8, -1), (1, -.8), (1, .8), (.8, 1), (-.8, 1), (-1, .8))], t - .01, t + .035, top=.96, mid=(m, 0))
            for z in (-.62, .62): p.box('steel', m - .02, t - .01, z, 2.36, .1, .2, top=(.97, .7), cut='b'), bolts(p, [(m + q * .42, z) for q in (-2.4, -1.2, 0, 1.2, 2.4)], t + .085, .045)
        else:
            p.prism(paint, [(m + .86 * math.cos(a), .86 * math.sin(a)) for a in [math.pi / 8 + i * math.pi / 4 for i in range(8)]], t - .01, t + .11, top=.86, mid=(m, 0))
            for z in (-.66, .66): p.box('steel', m - .02, t - .01, z, 2.36, .13, .24, top=(.97, .7), cut='b'), bolts(p, [(m + q * .42, z) for q in (-2.4, -1.5, 1.5, 2.4)], t + .115, .05)
            for x in (-.72, .74): p.box('steel', m + x, t - .01, 0, .2, .1, 1.2, top=(.7, .97), cut='b')
        number(p, m + .02, t + (.041 if name == 'lid_s' else .116), .78)
        for z in (-.62, .62):  # knuckles on the pin
            p.tube('steel', (0, 0, z - .15), (0, 0, z + .15), .12, n=10), p.box('steel', .2, -.06, z, .44, .2 + high * .5, .3, top=(.9, .9))
        p.box('hazard', 2 * m - .02, .0, 0, .1, high * .66, 1.86, cut='a')
        for z in (-1, 1):
            p.box('steel', .62, .0, z * 1.2, .26, .13, .14), p.tube('bright', (.62, .06, z * 1.2), (.62, .06, z * 1.34), .045, n=6)
            p.tube('steel', (m + .95, t - .02, z * 1.0 - .09), (m + .95, t + .1, z * 1.0 - .09), .035, n=5), p.tube('steel', (m + .95, t - .02, z * 1.0 + .09), (m + .95, t + .1, z * 1.0 + .09), .035, n=5), p.tube('steel', (m + .95, t + .09, z * 1.0 - .11), (m + .95, t + .09, z * 1.0 + .11), .035, n=5)
        # underneath: a rubber seal, a liner with a cross of ribs, and the round blast plate the gas beats on
        u = -.005
        p.box('liner', m, u - .05, 0, 2.02, .06, 2.02, cut='t')
        for z in (-1.07, 1.07): p.box('rubber', m, u - .035, z, 2.24, .045, .09, cut='t')
        for x in (-1.07, 1.07): p.box('rubber', m + x, u - .035, 0, .09, .045, 2.06, cut='t')
        for q in (-.78, .78): p.box('steel', m, u - .12, q, 1.9, .08, .1, cut='t'), p.box('steel', m + q, u - .12, 0, .1, .08, 1.9, cut='t')
        p.tube('steel', (m, u - .04, 0), (m, u - .11, 0), .66, n=24, caps='b'), p.tube('burnt', (m, u - .1, 0), (m, u - .13, 0), .6, .58, n=24, caps='b')
        number(p, m + .02, u - .134, .56, True)
        for z in (-.5, .5): p.box('bright', 2 * m - .1, -.16, z, .1, .18, .26, top=(.7, .9), cut='t')
        for x in (-.92, .92):
            for z in (-.92, .92): p.tube('dull', (m + x, u - .04, z), (m + x, u - .09, z), .06, .05, n=6, smooth=False, caps='b')

    # --- the big side tube, lying down: a bolted flange and a dished cap with ribs, hung from the top
    R2 = 1.6  # wide enough for the biggest missile with everything that can be hung on it
    t = s.part('tube', (34, 0, 0))
    ring = lambda x, r, n=28: [t.bm.verts.new(V(x, r * math.cos(a), r * math.sin(a))) for a in [2 * math.pi * (i + .5) / n for i in range(n)]]
    def band(a, b, paint, soft=False):
        for k in range(len(a)):
            f = t.bm.faces.new((a[k], a[(k + 1) % len(a)], b[(k + 1) % len(a)], b[k]))
            f.material_index, f.smooth = s.paint(paint), soft
            t.facing.append(f)
    rs = [ring(-.34, 1.9), ring(-.06, 1.9), ring(0, 1.86), ring(0, 1.72), ring(.05, 1.71), ring(.05, 1.63), ring(0, R2)]
    for (a, b), (paint, soft) in zip(zip(rs, rs[1:]), (('hazard', True), ('steel', False), ('steel', False), ('rubber', False), ('rubber', False), ('rubber', False))): band(a, b, paint, soft)
    round_shaft(t, R2, 0, DEEP + 1, 'x')
    for i in range(20):
        a = 2 * math.pi * i / 20
        if abs(a - 0) > .2 and abs(a - 2 * math.pi) > .2: t.tube('dull', (-.01, 1.79 * math.cos(a), 1.79 * math.sin(a)), (.05, 1.79 * math.cos(a), 1.79 * math.sin(a)), .05, .042, n=6, smooth=False, caps='b')
    for z in (-.34, .34): t.box('steel', -.1, 1.76, z, .34, .36, .1, top=(.5, 1))
    t.tube('bright', (-.06, 2.02, -.44), (-.06, 2.02, .44), .06, n=8)
    for z in (-1, 1): t.box('lamp', -.16, -.35, z * (R2 - .07), .1, .7, .08), t.box('iron', -.16, -.02, z * (R2 - .08), .14, .05, .12)
    for a in (-2.4, 2.4): t.box('steel', -.12, 1.92 * math.cos(a) - .1, 1.92 * math.sin(a), .3, .24, .24)
    p = s.part('cap', (46, 0, 0))
    M, prof = -2.02, [(.07, 1.8), (.2, 1.8), (.31, 1.68), (.52, 1.24), (.64, .64), (.66, .02)]
    n = 28
    rings = [[p.bm.verts.new(V(x + .06, M + r * math.cos(a), r * math.sin(a))) for a in [2 * math.pi * (i + .5) / n for i in range(n)]] for x, r in prof]
    for j, (a, b) in enumerate(zip(rings, rings[1:])):
        for k in range(n):
            f = p.bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
            f.material_index, f.smooth = s.paint('hazard' if j == 0 else 'cap'), True
            p.facing.append(f)
    for i in range(8):  # ribs over the dome
        a = 2 * math.pi * (i + .5) / 8
        for (x0, r0), (x1, r1) in zip(prof[2:], prof[3:5]): p.tube('cap', (x0 + .07, M + r0 * math.cos(a), r0 * math.sin(a)), (x1 + .07, M + r1 * math.cos(a), r1 * math.sin(a)), .055, n=5)
    p.tube('steel', (.67, M, 0), (.79, M, 0), .6, .56, n=20, caps='b')
    quad(p, 'number', [(.795, M - .4, .4), (.795, M - .4, -.4), (.795, M + .4, -.4), (.795, M + .4, .4)])
    for z in (-.18, .18): p.tube('steel', (.0, 0, z - .1), (.0, 0, z + .1), .12, n=10), p.box('steel', .16, -.5, z, .3, .56, .18, top=(.6, .9))
    for r, x, paint in ((1.8, .125, 'steel'), (1.7, .11, 'rubber'), (1.6, .09, 'liner'), (1.05, .07, 'steel'), (.95, .05, 'burnt')):
        f = p.bm.faces.new([p.bm.verts.new(V(x, M + r * math.cos(a), r * math.sin(a))) for a in [2 * math.pi * (i + .5) / n for i in range(n)]])
        f.normal_update()
        if f.normal.x > 0: f.normal_flip()
        f.material_index = s.paint(paint)
        p.facing.append(f)
    for i in range(6):
        a = 2 * math.pi * i / 6
        p.tube('steel', (.1, M + 1.05 * math.cos(a), 1.05 * math.sin(a)), (.1, M + 1.55 * math.cos(a), 1.55 * math.sin(a)), .06, n=5)
    quad(p, 'number', [(.045, M + .3, .3), (.045, M + .3, -.3), (.045, M - .3, -.3), (.045, M - .3, .3)])
    return s


def blue():
    s = Ship('silos_blue', {**BLUE, **PLAIN})
    s.order = []
    def cell(name, at, A, B, X, kind):
        """Flush and tidy: a flat plate with one yellow line, a low rim, a square shaft lined in white."""
        c = s.part(name, (at, 0, 0))
        frame(c, 'deck', 0, 0, A + .14, B, 0, .05)
        frame(c, 'hazard' if kind == 'big' else 'yellow', 0, 0, B - .09, B - .03, .047, .01, cut='bio')
        frame(c, 'steel', 0, 0, A + .05, A + .17, .0, .14, lean=.03, cut='bi')
        frame(c, 'rubber', 0, 0, A, A + .06, .1, .06, cut='bo')
        frame(c, 'hazard', 0, 0, A - .02, A + .01, -.14, .28, cut='bo')
        square_shaft(c, A, -.12, DEEP)
        for z in (-1, 1): strip_light(c, 0, -.11, z * (A - .1), .9, 'x')
        e = B - .17
        bolts(c, [(x, z * e) for x in [q * e / 3 for q in range(-3, 4)] for z in (-1, 1)] + [(x * e, z * e / 3) for x in (-1, 1) for z in (-2, 2)], .05, .035, 'dull', .03)
        for x in (-1, 1):  # tie-down cups in the corners
            for z in (-1, 1): c.tube('iron', (x * (B - .1), .045, z * (B - .1)), (x * (B - .1), .062, z * (B - .1)), .06, n=8, caps='b')
        return c
    def pins(c, X, zs, turn=0):
        for z in zs:
            c.tube('steel', (X, .17, z - .24), (X, .17, z + .24), .075, n=10) if not turn else c.tube('steel', (z - .24, .17, X), (z + .24, .17, X), .075, n=10)
            (c.box('steel', X - .03, 0, z, .24, .15, .66, top=(.6, .9), cut='b') if not turn else c.box('steel', z, 0, X + .03 * turn, .66, .15, .24, top=(.9, .6), cut='b'))
    c = cell('cell', 8, 1.03, 1.36, -1.2, 's')
    pins(c, -1.24, (-.66, .66))
    c.box('steel', 1.3, .03, 0, .12, .14, .5, top=(.7, .95), cut='b')
    for z in (-1, 1): c.box('iron', .62, .04, z * 1.26, .3, .09, .13, cut='b')
    c = cell('cell_big', 30, 1.31, 1.72, -1.56, 'big')
    for side in (-1, 1): pins(c, side * 1.56, (-.85, .85), side)
    for x in (-1, 1):
        for z in (-1, 1): c.box('iron', x * 1.6, .04, z * .3, .13, .09, .3, cut='b')
    def lid(name, at, paint, L, W, X, high, pads, mark=.74):
        """A slim lid with crisp edges. L is its length from the pin, W its width."""
        p = s.part(name, (at, 0, 0))
        m = L / 2 + .03
        g = lambda x0, x1, w, e: [(x0, -w + e), (x0 + e, -w), (x1 - e, -w), (x1, -w + e), (x1, w - e), (x1 - e, w), (x0 + e, w), (x0, w - e)]
        p.prism(paint, g(.03, L + .03, W / 2, .1), 0, high * .7, mid=(m, 0))
        p.prism(paint, g(.03, L + .03, W / 2, .1), high * .7, high, top=.965, mid=(m, 0))
        for x, z, l, w in pads: p.box('grip', m + x, high - .005, z, l, .02, w, top=(.985, .985), cut='b')
        for x in (-1, 1):  # yellow corner ticks
            for z in (-1, 1): p.box('yellow', m + x * (L / 2 - .2), high - .004, z * (W / 2 - .12), .24, .012, .05, cut='b'), p.box('yellow', m + x * (L / 2 - .1), high - .004, z * (W / 2 - .22), .05, .012, .25, cut='b')
        q = W / 2 - .42
        for z in (-q, q): p.tube('steel', (0, .0, z - .17), (0, .0, z + .17), .09, n=10), p.box('steel', .17, -.02, z, .36, high + .04, .3, top=(.8, .9))
        for z in (-1, 1): p.box('steel', .5, .01, z * W / 2, .22, .1, .1), p.tube('bright', (.5, .05, z * W / 2), (.5, .05, z * (W / 2 + .1)), .035, n=6)
        u = -.004
        p.box('white', m, u - .04, 0, L - .34, .05, W - .34, cut='t')
        for z in (-1, 1): p.box('rubber', m, u - .03, z * (W / 2 - .12), L - .16, .04, .07, cut='t')
        for x in (-1, 1): p.box('rubber', m + x * (L / 2 - .12), u - .03, 0, .07, .04, W - .3, cut='t')
        k = max(2, round(W / .6))
        for i in range(k + 1): p.box('liner', m, u - .1, (i / k - .5) * (W - .5), L - .5, .07, .07, cut='t')
        k = max(1, round(L / .6))
        for i in range(k + 1): p.box('liner', m + (i / k - .5) * (L - .5), u - .1, 0, .07, .07, W - .5, cut='t')
        p.box('burnt', m, u - .115, 0, min(1., L * .52), .03, min(1., L * .52), cut='t')
        number(p, m, high + .021 if mark > .5 else high + .004, mark), number(p, m, u - .12, min(.6, mark), True)
        return p
    for name, at, paint, high in (('lid_s', 15, 'lid', .15), ('lid_l', 21, 'longlid', .19)):
        p = lid(name, at, paint, 2.36, 2.4, -1.24, high, [(0, 0, 1.02, 1.02), (-.82, 0, .42, 1.7), (.82, 0, .42, 1.7), (0, .82, 1, .42), (0, -.82, 1, .42)])
        if name == 'lid_l':
            for z in (-.56, .56): p.box('longlid', 1.21, high - .01, z, 2.1, .05, .1, top=(.98, .6), cut='b')
    # Two doors that part in the middle, for the biggest missile
    p = lid('leaf', 38, 'biglid', 1.52, 3.0, -1.56, .24, [(0, -.95, 1.16, .8), (0, .95, 1.16, .8)])
    for z in (-1.42, -.46, .46, 1.42): p.box('biglid', .79, .23, z, 1.4, .07, .11, top=(.98, .6), cut='b')
    p.box('hazard', 1.5, .05, 0, .12, .205, 2.9, cut='a')
    return s


# --- paint ---------------------------------------------------------------------------------------------------------------

def unwrap(s, size):
    obs = [o for o in s.objects.values() if o.type == 'MESH']
    names = s.order
    for o in bpy.context.scene.objects: o.select_set(False)
    true = {}
    for o in obs:
        me = o.data
        me.uv_layers.new(name='uv')
        o.select_set(True)
        # What is far down a shaft is only ever seen dimly, so it is unwrapped as if it were squashed, and gets less room
        co = np.zeros(len(me.vertices) * 3, np.float32)
        me.vertices.foreach_get('co', co)
        true[o] = co.copy()
        co = co.reshape(-1, 3)
        k = 2 if 'tube' not in o.name else 0
        if 'cell' in o.name or o.name == 'tube': co[:, k] = np.where(co[:, k] < -1, -1 + (co[:, k] + 1) * .22, co[:, k])
        me.vertices.foreach_set('co', co.ravel())
        me.polygons.foreach_set('select', [names[p.material_index] not in SWATCH for p in me.polygons])
        me.update()
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_mode(type='FACE')
    bpy.ops.uv.smart_project(angle_limit=math.radians(50), margin_method='FRACTION', island_margin=3 / size, area_weight=.3, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in obs:
        me = o.data
        me.vertices.foreach_set('co', true[o])
        uv = me.uv_layers['uv'].data
        a = np.zeros(len(uv) * 2, np.float32)
        uv.foreach_get('uv', a)
        a = a.reshape(-1, 2)
        a[:, 1] = ROW + .002 + a[:, 1] * (1 - ROW - .002)
        for p in me.polygons:
            n = names[p.material_index]
            if n not in SWATCH: continue
            box = ((.03, .03), (.97, .03), (.97, .97), (.03, .97))
            for i, l in enumerate(p.loop_indices): a[l] = [(SWATCH[n] + (box[i][0] if n == 'number' else .5)) * ROW, ROW * (box[i][1] if n == 'number' else .5)]
        uv.foreach_set('uv', a.ravel())
        me.update()
    return obs


def paint(m, name, colour, rust, flat):
    """Worn paint seen from a few metres. Bakes as colour, and as dents when flat is the normal picture."""
    t = m.node_tree
    t.nodes.clear()
    def N(kind, **k):
        n = t.nodes.new('ShaderNode' + kind)
        for a, b in k.items(): setattr(n, a, b)
        return n
    J = lambda a, b: t.links.new(a, b)
    def put(sock, v): J(v, sock) if hasattr(v, 'is_output') else setattr(sock, 'default_value', v)
    def calc(op, a, b=0., c=0.):
        n = N('Math', operation=op)
        for i, v in enumerate((a, b, c)): put(n.inputs[i], v)
        return n.outputs[0]
    def ramp(v, lo, hi):
        n = N('MapRange', interpolation_type='SMOOTHSTEP')
        put(n.inputs[0], v)
        n.inputs[1].default_value, n.inputs[2].default_value = lo, hi
        return n.outputs[0]
    def mix(k, a, b, blend='MIX'):
        n = N('Mix', data_type='RGBA', blend_type=blend, clamp_factor=True)
        put(n.inputs[0], k)
        for i, v in ((6, a), (7, b)): put(n.inputs[i], v if hasattr(v, 'is_output') else (*v, 1))
        return n.outputs[2]
    pos, where = N('TexCoord').outputs['Object'], N('ObjectInfo')
    off = N('VectorMath', operation='ADD')  # no two pieces wear alike
    J(pos, off.inputs[0]), J(where.outputs['Location'], off.inputs[1])
    def noise(scale, size=(1, 1, 1), detail=5, rough=.6):
        v = N('Mapping')
        J(off.outputs[0], v.inputs[0])
        v.inputs['Scale'].default_value = size
        n = N('TexNoise')
        J(v.outputs[0], n.inputs['Vector'])
        n.inputs['Scale'].default_value, n.inputs['Detail'].default_value, n.inputs['Roughness'].default_value = scale, detail, rough
        return n.outputs[0]
    xyz = N('SeparateXYZ')
    J(pos, xyz.inputs[0])
    x, y, up = xyz.outputs
    # dents and texture
    high = calc('MULTIPLY', noise(2.2, detail=3), .5)
    high = calc('ADD', high, calc('MULTIPLY', noise(38, detail=3), .05))
    chips = ramp(noise(9, detail=7, rough=.7), .6, .635)
    if name not in ('rubber', 'grip'): high = calc('SUBTRACT', high, calc('MULTIPLY', chips, .06))
    if name == 'grip':  # raised tread, in little crossed bars
        u, v = calc('MULTIPLY', calc('ADD', x, y), 8), calc('MULTIPLY', calc('SUBTRACT', x, y), 8)
        pick = calc('GREATER_THAN', calc('FRACT', calc('MULTIPLY', calc('ADD', calc('FLOOR', u), calc('FLOOR', v)), .5)), .25)
        fu, fv = [calc('ABSOLUTE', calc('SUBTRACT', calc('FRACT', q), .5)) for q in (u, v)]
        bar = lambda a, b: calc('MULTIPLY', ramp(a, .42, .3), ramp(b, .2, .08))
        tread = calc('ADD', calc('MULTIPLY', bar(fu, fv), pick), calc('MULTIPLY', bar(fv, fu), calc('SUBTRACT', 1, pick)))
        high = calc('ADD', high, calc('MULTIPLY', tread, .35))
    bev = N('Bevel', samples=8)
    bev.inputs[0].default_value = .025
    if flat:
        b, p, o = N('Bump'), N('BsdfPrincipled'), N('OutputMaterial')
        b.inputs['Distance'].default_value, b.inputs['Strength'].default_value = .035, 1
        J(high, b.inputs['Height']), J(bev.outputs[0], b.inputs['Normal']), J(b.outputs[0], p.inputs['Normal']), J(p.outputs[0], o.inputs[0])
        return t
    geo = N('NewGeometry')
    nrm = N('SeparateXYZ')
    J(geo.outputs['True Normal'], nrm.inputs[0])
    wall = calc('SUBTRACT', 1, calc('ABSOLUTE', nrm.outputs[2]))
    wide = N('Bevel', samples=8)
    wide.inputs[0].default_value = .05
    dot = N('VectorMath', operation='DOT_PRODUCT')
    J(wide.outputs[0], dot.inputs[0]), J(geo.outputs['Normal'], dot.inputs[1])
    edge = ramp(calc('SUBTRACT', 1, dot.outputs['Value']), .02, .14)
    worn = calc('MULTIPLY', edge, ramp(noise(5, detail=6), .4, .58))
    base = rgb(colour)
    c = base
    if name == 'hazard':
        s = calc('GREATER_THAN', calc('FRACT', calc('MULTIPLY', calc('ADD', calc('ADD', x, y), up), 3.1)), .5)
        c = mix(s, base, rgb('#1b1d1d'))
    def tone(c, k, by): return mix(k, c, mix(1., c, [by] * 3, 'MULTIPLY')) if by < 1 else mix(calc('MULTIPLY', k, by - 1), c, [.75, .75, .7])
    c = tone(c, ramp(noise(.9), .35, .7), .78)
    c = tone(c, ramp(noise(6, (1, 1, .3)), .5, .8), 1.16)
    c = tone(c, ramp(noise(30, detail=2), .4, .7), .9)
    metal = mix(noise(14), [.1, .1, .1], [.34, .33, .31])
    brown = mix(noise(11), [.09, .03, .014], [.32, .125, .045])
    if name == 'grip' : c = mix(calc('MULTIPLY', tread, ramp(noise(2), .35, .6)), c, [.3, .31, .3])
    if name != 'rubber':
        c = mix(calc('MULTIPLY', chips, .5 if rust > .5 else .22), c, mix(.5, metal, brown))
        c = mix(calc('MULTIPLY', worn, .8 if rust > .5 else .55), c, metal)
        # rust that starts at edges and bolts, and runs down whatever stands upright
        near = N('AmbientOcclusion', samples=8, only_local=True)
        near.inputs['Distance'].default_value = .16
        by = ramp(near.outputs['AO'], .85, .45)
        spots = calc('MULTIPLY', ramp(noise(3.1, detail=9, rough=.72), .58, .7), ramp(noise(.7), .42, .6))
        runs = calc('MULTIPLY', ramp(noise(9, (1, 1, .06), 4), .56, .7), wall)
        r = calc('MAXIMUM', calc('MULTIPLY', by, ramp(noise(4), .35, .6)), calc('MAXIMUM', spots, calc('MULTIPLY', runs, .8)))
        c = mix(calc('MULTIPLY', r, min(.92, .8 * rust)), c, brown)
    if name in ('burnt', 'liner'): c = mix(calc('MULTIPLY', ramp(noise(2.4, detail=7), .35, .65), .85 if name == 'burnt' else .35), c, [.012, .011, .01])
    for far, lo in ((.25, .45), (1.3, .38)):  # shade in the corners
        a = N('AmbientOcclusion', samples=12, only_local=False)
        a.inputs['Distance'].default_value = far
        c = mix(1., c, mix(ramp(a.outputs['AO'], .05, .95), [lo] * 3, [1, 1, 1]), 'MULTIPLY')
    e, o = N('Emission'), N('OutputMaterial')
    J(c, e.inputs[0]) if hasattr(c, 'is_output') else None
    J(e.outputs[0], o.inputs[0])
    return t


def bottom_row(a, side):
    """The numbers, the lamp and the plain metals, drawn straight into the picture."""
    k = a.shape[0] // 16
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', int(k * 4 * .78))
    any = np.random.default_rng(7)
    fuzz = lambda n: np.asarray(Image.fromarray((any.random((n, n)) * 255).astype('u1')).resize((k, k), Image.BICUBIC), np.float32) / 255
    for i in range(12):
        im = Image.new('L', (k * 4, k * 4), 0)
        d = ImageDraw.Draw(im)
        words = str(i + 1)
        box = d.textbbox((0, 0), words, font=font)
        pic = Image.new('L', (box[2] - box[0] + 8, box[3] - box[1] + 8), 0)
        ImageDraw.Draw(pic).text((4 - box[0], 4 - box[1]), words, font=font, fill=255)
        w = min(pic.width, int(k * 4 * .8))
        im.paste(pic.resize((w, int(k * 4 * .66))), ((k * 4 - w) // 2, int(k * 4 * .17)))
        ink = np.asarray(im.resize((k, k), Image.LANCZOS), np.float32) / 255
        paper, black = (np.array([.80, .80, .73]), np.array([.09, .09, .09])) if side == 'red' else (np.array([.13, .15, .17]), np.array([.90, .91, .88]))
        q = np.full((k, k, 3), paper, np.float32)
        y, x = np.mgrid[:k, :k] / k
        rim = np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y))
        q[(rim < .07) & (rim > .035)] = black
        for cx in (.11, .89):
            for cy in (.11, .89): q[np.hypot(x - cx, y - cy) < .045] = .3
        gone = (fuzz(k // 2) * .55 + fuzz(9) * .45 > .76)[..., None]
        q = q * (1 - ink[..., None]) + black * ink[..., None]
        q = np.where(gone, paper * (.9 if side == 'red' else 1.3), q) * (.72 + .36 * fuzz(6)[..., None])
        if side == 'red': s = np.clip((fuzz(5) * .6 + fuzz(20) * .4 - .55) * 4, 0, .8)[..., None] * np.clip(1.2 - rim * 5, .2, 1)[..., None]; q = q * (1 - s) + np.array([.36, .2, .11]) * s
        a[:k, i * k:(i + 1) * k, :3] = q[::-1]  # Blender keeps pictures bottom row first
    for n in ('lamp', 'rubber', 'bright', 'dull'):
        i = SWATCH[n]
        a[:k, i * k:(i + 1) * k, :3] = [int(PLAIN[n][j:j + 2], 16) / 255 for j in (1, 3, 5)]


def make(side, size):
    t0 = time.time()
    s = {'red': red, 'blue': blue}[side]()
    # one length of round bar, which the game stretches into the rams
    s.body.tube('lid', (0, 0, 0), (1, 0, 0), 1, n=12)
    s.build()
    rust = {'red': 1., 'blue': .3}[side]
    for m, name in zip(s.objects['cell'].data.materials, s.order): m['paint'] = name
    obs = unwrap(s, size)
    sc = bpy.context.scene
    sc.render.engine, sc.cycles.use_denoising = 'CYCLES', False
    sc.render.bake.margin, sc.render.bake.margin_type = 3, 'EXTEND'
    pics = {}
    for what in ('colour', 'normal'):
        img = pics[what] = bpy.data.images.new(what, size, size)
        if what == 'normal': img.colorspace_settings.name = 'Non-Color'
        for m, name in zip(obs[0].data.materials, s.order):
            if name in SWATCH: m.node_tree.nodes.clear(); t = m.node_tree
            else: t = paint(m, name, s.colours[name], rust, what == 'normal')
            n = t.nodes.new('ShaderNodeTexImage')
            n.image = img
            t.nodes.active = n
        sc.cycles.samples = 6 if size > 600 else 2
        bpy.ops.object.bake(type='EMIT' if what == 'colour' else 'NORMAL', use_clear=True)
        a = np.zeros(size * size * 4, np.float32)
        img.pixels.foreach_get(a)
        a = a.reshape(size, size, 4)
        if what == 'colour': bottom_row(a, side)
        else: a[:size // 16, :, :3] = (.5, .5, 1)
        a[..., 3] = 1
        img.pixels.foreach_set(a.ravel())
        img.update()
        if what == 'normal': img.scale(size // 2, size // 2)  # dents need less detail, and it is a third less for a phone to hold
        print(side, what, f'{time.time() - t0:.0f} s', flush=True)
    m = bpy.data.materials.new('silos')
    p, t = m.node_tree.nodes['Principled BSDF'], m.node_tree
    p.inputs['Roughness'].default_value, p.inputs['Metallic'].default_value = .62, 0
    for what in pics:
        n = t.nodes.new('ShaderNodeTexImage')
        n.image = pics[what]
        if what == 'colour': t.links.new(n.outputs[0], p.inputs['Base Color'])
        else:
            k = t.nodes.new('ShaderNodeNormalMap')
            t.links.new(n.outputs[0], k.inputs['Color']), t.links.new(k.outputs[0], p.inputs['Normal'])
    for o in obs:
        o.data.materials.clear(), o.data.materials.append(m)
        o.data.polygons.foreach_set('material_index', np.zeros(len(o.data.polygons), np.int32))
        o.data.attributes.remove(o.data.attributes['thin'])
    obs[0].name = 'ram'
    f = os.path.abspath(f'{OUT}/silos_{side}.glb')
    bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', export_image_format='WEBP', export_image_quality=86, export_yup=True, export_apply=False,
                              export_animations=False, export_skins=False, export_morph=False, export_cameras=False, export_lights=False, export_extras=False)
    for o in obs: print(' ', o.name, sum(len(q.vertices) - 2 for q in o.data.polygons), 'triangles')
    print(f'silos_{side}: {os.path.getsize(f) // 1024} KB, {time.time() - t0:.0f} s')
    if os.environ.get('SHEET'): pics['colour'].save_render(f"{os.environ['SHEET']}{side}.png")


if __name__ == '__main__':
    size = next((int(a) for a in sys.argv[1:] if a.isdigit()), 2048)
    for a in sys.argv[1:]:
        if not a.isdigit(): make(a, size)
