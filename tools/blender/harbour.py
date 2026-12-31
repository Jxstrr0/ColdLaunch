"""The home port, in pieces that src/world/harbour.js sets out along the quay: quay wall, breakwater, crane, sheds and so on.
Water is on the +z side, so every front faces +z. y = 0 is the yard, except for the quay and the breakwater: they are built
6 m higher, because the baker throws away anything under the ground, and the game lets them down again."""
import shore, shapes as S
from shore import *
from shore import R, rr
shore.WRECKS = []   # nothing here is burnt
UP = 6

def quay():   # 30 m of wall. The front face is z = 0
    box('concrete', 30, UP, 14, 0, UP / 2, -7); box('concrete', 30, .35, 1.3, 0, UP + .12, -.6)
    for x in (-10, 5): lathe('black', [(.42, 0), (.3, .25), (.26, .7), (.5, .85), (.45, 1.05), (.1, 1.12)], (x, UP + .28, -.7), 9)
    for x in (-12, -4, 4, 12):   # old tyres hung over the side
        for y in (UP - 1.1, UP - 2.5): cyl('black', .75, .75, (x, y, .02), (x, y, .5), 10); cyl('dark', .36, .36, (x, y, .5), (x, y, .53), 8)
    for z in (-4, -10.5): box('gunmetal', 30, .1, .14, 0, UP + .04, z)
    with thin():
        for s in (-.3, .3): cyl('yellow', .05, .05, (0 + s, UP + .5, .12), (0 + s, UP - 4.5, .12), 4)
        for k in range(12): cyl('yellow', .035, .035, (-.3, UP - k * .4, .12), (.3, UP - k * .4, .12), 3)
def quay_end():   # steps down to the water, and a wooden landing
    box('concrete', 10, UP, 14, 0, UP / 2, -7)
    for k in range(6): box('concrete', 1.4, UP - .7 * k, 3, 5.6 + 1.2 * k, (UP - .7 * k) / 2, -2)
    box('wood', 14, .25, 3.4, 12, UP - 1.7, 1.2)
    for x in (6, 10, 14, 18):
        for z in (-.2, 2.7): cyl('wood', .22, .2, (x, 0, z), (x, UP - .8, z), 7)
def mole():   # 30 m of breakwater along x: a concrete back with broken blocks tipped down both sides
    box('concrete', 30, UP + .6, 4.6, 0, (UP + .6) / 2, 0); box('concrete', 30, 1.1, .8, 0, UP + 1.1, 1.9)
    for s in (-1, 1):
        for _ in range(30): t = R.random(); k = rr(1.5, 2.7); box('concrete', k, k * rr(.7, 1), k * rr(.7, 1.1), rr(-15, 15), UP - .6 - t * 4.2, s * (2.6 + t * 4.6), rr(-.7, .7), rr(0, 6), rr(-.7, .7), .9)
def light():   # the pierhead light
    lathe('concrete', [(4.2, 0), (4.2, UP + .9), (3.9, UP + 1.1)], (0, 0, 0), 12); y = UP + 1.1
    for i, c in enumerate(('red', 'white', 'red', 'white')): a, b = 1.55 - i * .16, 1.55 - (i + 1) * .16; cyl(c, a, b, (0, y + i * 2.3, 0), (0, y + (i + 1) * 2.3, 0), 12, (False, i == 3))
    y += 9.2; cyl('red', 1.5, 1.5, (0, y, 0), (0, y + .22, 0), 12); cyl('glass', .75, .75, (0, y + .2, 0), (0, y + 1.7, 0), 8); lathe('red', [(1.0, 0), (1.05, .15), (.5, .7), (.08, 1.1)], (0, y + 1.7, 0), 10); rail('white', [(1.35 * math.cos(a), y + .2, 1.35 * math.sin(a)) for a in [i * math.pi / 4 for i in range(9)]], .95); door(0, UP + 1.1, 1.5, 0, 1, .9, 2, 'dark')
def crane():   # it stands on the two rails: feet at z = -4 and -10.5 of the quay, so its own middle is z = 0
    for x in (-4, 4):
        for z in (-3.25, 3.25): box('gunmetal', 2.6, .8, .6, x, .5, z); box('yellow', .75, 9, .75, x * .9, 5.2, z * .93, z * .012, 0, x * .012)
        box('yellow', .7, .8, 7.2, x * .87, 9.8, 0); box('yellow', .4, .4, 6.4, x * .93, 4.4, 0)
    for z in (-3, 3): box('yellow', 7.6, .8, .7, 0, 9.8, z); strut('yellow', .12, (-3.7, 1.2, z), (3.4, 9.2, z)); strut('yellow', .12, (3.7, 1.2, z), (-3.4, 9.2, z))
    box('dark', 8.4, .25, 7.4, 0, 10.3, 0); cyl('gunmetal', 1.6, 1.6, (0, 10.3, 0), (0, 11.2, 0), 12)
    with moving('jib', (0, 11.2, 0), 'crane'):
        box('yellow', 4, 3.4, 6.4, 0, 12.9, -1.8, 0, 0, 0, .96); box('tin', 4.3, .2, 6.8, 0, 14.7, -1.8); box('concrete', 3.6, 1.8, 1.6, 0, 12.2, -5.7); box('yellow', 1.9, 2.2, 1.9, 2.7, 12.6, 1.6); box('glass', 1.95, 1.1, .1, 2.7, 13, 2.56); box('glass', .1, 1.1, 1.6, 3.67, 13, 1.6)
        a, b = (0, 12.6, 1.4), (0, 27, 17.5)
        at = lambda t, u, v: (u * (1.1 - .75 * t), a[1] + (b[1] - a[1]) * t + v * (1 - .55 * t) * .74, a[2] + (b[2] - a[2]) * t - v * (1 - .55 * t) * .67)
        with thin():
            for u in (-1, 1):
                for v in (-.8, .8): cyl('yellow', .13, .1, at(0, u, v), at(1, u, v), 4)
            for k in range(9):
                t, w = k / 9, (k + 1) / 9
                for u in (-1, 1): cyl('yellow', .06, .06, at(t, u, -.8), at(w, u, .8), 3); cyl('yellow', .06, .06, at(w, u, .8), at(w, u, -.8), 3)
                for v in (-.8, .8): cyl('yellow', .06, .06, at(t, -1, v), at(w, 1, v), 3)
            for u in (-1, 1): cyl('yellow', .11, .11, (u, 14.6, -1), (u * .3, 20.5, -1.8), 4); cyl('dark', .05, .05, (u * .3, 20.5, -1.8), (u * .3, 26.8, 17), 3); cyl('dark', .05, .05, (u * .3, 20.5, -1.8), (u, 14.6, -4.8), 3)
            cyl('dark', .05, .05, (0, 26.8, 17.4), (0, 9.5, 17.4), 3)
        box('red', .8, 1.1, .5, 0, 9.2, 17.4); box('gunmetal', .25, .9, .25, 0, 8.3, 17.4)
def warehouse():
    w, d = 21, 9; a = [(-w, -d), (w, -d), (w, d), (-w, d)]; house('concrete', a, 0, a, 1.2, (False, False)); house('tin', a, 1.2, a, 8.4, (False, False))
    for s in (-1, 1): add([(s * w, 8.4, -d), (s * w, 8.4, d), (s * w, 12, 0)], [(0, 1, 2)[::-s]], 'tin', None)
    for s in (-1, 1): box('tin', 2 * w + 1, .22, 10.1, 0, 10.1, s * 4.75, s * .375)
    for x in (-13, 0, 13): box('black', 7, 6.2, .1, x, 3.1, d + .02); box('olive', 3.6, 6, .2, x - 2.6, 3, d + .15); box('olive', 3.6, 6, .2, x + (2.6 if x else 4.6), 3, d + .15); box('gunmetal', 8.6, .25, .3, x, 6.35, d + .2)
    for x in range(-18, 19, 4): box('glass', 2.2, 1, .1, x, 7.4, d + .03); box('glass', 2.2, 1, .1, x, 7.4, -d - .03)
    for x in (-14, -5, 5, 14): lathe('tin', [(.7, 0), (.7, .9), (1.2, 1.1), (1.1, 1.6), (.2, 2)], (x, 11.6, 0), 9)
    crates(-8, d + 2.4, 5); drums(5.5, d + 1.4, 8)
def works():   # where engines are mended: a roof like saw teeth, tall windows and a chimney
    w, d = 16, 11; a = [(-w, -d), (w, -d), (w, d), (-w, d)]; house('red', a, 0, a, 7, (False, False)); house('concrete', [(x * 1.01, z * 1.01) for x, z in a], 0, [(x * 1.01, z * 1.01) for x, z in a], .9, (False, True)); box('concrete', 2 * w + .5, .5, 2 * d + .5, 0, 7.1, 0)
    for i in range(4):
        x = -w + 8 * i; p = lambda s: [(x, 7.3, s * d), (x + 8, 7.3, s * d), (x, 10.8, s * d)]; loft(p(-1), p(1), 'tin'); box('glass', .1, 2.6, 2 * d - 1.4, x - .04, 9.1, 0)
        for k in range(8): box('white', .16, 2.8, .14, x - .06, 9.1, -d + 1.2 + k * 2.8)
    for x in (-13, -8.5, -4, 4, 8.5, 13): box('concrete', 2.9, 4.4, .2, x, 3.9, d + .02); box('glass', 2.5, 4, .26, x, 3.9, d + .04); [box('white', .1, 4, .3, x + k, 3.9, d + .05) for k in (-.6, .6)]; box('white', 2.5, .1, .3, x, 4.4, d + .05)
    box('olive', 4.4, 5, .25, 0, 2.5, d + .1); cyl('red', 1.7, 1.15, (12, 0, -d - 3), (12, 25, -d - 3), 12, (False, False)); cyl('concrete', 1.4, 1.4, (12, 24.6, -d - 3), (12, 25.4, -d - 3), 12); cyl('black', .95, .95, (12, 25.4, -d - 3), (12, 25.45, -d - 3), 10); box('red', 5, 3.4, 4, 12, 1.7, -d - 2)
def rooms(w, d, floors, step, paint='white', h=3.2):
    a = [(-w, -d), (w, -d), (w, d), (-w, d)]; T = floors * h + .5; house('concrete', [(x * 1.01, z * 1.02) for x, z in a], 0, [(x * 1.01, z * 1.02) for x, z in a], .8, (False, True)); house(paint, a, .5, a, T, (False, False)); box('concrete', 2 * w + .9, .4, 2 * d + .9, 0, T + .1, 0)
    n = int(2 * (w - 1.2) / step)
    for f in range(floors):
        for i in range(n + 1):
            x = -n * step / 2 + i * step
            for s in (-1, 1):
                if f or s < 0 or abs(x) > 2.2: window(x, .6 + f * h + 1.7, s * d, 0, s, 1.3, 1.5)
        for z in (-d / 2, d / 2):
            for s in (-1, 1): window(s * w, .6 + f * h + 1.7, z, s, 0, 1.3, 1.5)
    return T + .3
def office():   # the port office: a square signal tower over the door
    y = rooms(15, 6, 3, 2.9); house('white', plan(-3.4, 3.4, 3.4, 0, 0, 3.6), 0, plan(-3.4, 3.4, 3.4, 0, 0, 3.6), y + 4.2); box('concrete', 7.6, .4, 7.6, 0, y + 4.3, 3.6); door(0, .3, 7.02, 0, 1, 2.2, 3, 'wood'); box('concrete', 4.6, .3, 2.4, 0, 3.7, 8); box('concrete', 5, .5, 3, 0, .2, 8.4)
    for x in (-1.6, 1.6): window(x, 6, 7, 0, 1, 1.2, 1.6); window(x, 9.2, 7, 0, 1, 1.2, 1.6)
    cyl('white', 1.35, 1.35, (0, y + 2, 6.95), (0, y + 2, 7.15), 16); cyl('black', 1.45, 1.45, (0, y + 2, 6.9), (0, y + 2, 7.05), 16)
    with thin(): cyl('black', .07, .05, (0, y + 2, 7.2), (.5, y + 2.6, 7.2), 3); cyl('black', .05, .05, (0, y + 2, 7.2), (-.3, y + 3, 7.2), 3)
    house('glass', plan(-2.4, 2.4, 2.4, .5, .5, 3.6), y + 4.5, plan(-2.4, 2.4, 2.4, .5, .5, 3.6), y + 6.7); box('tin', 6, .3, 6, 0, y + 6.8, 3.6); rail('white', [(-3.6, y + 4.5, 7.2), (3.6, y + 4.5, 7.2), (3.6, y + 4.5, 0), (-3.6, y + 4.5, 0), (-3.6, y + 4.5, 7.2)])
    lattice('white', .7, .25, y + 6.9, y + 18, 7, .09, 0, 3.6); strut('white', .09, (-4, y + 14, 3.6), (4, y + 14, 3.6)); roof_bits(-13, -5, -4, 3, y, 4); roof_bits(5, 13, -4, 3, y, 3)
    for x in (-3.4, 3.4): strut('dark', .03, (x, y + 14, 3.6), (x * .9, y + 4.6, 6.6))
def barracks(): y = rooms(20, 5.5, 3, 2.7, 'concrete'); door(0, .3, 5.6, 0, 1, 2, 2.6, 'wood'); box('concrete', 4, .3, 2, 0, 3.3, 6.4); roof_bits(-18, 18, -4, 4, y, 7)
def tanks():
    for x, z, r, h in ((-9, 0, 7, 8.5), (8, 3, 6, 7.5), (6, -10.5, 4.4, 6.4)):
        cyl('white', r, r, (x, 0, z), (x, h, z), 22, (False, False)); lathe('white', [(r * 1.01, 0), (r * .6, .8), (.2, 1.2)], (x, h, z), 22); [cyl('white', r * 1.012, r * 1.012, (x, h * k, z), (x, h * k + .14, z), 22, (True, True)) for k in (.33, .66)]
        with thin():
            for k in range(14): a = .5 + k * .13; b = a + .13; p = lambda q, i: (x + math.cos(q) * (r + .5), h * i / 14, z + math.sin(q) * (r + .5)); cyl('gunmetal', .07, .07, p(a, k), p(b, k + 1), 3); cyl('gunmetal', .04, .04, (p(a, k)[0], p(a, k)[1] + 1, p(a, k)[2]), (p(b, k + 1)[0], p(b, k + 1)[1] + 1, p(b, k + 1)[2]), 3)
    for z in (.4, 1.2): cyl('gunmetal', .2, .2, (-2, .5, z), (18, .5, z), 7)
    a = [(-17.5, -16), (17.5, -16), (17.5, 10.5), (-17.5, 10.5)]
    for (x0, z0), (x1, z1) in zip(a, a[1:] + a[:1]): box('concrete', abs(x1 - x0) + .5, 1.3, abs(z1 - z0) + .5, (x0 + x1) / 2, .65, (z0 + z1) / 2)
def trolley():   # a missile in its red transport tube, waiting to go aboard
    box('olive', 10.5, .5, 2.2, 0, 1.0, 0)
    for x in (-4, -2.9, 2.9, 4):
        for s in (-1, 1): cyl('black', .5, .5, (x, .5, s * .7), (x, .5, s * 1.15), 9)
    for x in (-3.4, 0, 3.4): box('olive', .4, .9, 2, x, 1.6, 0)
    cyl('red', 1.0, 1.0, (-5.2, 2.6, 0), (5.2, 2.6, 0), 14); [cyl('dark', 1.09, 1.09, (x, 2.6, 0), (x + .25, 2.6, 0), 14) for x in (-5.35, -2.4, 2.2, 5.1)]; strut('gunmetal', .09, (5.2, 1, -.6), (7.6, .7, 0), (5.2, 1, .6))
def lamp():
    with thin(): cyl('gunmetal', .16, .09, (0, 0, 0), (0, 11, 0), 6); cyl('gunmetal', .07, .07, (0, 10.8, 0), (0, 11.3, 1.9), 4)
    box('tin', .7, .25, 1.2, 0, 11.3, 2.2); box('concrete', .9, .5, .9, 0, .25, 0)
def lorry(): truck(0, 0, math.pi / 2)
def stores(): crates(-3, 0, 5); drums(2.6, -.6, 9); crates(-1.6, -3, 4); cabin_box(-1, -6.5, 0, 6, 2.5, 2.6, 'tin')
ALL = [quay, quay_end, mole, light, crane, warehouse, works, office, barracks, tanks, trolley, lamp, lorry, stores]
def build():
    global FIXED
    for f in ALL:
        with piece(f.__name__): f()
    FIXED = [p for p in PIVOT if p not in PARENT]
LOOK = dict(span=300, ground=True)
def density(name, paint): return .55 if name in ('barracks', 'tanks', 'mole') else .7 if name in ('warehouse', 'works', 'office') else 1.3 if name in ('trolley', 'light', 'lorry') else .9
