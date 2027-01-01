"""Shore targets only the Western side's missions use, in a file of their own so the Eastern side never downloads them.
The same rules, parts and weathering as shore.py: metres, everything faces -x, y = 0 is the ground."""
import math, numpy as np
import shore, shapes as S
from shore import *
PIVOT, PARENT, EMPTY = shore.PIVOT, shore.PARENT, shore.EMPTY

class plot(shore.piece):
    """A plot. The jetty's is lifted, because it runs out over water six metres below the yard."""
    def __enter__(s):
        super().__enter__()
        if s.name.startswith('jetty'): S.now['at'] = PIVOT[s.name] = (s.at[0], 16, s.at[2])

def gable(x, w, y0, y1, paint, way): add([(x, y0, -w), (x, y0, w), (x, y1, 0)], [(0, 1, 2) if way < 0 else (2, 1, 0)], paint, None)
def roof(x0, x1, w, y0, y1, paint='tin', over=.8, thick=.22):
    k = (y1 - y0) / w
    for s in (-1, 1):
        a = [(x0 - over, y0 - k * over, s * (w + over)), (x1 + over, y0 - k * over, s * (w + over)), (x1 + over, y1, 0), (x0 - over, y1, 0)]; loft(a, [(x, y + thick, z) for x, y, z in a], paint)
    box('dark' if paint == 'tin' else paint, x1 - x0 + over * 2, .16, .5, (x0 + x1) / 2, y1 + thick, 0)
def fence(pts, h=1.2, step=3, paint='wood', bars=2):
    for a, b in zip(pts, pts[1:]):
        n = max(1, round(math.dist(a, b) / step)); at = lambda t, y: (a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t)
        for i in range(n + 1): strut(paint, .09, at(i / n, 0), at(i / n, h))
        for j in range(bars): strut(paint, .06, at(0, h * (j + 1) / bars - .1), at(1, h * (j + 1) / bars - .1))
def mesh_fence(pts, h=2.6, step=4):
    """Posts leaning out at the top, with wires."""
    for a, b in zip(pts, pts[1:]):
        n = max(1, round(math.dist(a, b) / step)); at = lambda t, y: (a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t)
        for i in range(n + 1): strut('concrete', .09, at(i / n, 0), at(i / n, h))
        for y in (.3, .9, 1.5, 2.1, 2.5): strut('gunmetal', .025, at(0, y), at(1, y))

# ---- theirs
def barn():
    # an old hay barn end on to the sea, its big doors folded back, with a field gun standing in the dark inside
    W, H, T, X0, X1 = 6.4, 5.2, 9.8, 0, 21
    box('concrete', X1 + .6, .7, W * 2 + .6, X1 / 2, 0, 0)
    for s in (-1, 1): box('wood', X1, H, .3, X1 / 2, H / 2, s * W); box('wood', .3, H, 3.2, X0, H / 2, s * (W - 1.6)); [box('wood', .28, H + .1, .32, x, H / 2, s * (W + .1)) for x in (0, 5.2, 10.4, 15.6, 21)]
    box('wood', .3, H, W * 2, X1, H / 2, 0); gable(X0, W, H, T, 'wood', -1); gable(X1, W, H, T, 'wood', 1); box('wood', .4, .5, 7, X0 - .05, H - .1, 0)
    d = [(x, y, z) for x in (.3, 11) for y in (.36, H) for z in (-3.4, 3.4)]; add(d, [(4, 5, 7, 6), (0, 4, 6, 2), (1, 3, 7, 5), (2, 6, 7, 3)], 'dark', None)   # the dark inside, open at the front so the bake can see in
    roof(X0, X1, W, H, T); [box('red', 3.4, .1, 2.6, x, 5.2 + (W - abs(z)) * .72 + .28, z, math.copysign(.62, z) * 1) for x, z in ((5, 3.2), (14.5, -3.6))]
    for s in (-1, 1):   # doors folded back against the front, each with its cross brace
        box('wood', .22, H - .5, 3.1, -.45, H / 2 - .05, s * 4.9); box('wood', .12, .34, 3, -.62, .9, s * 4.9); box('wood', .12, .34, 3, -.62, 4, s * 4.9); box('wood', .12, .3, 4.1, -.62, 2.45, s * 4.9, s * .8)
    box('black', .3, 1.5, 1.6, -.1, 7.3, 0); box('wood', 1.7, .25, .3, -.9, 8.6, 0); strut('gunmetal', .05, (-1.5, 8.5, 0), (-1.5, 6.2, 0))   # hay door and its hoist
    lathe('tin', [(.5, 0), (.5, .9), (.9, 1), (.1, 1.7)], (10.5, 9.7, 0), 10); strut('gunmetal', .05, (10.5, 11.3, 0), (10.5, 12.8, 0)); box('gunmetal', 1.3, .35, .06, 10.5, 12.5, 0)
    # lean-to, silo, hay, and the farm's odds and ends
    box('wood', 11, 3, .25, 12, 1.5, -11); loft([(6, 2.9, -11.6), (18, 2.9, -11.6), (18, 4.8, -6.3), (6, 4.8, -6.3)], [(6, 3.1, -11.6), (18, 3.1, -11.6), (18, 5, -6.3), (6, 5, -6.3)], 'tin'); [box('wood', .3, 3, .3, x, 1.5, -11.2) for x in (6.2, 12, 17.8)]
    cyl('tin', 2.6, 2.6, (17, 0, 11), (17, 10, 11), 18); cyl('tin', 2.7, .3, (17, 10, 11), (17, 12, 11), 18); [cyl('gunmetal', 2.68, 2.68, (17, y, 11), (17, y + .14, 11), 18, (False, False)) for y in (2, 4.5, 7, 9.4)]; [strut('gunmetal', .05, (14.2, 0, 11 + k), (14.2, 11, 11 + k)) for k in (-.3, .3)]
    for x, y, z, a in ((-4, .7, 8.4, .1), (-4.2, .7, 10.1, -.1), (-4, 2.0, 9.2, .05), (-2.2, .7, 9.3, 1.5), (-5.5, .7, -8.6, .3), (-3.6, .7, -8.2, .1), (-4.5, 2.0, -8.4, .2)): cyl('sand', .75, .75, (x - .75 * math.cos(a), y, z - .75 * math.sin(a)), (x + .75 * math.cos(a), y, z + .75 * math.sin(a)), 12)
    q = (-9, 0, -13); box('wood', 4.4, .25, 2, q[0], 1.15, q[2]); [box('wood', 4.4, .7, .1, q[0], 1.6, q[2] + s) for s in (-1, 1)]; [cyl('wood', .65, .65, (q[0] + x, .65, q[2] + s * 1.1), (q[0] + x, .65, q[2] + s * 1.3), 12) for x in (-1.4, 1.4) for s in (-1, 1)]; strut('wood', .08, (q[0] - 2.2, 1.1, q[2]), (q[0] - 5, .2, q[2]))
    fence([(-14, -22), (-14, -6)]); fence([(-14, 6), (-14, 22), (10, 22)]); fence([(-14, -22), (8, -22)]); box('tin', 3, .7, 1, -11, .5, 12)
    # shell boxes and a cable drum just inside the doors give the game away
    [box('olive', 1.3, .5, .7, 4.5 + i * .2, .65 + i * .5, 2.5) for i in range(3)]; bags([(-1.8, -3), (-2.6, 0), (-1.8, 3)], .9)
    with moving('barn_gun', (3.4, .4, 0), 'barn'):
        cyl('gunmetal', 1.2, 1, (3.4, .4, 0), (3.4, 1.1, 0), 14); [box('olive', 2.2, 1.3, .25, 3.6, 1.7, s * .75, taper=.7) for s in (-1, 1)]; box('olive', .14, 2.1, 2.7, 1.9, 1.8, 0, 0, 0, .16); [box('olive', 3, .25, .3, 5.4, .7, s * .7, 0, s * -.2) for s in (-1, 1)]
        with moving('barn_barrel', (3.2, 2.1, 0), 'barn_gun'): box('gunmetal', 2.6, .6, .7, 3.6, 2.1, 0); cyl('gunmetal', .24, .2, (2.4, 2.1, 0), (-.6, 2.1, 0), 10); cyl('gunmetal', .16, .13, (-.5, 2.1, 0), (-4.6, 2.1, 0), 10); cyl('dark', .24, .24, (-4.5, 2.1, 0), (-5.3, 2.1, 0), 10)

WET = -6   # the sea, below the yard
def pier(end, broken=False):
    """The trestle out to deep water: bents of piles, a plank deck, and pipes along one side."""
    for i in range(int(-end - 34) // 9):
        x = -34 - i * 9
        if broken and i in (4, 5, 9): [cyl('char', .32, .3, (x, WET - 6, z), (x + rr(-1, 1), WET + rr(.3, 2), z + rr(-.6, .6)), 8) for z in (-2.2, 2.2)]; continue
        for z in (-2.3, 2.3): cyl('wood', .36, .32, (x, WET - 7, z * 1.25), (x, -.5, z), 8)
        box('wood', .5, .55, 6, x, -.55, 0); strut('wood', .13, (x, -.8, -2.3), (x, WET + .6, 2.6)); strut('wood', .13, (x, -.8, 2.3), (x, WET + .6, -2.6)); box('black', .9, 1.3, .9, x, WET + .5, -2.75); box('black', .9, 1.3, .9, x, WET + .5, 2.75)
def jetty():
    # fuel tanks behind a wall, a pump house, and a long trestle out to where the barges fill up
    for z in (-15, 15):
        cyl('white', 8, 8, (17, 0, z), (17, 9.6, z), 28); cyl('white', 8.1, .6, (17, 9.6, z), (17, 11.2, z), 28); [cyl('tin', 8.08, 8.08, (17, y, z), (17, y + .16, z), 28, (False, False)) for y in (.2, 3.2, 6.4, 9.4)]; cyl('red', 8.05, 8.05, (17, 7.2, z), (17, 8.1, z), 28, (False, False))
        for i in range(15): a = math.pi * (.62 + i * .035) * (1 if z > 0 else -1); box('gunmetal', .5, .12, 1.3, 17 + math.cos(a) * 8.7, .6 + i * .64, z + math.sin(a) * 8.7, 0, -a)
        rail('yellow', [(17 + math.cos(a) * 7.6, 9.8, z + math.sin(a) * 7.6) for a in [i * .5236 for i in range(13)]]); lathe('tin', [(.5, 0), (.5, .7), (.9, .8), (.9, 1.2), (.2, 1.5)], (17, 11.1, z), 10)
        [cyl('gunmetal', .38, .38, (9.2, .8, z + k), (2.4, .8, z + k), 10) for k in (-1, 1)]; [cyl('red', .5, .5, (6, 1.3, z + k), (6, 1.42, z + k), 10) for k in (-1, 1)]
    for a, b in (((5.5, -25), (5.5, -3.4)), ((5.5, 3.4), (5.5, 25)), ((28.5, -25), (28.5, 25)), ((5.5, -25), (28.5, -25)), ((5.5, 25), (28.5, 25)), ((5.5, 0), (28.5, 0))): box('concrete', abs(b[0] - a[0]) + .5, 1.9, abs(b[1] - a[1]) + .5, (a[0] + b[0]) / 2, .8, (a[1] + b[1]) / 2)
    house('brick', plan(-10, -1, 4.4, 0, 0, -12), 0, plan(-10, -1, 4.4, 0, 0, -12), 4.4); box('concrete', 9.8, .45, 9.6, -5.5, 4.6, -12); door(-10, 0, -13.5, -1, 0, 1.6, 2.6, 'blue'); [window(-10, 2.7, z, -1, 0, 1.5, 1.2) for z in (-10.6, -8.9)]; [window(x, 2.7, -7.6, 0, 1, 1.5, 1.2) for x in (-7.5, -3.5)]; cyl('tin', .35, .35, (-3, 4.6, -14), (-3, 8.6, -14), 9)
    [cyl('olive', .9, .9, (-7.5 + i * 3.4, 1.2, -4.9), (-5.3 + i * 3.4, 1.2, -4.9), 12) for i in range(2)]; [box('concrete', 2.6, .6, 1.8, -6.4 + i * 3.4, .2, -4.9) for i in range(2)]
    for i, z in enumerate((-2.0, -1.2)):   # two pipes, all the way from the tanks to the end
        cyl('gunmetal', .34, .34, (2.4, .8, z), (-128, .55, z), 10); [cyl('red', .46, .46, (x, .75, z), (x - .25, .75, z), 10) for x in range(-12 - i * 4, -126, -19)]
    strut('gunmetal', .3, (2.4, .8, -14), (2.4, .8, 16))
    # the trestle and its head
    pier(-128); box('concrete', 9, 7, 9, -32, -3.3, 0, taper=.95); box('wood', 98, .35, 5.4, -79, -.12, 0); [strut('gunmetal', .07, (-31, y, 2.55), (-118, y, 2.55)) for y in (.6, 1.1)]; [strut('gunmetal', .07, (x, 0, 2.55), (x, 1.1, 2.55)) for x in range(-118, -30, 6)]
    for x in range(-44, -120, -24): strut('wood', .14, (x, 0, 2.6), (x, 6, 2.6)); strut('gunmetal', .07, (x, 5.9, 2.6), (x, 6.2, 1)); box('white', .5, .2, .5, x, 6.05, 1)
    box('wood', 13, .6, 34, -125.5, -.2, 0); [cyl('wood', .42, .38, (x, WET - 7, z), (x, -.4, z), 8) for x in (-131, -125, -120) for z in (-15, -9, -3, 3, 9, 15)]; [box('black', .6, 3.2, 1.2, -132.2, -2, z) for z in range(-15, 16, 6)]; [lathe('black', [(.4, 0), (.3, .5), (.55, .7), (.5, .95)], (-131, .1, z), 9) for z in (-14, -5, 5, 14)]
    house('tin', plan(-123.5, -119.8, 2.2, 0, 0, 12), .1, plan(-123.5, -119.8, 2.2, 0, 0, 12), 3.1); box('red', 4.4, .2, 5, -121.6, 3.2, 12); window(-123.5, 1.9, 12, -1, 0, 1.6, .9); door(-121.6, .1, 9.8, 0, -1, 1, 2.1, 'blue')
    for z in (-5, 1.5):   # loading arms
        cyl('red', .34, .3, (-127.5, .1, z), (-127.5, 5.6, z), 10); cyl('red', .24, .2, (-127.5, 5.5, z), (-121.6, 8.8, z), 9); cyl('red', .2, .18, (-127.5, 5.5, z), (-134.5, 7.2, z), 9); cyl('gunmetal', .18, .18, (-134.5, 7.2, z), (-135.5, 2, z), 9); box('gunmetal', 1.4, 1, .9, -121.4, 8.7, z)
    lattice('gunmetal', .7, .5, 0, 11, 4, .09, -121.5, -13.5); [box('white', .4, .5, .9, -122, 11.2, -13.5 + k) for k in (-.7, .7)]; drums(-122, -9.5, 6); box('red', 1, 1.1, .7, -120.6, .6, 6.8)
    # a little river tanker filling up at the end
    k = [(-138.4, 24), (-143.6, 24), (-144.6, 19), (-144.6, -16), (-142.6, -22), (-141, -23.4), (-139.4, -22), (-137.4, -16), (-137.4, 19)]; loft([(x * .94 - 8.46, WET - 1.2, z * .95) for x, z in k], [(x, WET + 1.7, z) for x, z in k], 'black', (False, True)); loft([(x, WET + 1.72, z) for x, z in k], [(x * .97 - 4.23, WET + 1.8, z * .97) for x, z in k], 'deck')
    box('red', 4.4, 1, 22, -141, WET + 2.2, -3); [cyl('gunmetal', .6, .6, (-141, WET + 2.6, z), (-141, WET + 3.2, z), 10) for z in (-11, -6, -1, 4)]; cyl('gunmetal', .2, .2, (-140, WET + 3, 7), (-140, WET + 3, -13), 8); box('white', 5.2, 2.6, 6.4, -141, WET + 3, 15); box('white', 4.2, 2.2, 3.6, -141, WET + 5.4, 14.2); [box('glass', .1, .8, .8, -141 - 2.12, WET + 5.9, 13 + i * 1.2) for i in range(3)]; [box('glass', 1, .8, .1, -142.2 + i * 1.2, WET + 5.9, 12.35) for i in range(3)]; cyl('red', .7, .6, (-141, WET + 4.2, 17), (-141, WET + 7.4, 17), 10); strut('gunmetal', .07, (-141, WET + 6.4, 14.2), (-141, WET + 11, 14.2))
    [strut('black', .05, (-131, .7, z), (-137.6, WET + 2, z * 1.3)) for z in (-14, 14)]

def launchpost():
    # a launch post sunk in the ground: two shafts under lids that slide on rails, vents, a periscope dome, and nets
    box('concrete', 34, .9, 30, 0, .15, 0, taper=.97)
    for z, back in ((-7.4, 0), (7.4, 7.6)):
        for s in (-1, 1): box('concrete', 20, .9, 1, 1.4, .95, z + s * 4.6); box('gunmetal', 19.6, .2, .3, 1.4, 1.45, z + s * 4.6)
        box('concrete', 9.4, 1, 10, -4.4, .85, z)
        loft([(-4.4 + math.cos(t) * 3.1, 1.37, z + math.sin(t) * 3.1) for t in [i * .3491 for i in range(18)]], [(-4.4 + math.cos(t) * 2.9, 1.37, z + math.sin(t) * 2.9) for t in [i * .3491 for i in range(18)]], 'yellow', (False, False), None)
        if back:   # this one stands open: a black shaft, with the nose of a missile just below the rim
            cyl('black', 3, 3, (-4.4, 1.3, z), (-4.4, 1.38, z), 20); cyl('gunmetal', 3.3, 3.2, (-4.4, 1.2, z), (-4.4, 1.5, z), 20, (False, False)); lathe('white', [(1.15, 0), (1.1, .3), (.8, 1.1), (.35, 1.8), (.05, 2.1)], (-4.4, 1.3, z), 14); cyl('red', 1.17, 1.16, (-4.4, 1.35, z), (-4.4, 1.55, z), 14, (False, False))
        x = -4.4 + back; b = [(x - 4.4, 3.2), (x - 3.2, 4.4), (x + 3.2, 4.4), (x + 4.4, 3.2), (x + 4.4, -3.2), (x + 3.2, -4.4), (x - 3.2, -4.4), (x - 4.4, -3.2)]
        loft([(a, 1.55, z + c) for a, c in b], [(x + (a - x) * .9, 3.0, z + c * .9) for a, c in b], 'concrete'); box('gunmetal', 9, .35, .4, x, 1.72, z - 4.5); box('gunmetal', 9, .35, .4, x, 1.72, z + 4.5); [box('gunmetal', .9, .5, .9, x + a, 3.1, z + c) for a in (-2.4, 2.4) for c in (-2.4, 2.4)]; box('yellow', .2, .12, 6, x - 3.7, 2.95, z); [box('yellow', 1.6, .06, .5, x + k, 3.06, z, 0, .7) for k in (-1.4, 0, 1.4)]
    # control end: a half buried blockhouse behind, with a dome, vents and a way down
    house('concrete', plan(13, 27, 10, 3, 2), 0, plan(14, 26, 8.6, 2.6, 1.8), 3.8); house('concrete', plan(12.6, 27, 9.6, 2.8, 1.8), 3.7, plan(12.6, 27, 9.6, 2.8, 1.8), 4.6); [box('black', .8, .5, 3.4, 13.1, 2.7, z) for z in (-4.5, 4.5)]
    lathe('gunmetal', [(2, 0), (2, .8), (1.6, 1.7), (.8, 2.2), (.1, 2.3)], (17, 4.6, 0), 16); box('black', .5, .35, 2, 15.3, 5.7, 0); cyl('gunmetal', .22, .22, (17, 6.8, 0), (17, 8.6, 0), 9); box('gunmetal', .9, .6, .5, 16.8, 8.7, 0)
    [lathe('tin', [(.8, 0), (.8, 1.5), (1.4, 1.6), (1.4, 2.1), (.3, 2.6)], (x, 4.6, z), 12) for x, z in ((23, -6), (23, 6))]; lattice('sand', .9, .5, 4.6, 19, 5, .13, 24, 0); [strut('sand', .05, (24, 17, 0), (24 + a, 4.6, b)) for a, b in ((3, 8), (-9, 8), (3, -8), (-9, -8))]; round_dish(1.3, (23.2, 15, 0)); strut('red', .09, (24, 19, 0), (24, 25, 0))
    door(27, 0, 0, 1, 0, 3.2, 3.2, 'olive'); berm(.35, 1.9, 25, 5.4, 4.6, 12, 3, 0); berm(-.35, -1.9, 25, 5.4, 4.6, 12, 3, 0)
    # a loading crane on rails over the closed shaft, which is all that shows from far off
    for z in (-13, -1.8): [box('olive', .5, 9, .5, x, 5.3, z) for x in (3.4, 9)]; box('olive', 6.2, .5, .6, 6.2, 9.9, z); box('black', 7.4, .7, .8, 6.2, 1, z); strut('olive', .16, (3.4, 1.5, z), (9, 9.5, z)); strut('olive', .16, (9, 1.5, z), (3.4, 9.5, z))
    [box('olive', .7, 1, 12.4, x, 10.3, -7.4) for x in (4.6, 7.8)]; box('yellow', 4, 1.3, 2.4, 6.2, 11.3, -6); strut('gunmetal', .07, (6.2, 10.6, -6), (6.2, 5.5, -6)); box('red', .6, .9, .6, 6.2, 5.2, -6)
    # nets on poles over the stores, and cable drums
    for z in (-19, 19):
        xs = (-12, -6, 0); [strut('wood', .12, (x, 0, z + s * 3), (x, 3.4, z + s * 3)) for x in xs for s in (-1, 1)]; top = [(x, 3.4 - .7 * (i % 2), z + s * 3) for s in (-1, 1) for i, x in enumerate((-12, -9, -6, -3, 0))]
        add(top, [(i, i + 1, i + 6, i + 5) for i in range(4)], 'canvas', None); add([(a, b + .03, c) for a, b, c in top], [(i + 5, i + 6, i + 1, i) for i in range(4)], 'canvas', None); crates(-9, z, 5); cyl('wood', 1.1, 1.1, (-2.6, 1.1, z - .6), (-2.6, 1.1, z + .6), 14)
    mesh_fence([(-25, -27), (-25, 27)])

def weather_post():
    # a weather station: a small white house with a red roof, slatted boxes on legs, spinning cups and a windsock
    box('concrete', 11.6, .6, 9.6, 6, .1, 6); box('white', 11, 3.4, 9, 6, 2, 6)
    for x, s in ((.5, -1), (11.5, 1)): add([(x, 3.7, 1.5), (x, 3.7, 10.5), (x, 6.7, 6)], [(0, 1, 2) if s < 0 else (2, 1, 0)], 'white', None)
    for s in (-1, 1): a = [(-.4, 3.2, 6 + s * 5.3), (12.4, 3.2, 6 + s * 5.3), (12.4, 6.8, 6), (-.4, 6.8, 6)]; loft(a, [(x, y + .2, z) for x, y, z in a], 'red')
    door(.5, .3, 6, -1, 0, 1.2, 2.3, 'blue'); [window(.5, 2.2, z, -1, 0, 1.4, 1.2) for z in (3.4, 8.6)]; [window(x, 2.2, 6 + s * 4.5, 0, s, 1.4, 1.2) for x in (3.4, 8.6) for s in (-1, 1)]; cyl('brick', .55, .5, (9, 5, 7.6), (9, 8.3, 7.6), 4); box('wood', 2.4, .25, 3, -.9, .25, 6)
    # the instrument garden, in its white fence
    fence([(-14, -14), (-14, 0), (2, 0), (2, -14), (-14, -14)], 1, 2, 'white')
    for x, z in ((-10.6, -3.4), (-10.6, -10.4), (-2, -10.6)):
        [strut('white', .09, (x + a, 0, z + b), (x + a, 1.5, z + b)) for a in (-.6, .6) for b in (-.6, .6)]; box('white', 1.7, 1.3, 1.7, x, 2.1, z); [box('tin', 1.76, .07, 1.76, x, 1.6 + i * .24, z) for i in range(5)]; box('white', 2.1, .16, 2.1, x, 2.85, z); [strut('wood', .05, (x + .9, i * .4, z - .3), (x + .9, i * .4, z + .3)) for i in range(1, 4)]
    cyl('tin', .35, .35, (-6.6, 0, -11), (-6.6, 1.3, -11), 10); cyl('tin', .55, .3, (-6.6, 1.2, -11), (-6.6, 1.7, -11), 10); lathe('glass', [(.1, 1.2), (.45, 1.45), (.5, 1.75), (.3, 2.1), (.05, 2.2)], (-2.4, 0, -4), 12); cyl('concrete', .4, .3, (-2.4, 0, -4), (-2.4, 1.25, -4), 10)
    # the wind mast: cups that spin on top
    lattice('white', .55, .3, 0, 13, 6, .08, -6, -5.6); [strut('gunmetal', .03, (-6, 11, -5.6), (-6 + a, 0, -5.6 + b)) for a, b in ((5, 4.6), (5, -4.6), (-5.6, 0))]; strut('gunmetal', .07, (-6, 12.8, -5.6), (-6, 14.2, -5.6)); strut('gunmetal', .05, (-6, 12.4, -6.8), (-6, 12.4, -4.4)); box('red', .9, .4, .05, -5.6, 12.8, -6.8)
    with moving('wind_cups', (-6, 14.2, -5.6), 'weather'):
        for i in range(3): a = i * 2.094; x, z = -6 + math.cos(a) * 1.1, -5.6 + math.sin(a) * 1.1; strut('gunmetal', .05, (-6, 14.3, -5.6), (x, 14.3, z)); cyl('black', .34, .06, (x + math.sin(a) * .2, 14.3, z - math.cos(a) * .2), (x - math.sin(a) * .25, 14.3, z + math.cos(a) * .25), 9)
    # the windsock, as tall as the house
    strut('white', .13, (-8, 0, 10), (-8, 9.6, 10)); box('concrete', 1.4, .5, 1.4, -8, .1, 10)
    with moving('wind_sock', (-8, 9.3, 10), 'weather'):
        p, r = [(-7.9, 9.3), (-6.7, 9.25), (-5.5, 9.1), (-4.4, 8.85), (-3.4, 8.5)], [.62, .55, .48, .41, .34]
        for i in range(4): cyl('red' if i % 2 == 0 else 'white', r[i], r[i + 1], (*p[i], 10), (*p[i + 1], 10), 12, (i == 0, i == 3))
    # the balloon shed, one door open on a white balloon; a dome; fuel and firewood
    box('tin', 7, 5.6, .25, 17, 2.8, -12); box('tin', 7, 5.6, .25, 17, 2.8, -4); box('tin', .25, 5.6, 8, 20.5, 2.8, -8); box('tin', .25, 5.6, 4, 13.5, 2.8, -10); loft([(13, 5.5, -12.5), (21, 5.5, -12.5), (21, 5.5, -3.5), (13, 5.5, -3.5)], [(13.6, 7, -8.4), (20.4, 7, -8.4), (20.4, 7, -7.6), (13.6, 7, -7.6)], 'tin'); box('black', .2, 5, 3.8, 14.6, 2.7, -6); lathe('white', [(.1, .8), (1, 1.5), (1.6, 2.8), (1.4, 4), (.7, 4.8), (.1, 5)], (13.4, 0, -5.9), 16)
    cyl('white', 2.1, 2.1, (16, 0, 6), (16, 2.2, 6), 18); lathe('white', [(2.2, 2.2), (2.1, 3), (1.6, 3.9), (.8, 4.4), (.05, 4.5)], (16, 0, 6), 18); box('black', .5, 1.5, .9, 14.2, 3.2, 6, 0, 0, .35)
    drums(20.5, 3, 4); [cyl('wood', .2, .2, (3 + i * .45 + (j % 2) * .22, .3 + j * .36, 11.4), (3 + i * .45 + (j % 2) * .22, .3 + j * .36, 13), 7) for j in range(4) for i in range(8 - j)]; strut('white', .1, (13, 0, 12), (13, 12, 12)); strut('gunmetal', .04, (13, 11.8, 12), (-6, 12.6, -5.6))

# ---- ours
def relay():
    # a relay: two great curved walls of steel mesh turned to different ships, a tall mast of dishes, and one low white building
    for z, a in ((-19, .28), (19, -.28)):
        panel_dish(19, 15, 2.6, 'white', 'gunmetal', 12, 8, (-2, 9.6, z), 0, a, -.06); t = lambda x, y, k: turn((x, y, k), (-2, 0, z), 0, a)
        for k in (-7.6, 0, 7.6): strut('gunmetal', .24, t(.4, .4, k), t(1.2, 15.6, k)); strut('gunmetal', .22, t(8.6, .4, k), t(1.2, 13.4, k)); strut('gunmetal', .15, t(8.6, .4, k), t(.8, 6.4, k)); box('concrete', 2.2, 1, 2.2, *t(.4, .3, k)); box('concrete', 2.2, 1, 2.2, *t(8.6, .3, k))
        [strut('gunmetal', .13, t(8.6, .8, -7.6), t(4.9, 7, 0), t(8.6, .8, 7.6))]
        lattice('gunmetal', .8, .5, 0, 6.4, 3, .1, *[t(-13, 0, 0)[i] for i in (0, 2)]); q = t(-13, 7, 0); box('blue', 1.3, 1.3, 1.5, *q, 0, a); q = t(-12, 7.1, 0); cyl('black', .75, .35, t(-11.5, 7.2, 0), t(-12.5, 7.05, 0), 10)   # the horn that feeds it
        cyl('gunmetal', .16, .16, t(-13, .5, .9), t(1, .5, .9), 7)
    house('white', plan(8, 25, 6.4), 0, plan(8, 25, 6.4), 4.3); box('concrete', 17.8, .5, 13.6, 16.5, 4.5, 0); box('blue', 17.1, .7, 12.9, 16.5, 3.6, 0); door(8, 0, 2.6, -1, 0, 1.5, 2.5, 'blue'); [window(8, 2.1, z, -1, 0, 1.3, .9) for z in (-4.4, -2.2)]; [window(x, 2.1, s * 6.4, 0, s, 1.3, .9) for x in (11, 15, 19) for s in (-1, 1)]
    [box('tin', 2.4, 1.4, 2.2, x, 5.4, z) for x, z in ((12, -3), (12, 3), (21, -3.4))]; [cyl('black', .8, .8, (x, 6.1, z), (x, 6.16, z), 12) for x, z in ((12, -3), (12, 3), (21, -3.4))]; cyl('blue', 1.5, 1.5, (29, 1.9, -6), (29, 1.9, 1), 16); [box('concrete', 2.6, 1, .7, 29, .4, z) for z in (-5, 0)]
    # the mast
    M = 18; [lattice('red' if i % 2 else 'white', 1.7 - i * .2, 1.5 - i * .2, 4.7 + i * 6, 10.7 + i * 6, 3, .16, M, 0) for i in range(6)]; strut('red', .1, (M, 40.7, 0), (M, 46, 0)); [box('gunmetal', 3.4 - y * .04, .2, 3.4 - y * .04, M, y, 0) for y in (22.7, 34.7, 40.7)]
    for y, a, r in ((20, .5, 1.7), (25, -.7, 1.7), (29.5, 0, 1.3), (33, .9, 1.3), (37, -.3, 1)): round_dish(r, (M - 1.5 * math.cos(a) - .3, y, 1.5 * math.sin(a)), a); cyl('blue', r * .9, r * .9, (M - 1.5 * math.cos(a) - .2 - r * .36 * math.cos(a), y, 1.5 * math.sin(a) + r * .36 * math.sin(a)), (M - 1.5 * math.cos(a) - .3 - r * .42 * math.cos(a), y, 1.5 * math.sin(a) + r * .42 * math.sin(a)), 12)
    mesh_fence([(-20, -33), (-20, 33), (34, 33)]); mesh_fence([(-20, -33), (34, -33)]); [cyl('white', .18, .18, (x, 0, 0), (x, .7, 0), 7) for x in range(-17, 7, 4)]

def records():
    # a round-backed tin hut with brick ends, a stove pipe, whitewashed stones along the path, and a bench to look at the sea from
    n, R_, L0, L1 = 14, 4.6, 0, 20; arc = [(y, z) for z, y in [(-math.cos(i * math.pi / n) * R_, .4 + math.sin(i * math.pi / n) * R_) for i in range(n + 1)]]
    box('concrete', L1 + 1, .7, R_ * 2 + 1, L1 / 2, .1, 0)
    for i in range(n): (y0, z0), (y1, z1) = arc[i], arc[i + 1]; loft([(L0 - .3, y0, z0), (L1 + .3, y0, z0), (L1 + .3, y1, z1), (L0 - .3, y1, z1)], [(L0 - .3, y0 * .96 + .1, z0 * .96), (L1 + .3, y0 * .96 + .1, z0 * .96), (L1 + .3, y1 * .96 + .1, z1 * .96), (L0 - .3, y1 * .96 + .1, z1 * .96)], 'tin')
    for x in (L0, 5, 10, 15, L1): [strut('gunmetal', .09, *[(x, y * 1.01, z * 1.01) for y, z in arc])]
    for x, s in ((L0 + .2, -1), (L1 - .2, 1)): add([(x, .4, 0)] + [(x, y, z * .97) for y, z in arc], [(0, i + 1, i + 2) if s < 0 else (0, i + 2, i + 1) for i in range(n)], 'brick', None)
    door(.2, .4, 0, -1, 0, 1.3, 2.3, 'blue'); [window(.2, 2, z, -1, 0, 1, 1) for z in (-2.3, 2.3)]; box('white', .2, .7, 2.6, .05, 3.55, 0); box('concrete', 1.6, .4, 2.4, -.9, .2, 0)
    for s in (-1, 1):   # dormer windows let into the curve
        for x in (4.5, 10, 15.5): box('white', 1.9, 1.7, 1.2, x, 2.3, s * 4.1); box('glass', 1.5, 1.1, .1, x, 2.35, s * 4.74); box('tin', 2.2, .14, 1.6, x, 3.2, s * 4.1)
    cyl('black', .22, .22, (14, 4.4, 1.2), (14, 7.2, 1.2), 9); cyl('black', .4, .1, (14, 7.2, 1.2), (14, 7.6, 1.2), 9); strut('white', .09, (-6, 0, 5.5), (-6, 8.5, 5.5)); [box('blue', .05, .9, 1.5, -6, 7.7, 6.3)]
    for s in (-1, 1): [box('white', .5, .4, .45, -2.5 - i * 1.5, .15, s * 1.5, 0, i, 0, .7) for i in range(7)]
    box('wood', .5, .12, 2.4, -8, .55, -5); box('wood', .12, .6, 2.4, -7.7, .95, -5); [box('black', .4, .5, .12, -8, .25, -5 + k) for k in (-.9, .9)]; house('brick', plan(8, 11, 1.4, 0, 0, 7.6), 0, plan(8, 11, 1.4, 0, 0, 7.6), 1.5); heap('black', 1.3, 1.1, 1.3, 9.5, 7.6, 8); cyl('tin', .9, .9, (17, .6, -6.4), (17, 2.6, -6.4), 14)
    cyl('wood', .2, .2, (22, 0, 4), (22, 7.5, 4), 7); [strut('black', .03, (22, 7.3, 4 + k), (17, 4.9, k)) for k in (-.4, .4)]; box('wood', .15, .15, 1.6, 22, 7.2, 4); box('tin', 4, .14, 2.4, 12, 2.3, -8); [strut('gunmetal', .06, (x, 0, z), (x, 2.3, z)) for x in (10.2, 13.8) for z in (-9, -7)]
    [cyl('black', .36, .36, (11 + k * 1.1 + d, .36, -8 + .03), (11 + k * 1.1 + d, .36, -8 - .03), 10) for k in (0,) for d in (0, 1.1)]; strut('red', .04, (11, .36, -8), (11.5, .8, -8), (12, .8, -8), (12.1, .36, -8))

# ---- the same places after a hit
def barn_wreck():
    box('concrete', 21.6, .7, 13.4, 10.5, 0, 0); heap('char', 10, 6, 1.4, 11, 0); ruin(plan(0, 21, 6.4), .3, 5.4, .3, .25, .06, 'char'); rubble(36, 10, 6, (.5, 1.7), ('char', 'char', 'wood', 'tin'), 11)
    for x in (1, 6, 11, 16, 20): s = rr(.3, 1); [strut('char', .2, (x, .4, k * 6.2), (x + rr(-1, 1), 5.2 * s + 1, k * 6), (x + rr(-2, 2), 9 * s, k * rr(.2, 2.6))) for k in (-1, 1)]
    box('tin', 9, .18, 6.4, 6, 2.6, 3.4, .55, .15, .1); box('tin', 7, .18, 6, 15, 2, -3.6, -.7, -.2, .05); box('tin', 5, .16, 4, 25, .4, 5, .1, .7, .06)
    cyl('tin', 2.6, 2.6, (17, 0, 11), (17, 5, 11), 18); cyl('tin', 2.5, 2.4, (20, 2.2, 13), (26, 2, 17), 18); cyl('gunmetal', .24, .15, (-1, 1.3, 1), (-6.5, .5, 2.6), 9); box('char', 2.4, 1.6, 2.2, .6, 1.3, .4, .3, .4, .2); fence([(-14, 6), (-14, 22), (10, 22)]); fence([(-14, -22), (8, -22)])
def jetty_wreck():
    for z, h in ((-15, 4.5), (15, 2.6)):   # the tanks have burst and folded in
        n = 24; lo, hi = [], []
        for i in range(n): t = i * 2 * math.pi / n; k = 8 * rr(.9, 1.05); lo.append((17 + math.cos(t) * 8, 0, z + math.sin(t) * 8)); hi.append((17 + math.cos(t) * k * .86, h * rr(.4, 1.6), z + math.sin(t) * k * .86))
        loft(lo, hi, 'char', (False, False)); loft([(17 + (a - 17) * .97, b + .1, z + (c - z) * .97) for a, b, c in lo], [(17 + (a - 17) * .97, b - .05, z + (c - z) * .97) for a, b, c in hi], 'char', (False, False), -1); heap('char', 7.4, 7.4, 1.2, 17, z); rubble(12, 6, 6, (.5, 1.8), ('char', 'tin'), 17, z); box('char', 7, .2, 6, 6 + z * .2, 1.6, z * 1.4, .5, .4, .3)
    for a, b in (((5.5, 3.4), (5.5, 25)), ((28.5, -25), (28.5, 25)), ((5.5, -25), (28.5, -25)), ((5.5, 25), (28.5, 25))): box('concrete', abs(b[0] - a[0]) + .5, 1.9, abs(b[1] - a[1]) + .5, (a[0] + b[0]) / 2, .8, (a[1] + b[1]) / 2)
    ruin(plan(-10, -1, 4.4, 0, 0, -12), 0, 4.4, .5, .2, .1, 'brick'); rubble(16, 4, 4, (.4, 1.2), ('brick', 'char', 'rubble'), -5.5, -12)
    pier(-128, True); box('concrete', 9, 7, 9, -32, -3.3, 0, taper=.95)
    for x0, x1, tilt in ((-31, -66, 0), (-84, -108, 0)): box('wood', x0 - x1, .35, 5.4, (x0 + x1) / 2, -.12, 0); [cyl('char', .34, .34, (x0, .7, z), (x1, .6, z), 9) for z in (-2, -1.2)]
    box('char', 14, .35, 5.2, -71, -3.6, .4, .1, 0, .42); box('char', 11, .35, 5.2, -113, -3, 0, -.15, .1, -.5); [strut('char', .2, (-66, .6, z), (-71, -1, z + .4), (-75, WET, z + 1)) for z in (-2, -1.2)]
    box('char', 12, .6, 20, -125.5, -.9, -6, .12, .03, .06); [cyl('char', .42, .36, (x, WET - 7, z), (x + rr(-.5, .5), rr(-3.5, -.5), z), 8) for x in (-131, -125, -120) for z in (-15, -9, -3, 3, 9, 15)]; cyl('char', .32, .28, (-127, -.5, -5), (-130, 4, -7), 9); cyl('char', .24, .18, (-130, 4, -7), (-134, WET, -10), 9)
    k = [(-138.4, 24), (-143.6, 24), (-144.6, 19), (-144.6, -16), (-142.6, -22), (-141, -23.4), (-139.4, -22), (-137.4, -16), (-137.4, 19)]; g = lambda x, y, z: turn((x + 141, y, z), (-141, WET - .6, 0), .09, 0, .3)
    loft([g(x * .94 - 8.46, -1.4, z * .95) for x, z in k], [g(x, 1.6, z) for x, z in k], 'char'); box('char', 4.6, 2.4, 6, *g(-141, 2.6, 15), .09, 0, .3)
def launchpost_wreck():
    box('concrete', 34, .9, 30, 0, .15, 0, taper=.97)
    for z in (-7.4, 7.4):   # both shafts are blown open, with the lids thrown off
        n = 18; ring = lambda r, y, j=0: [(-4.4 + math.cos(i * 2 * math.pi / n) * r * rr(.9, 1.12), y * rr(.8, 1.2), z + math.sin(i * 2 * math.pi / n) * r * rr(.9, 1.12)) for i in range(n)]
        A = [ring(7, .4), ring(5.4, 2.5), ring(3.6, 1.6), ring(2.9, .8)]; add(sum(A, []), [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(3) for i in range(n)], 'rubble', None); cyl('black', 3.3, 3.3, (-4.4, .9, z), (-4.4, 1.0, z), 18); [strut('char', .16, (-4.4 + math.cos(a) * 3, .6, z + math.sin(a) * 3), (-4.4 + math.cos(a) * rr(3, 5), rr(3, 5), z + math.sin(a) * rr(3, 5))) for a in [i * .9 for i in range(7)]]
    b = [(-4.4, 3.2), (-3.2, 4.4), (3.2, 4.4), (4.4, 3.2), (4.4, -3.2), (3.2, -4.4), (-3.2, -4.4), (-4.4, -3.2)]
    for at, r in (((6.5, 3.4, 10), (.5, .4, .9)), ((-15.5, 2.2, -10), (-.3, .7, -.45))): loft([turn((a, -.7, c), at, *r) for a, c in b], [turn((a * .9, .7, c * .9), at, *r) for a, c in b], 'concrete')
    ruin(plan(13, 27, 10, 3, 2), 0, 4.4, 1.2, .1, .2); heap('rubble', 7, 9, 2, 20, 0); rubble(34, 7, 9, (.6, 2.4), cx=20); bars(16, 6, 8, 3, (2, 5)); berm(.35, 1.9, 25, 5.4, 4.6, 12, 3, 0); berm(-.35, -1.9, 25, 5.4, 4.6, 12, 3, 0)
    [box('char', .5, 9, .5, x, y, z, a, 0, c) for x, y, z, a, c in ((3.4, 4, -13, .5, .2), (9, 2, -11, 1.2, .4), (7, 1.8, -4, 1.4, -.5))]; box('char', .7, 1, 12.4, 5, 2.6, -9, .25, .5, 0); rubble(40, 15, 14, (.4, 1.7), pile=.9)
def weather_wreck():
    box('concrete', 11.6, .6, 9.6, 6, .1, 6); heap('char', 5, 4, 1, 6, 6); ruin(plan(.6, 11.4, 4.4, 0, 0, 6), .4, 3.6, .25, .28, .08, 'char'); rubble(22, 5, 4, (.4, 1.3), ('char', 'char', 'wood', 'red'), 6, 6); cyl('brick', .55, .5, (9, .4, 7.6), (9, 6.4, 7.6), 4); box('red', 5, .2, 4.4, 2.6, 1.6, 9, .5, .2, .2)
    lattice('white', .55, .45, 0, 5, 3, .08, -6, -5.6); strut('gunmetal', .09, (-6, 5, -5.6), (-8, 3, -8), (-12, .3, -11)); fence([(-14, -14), (-14, 0), (-6, 0)], 1, 2, 'white'); [box('white', 1.7, 1.3, 1.7, x, .7, z, .5, .4, c) for x, z, c in ((-9.5, -3, .5), (-3, -11.4, 1.3))]; strut('white', .13, (-8, 0, 10), (-7.4, 4, 9.6), (-4, 1.4, 8))
    ruin(plan(13.5, 20.5, 4, 0, 0, -8), 0, 4.8, .2, .3, .1, 'tin'); rubble(10, 3, 3, (.4, 1.2), ('tin', 'char'), 17, -8); cyl('white', 2.1, 2.1, (16, 0, 6), (16, 1.9, 6), 18); heap('char', 1.9, 1.9, .8, 16, 6, 8)
def relay_wreck():
    for z, a, tip, y in ((-19, .28, 1.25, 2.6), (19, -.28, -.75, 5.2)):
        panel_dish(19, 15, 2.6, 'char', 'char', 12, 8, (-5 if z < 0 else 3, y, z), .12, a, tip); t = lambda x, h, k: turn((x, h, k), (-2, 0, z), 0, a)
        for k in (-7.6, 0, 7.6): strut('char', .22, t(8.6, .4, k), t(5 + rr(-1, 1), rr(2, 6), k + rr(-1, 1))); box('concrete', 2.2, 1, 2.2, *t(.4, .3, k)); box('concrete', 2.2, 1, 2.2, *t(8.6, .3, k))
        rubble(10, 7, 8, (.4, 1.3), ('char', 'white', 'rubble'), 0, z)
    ruin(plan(8, 25, 6.4), 0, 4.8, .5, .15, .12, 'white'); heap('rubble', 8, 6, 1.5, 16.5, 0); rubble(36, 8, 6, cx=16.5); bars(10, 6, 5, 2)
    M = 18; lattice('char', 1.7, 1.5, 3, 9, 3, .17, M, 0); k = len(S.V); [lattice('char' if i else 'red', 1.3 - i * .2, 1.1 - i * .2, i * 6, 6 + i * 6, 3, .15) for i in range(4)]   # the mast has come down towards the sea
    for i in range(k, len(S.V)): v = [p - q for p, q in zip(S.V[i], S.now['at'])]; S.V[i] = tuple(p + q for p, q in zip(turn(v, (M - 1.4, 8.4, .6), .05, .16, 1.86), S.now['at']))
    round_dish(1.7, (4, 1.6, -3), .6, .9, 'char'); round_dish(1.3, (-4, 1.2, 5), -.5, 1, 'char'); mesh_fence([(-20, -33), (-20, -6)]); mesh_fence([(-20, -33), (34, -33)])
def records_wreck():
    box('concrete', 21, .7, 10.2, 10, .1, 0); heap('char', 9, 4, 1, 10, 0); n = 14; at = lambda i, k=1: (.4 + math.sin(i * math.pi / n) * 4.6 * k, -math.cos(i * math.pi / n) * 4.6 * k)
    for x in (0, 5, 10, 15, 20): strut('char', .13, *[(x + rr(-.3, .3), *at(i, rr(.94, 1.03))) for i in range(0, n + 1 if x in (0, 15) else 9 if x == 5 else 6)])
    for x0, x1, i0, i1 in ((-.3, 7, 0, 4), (12, 20.3, 9, 14), (13, 20.3, 0, 5)):
        for i in range(i0, i1): (y0, z0), (y1, z1) = at(i), at(i + 1); d = rr(0, 2); add([(x0 + d, y0, z0), (x1 - d, y0, z0), (x1 - d, y1, z1), (x0 + d, y1, z1)], [(3, 2, 1, 0)], 'tin', None); add([(x0 + d, y0 * .98, z0 * .98), (x1 - d, y0 * .98, z0 * .98), (x1 - d, y1 * .98, z1 * .98), (x0 + d, y1 * .98, z1 * .98)], [(0, 1, 2, 3)], 'tin', None)
    ruin([(.2, -4.2), (.2, 4.2), (.5, 4.2), (.5, -4.2)], .4, 3.4, .3, .1, .2, 'brick'); rubble(30, 9, 4, (.4, 1.3), ('char', 'brick', 'char', 'tin'), 10); cyl('black', .22, .22, (14, .8, 1.2), (15.4, 5.4, 2), 9); box('tin', 6, .1, 4, 24, .6, -6, .1, .5, .1)
    for _ in range(40): x, z = rr(-10, 26), rr(-14, 14); add([(x, .4, z), (x + .7, .42, z + .1), (x + .6, .5, z + .7), (x - .1, .45, z + .6)], [(3, 2, 1, 0)], 'white', None)   # paper, everywhere

# A jetty starts its row: its trestle needs the empty ground to the left. Its wreck comes after the other wrecks, for the same reason.
PIECES = {'jetty': jetty, 'barn': barn, 'launchpost': launchpost, 'weather': weather_post, 'relay': relay, 'records': records, 'barn_wreck': barn_wreck, 'launchpost_wreck': launchpost_wreck,
          'weather_wreck': weather_wreck, 'relay_wreck': relay_wreck, 'jetty_wreck': jetty_wreck, 'records_wreck': records_wreck}
BURNT = [i for i, n in enumerate(PIECES) if n.endswith('_wreck')]
def build():
    global FIXED
    for n, f in PIECES.items():
        with plot(n): f()
    FIXED = [p for p in PIVOT if p not in PARENT]
LOOK = dict(span=360, ground=True)
def sharp(vs): return False
def density(name, paint): return .3 if paint == 'earth' else .42 if 'wreck' in name else .5 if name == 'jetty' else 1.3 if name.startswith(('barn_', 'wind_')) else .9
def weather(P):
    """Brick courses and old blue paint, then everything shore.py does."""
    x, y, z = P.x, P.y, P.z; brick, blue = P.is_('brick'), P.is_('blue')
    u = np.where(np.abs(P.nx) > np.abs(P.nz), z, x); seam, a, b = P.grid(u, y, .5, .17, .022); P.tone(np.where(brick, (P.cell(a, b, 0) - .5) * .5, 0)); P.mix('#a39a88', brick * seam * .6); P.H += np.where(brick, -seam * .5, 0)
    P.mix('#8a97a0', blue * P.step(.55, .8, P.mid) * .4); P.mix('#6e3a20', blue * P.step(.6, .72, P.fbm(.8, 3, 4)) * .6)
    shore.burnt = BURNT; shore.weather(P)
