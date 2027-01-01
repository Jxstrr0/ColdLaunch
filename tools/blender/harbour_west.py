"""The Western side's home port. The same rules as harbour.py, and the same names for the pieces harbour.js needs, so either file will do.
Brick and slate, blue cranes, a boat hall, and a village with a church going up the hill behind."""
import numpy as np
import harbour as E, shore_west
from harbour import *
from shore import R, rr, PIVOT, PARENT
EMPTY = shore.EMPTY
shore_west.BURNT = []
SLOPE = 3   # what stands on the hill has this much footing under its floor

def repaint(f, **to):
    """One of the Eastern port's pieces in other colours."""
    i = len(S.PAINT); f()
    for k in range(i, len(S.PAINT)): S.PAINT[k] = S.PAINTS.index(to.get(S.PAINTS[S.PAINT[k]], S.PAINTS[S.PAINT[k]]))
def pitched(w, d, y0, y1, paint='dark', over=.7, gables='brick'):
    """A roof with its ridge along x, and the end walls under it."""
    k = (y1 - y0) / d
    for s in (-1, 1):
        a = [(-w - over, y0 - k * over, s * (d + over)), (w + over, y0 - k * over, s * (d + over)), (w + over, y1, 0), (-w - over, y1, 0)]; loft(a, [(x, y + .25, z) for x, y, z in a], paint)
        add([(s * w, y0 - .1, -d), (s * w, y0 - .1, d), (s * w, y1 - .05, 0)], [(0, 1, 2)[::-s]], gables, None)
    box('gunmetal', 2 * w + 2 * over, .2, .5, 0, y1 + .24, 0)
def stack(x, y, z, h=2.6, w=1.5):
    box('brick', w, h, .9, x, y + h / 2, z); box('concrete', w + .2, .2, 1.1, x, y + h, z); [cyl('brick', .17, .15, (x + k, y + h, z), (x + k, y + h + .7, z), 7) for k in (-w * .28, w * .28)]
def sash(x, y, z, w=1.2, h=1.8):   # a white window in a wall facing the water, with its bars
    box('white', w + .35, h + .35, .26, x, y, z); box('glass', w, h, .34, x, y, z); box('white', .09, h, .4, x, y, z); box('white', w, .09, .4, x, y, z)

def quay():
    box('concrete', 30, UP, 14, 0, UP / 2, -7); box('concrete', 30, .3, 1.1, 0, UP + .1, -.5)
    for x in (-10, 5): lathe('dark', [(.5, 0), (.34, .2), (.28, .6), (.62, .8), (.6, 1.0), (.1, 1.05)], (x, UP + .24, -.7), 9)
    for k in range(10): cyl('wood', .28, .26, (-13.5 + k * 3, 0, .32), (-13.5 + k * 3, UP + .35, .32), 7)   # timber piles for her to lean on
    for y in (UP - .7, UP - 2.9): box('wood', 30, .4, .3, 0, y, .72)
    for z in (-4, -10.5): box('gunmetal', 30, .1, .14, 0, UP + .04, z)
def light():   # white, with one blue band
    repaint(E.light, red='white'); y = UP + 1.1; cyl('blue', 1.33, 1.17, (0, y + 3.3, 0), (0, y + 5.8, 0), 12, (False, False)); lathe('dark', [(1.1, 0), (1.12, .15), (.55, .78), (.1, 1.2)], (0, y + 10.9, 0), 10)
def crane(): repaint(E.crane, yellow='blue', tin='white')
def warehouse():   # three brick gables side by side, each with its hoist over a column of loading doors
    d = 10
    for i in (-1, 0, 1):
        c, w, h, t = i * 14, 7, 10.4, 15.6; a = [(c - w, -d), (c + w, -d), (c + w, d), (c - w, d)]; house('brick', a, 0, a, h, (False, False)); house('concrete', [(c + (x - c) * 1.01, z * 1.01) for x, z in a], 0, [(c + (x - c) * 1.01, z * 1.01) for x, z in a], .7, (False, True))
        for s in (-1, 1):
            add([(c - w, h, s * d), (c + w, h, s * d), (c, t, s * d)], [(0, 1, 2)[::s]], 'brick', None)
            r = [(c + s * w, h - .1, -d - .5), (c + s * w, h - .1, d + .5), (c, t, d + .5), (c, t, -d - .5)]; loft(r, [(x, y + .25, z) for x, y, z in r], 'dark')
            strut('white', .16, (c + s * (w - .1), h - .1, d + .5), (c, t + .05, d + .5))
        for y, k in ((2.1, 3.9), (6, 2.9), (9.6, 2.7)): box('concrete', 3.3, .25, .5, c, y + k / 2 + .1, d + .1); box('blue', 2.8, k, .2, c, y, d + .08); box('white', .1, k, .26, c, y, d + .09)
        box('gunmetal', .3, .4, 2.6, c, 13, d + .9); strut('black', .05, (c, 12.9, d + 2), (c, 8, d + 2)); box('black', .4, .5, .3, c, 7.8, d + 2)
        for x in (-4.6, 4.6):
            for y in (2.4, 6, 9): sash(c + x, y, d + .05, 1.5, 1.7); box('glass', 1.5, 1.6, .1, c + x, y, -d - .03)
    for x in (-7, 7): strut('gunmetal', .1, (x, 0, d + .15), (x, 10.3, d + .15))
    crates(-7, d + 2.6, 4); drums(8, d + 1.6, 6)
def works():   # the boat hall: a great curved roof over tall doors, one of them open
    w, d, n = 15, 19, 12; arc = [(-w * math.cos(i * math.pi / n), 5 + 9.5 * math.sin(i * math.pi / n)) for i in range(n + 1)]
    for s in (-1, 1): box('brick', .6, 5.2, 2 * d, s * w, 2.6, 0); [box('glass', .2, 1.7, 3, s * (w + .25), 3.3, z) for z in range(-15, 16, 6)]
    for (x0, y0), (x1, y1) in zip(arc, arc[1:]): loft([(x0, y0, -d - .6), (x0, y0, d + .6), (x1, y1, d + .6), (x1, y1, -d - .6)], [(x0 * 1.02, y0 + .2, -d - .6), (x0 * 1.02, y0 + .2, d + .6), (x1 * 1.02, y1 + .2, d + .6), (x1 * 1.02, y1 + .2, -d - .6)], 'tin')
    for s in (-1, 1): add([(0, 5, s * d)] + [(x, y, s * d) for x, y in arc], [((0, i + 2, i + 1) if s > 0 else (0, i + 1, i + 2)) for i in range(n)], 'white', None); box('brick', 2 * w, 5.1, .5, 0, 2.55, -d) if s < 0 else None
    for x in (-11.3, 11.3): box('white', 7, 5.1, .5, x, 2.55, d)
    box('black', 15.4, 9, .2, 0, 4.5, d + .1)
    for x in (-5.8, -2, 6): box('blue', 3.7, 8.8, .25, x, 4.4, d + .35); box('white', 3.7, .2, .3, x, 5.6, d + .4); [box('glass', 1, .9, .3, x + k, 7.1, d + .4) for k in (-.9, .9)]
    box('gunmetal', 16.4, .4, .5, 0, 9.1, d + .4); cyl('glass', 1.5, 1.5, (0, 11.8, d), (0, 11.8, d + .15), 14); [box('glass', 2.2, .1, 30, x, y, 0, 0, 0, a) for x, y, a in ((-5.6, 14.1, .22), (5.6, 14.1, -.22))]
    box('wood', 2.6, .9, 9, 2.1, .5, d + 5); loft([(1.1, 1, d + 1), (3.1, 1, d + 1), (2.9, 1, d + 8), (2.1, 1.3, d + 10), (1.3, 1, d + 8)], [(.7, 2.4, d + 1), (3.5, 2.4, d + 1), (3.4, 2.6, d + 8), (2.1, 3, d + 11), (.8, 2.6, d + 8)], 'white')   # a ship's boat on its cradle
def office():   # the harbour office: three floors of brick, a hipped slate roof and a white clock turret
    y = E.rooms(15, 6, 3, 2.9, 'brick'); a = [(-15.8, -6.8), (15.8, -6.8), (15.8, 6.8), (-15.8, 6.8)]; loft([(x, y - .2, z) for x, z in a], [(-10.5, y + 4, -.4), (10.5, y + 4, -.4), (10.5, y + 4, .4), (-10.5, y + 4, .4)], 'dark')
    for s in (-1, 1): [box('white', .9, .5, .3, s * 14.7, .9 + i * .9, 6.02) for i in range(10)]; stack(s * 11.6, y + 1.2, 0, 4)
    box('white', 5.6, y, .5, 0, y / 2, 6.1); add([(-3.4, y, 6.5), (3.4, y, 6.5), (0, y + 2, 6.5)], [(0, 1, 2)], 'white', None); loft([(-3.4, y - .1, 5), (-3.4, y - .1, 6.6), (0, y + 2, 6.6), (0, y + 2, 2)], [(-3.6, y + .1, 5), (-3.6, y + .1, 6.8), (0, y + 2.25, 6.8), (0, y + 2.25, 2)], 'dark'); loft([(3.4, y - .1, 5), (3.4, y - .1, 6.6), (0, y + 2, 6.6), (0, y + 2, 2)], [(3.6, y + .1, 5), (3.6, y + .1, 6.8), (0, y + 2.25, 6.8), (0, y + 2.25, 2)], 'dark')
    door(0, .3, 6.42, 0, 1, 2, 2.9, 'blue'); [sash(0, h, 6.4, 1.6, 1.9) for h in (5.6, 8.7)]; box('concrete', 4.6, .5, 3, 0, .2, 7.8); [cyl('white', .2, .18, (x, .4, 8.4), (x, 3.7, 8.4), 9) for x in (-1.7, 1.7)]; box('white', 4.4, .35, 2.8, 0, 3.8, 7.6)
    box('white', 3.4, 3.6, 3.4, 0, y + 5.4, 0)
    for nx, nz in ((1, 0), (-1, 0), (0, 1)): cyl('black', 1.1, 1.1, (nx * 1.7, y + 5.6, nz * 1.7), (nx * 1.76, y + 5.6, nz * 1.76), 16); cyl('white', .98, .98, (nx * 1.76, y + 5.6, nz * 1.76), (nx * 1.8, y + 5.6, nz * 1.8), 16)
    with thin(): cyl('black', .07, .05, (0, y + 5.6, 1.85), (.4, y + 6.1, 1.85), 3); cyl('black', .05, .05, (0, y + 5.6, 1.85), (-.2, y + 6.4, 1.85), 3)
    box('white', 4, .3, 4, 0, y + 7.3, 0); lathe('dark', [(2, 0), (1.9, .5), (1.3, 1.5), (.5, 2.3), (.08, 3.6)], (0, y + 7.4, 0), 8); strut('gunmetal', .06, (0, y + 10.8, 0), (0, y + 13, 0)); box('gunmetal', 1.3, .3, .05, .2, y + 12.4, 0); strut('white', .1, (-20, 0, 8), (-20, 15, 8)); strut('white', .07, (-22, 11.5, 8), (-18, 11.5, 8))
def barracks():   # a terrace, chimneys all along it
    y = E.rooms(20, 5.5, 3, 2.7, 'brick'); pitched(20.4, 6, y - .1, y + 4.4); [stack(x, y + 3, 0, 2.6) for x in (-20, -10, 0, 10, 20)]; door(0, .3, 5.6, 0, 1, 2, 2.6, 'blue'); box('white', 3, .3, 1.6, 0, 3.3, 6.2); box('white', 40.2, .3, .2, 0, 3.9, 5.55)
def trolley(): repaint(E.trolley, red='white', olive='gunmetal', dark='blue')
def lorry(): repaint(E.lorry, olive='blue', canvas='tin')
def cottage():   # one house of the village, on its footing
    w, d, y = 5.2, 3.6, SLOPE; a = [(-w, -d), (w, -d), (w, d), (-w, d)]; box('concrete', 2 * w + .4, y, 2 * d + .4, 0, y / 2, 0); house('white', a, y, a, y + 4.8, (False, False))
    k = 3.3 / d
    for s in (-1, 1): r = [(-w - .4, y + 4.5, s * (d + .35)), (w + .4, y + 4.5, s * (d + .35)), (w + .4, y + 8, 0), (-w - .4, y + 8, 0)]; loft(r, [(p, q + .22, z) for p, q, z in r], 'dark'); add([(s * w, y + 4.7, -d), (s * w, y + 4.7, d), (s * w, y + 8, 0)], [(0, 1, 2)[::-s]], 'white', None); stack(s * (w - .7), y + 7, 0, 2.1, 1.1)
    door(-.9, y, d, 0, 1, 1, 2.1, 'blue'); [sash(x, h, d, .95, 1.2) for x, h in ((-3.3, y + 1.5), (2, y + 1.5), (-3.3, y + 3.9), (2, y + 3.9))]; [box('glass', 1, 1.1, .1, x, y + 3.7, -d - .02) for x in (-3, 3)]
def cottage_red(): repaint(cottage, white='brick', dark='tin')
def church():
    y = SLOPE; box('concrete', 27, y, 11, 1, y / 2, 0); a = [(-7, -4.6), (14, -4.6), (14, 4.6), (-7, 4.6)]; house('sand', a, y, a, y + 6.6, (False, False))
    for s in (-1, 1):
        r = [(-7, y + 6.4, s * 5.1), (14.5, y + 6.4, s * 5.1), (14.5, y + 12, 0), (-7, y + 12, 0)]; loft(r, [(p, q + .25, z) for p, q, z in r], 'dark')
        for x in (-4, .5, 5, 9.5): box('black', 1.3, 3.2, .1, x, y + 3.4, s * 4.63); box('sand', .8, 5, .9, x + 2.2, y + 2.5, s * 4.9, taper=.8)
    add([(14, y + 6.6, -4.6), (14, y + 6.6, 4.6), (14, y + 12, 0)], [(2, 1, 0)], 'sand', None); box('sand', 6.4, 17, 6.4, -9.6, y + 8.5, 0); [box('concrete', 6.8, .4, 6.8, -9.6, y + h, 0) for h in (6, 12, 17)]
    for nx, nz in ((-1, 0), (0, 1), (0, -1)): box('black', 1.6 if nz else .1, 2.8, .1 if nz else 1.6, -9.6 + nx * 3.22, y + 14.3, nz * 3.22)
    for i in (-1, 1): [box('sand', .9, 1.6, .9, -9.6 + i * 2.9, y + 17.9, k * 2.9, taper=.3) for k in (-1, 1)]
    loft([(-9.6 + i, y + 17.2, k) for i, k in ((-2.9, -2.9), (2.9, -2.9), (2.9, 2.9), (-2.9, 2.9))], [(-9.6 + i, y + 29, k) for i, k in ((-.08, -.08), (.08, -.08), (.08, .08), (-.08, .08))], 'dark'); strut('gunmetal', .07, (-9.6, y + 29, 0), (-9.6, y + 31, 0)); door(-12.8, y, 0, -1, 0, 2, 3, 'wood')
ALL = [quay, E.quay_end, E.mole, light, crane, warehouse, works, office, barracks, E.tanks, trolley, E.lamp, lorry, E.stores, cottage, cottage_red, church]
def build():
    global FIXED
    for f in ALL:
        with piece(f.__name__): f()
    FIXED = [p for p in PIVOT if p not in PARENT]
def sharp(vs): return False
def density(name, paint): return .6 if name.startswith(('cottage', 'church')) else E.density(name, paint)
def weather(P):
    shore_west.weather(P)
    # slate doesn't rust: lay the roofs again in courses, no two slates quite the same, with a little moss
    roof = P.is_('dark') & (P.ny > .2); seam, a, b = P.grid(P.x, P.z, .6, .42, .05, .5)
    c = P.hexc('#3b444b')[None] * (.78 + .44 * P.cell(a, b, 2))[:, None] * (1 - .35 * seam)[:, None]; c = c + (P.hexc('#4d5238')[None] - c) * (P.step(.55, .75, P.mid) * .35)[:, None]
    P.c = np.where(roof[:, None], c * (.55 + .5 * np.clip(P.shade, 0, 1))[:, None], P.c); P.H += np.where(roof, -seam * .6, 0)
