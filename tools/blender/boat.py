"""The player's warship: a missile boat in the shape of its time. No real ship, only the family look."""
import math, numpy as np
from shapes import *
# The hatches must sit exactly where the test had them: the launch is approved.
HATCH = [(10.4 + (i >> 1) * 3.2, 5.75, 1.4 if i % 2 else -1.4) for i in range(6)]
PIVOT = {'hull': (0, 0, 0), 'radar': (-4, 21.7, 0), 'gun_bow': (25, 5.6, 0), 'gun_bow_barrels': (25, 6.65, 0), 'gun_stern': (-26, 5.9, 0), 'gun_stern_barrels': (-26, 6.95, 0)}
PIVOT.update({f'hatch_{i}': p for i, p in enumerate(HATCH)})
PARENT = {'gun_bow_barrels': 'gun_bow', 'gun_stern_barrels': 'gun_stern'}
EMPTY = {'gun_bow_muzzle': ((28.8, 6.65, 0), 'gun_bow_barrels'), 'gun_stern_muzzle': ((-22.2, 6.95, 0), 'gun_stern_barrels')}
# Where her flags and lamps go. src/world/rig.js draws them.
EMPTY.update({n: (p, 'hull') for n, p in dict(flag_e=(-7.45, 18.5, 0), flag_p=(-4.6, 20.5, 1.0), lamp_p=(5.0, 10.7, -4.4), lamp_g=(5.0, 10.7, 4.4), lamp_m=(-2.9, 20.6, 0), lamp_r=(-5, 21.4, 0), lamp_s=(-32.0, 5.3, 0),
    lamp_d0=(2.6, 7.2, 3.3), lamp_d1=(2.6, 7.2, -3.3), lamp_d2=(-17.6, 7.2, 3.3), lamp_d3=(-17.6, 7.2, -3.3), lamp_d4=(8.4, 7.9, 0), lamp_d5=(-20.6, 7.6, 0)).items()})

def deck_y(x): return 4.85 + (max(0, x - 19.6) / 20.4) ** 1.7 * 2.7
def deck_w(x): return 6.3 * (1 - max(0, (x - 12) / 28) ** 2.3) if x > 12 else 6.3 - max(0, (-22 - x) / 10) * .35

def hull():
    # Levels from the deck edge down: (height, where the bow ends at this height, how wide compared to the deck, how sharp the bow)
    xs = [-32, -29, -26, -22, -17, -12, -6, 0, 5, 9.6, 12.8, 16, 19.6, 22, 24.5, 27, 29.5, 32, 34, 36, 37.5, 38.8, 39.6, 40]
    lev = [(None, 40, 1, 1), (3.1, 38.3, .985, 1.05), (.5, 35.6, .92, 1.45), (-1.6, 33.6, .84, 1.8), (-3.3, 31.6, .56, 2.1), (-4.5, 29, .1, 1.6)]
    for s in (1, -1):
        pts, faces = [], []
        for x in xs:
            for h, end, w, sharp in lev:
                xx = -32 + (x + 32) * (end + 32) / 72; k = deck_w(x) / 6.3
                y = deck_y(x) if h is None else h + max(0, (x - 19.6) / 20.4) ** 1.7 * (1.5 if h == 3.1 else 0)
                if y < 0: y *= 1 - .6 * max(0, (-14 - x) / 18) ** 1.6  # the bottom rises towards the stern
                if x == -32: xx += (4.85 - y) * .12
                pts.append((xx, y, s * 6.3 * w * max(0, k) ** sharp))
        n = len(lev)
        for i in range(len(xs) - 1):
            for j in range(n - 1):
                f = (i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j); faces.append(f if s > 0 else f[::-1])
        add(pts, faces, 'hull', None)
        # rubbing strake along the knuckle
        for i in range(0, len(xs) - 3): cyl('hull', .13, .13, pts[i * n + 1], pts[(i + 1) * n + 1], 4, (i == 0, False))
        # low lip at the deck edge
        for i in range(len(xs) - 1):
            a, b = pts[i * n], pts[(i + 1) * n]; q = lambda p, dy, dz: (p[0], p[1] + dy, p[2] - s * min(dz, abs(p[2])))
            loft([q(a, 0, 0), q(a, .22, 0), q(a, .22, .14), q(a, 0, .14)], [q(b, 0, 0), q(b, .22, 0), q(b, .22, .14), q(b, 0, .14)], 'hull', (False, False))
        # deck, left open where the launcher sinks in
        for i in range(len(xs) - 1):
            x0, x1 = xs[i], xs[i + 1]; c0, c1 = [min(2.95, deck_w(x)) for x in (x0, x1)]
            strips = [(c0, deck_w(x0), c1, deck_w(x1))] + ([] if 9.6 <= x0 < 19.6 else [(0, c0, 0, c1)])
            for a0, b0, a1, b1 in strips:
                if b0 - a0 < .01 and b1 - a1 < .01: continue
                p = [(x0, deck_y(x0), s * a0), (x1, deck_y(x1), s * a1), (x1, deck_y(x1), s * b1), (x0, deck_y(x0), s * b0)]
                p = [q for k, q in enumerate(p) if q not in p[:k]]; add(p, [range(len(p)) if s < 0 else range(len(p))[::-1]], 'deck', None)
    n = len(lev); keel = pts[n - 1::n]
    add([(p[0], p[1], p[2] * s) for s in (1, -1) for p in keel], [(i, i + len(xs), i + len(xs) + 1, i + 1) for i in range(len(xs) - 1)], 'hull', None)
    t = [(x, y, z * s) for s in (-1, 1) for x, y, z in pts[:n]]; add(t, [(i, i + n, i + n + 1, i + 1) for i in range(n - 1)], 'hull', None)
    # shafts, screws and rudders, seen when the stern lifts
    for z in (-2.9, 0, 2.9):
        cyl('gunmetal', .16, .16, (-18, -2.4, z), (-29, -3.0, z), 7, (False, True)); lathe('yellow', [(.3, 0), (.3, .5), (.1, .8)], (-28.8, -3.0, z), 8, 0, 0, math.pi / 2)
        for k in range(4): a = k * math.pi / 2 + .3; box('yellow', .1, 1.0, .62, -29.1, -3.0 + .62 * math.cos(a), z + .62 * math.sin(a), a, .5 * 0)
    for z in (-2.9, 2.9): box('hull', 1.3, 2.6, .18, -30.4, -2.5, z)
    # turbine exhausts in the transom
    for z in (-3.1, 0, 3.1):
        lathe('hull', [(1.12, 0), (1.12, .5), (.92, .5)], (-31.75, 2.9, z), 12, 0, 0, math.pi / 2, 1); lathe('black', [(.9, 0), (.9, .53)], (-31.75, 2.9, z), 12, 0, 0, math.pi / 2)
    # anchors tucked into the bow
    for s in (1, -1):
        cyl('black', .5, .42, (32.6, 4.6, s * 2.0), (32.8, 4.5, s * 2.62), 10); box('black', .3, 1.7, .22, 32.7, 3.9, s * 2.45, s * .32); box('black', 1.5, .4, .28, 32.7, 3.15, s * 2.2, s * .32)

def launcher():
    # A raised armoured block. Each cell is a real shaft, so an open hatch shows a hole.
    x0, x1, y0, y1, w = 9.5, 19.9, 4.6, 5.62, 2.95
    X = [x0] + [v for i in (0, 2, 4) for v in (HATCH[i][0] + .1, HATCH[i][0] + 2.1)] + [x1]; Z = [-w, -2.4, -.4, .4, 2.4, w]
    for i in range(len(X) - 1):
        for j in range(5):
            a, b, c, d = X[i], X[i + 1], Z[j], Z[j + 1]
            if i % 2 and j in (1, 3):
                top = [(a, y1, c), (b, y1, c), (b, y1, d), (a, y1, d)]; low = [(x, 1.6, z) for x, _, z in top]
                loft(top, low, 'dark', (False, True), -1)
                for q in range(4):  # yellow rim
                    p, r = top[q], top[(q + 1) % 4]; m = ((a + b) / 2, 0, (c + d) / 2); inn = lambda v: (v[0] + (m[0] - v[0]) * .1, y1 + .02, v[2] + (m[2] - v[2]) * .1); up = lambda v: (v[0], y1 + .02, v[2])
                    add([up(p), up(r), inn(r), inn(p)], [(3, 2, 1, 0)], 'yellow', None)
                for z in (c + .25, d - .25): box('gunmetal', .12, 3.6, .12, a + .15, 3.6, z)
            else: add([(a, y1, c), (b, y1, c), (b, y1, d), (a, y1, d)], [(3, 2, 1, 0)], 'upper', None)
    loft([(x0, y1, -w), (x1, y1, -w), (x1, y1, w), (x0, y1, w)], [(x0 - .35, y0, -w - .3), (x1 + .35, y0, -w - .3), (x1 + .35, y0, w + .3), (x0 - .35, y0, w + .3)], 'upper', (False, False))
    for i, (hx, hy, hz) in enumerate(HATCH):
        with part(f'hatch_{i}'):
            c = 'red' if i > 3 else 'hatch'; o = lambda a, z: (hx + a, 0, hz + z)
            plan = lambda y, g: [(hx + a, y, hz + z) for a, z in [(-.02 + g, -.85), (.28 + g, -1.14 + g), (1.92 - g, -1.14 + g), (2.22 - g, -.85), (2.22 - g, .85), (1.92 - g, 1.14 - g), (.28 + g, 1.14 - g), (-.02 + g, .85)]]
            loft(plan(hy - .09, 0), plan(hy + .09, 0), c, (True, False)); loft(plan(hy + .09, 0), plan(hy + .17, .12), c, (False, True))
            for z in (-.55, .55): box(c, 1.7, .1, .12, hx + 1.1, hy + .21, hz + z)
            for z in (-.75, .75): cyl('gunmetal', .13, .13, (hx, hy, hz + z - .22), (hx, hy, hz + z + .22), 6)
            box('dark', 1.75, .16, 1.75, hx + 1.1, hy - .15, hz)  # blast pad on the underside, drops inside the shaft
            with thin(): cyl('gunmetal', .04, .04, (hx + 1.95, hy + .28, hz - .3), (hx + 1.95, hy + .28, hz + .3), 4)

def plan(x0, x1, w, c0=.0, c1=.0):
    """Outline of a deckhouse seen from above, corners cut by c0 aft and c1 forward."""
    return [(x0 + c0, -w), (x1 - c1, -w), (x1, -w + c1), (x1, w - c1), (x1 - c1, w), (x0 + c0, w), (x0, w - c0), (x0, -w + c0)]
def house(paint, a, y0, b, y1): loft([(x, y0, z) for x, z in a], [(x, y1, z) for x, z in b], paint, (False, True))

def door(x, y, z, s):
    box('upper', .95, 1.95, .1, x, y, z + s * .03); box('hull', .75, 1.72, .1, x, y, z + s * .08)
    with thin(): cyl('gunmetal', .13, .13, (x + .18, y, z + s * .12), (x + .18, y, z + s * .2), 6)

def upper():
    house('upper', plan(-20, 8, 3.05, .3, .9), 4.8, plan(-19.8, 7.6, 2.95, .3, .9), 7.9)
    box('deck', 25.5, .06, 5.3, -6.6, 7.93, 0)
    # bridge
    house('upper', plan(-6, 6.6, 2.95, .3, 1.1), 7.9, plan(-5.9, 6.1, 2.9, .3, 1.1), 9.45)
    house('black', plan(-1.2, 6.02, 2.8, .1, 1.1), 9.4, plan(-1.2, 6.3, 2.8, .1, 1.1), 10.5)   # dark band behind the window frames
    house('upper', plan(-5.9, -1.1, 2.9, .3, .0), 9.45, plan(-5.8, -1.1, 2.86, .3, .0), 10.5)
    house('upper', plan(-5.95, 6.75, 3.0, .3, 1.15), 10.42, plan(-5.8, 6.1, 2.85, .3, 1.1), 10.85)
    F0 = lambda t: 6.07 + t * .28
    for i in range(5):  # front windows lean out at the top, as they did
        z = (i - 2) * .68; w = .27
        with thin(): add([(F0(.12) + .01, 9.56, z - w), (F0(.12) + .01, 9.56, z + w), (F0(.85) + .01, 10.3, z + w), (F0(.85) + .01, 10.3, z - w)], [(3, 2, 1, 0)], 'glass', None)
    for i in range(6): z = (i - 2.5) * .68; box('upper', .1, 1.05, .12, 6.2, 9.95, z, 0, 0, -.26)
    for s in (1, -1):
        for i in range(6):
            x = -.6 + i * .95
            if i < 5:
                with thin(): box('glass', .72, .72, .04, x + .47, 9.94, s * 2.83)
            box('upper', .13, 1.06, .1, x, 9.95, s * 2.84)
        box('upper', .13, 1.06, .13, 5.1, 9.95, s * 2.82); box('upper', .12, 1.06, .12, 6.22, 9.95, s * 1.72, 0, 0, -.26)
        with thin(): add([(5.32, 9.56, s * 2.68), (6.02, 9.56, s * 1.98), (6.22, 10.3, s * 2.02), (5.42, 10.3, s * 2.74)], [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], 'glass', None)
        door(-3.4, 8.95, s * 2.94, s); door(-17.6, 6.0, s * 3.02, s); door(7.0 - 4.4, 6.0, s * 3.02, s)
    # big radar dome that marks this family of boats
    house('upper', plan(-2.6, 4.3, 2.3, .5, .9), 10.8, plan(-2.4, 3.9, 2.0, .5, .8), 12.4)
    lathe('upper', [(1.55, 0), (1.45, .55)], (1.4, 12.3, 0), 16)
    lathe('white', [(1.5, 0), (1.95, .45), (2.12, 1.05), (2.05, 1.75), (1.72, 2.4), (1.15, 2.92), (.55, 3.17), (.08, 3.24)], (1.4, 12.75, 0), 28)
    # mast: plated foot, open lattice above
    house('upper', plan(-6.3, -2.2, 1.7, .4, .4), 10.8, plan(-5.7, -2.7, 1.15, .3, .3), 15.2)
    B, T = [(-5.5, -1.0), (-2.9, -1.0), (-2.9, 1.0), (-5.5, 1.0)], [(-4.6, -.5), (-3.4, -.5), (-3.4, .5), (-4.6, .5)]
    at = lambda k, t: (B[k][0] + (T[k][0] - B[k][0]) * t, 15.2 + 5.6 * t, B[k][1] + (T[k][1] - B[k][1]) * t)
    with thin():
        for k in range(4):
            cyl('upper', .11, .08, at(k, 0), at(k, 1), 5)
            for j in range(4):
                t, u = j / 4, (j + 1) / 4; m = (k + 1) % 4; cyl('upper', .045, .045, at(k, t), at(m, u), 3); cyl('upper', .045, .045, at(m, t), at(k, u), 3); cyl('upper', .055, .055, at(k, u), at(m, u), 3)
    box('upper', 2.6, .14, 2.6, -4, 17.55, 0); box('upper', 1.9, .16, 1.7, -4, 20.85, 0); cyl('upper', .32, .26, (-4, 20.9, 0), (-4, 21.35, 0), 10)
    for s in (1, -1):  # yardarms, listening domes, aerials
        strut('upper', .09, (-4, 18.9, 0), (-4, 19.3, s * 3.7)); strut('upper', .05, (-4, 17.6, s * 1.2), (-4, 19.15, s * 2.6)); strut('gunmetal', .035, (-4, 19.3, s * 3.6), (-4, 21.0, s * 3.6)); strut('gunmetal', .035, (-4, 19.2, s * 2.7), (-4, 20.3, s * 2.7))
        lathe('white', [(.34, 0), (.42, .25), (.36, .6), (.12, .8)], (-3.1, 17.62, s * 1.0), 8); lathe('white', [(.34, 0), (.42, .25), (.36, .6), (.12, .8)], (-4.9, 17.62, s * 1.0), 8)
        cyl('gunmetal', .38, .5, (-4.2, 16.1, s * 1.05), (-4.2, 16.35, s * 1.75), 10)
        strut('gunmetal', .04, (-5.4, 10.8, s * 2.5), (-6.8, 18.6, s * 3.6)); strut('gunmetal', .04, (-18.8, 7.9, s * 2.4), (-20.6, 14.8, s * 3.2))
        lathe('gunmetal', [(.3, 0), (.38, .1), (.38, .5), (.3, .6)], (4.9, 11.5, s * 1.9), 9, 0, 0, -math.pi / 2); cyl('upper', .08, .08, (4.9, 10.8, s * 1.9), (4.9, 11.3, s * 1.9), 5)
    # small navigation radar ahead of the mast
    box('white', .3, .22, 2.0, -2.5, 16.1, 0); cyl('upper', .12, .16, (-2.6, 15.2, 0), (-2.5, 16, 0), 6)
    # funnel, soot-black at the top
    house('upper', plan(-12.2, -8.2, 1.7, .5, .5), 7.9, plan(-12.3, -8.9, 1.4, .4, .4), 10.7); house('black', plan(-12.34, -8.86, 1.44, .4, .4), 10.2, plan(-12.4, -9.0, 1.4, .4, .4), 10.95)
    for s in (1, -1): box('dark', 2.2, 1.3, .06, -10.3, 8.9, s * 1.62, s * -.1); [box('upper', 2.3, .07, .14, -10.3, 8.4 + i * .25, s * (1.7 - i * .025)) for i in range(5)]
    # gun director: a dish on a pedestal
    cyl('upper', 1.15, .95, (-16, 7.9, 0), (-16, 9.2, 0), 12); box('upper', 1.5, 1.3, 1.7, -16, 9.8, 0, taper=.85); lathe('white', [(.12, 0), (.62, .1), (1.02, .34), (1.06, .42), (.6, .2), (.05, .12)], (-16.75, 10.15, 0), 14, 0, 0, math.pi / 2); strut('gunmetal', .04, (-16.8, 10.15, 0), (-17.7, 10.15, 0))
    for s in (1, -1): cyl('gunmetal', .16, .2, (-16.4, 10.5, s * .95), (-17.0, 10.5, s * .95), 8)
    # life raft drums, vents, lockers, hose boxes
    for s in (1, -1):
        for x in (-7.3, -14.0): cyl('white', .42, .42, (x - .75, 8.55, s * 2.45), (x + .75, 8.55, s * 2.45), 10); [box('gunmetal', .12, .5, .9, x + k, 8.2, s * 2.45) for k in (-.45, .45)]
        for x, h in ((-18.6, 1.0), (-8.0 + 1.1, .9)): cyl('upper', .2, .2, (x, 7.9, s * 1.6), (x, 7.9 + h, s * 1.6), 7); lathe('upper', [(.42, 0), (.44, .12), (.25, .3), (.05, .35)], (x, 7.9 + h, s * 1.6), 8)
        box('red', .7, .8, .28, -19.2 + 1.0 + 2.2, 6.0, s * 3.14); box('hull', 1.5, .8, .8, -22.2, 5.25, s * 4.8); box('hull', 1.2, .9, .9, 21.0, 5.33, s * 4.4); cyl('gunmetal', .45, .45, (-23.6, 5.45, s * 4.4), (-23.6, 5.45, s * 5.2), 10)
        # decoy launchers on the quarters
        box('upper', 1.1, .7, 1.1, -29.6, 5.15, s * 3.9); [cyl('gunmetal', .13, .13, (-29.6 + a, 5.6, s * 3.9 + b), (-29.6 + a, 6.7, s * (3.9 + .75) + b), 6) for a in (-.35, 0, .35) for b in (-.2, .2)]
        # bollards and fairleads
        for x in (-30.6, -20.9, 22.6, 30.2):
            z = s * (deck_w(x) - .75); y = deck_y(x)
            for k in (-.28, .28): cyl('black', .15, .18, (x + k, y, z), (x + k, y + .5, z), 7)
    # tubes for the long cruise missiles, two a side, the rear pair firing over the front pair
    for s in (1, -1):
        for cx in (-13, 7): tube(cx, s)
    # foredeck: capstan, breakwater, chains
    y = deck_y(32); lathe('black', [(.5, 0), (.36, .3), (.36, .55), (.5, .75), (.2, .85)], (31.2, deck_y(31.2), 0), 10)
    for s in (1, -1):
        a, b = (29.4, 0), (27.6, s * 4.2); ya, yb = deck_y(29.4), deck_y(27.6)
        loft([(a[0], ya, 0), (a[0] - .1, ya, 0), (b[0] - .1, yb, b[1]), (b[0], yb, b[1])], [(a[0] + .3, ya + .85, 0), (a[0] + .2, ya + .85, 0), (b[0] + .1, yb + .5, b[1]), (b[0] + .2, yb + .5, b[1])], 'upper')
        strut('black', .09, (31.2, deck_y(31.2) + .12, s * .5), (32.8, deck_y(32.8) + .12, s * 1.5))
    # No staffs at bow or stern: they would stand in the gun sights. At sea she flies her flag from a gaff on the mast.
    strut('upper', .06, (-4.5, 18.2, 0), (-7.6, 19.6, 0)); strut('gunmetal', .02, (-7.5, 19.55, 0), (-4.5, 20.8, 0)); strut('gunmetal', .02, (-7.5, 19.55, 0), (-7.0, 10.9, 0))
    box('gunmetal', .2, .5, .3, -31.8, 5.1, 0)
    lamp(8.4, 8.05, 0); lamp(-20.5, 7.75, 0)
    # stairs from the main deck to the deckhouse roof
    for z in (-.4, .4): strut('gunmetal', .05, (-21.8, 4.85, z), (-20.0, 7.95, z))
    for i in range(1, 9): strut('gunmetal', .035, (-21.8 + i * .2, 4.85 + i * .345, -.4), (-21.8 + i * .2, 4.85 + i * .345, .4))
    # railings
    rail([(x, deck_y(x) + .2, s_w(x)) for x in (-31.8, -30, -28, -26, -24, -22, -20.5)]); rail([(x, deck_y(x) + .2, s_w(x)) for x in (20.8, 22.5, 24.5, 26.5, 28.5, 30.5, 32.5, 34.5, 36.5, 38.2, 39.6)])
    rail([(-19.7, 7.95, 2.85), (-17.6, 7.95, 2.85), (-15.6, 7.95, 2.85), (-13, 7.95, 2.85), (-11, 7.95, 2.85), (-9, 7.95, 2.85), (-6.4, 7.95, 2.85)]); rail([(-5.7, 10.85, 2.8), (-4, 10.85, 2.8), (-2, 10.85, 2.8), (0, 10.85, 2.8), (2, 10.85, 2.8), (4.2, 10.85, 2.8), (5.9, 10.85, 1.6)])
    rail([(-5.2, 17.6, 1.25), (-4, 17.6, 1.25), (-2.8, 17.6, 1.25)], .8)
s_w = lambda x: max(.05, deck_w(x) - .08)

def pane(x, y, z, nx, nz, r=.2):
    """A round window with its rim, on a wall that faces (nx, nz)."""
    cyl('gunmetal', r * 1.45, r * 1.3, (x - nx * .03, y, z - nz * .03), (x + nx * .05, y, z + nz * .05), 10, (False, True))
    with thin(): cyl('glass', r, r, (x, y, z), (x + nx * .07, y, z + nz * .07), 8, (False, True))
def steps(x, y0, y1, z, s, ahead=0):
    """Rungs up a wall."""
    for d in (-.22, .22): strut('gunmetal', .03, (x + d, y0, z + s * .16), (x + d, y1 + .7, z + s * .16))
    for i in range(int((y1 - y0) / .42)): strut('gunmetal', .024, (x - .22, y0 + .25 + i * .42, z + s * .16), (x + .22, y0 + .25 + i * .42, z + s * .16))
def lamp(x, y, z, s=0):
    box('gunmetal', .26, .1, .26, x, y, z); box('white', .2, .16, .2, x, y - .12, z)
def louvre(x, y, z, s, w=1.2, h=.8):
    box('dark', w, h, .06, x, y, z + s * .03); [box('upper', w, .06, .12, x, y - h / 2 + .1 + i * (h - .1) / 4, z + s * .08, s * .5) for i in range(4)]
    for d in (-1, 1): box('upper', .08, h + .1, .14, x + d * w / 2, y, z + s * .07)

def fittings():
    """Everything the crew has bolted on since she was built: doors' lamps, scuttles, pipes, lockers, reels, rigging."""
    import random
    any = random.Random(41)
    for s in (1, -1):
        w = s * 3.04
        for x in (-18.9, -15.9, -14.2, -11.8, -9.6, -1.4, .8, 5.0): pane(x, 6.75, w, 0, s)
        for x in (-4.9, -2.1): pane(x, 9.2, s * 2.95, 0, s, .17)
        for x, y in ((-16.6, 5.6), (-10.6, 5.7), (-.2, 5.55), (4.4, 5.7)): louvre(x, y, w, s)
        for x, y, a, b in ((-13.2, 5.6, .8, .7), (-12.2, 6.1, .5, .9), (-8.6, 5.5, .9, .6), (-7.6, 6.2, .5, .5), (1.6, 5.4, .6, .5), (6.2, 6.5, .6, .8), (-19.4, 5.5, .5, .8)):
            box(any.choice(('upper', 'gunmetal', 'upper')), a, b, .3, x, y, w + s * .13)
        for x in (-15.1, -8.05, 1.95, 5.75): cyl('gunmetal', .07, .07, (x, 4.85, w + s * .1), (x, 7.85, w + s * .06), 5, (False, False))
        for y, x0, x1 in ((7.6, -19.4, 6.8), (7.42, -19.4, -6)): box('gunmetal', x1 - x0, .07, .1, (x0 + x1) / 2, y, w + s * .03)   # cable trays under the eaves
        box('upper', 27.6, .1, .3, -6.2, 7.93, s * 3.1)   # a lip round the deckhouse roof, so rain runs clear
        steps(-7.0, 4.85, 7.9, w, s); steps(-5.2, 7.95, 10.7, s * 2.96, s)
        # a lifebuoy by each door, and a lamp over it
        for x, y, q in ((-16.4, 7.1, w), (3.7, 7.15, w)): lathe('red', [(.2, 0), (.38, 0), (.38, .09), (.2, .09)], (x, y - .1, q), 12, s * math.pi / 2)
        # bridge wings: an open platform with a windbreak, bearing compass and searchlight
        box('deck', 3.0, .1, 1.5, 3.4, 9.36, s * 3.6); box('upper', 3.0, 1.0, .07, 3.4, 9.9, s * 4.32); box('upper', .07, 1.0, 1.4, 4.86, 9.9, s * 3.62)
        for x in (2.2, 4.6): strut('upper', .07, (x, 9.3, s * 4.2), (x, 8.0, s * 3.0))
        cyl('upper', .1, .1, (3.0, 9.4, s * 3.8), (3.0, 10.35, s * 3.8), 6); lathe('white', [(.2, 0), (.22, .2), (.1, .3)], (3.0, 10.35, s * 3.8), 9)
        cyl('gunmetal', .07, .07, (4.3, 9.4, s * 3.9), (4.3, 10.4, s * 3.9), 5); lathe('gunmetal', [(.22, 0), (.34, .5), (.32, .56)], (4.05, 10.66, s * 3.9), 10, 0, 0, -math.pi / 2)
        with thin(): cyl('white', .29, .29, (4.61, 10.66, s * 3.9), (4.63, 10.66, s * 3.9), 10)
        # main deck: lockers, mooring ropes, vents
        for x, z in ((-30.4, 2.2), (-19.0, 5.2), (20.2, 5.0)): box('hull', 1.3, .75, .7, x, 5.2, s * z); box('gunmetal', 1.36, .06, .76, x, 5.6, s * z)
        for x, z in ((-28.6, 1.4), (27.2, 2.6)):
            y = deck_y(x); cyl('wood', .32, .32, (x, y + .5, s * z - .45), (x, y + .5, s * z + .45), 10)
            for d in (-.47, .47): cyl('gunmetal', .5, .5, (x, y + .5, s * z + d - .03), (x, y + .5, s * z + d + .03), 11)
        for x, z, h in ((-21.2, 2.2, 1.1), (23.2, 3.8, .8), (-28.4, 4.6, .8), (29, 2.4, .3)):
            y = deck_y(x) - .05; cyl('upper', .19, .19, (x, y, s * z), (x, y + h, s * z), 8, (False, False)); lathe('upper', [(.36, 0), (.38, .1), (.2, .26), (.04, .3)], (x, y + h, s * z), 9)
        for i in range(4): box('black', .55, .1, .24, 33.4 + i * .8, deck_y(33.4 + i * .8) + .13, s * (1.62 + i * .02 - i * .28))   # chain to the hawse
        # a fire hose along the deck edge, and drain spouts in the hull below
        strut('red', .05, *[(x, 5.0, s * (deck_w(x) - .5)) for x in (-19, -12, -5, 2, 8)])
        for x in (-27, -19.6, -11.4, -3.2, 5.4, 14.6): cyl('gunmetal', .09, .09, (x, 4.25, s * 6.1), (x, 4.18, s * 6.5), 6, (False, True))
        # rigging
        strut('gunmetal', .022, (-4, 19.2, s * 3.4), (-9.6, 10.9, s * 1.2)); strut('gunmetal', .022, (-4, 19.25, s * 2.2), (4.2, 10.9, s * 2.6))
        strut('gunmetal', .024, (-4.6, 20.8, s * .6), (-11, 17.0, s * .75), (-17.6, 13.4, s * .9), (-24, 10.2, s * 1.0), (-30.8, 7.4, s * .4))
        box('gunmetal', .16, .3, .16, -17.6, 13.4, s * .9)
        lamp(-3.4, 10.25, s * 3.1); lamp(2.6, 7.35, s * 3.2); lamp(-17.6, 7.4, s * 3.2)
        # boxes and a small dome round the mast foot
        box('upper', .9, .8, .6, -5.4, 11.3, s * 1.75); box('gunmetal', .7, 1.1, .5, -3.2, 11.4, s * 1.75); box('upper', .5, .5, .4, -4.4, 13.4, s * 1.45)
    # a small boat under its cover on the deckhouse roof, with a hand crane
    y = 8.35
    hullb = lambda k, h, m=1: [(-14.2 + a * 2.1 * m, h, 1.05 * 0 + b * .78 * k) for a, b in ((-1, -.8), (.3, -1), (.8, -.55), (1.05, 0), (.8, .55), (.3, 1), (-1, .8))]
    loft(hullb(.55, y, .9), hullb(1, y + .62), 'white', (True, False)); loft(hullb(1.06, y + .6, 1.03), hullb(1.06, y + .7, 1.03), 'gunmetal', (False, True)); loft(hullb(.96, y + .7, .98), hullb(.3, y + 1.15, .8), 'canvas', (False, True))
    for x in (-15.4, -13.2): box('wood', .16, .5, 1.3, x, 8.16, 0)
    cyl('upper', .14, .1, (-12.6, 7.95, 1.5), (-12.6, 10.6, 1.5), 7); strut('upper', .08, (-12.6, 10.5, 1.5), (-14.8, 11.1, .4)); strut('gunmetal', .02, (-14.8, 11.1, .4), (-14.6, 9.4, 0))
    # platforms on the mast get a rim, and a ladder runs up its back
    for y, a in ((17.55, 1.3), (20.85, .95)):
        for d in (-1, 1): box('gunmetal', a * 2, .1, .06, -4, y + .08, d * a); box('gunmetal', .06, .1, a * 2, -4 + d * a, y + .08, 0)
    for z in (-.2, .2): strut('gunmetal', .028, (-6.45, 10.9, z), (-5.75, 15.2, z), (-4.75, 20.8, z))
    for i in range(16): t = i / 16; x = -6.45 + .7 * min(1, t * 2.3) + 1.0 * max(0, t - .435) / .565; strut('gunmetal', .022, (x, 11.1 + 9.6 * t, -.2), (x, 11.1 + 9.6 * t, .2))
    # a compass on the bridge roof
    cyl('upper', .16, .16, (4.9, 10.8, 0), (4.9, 11.7, 0), 7); lathe('white', [(.24, 0), (.26, .22), (.1, .36)], (4.9, 11.7, 0), 9)
    # spray guards and tie-downs on the stern
    for x in (-30.6, -28.4): box('gunmetal', .5, .07, .5, x, 4.9, 0)
    lathe('black', [(.42, 0), (.3, .25), (.3, .5), (.42, .7), (.2, .78)], (-30.2, 4.86, 0), 10)

def rail(pts, h=1.05):
    for s in (1, -1):
        p = [(x, y, z * s) for x, y, z in pts]
        for x, y, z in p: strut('upper', .035, (x, y, z), (x, y + h, z))
        for k in (1, .55): strut('upper', .026, *[(x, y + h * k, z) for x, y, z in p])

def tube(cx, s):
    a, R, L, cy, cz = .2, 1.42, 13, 8.0, s * 4.8; P = lambda t, up=0: (cx + math.cos(a) * t - math.sin(a) * up, cy + math.sin(a) * t + math.cos(a) * up, cz)
    cyl('tube', R, R, P(-L / 2), P(L / 2), 22, (True, False))
    for i in range(7): t = -L / 2 + .25 + i * (L - .5) / 6; cyl('tube', R + .15, R + .15, P(t - .12), P(t + .12), 22)
    # domed lids, front and back
    lathe('red', [(R + .1, 0), (R + .1, .22), (R * .8, .5), (R * .4, .66), (.05, .7)], P(L / 2), 22, 0, 0, a - math.pi / 2); lathe('tube', [(R, 0), (R, .15), (R * .75, .42), (.05, .55)], P(-L / 2), 22, 0, 0, a + math.pi / 2)
    for t in (-L * .36, 0, L * .3):  # cradles down to the deck
        x, y, _ = P(t, -R * .8); h = y - 4.85
        if h > .15: box('upper', .5, h + .5, 2.0, x, 4.85 + h / 2, cz, taper=.85)
    for i in range(5): t = -L * .4 + i * L * .2; box('tube', .5, .3, .3, *P(t, R + .1), 0, 0, a)
    strut('gunmetal', .05, (P(-L * .45)[0], P(-L * .45)[1] + .3, cz - s * 1.5), (P(L * .45)[0], P(L * .45)[1] + .3, cz - s * 1.5))

def guns():
    """Two alike: a rounded house with twin stubby barrels. Both rest pointing at the bow; the game turns the stern one aft."""
    for name, x, y0, y in (('gun_bow', 25, 4.9, 5.6), ('gun_stern', -26, 4.8, 5.9)):
        cyl('upper', 1.95, 1.8, (x, y0, 0), (x, y, 0), 20)
        with part(name):
            prof = [(1.62, 0), (1.66, .5), (1.62, 1.0), (1.45, 1.5), (1.12, 1.92), (.62, 2.2), (.08, 2.3)]
            lathe('upper', prof, (x, y, 0), 22); lathe('upper', [(.34, 0), (.36, .22), (.22, .36), (.04, .4)], (x - .55, y + 2.05, -.55), 9)
            box('upper', .5, .8, 1.1, x - 1.6, y + .75, 0)
            for z in (-.42, .42):  # a dark slot up the front of the house, so the barrels can tip from -10 to +80 degrees
                w = .15; rows = [(math.sqrt(max(.0001, r * r - z * z)) + .025, h + .01) for r, h in [(1.65, .62), (1.62, 1.0), (1.45, 1.5), (1.12, 1.92), (.62, 2.2)]]
                pts = [(x + a, y + h, z + k * w) for a, h in rows for k in (-1, 1)]
                add(pts, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(rows) - 1)], 'dark', None)
            with part(name + '_barrels'):
                for z in (-.42, .42):
                    p = lambda t: (x + t, y + 1.05, z); cyl('gunmetal', .13, .13, p(.2), p(2.3), 9); cyl('gunmetal', .085, .07, p(2.3), p(3.5), 8); cyl('gunmetal', .115, .115, p(3.4), p(3.75), 8)
                    for t in (1.9, 2.15, 2.4): cyl('gunmetal', .155, .155, p(t), p(t + .08), 9)
                box('gunmetal', .16, .1, .84, x + 2.2, y + 1.05, 0)

def radar():
    with part('radar'):  # a curved lattice dish, turning on the mast top
        cyl('gunmetal', .22, .3, (-4, 21.3, 0), (-4, 21.75, 0), 8); n = 8; Z = [-2.7 + i * 5.4 / n for i in range(n + 1)]
        at = lambda z, v: (-4 + .55 - z * z * .13 - (v * v) * .35, 22.35 + v * .8, z)
        for v in (-1, -.5, 0, .5, 1): strut('upper', .05 if abs(v) == 1 else .03, *[at(z, v) for z in Z])
        for z in Z: strut('upper', .04, *[at(z, v) for v in (-1, 0, 1)])
        # a see-through mesh would flicker on a phone, so slats stand in for it
        with thin():
            for v in (-.75, -.25, .25, .75): 
                for z, y in zip(Z, Z[1:]): q = [at(z, v - .15), at(y, v - .15), at(y, v + .15), at(z, v + .15)]; loft(q, [(a - .05, b, c) for a, b, c in q], 'upper')
        strut('gunmetal', .06, (-4, 21.7, 0), (-5.6, 21.9, 0), (-5.75, 22.3, 0)); box('gunmetal', .3, .35, .7, -5.7, 22.35, 0); strut('gunmetal', .06, (-4, 21.7, 0), (-3.5, 22.3, 0))

def build(): hull(); launcher(); upper(); fittings(); guns(); radar()

def sharp(vs): return all(abs(v.z - 5.62) < .01 and 9 < v.x < 20.5 for v in vs)   # faces that earn finer paint: the launcher top

# What paint.py needs to know about this ship. shell: which points are the outside of the hull.
LOOK = dict(shell=lambda x, y, z: (np.abs(z) > 3.2) | (x > 20) | (x < -31) | (y < .6), number='417', number_at=(21.6, 1.75, 2.3), draught_x=34.0,
            portholes=(-27.5, -24.5, 11.4, 14.2, 17.6), porthole_y=3.85, gun_rings=(25, -26), scuppers=(-30, 31, 3.35), anchor_x=32.4)
def armour(P): return P.is_('upper') & (P.ny > .7) & (P.y > 5.5) & (P.y < 5.7) & (P.x > 9.4) & (P.x < 20) & (np.abs(P.z) < 3)
def marks(P):
    """Lid numbers, the striped edge of the launcher and the walkway lines. P is paint.py itself."""
    top = P.ny > .7
    for i, (hx, hy, hz) in enumerate(HATCH):
        m = P.stencil(str(i + 1)); P.stamp(m, (hz + .3 - P.z) / .6, (hx + 1.55 - P.x) / .85, P.is_('hatch', 'red') & top & (P.y < 6.1), '#1f2426' if i < 4 else '#d8d6c6', .85)
    block = armour(P)
    d = np.minimum(np.minimum(P.x - 9.5, 19.9 - P.x), 2.95 - np.abs(P.z)); P.mix('#c9a031', block * P.step(.34, .30, d) * P.step(.05, .09, d) * .9); P.mix('#24282a', block * P.step(.34, .30, d) * P.step(.05, .09, d) * (np.mod((P.x + P.z) / .55, 1) > .5) * .92)
    P.mix('#c9b98a', P.deck * (P.step(.07, .04, np.abs(np.abs(P.z) - 3.75)) * (P.x > 8.4) * (P.x < 21.6)) * P.wear_paint * .75)
def soot(P):
    """Soot on the funnel and the transom exhausts, scorch marks round the hatches."""
    P.mix('#15171a', (P.is_('upper', 'black') & (P.x < -8) & (P.x > -13) & (P.y > 8)) * P.step(9.4, 10.6, P.y + (P.mid - .5)) * .7); P.mix('#17191a', P.shell * (P.x < -31) * P.step(.9, .2, np.min([np.hypot(P.y - 3.2, P.z - k) for k in (-3.1, 0, 3.1)], 0) / 1.9) * .85)
    nearmuzzle = np.min([np.hypot(P.x - (hx + 1.1), P.z - hz) for hx, _, hz in HATCH], 0); P.mix('#2a2a28', ((armour(P) | P.is_('hatch', 'red') & (P.y < 6.2) & (P.y > 5))) * P.step(.46, .66, P.fbm(.8, 1, 4)) * .45)
