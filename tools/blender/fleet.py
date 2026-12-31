"""Every ship that isn't yours. The Western ones are taller, cleaner and boxier than the cruiser; the two red working ships
look nothing like a warship, so a careful player can tell them apart."""
import math
from fleet_shapes import Ship, curve

BLUE = {
    'side': '#8a959b', 'low': '#6e2a24', 'boot': '#1f2427', 'floor': '#4d555a', 'house': '#98a3a8', 'pale': '#a5afb3', 'dark': '#262c30',
    'glass': '#16232a', 'steel': '#6d787d', 'white': '#cdd0ca', 'sooty': '#2b2f32', 'lid': '#7c878c', 'panel': '#b3b7ae', 'buff': '#b98a4a',
}
clip = lambda bow, y, k=.9: bow + (y * k if y > 0 else y * .5)  # a raked stem


def hull_blue(s, long, wide, high, low=0, **more):
    """The common Western hull: a raked bow that sweeps up, a flat stern, and one unbroken deck (low drops the after end)."""
    h, w = long / 2, wide / 2
    s.hull(
        bow=lambda y: clip(h - high * 1.05, y, .85), stern=lambda y: -h + max(0, -y) * 1.6 - y * .08,
        keel=curve([(0, -1.6), (.12, -4.2), (.3, -5.6), (.85, -5.8), (.97, -5.2), (1, -4.4)]),
        deck=lambda k: high - low if k < .2 else high + 3.4 * max(0, (k - .5) / .5) ** 1.8,
        beam=curve([(0, w * .84), (.15, w * .95), (.35, w), (.62, w), (.78, w * .84), (.9, w * .5), (.97, w * .2), (1, .3)]),
        water=curve([(0, w * .74), (.2, w * .93), (.5, w * .96), (.7, w * .76), (.85, w * .4), (.95, w * .14), (1, .1)]), n=36, **more)


def gun(s, name, x, y, r=1.9, barrel=6.2):
    """One slim barrel in a neat faceted house."""
    s.body.tube('steel', (x, y - .2, 0), (x, y + .3, 0), r * 1.1, n=14)
    h = s.part(name, (x, y + .3, 0))
    h.prism('pale', [(-r * 1.3, -r * .7), (-r, -r), (r * .5, -r), (r * 1.2, -r * .4), (r * 1.2, r * .4), (r * .5, r), (-r, r), (-r * 1.3, r * .7)], 0, r * 1.35, top=.78, mid=(-r * .2, 0))
    h.tube('steel', (r * .7, r * .75, 0), (barrel, r * 1.05, 0), .2, .14, n=6)
    h.tube('dark', (r * .7, r * .74, 0), (r * 1.5, r * .8, 0), .34, n=6)


def dome_gun(b, x, y, z, face=0):
    """The last-ditch gatling: a white dome on a squat stand."""
    c, s = math.cos(face), math.sin(face)
    b.box('steel', x, y, z, 1.7, 1.2, 1.7)
    b.tube('white', (x, y + 1.2, z), (x, y + 3, z), .72, n=10)
    b.ball('white', x, y + 3, z, .72, n=10)
    b.tube('dark', (x + c * .5, y + 1.7, z + s * .5), (x + c * 2.2, y + 1.9, z + s * 2.2), .19, n=6)


def cells(b, x, y, rows, cols, size=.95):
    """A flush block of small square launch lids."""
    b.box('steel', x, y, 0, rows * size + .8, .35, cols * size + .8)
    for i in range(rows):
        for j in range(cols):
            b.box('lid', x + (i - (rows - 1) / 2) * size, y + .35, (j - (cols - 1) / 2) * size, size * .84, .12, size * .84)


def canisters(b, x, y, z, side, n=2):
    """Slim missile canisters pointing out over the side, two crossed banks of them."""
    for i in range(n):
        for j in range(2):
            for k in (0, 1):
                a = (x + i * 2.3 + k * .75, y + .5 + j * .8, z - side * 1.6)
                b.tube('pale', a, (a[0], a[1] + 1.7, z + side * 2.6), .34, n=7)
        b.box('steel', x + i * 2.3 + .37, y, z, 1.5, .8, 2)


def deck_circle(b, x, y, r):
    b.tube('white', (x, y, 0), (x, y + .06, 0), r, n=24)
    b.tube('floor', (x, y + .02, 0), (x, y + .11, 0), r * .93, n=24)
    b.box('white', x, y + .09, 0, r * 2.4, .04, .3)


def boats(b, xs, y, z):
    """Orange-buff boats on davits, and white raft drums."""
    for x in xs:
        for s in (-1, 1):
            b.ball('buff', x, y + 2.4, s * z, .95, long=3.2, n=8)
            for d in (-2.2, 2.2): b.tube('steel', (x + d, y, s * (z - .9)), (x + d, y + 4, s * z), .13, n=4)


def rafts(b, xs, y, z):
    for x in xs:
        for s in (-1, 1): b.tube('white', (x - .7, y + .6, s * z), (x + .7, y + .6, s * z), .42, n=7)


def flat_radar(s, name, x, y, wide=7.4, high=3.6, tip=-8):
    p = s.part(name, (x, y, 0))
    p.box('white', .6, .4, 0, .25, high, wide, tip=tip)
    for i in range(4): p.box('steel', .8, .7 + i * high / 4.3, 0, .1, .1, wide * .96)
    p.box('steel', 0, 0, 0, 1.1, high * .6, .9)


def bar_radar(s, name, x, y, wide=3.6):
    p = s.part(name, (x, y, 0))
    p.box('white', 0, .2, 0, .4, .5, wide)
    p.tube('steel', (0, 0, 0), (0, .3, 0), .3, n=6)


def destroyer():
    """Long and tall-sided: two square blocks, each with its own funnel and lattice mast, and a gun at each end."""
    s = Ship('destroyer', BLUE)
    hull_blue(s, 168, 17, 8.2, low=2.6)
    b, D = s.body, 8.2
    # fore block and bridge
    b.box('house', 28, D - .3, 0, 27, 6.4, 13.4)
    b.box('house', 30, D + 6, 0, 19, 3, 12.6)
    b.prism('house', [(39, -7.6), (41.4, -5), (41.4, 5), (39, 7.6), (31, 7.6), (31, -7.6)], D + 9, D + 11.9)
    b.windows('glass', 41.45, D + 10.2, 0, 9.8, 9)
    for z in (-1, 1): b.windows('glass', 40.2, D + 10.2, z * 6.3, 3, 2, turn=-z * 43)
    b.box('house', 35, D + 11.9, 0, 9, 2.4, 7, top=(.85, .85))
    b.tube('steel', (36, D + 14.2, 0), (36, D + 15.6, 0), .9)
    b.ball('white', 36, D + 16.8, 0, 1.6, n=12)
    b.mast('steel', 26, D + 9, 0, 19, 4.6, 1.5, thick=.24, bays=5)
    b.box('steel', 26, D + 28, 0, 2.6, .4, 3)
    for h, w in ((20, 5.6), (24, 4)): b.tube('steel', (26, D + h, -w), (26, D + h, w), .16, n=4)
    for z in (-5, 5): b.tube('dark', (26, D + 20, z), (26, D + 22.6, z), .07, n=3)
    b.tube('dark', (26, D + 28, 0), (26, D + 37, 0), .13, .05, n=4)
    bar_radar(s, 'radar_1', 27, D + 28.4)
    # fore funnel, set to port
    b.box('house', 15.5, D + 5.8, -2, 9, 8.4, 6.4, top=(.86, .82))
    b.box('sooty', 15.5, D + 14.1, -2, 6.4, 1.1, 4)
    # low waist with boats and slim canisters
    b.box('house', 6, D - .3, 0, 20, 3.2, 11.4)
    canisters(b, 3, D + 2.9, -1.4, -1)
    canisters(b, 8.6, D + 2.9, 1.4, 1)
    boats(b, (9,), D, 7.4)
    # aft block
    b.box('house', -19, D - .3, 0, 31, 6.4, 13.4)
    b.box('house', -15, D + 6, 0, 19, 2.6, 11.6)
    b.box('house', -13.5, D + 8.5, 2, 9, 6.4, 6.4, top=(.86, .82))
    b.box('sooty', -13.5, D + 14.8, 2, 6.4, 1.1, 4)
    b.mast('steel', -4.5, D + 6, 0, 20, 4.6, 1.8, thick=.24, bays=5)
    b.box('steel', -4.5, D + 26, 0, 3, .4, 3)
    flat_radar(s, 'radar_0', -4.5, D + 26.4, 8, 4)
    for w in (4.6,): b.tube('steel', (-4.5, D + 20, -w), (-4.5, D + 20, w), .16, n=4)
    b.ball('white', -24, D + 10, 0, 1.4, n=10)
    b.box('house', -24, D + 6, 0, 5, 3, 5)
    # hangar, flight deck, stern launcher
    b.box('dark', -34.55, D + .1, 0, .12, 5, 7)
    deck_circle(b, -47, D + .02 if s.edge(-47)[0] > 7 else s.edge(-47)[0] + .02, 5.4)
    y1 = s.edge(-62)[0]
    b.box('steel', -62, y1, 0, 3.4, 1.3, 3.4)
    b.box('pale', -62, y1 + 1.3, 0, 4.6, 2.2, 4.8, tip=8)
    gun(s, 'gun_1', -72, s.edge(-72)[0])
    gun(s, 'gun_0', 62, s.edge(62)[0])
    cells(b, 51, s.edge(51)[0] - .1, 8, 8)
    dome_gun(b, 31, D + 9, -7)
    dome_gun(b, -22, D + 8.5, 5, math.pi)
    rafts(b, (22, 19, 16, -10, -13, -16, -28), D + 6, 6.2)
    clutter(s, D, 13.4, (18, 23, 28, 33, 38), (-31, -26, -21, -16, -11))
    ends(s, -82, 74, range(-60, 66, 8), (-34, 14, 42))
    for n, at in (('smoke_0', (15.5, D + 15.4, -2)), ('smoke_1', (-13.5, D + 16, 2)), ('fire_0', (12, D + 5, 0)), ('fire_1', (-26, D + 5, 0))): s.point(n, at)
    s.build()
    return s


def clutter(s, D, wide, fore, aft):
    """Doors, vents and lockers along the block sides."""
    b = s.body
    for i, x in enumerate((*fore, *aft)):
        for z in (-1, 1):
            if i % 2: b.box('dark', x, D + .2, z * wide / 2, 1, 2.1, .12)
            else: b.box('steel', x, D + 2.6, z * wide / 2, 1.8, 1.1, .3)


def ends(s, x0, x1, ports, gaps):
    """Rails, portholes, anchors and flag staffs."""
    b = s.body
    a, m, c = gaps
    s.rails('pale', x0, a, step=9)
    s.rails('pale', c, x1, step=9)
    b.tube('steel', (x0, s.edge(x0)[0], 0), (x0 - 1.4, s.edge(x0)[0] + 4, 0), .08, n=3)
    b.tube('steel', (x1, s.edge(x1)[0], 0), (x1, s.edge(x1)[0] + 3.6, 0), .08, n=3)
    for z in (-1, 1):
        x = x1 - 7
        y = s.edge(x)[0] - 2.2
        b.box('dark', x, y - .5, z * s.side(x, y - .4), 1.1, 1.1, .36)
        b.tube('dark', (x1 - 3, s.edge(x1)[0] + .1, z * .9), (x1 - 11, s.edge(x1 - 11)[0] + .12, z * .9), .13, n=4)
        b.tube('steel', (x1 - 12, s.edge(x1 - 12)[0], z * .9), (x1 - 12, s.edge(x1 - 12)[0] + 1.1, z * .9), .6, n=8)


def frigate():
    """Smaller and plainer: one long box from bridge to hangar, a single-arm launcher on the bow, an egg dome on the roof."""
    s = Ship('frigate', BLUE)
    hull_blue(s, 134, 14, 7.2)
    b, D = s.body, 7.2
    b.box('house', -5, D - .3, 0, 62, 5.6, 12.6)
    b.box('house', 18, D + 5.2, 0, 15, 2.8, 11.4)
    b.box('house', 20.5, D + 7.9, 0, 8, 2.9, 11.8)
    b.windows('glass', 24.55, D + 9.1, 0, 11, 9)
    for z in (-1, 1): b.windows('glass', 21.5, D + 9.1, z * 5.92, 5, 4, turn=90)
    b.tube('steel', (20.5, D + 10.7, 0), (20.5, D + 12.4, 0), 1.2)
    b.ball('white', 20.5, D + 14.2, 0, 1.9, squash=1.25, n=12)
    b.mast('steel', 12.5, D + 5.2, 0, 17, 4, 1.4, thick=.22, bays=5)
    b.box('steel', 12.5, D + 22, 0, 2.6, .4, 2.8)
    flat_radar(s, 'radar_0', 12.5, D + 22.4, 7, 2.6)
    b.tube('steel', (12.5, D + 17.5, -4.6), (12.5, D + 17.5, 4.6), .15, n=4)
    b.mast('steel', -2, D + 5.2, 0, 15, 3, 1.1, thick=.2, bays=4)
    bar_radar(s, 'radar_1', -2, D + 20.3)
    b.tube('dark', (-2, D + 20, .5), (-2, D + 27, .5), .12, .05, n=4)
    b.box('steel', 4.5, D + 5.2, 0, 6, 2, 6)
    b.ball('white', 4.5, D + 8.6, 0, 1.5, n=10)
    b.box('steel', -9.5, D + 5.2, 0, 4, 1.2, 5)
    gun(s, 'gun_0', -9.5, D + 6.4, 1.6, 4.8)
    b.box('house', -18, D + 5.2, 0, 8.5, 4.4, 7, top=(.86, .8))
    b.box('sooty', -18, D + 9.5, 0, 5.8, 1, 4.6)
    b.box('house', -30, D + 5.2, 0, 11, 1.4, 11.6)
    dome_gun(b, -31, D + 6.6, 0, math.pi)
    for z in (-3.1, 3.1): b.box('dark', -36.05, D + .1, z, .12, 4.9, 4.6)
    deck_circle(b, -48, s.edge(-48)[0] + .02, 5.2)
    # single-arm launcher
    y = s.edge(41)[0]
    b.tube('steel', (41, y - .1, 0), (41, y + .7, 0), 2.6, n=16)
    b.tube('pale', (41, y + .6, 0), (41, y + 3, 0), .8, .7, n=8)
    b.box('pale', 41.6, y + 2.7, .9, 6, .7, .6, tip=12)
    b.tube('white', (39.4, y + 3.3, .9), (44.4, y + 4.4, .9), .2, n=6)
    boats(b, (1,), D + 3, 7)
    rafts(b, (9, 6.6, -5, -7.4, -14), D + 5.2, 5.7)
    for z in (-1, 1): b.tube('steel', (-14, D + 1.6, z * 6.9), (-11, D + 1.6, z * 7.6), .34, n=7)
    clutter(s, D, 12.6, (8, 13, 18, 23), (-34, -27, -21, -4))
    ends(s, -65, 57, range(-50, 50, 8), (-36, 0, 27))
    for n, at in (('smoke_0', (-18, D + 10.8, 0)), ('fire_0', (2, D + 4, 0)), ('fire_1', (-22, D + 4, 0))): s.point(n, at)
    s.build()
    return s


def flagship():
    """The big one: tall slab-sided blocks fore and aft with flat eight-sided radar faces, and two heavy masts."""
    s = Ship('flagship', BLUE)
    hull_blue(s, 174, 17.6, 8.6, low=2.4)
    b, D = s.body, 8.6
    b.box('house', 27, D - .3, 0, 25, 6.2, 14.4)
    b.box('house', 28, D + 5.8, 0, 21, 9.6, 13.8, top=(.93, .9))
    b.prism('house', [(37.6, -6.4), (39.6, -4.4), (39.6, 4.4), (37.6, 6.4), (30, 6.4), (30, -6.4)], D + 15.2, D + 18)
    b.windows('glass', 39.65, D + 16.4, 0, 8.6, 8)
    for z in (-1, 1): b.windows('glass', 38.65, D + 16.4, z * 5.4, 2.6, 2, turn=-z * 45)
    b.box('house', 29, D + 15.3, 0, 12, 3.6, 9, top=(.85, .85))
    for x, z in ((33, 0), (26, 2.6), (26, -2.6)): b.ball('white', x, D + 19.6, z, 1.25, n=10)
    face(b, 37.95, D + 10.6, 0, 0)
    face(b, 28, D + 10.6, 6.62, 1)
    b.mast('steel', 18, D + 15, 0, 15, 5.4, 1.8, thick=.27, bays=4)
    b.box('steel', 18, D + 30, 0, 3, .4, 3)
    bar_radar(s, 'radar_1', 18, D + 30.4, 4.4)
    for h, w in ((21, 6.4), (25.4, 4.6)): b.tube('steel', (18, D + h, -w), (18, D + h, w), .18, n=4)
    b.tube('dark', (17, D + 30, 0), (17, D + 39, 0), .14, .05, n=4)
    # funnels
    for x, z in ((8.5, -1.6), (-12, 1.6)):
        b.box('house', x, D + 3, z, 10.5, 12, 7.4, top=(.84, .8))
        for d in (-2.2, .2, 2.4): b.box('sooty', x + d, D + 14.9, z, 1.8, 1.2, 4)
    b.box('house', -2, D - .3, 0, 34, 4, 12.6)
    boats(b, (-1.5,), D, 8)
    # aft block
    b.box('house', -28, D - .3, 0, 25, 6.2, 15.6)
    b.box('house', -29, D + 5.8, 0, 18, 7.6, 14.4, top=(.92, .9))
    face(b, -37.55, D + 9.6, 0, 2)
    face(b, -29, D + 9.6, -6.95, 3)
    b.mast('steel', -20, D + 5.8, 0, 22, 5, 1.8, thick=.25, bays=5)
    b.box('steel', -20, D + 27.6, 0, 3, .4, 3)
    flat_radar(s, 'radar_0', -20, D + 28, 8, 3.6)
    b.ball('white', -31, D + 14.8, 0, 1.4, n=10)
    b.box('dark', -40.55, D + .1, 0, .12, 5, 7)
    deck_circle(b, -52, s.edge(-52)[0] + .02, 5.4)
    cells(b, 52, s.edge(52)[0] - .1, 8, 8)
    cells(b, -64, s.edge(-64)[0] - .1, 8, 8)
    gun(s, 'gun_0', 64, s.edge(64)[0])
    gun(s, 'gun_1', -75, s.edge(-75)[0])
    canisters(b, -84, s.edge(-83)[0], 0, 1, 1)
    for z in (-1, 1): dome_gun(b, -5, D + 3.7, z * 5)
    rafts(b, (-18, -20.4, -36), D + 5.9, 7.5)
    clutter(s, D, 14.4, (17, 22, 27, 32, 37), ())
    clutter(s, D, 15.6, (), (-38, -33, -28, -23, -18))
    ends(s, -85, 76, range(-64, 68, 8), (-41, 12, 41))
    for n, at in (('smoke_0', (8.5, D + 16.4, -1.6)), ('smoke_1', (-12, D + 16.4, 1.6)), ('fire_0', (14, D + 5, 0)), ('fire_1', (-36, D + 5, 0))): s.point(n, at)
    s.build()
    return s


def face(b, x, y, z, way):
    """One flat eight-sided radar face. way: 0 ahead, 1 starboard, 2 astern, 3 port."""
    a = way * math.pi / 2
    r = 2.3
    c, k = math.cos(a), math.sin(a)
    pts = []
    for i in range(8):
        q = (i + .5) * math.pi / 4
        u, v = math.cos(q) * r, math.sin(q) * r
        lean = -v * .06
        pts.append((x + c * (.12 + lean) - k * u, y + v, z + k * (.12 + lean) + c * u))
    b.plate('panel', pts, .22)


def hunter():
    """A small fast missile boat: a low wedge of a hull with everything stacked amidships."""
    s = Ship('hunter', BLUE)
    s.hull(bow=lambda y: clip(23, y, 1.2), stern=lambda y: -28 - y * .1 + max(0, -y) * .5,
           keel=curve([(0, -1.4), (.3, -2.2), (.8, -2.3), (1, -1.6)]), deck=lambda k: 3 + 1.5 * max(0, (k - .4) / .6) ** 1.6,
           beam=curve([(0, 3.7), (.4, 4), (.65, 3.6), (.85, 2), (1, .2)]), water=curve([(0, 3.2), (.4, 3.5), (.65, 2.6), (.85, 1.1), (1, .1)]), n=22)
    b, D = s.body, 3
    b.box('house', 1, D - .2, 0, 17, 2.6, 5.8, top=(.94, .9))
    b.box('house', 4, D + 2.3, 0, 8, 2.4, 5, top=(.78, .86), shift=-.4)
    b.windows('glass', 7.55, D + 3.3, 0, 4.2, 5, .8)
    b.mast('steel', 0, D + 2.4, 0, 9.5, 2.4, .9, thick=.13, bays=4)
    bar_radar(s, 'radar_0', 0, D + 12, 3.2)
    b.tube('steel', (0, D + 8.6, -2), (0, D + 8.6, 2), .08, n=3)
    b.ball('white', 3, D + 5.8, 0, 1.05, n=10)
    b.tube('dark', (-1, D + 11, 0), (-1, D + 16, 0), .07, n=3)
    gun(s, 'gun_0', 15, s.edge(15)[0], 1.25, 4.2)
    gun(s, 'gun_1', -21, D, 1, 3)
    for x, z in ((-9, 1), (-13, -1)):
        for k in (-1.3, 1.3):
            b.box('pale', x + k * .6, D + 1.4, z * .4 + k * .2, 1.5, 1.4, 5.4, turn=z * 24, roll=0)
        b.box('steel', x, D - .1, z * .3, 2, 1.6, 3)
    b.box('steel', -4.5, D + 2.3, 0, 3, 1, 2.6)
    b.box('sooty', -5.5, D + 2.4, 0, 2.2, 1.6, 3, top=(.8, .8))
    rafts(b, (-3, 1), D + 2.3, 2.6)
    s.rails('pale', -27, -8, 6, .15)
    s.rails('pale', 9, 22, 5, .15)
    for n, at in (('smoke_0', (-5.5, D + 4.2, 0)), ('fire_0', (0, D + 2, 0)), ('fire_1', (-12, D + 1, 0))): s.point(n, at)
    s.build()
    return s


def barge():
    """The fake: a flat rusty barge wearing sheet metal cut to look like a destroyer. Right from far off, silly up close."""
    s = Ship('barge', {**BLUE, 'side': '#7b8283', 'plank': '#7a6a50', 'back': '#6b4a35', 'rusty': '#7a4a32', 'house': '#8f9a9f'})
    s.rusty = {'side': 1.4, 'low': 1.4, 'house': .7, 'back': 1.5}
    s.hull(bow=lambda y: 74 + y * .5, stern=lambda y: -74 - y * .5, keel=lambda k: -4.4 + 2.4 * max(0, abs(k - .5) - .4) / .1,
           deck=lambda k: 3.2, beam=curve([(0, 7.6), (.08, 8), (.9, 8), (1, 7.2)]), water=curve([(0, 7.4), (.08, 8), (.9, 8), (1, 7)]), n=20, floor='rusty')
    b, D = s.body, 3.2
    def flat(name, at, outline, z, paint='house'):
        """A cut-out sheet on its own node, so it can fall away. Painted in front, bare behind, held up with planks."""
        p = s.part(name, (at[0], D, z))
        o = 1 if z > 0 else -1
        p.plate(paint, [(x - at[0], y, 0) for x, y in outline], .1)
        p.plate('back', [(x - at[0], y, -o * .1) for x, y in outline], .06)
        xs = [x - at[0] for x, _ in outline]
        top = max(y for _, y in outline)
        for i in range(5):
            x = min(xs) + (max(xs) - min(xs)) * (i + .5) / 5
            p.tube('plank', (x, min(top, 9) * .7, -o * .2), (x, 0, -o * 3.4), .16, n=4)
        return p
    for z in (-1, 1):
        t = 'p' if z < 0 else 's'
        # bow and stern sides that turn a barge into a ship, then the two blocks
        flat(f'sheet_0{t}', (56, 0), [(38, 0), (74, 0), (84, 8), (60, 5.4), (38, 4.6)], z * 7.3, 'side')
        flat(f'sheet_1{t}', (0, 0), [(-74, 0), (38, 0), (38, 4.6), (-40, 4.6), (-40, 2.4), (-74, 2.4)], z * 7.7, 'side')
        q = flat(f'sheet_2{t}', (28, 0), [(14, 4), (41, 4), (41, 15), (31, 15), (31, 17), (22, 17), (19, 13), (14, 13)], z * 6.2)
        for i in range(5): q.box('dark', 4 + i * 1.7, 12.6, z * .1, 1.1, 1, .1)
        flat(f'sheet_3{t}', (-19, 0), [(-34, 4), (-4, 4), (-4, 11.4), (-9, 11.4), (-9.5, 19), (-17.5, 19), (-18, 11.4), (-34, 11.4)], z * 6.2)
        flat(f'sheet_4{t}', (15, 0), [(10, 4), (20, 4), (19.4, 19), (11, 19)], z * 4)
    f = s.part('sheet_5', (41.4, D, 0))
    f.plate('house', [(0, 4, -6.2), (0, 4, 6.2), (0, 15, 6.2), (0, 15, -6.2)], .1)
    for i in range(8): f.box('dark', .1, 12.6, (i - 3.5) * 1.4, .1, 1, 1)
    for z in (-3, 3): f.tube('plank', (-.2, 9, z), (-5, 0, z), .18, n=4)
    # masts out of scaffold pole, a radar that is only a board and never turns, a drainpipe for a gun
    b.mast('rusty', 26, D, 0, 32, 4, 1.2, thick=.2, bays=8)
    b.mast('rusty', -4.5, D, 0, 30, 4, 1.4, thick=.2, bays=8)
    b.plate('house', [(-4, D + 30, -3.6), (-4, D + 30, 3.6), (-4, D + 34, 3.6), (-4, D + 34, -3.6)], .15)
    b.box('plank', 60, D, 0, 4.4, 5, 4.4)
    b.box('house', 60, D + 5, 0, 4, 2.2, 3.4, top=(.7, .7))
    b.tube('rusty', (61, D + 6.4, 0), (68, D + 7, 0), .24, n=6)
    # what is really aboard: oil drums, a lit stove to look warm, timber, a hut
    for i in range(14): b.tube('rusty' if i % 3 else 'buff', (-30 + (i % 7) * 1.3, D, (i // 7) * 1.4 - .6), (-30 + (i % 7) * 1.3, D + 1.2, (i // 7) * 1.4 - .6), .5, n=8)
    b.box('sooty', 4, D, 0, 3.4, 2.4, 3)
    b.tube('sooty', (4, D + 2, 0), (4, D + 9, 0), .45, n=8)
    for i in range(6): b.box('plank', -52, D + i * .3, (i % 3) * .5 - .5, 14, .28, 2.4, turn=i * 3 - 6)
    b.box('plank', -64, D, 3, 5, 2.6, 4)
    for n, at in (('smoke_0', (4, D + 9.4, 0)), ('fire_0', (10, D + 1, 0)), ('fire_1', (-20, D + 1, 0))): s.point(n, at)
    s.build()
    return s


RED = {
    'side': '#23282b', 'low': '#7a2b21', 'boot': '#8d8f86', 'floor': '#744232', 'house': '#c9bf9c', 'pale': '#d4cdb2', 'dark': '#262b2c', 'glass': '#16232a',
    'steel': '#7b7459', 'white': '#d0cebf', 'sooty': '#26282a', 'band': '#9c3524', 'crane': '#b8792c', 'buff': '#b8792c', 'wood': '#7d6a4b', 'grey': '#7c8a8c',
}


def salvage():
    """A stubby salvage ship: black hull, cream house well forward, one fat funnel, and a long working deck with a big frame and winch."""
    s = Ship('salvage', RED)
    s.hull(bow=lambda y: clip(36, y, .75), stern=lambda y: -42 + max(0, -y) * 1.2, keel=curve([(0, -2.4), (.15, -4.4), (.9, -4.8), (1, -3.8)]),
           deck=lambda k: 3.4 + (4.2 if k > .62 else 0) + 2 * max(0, (k - .6) / .4) ** 1.5, beam=curve([(0, 6.6), (.15, 7.4), (.7, 7.4), (.85, 5.6), (.96, 2.4), (1, .4)]),
           water=curve([(0, 5.6), (.2, 7), (.65, 7), (.82, 4.2), (.95, 1.3), (1, .1)]), n=30)
    b, D = s.body, 3.4
    b.box('house', 17.5, D + 3.6, 0, 15, 3.4, 11)
    b.box('house', 18, D + 6.9, 0, 12, 2.9, 10.4)
    b.box('house', 19, D + 9.7, 0, 9, 2.8, 12.4)
    b.windows('glass', 23.55, D + 10.9, 0, 11.4, 8)
    for z in (-1, 1):
        b.windows('glass', 20, D + 10.9, z * 6.22, 6, 4, turn=90)
        for x in (12, 15, 18, 21): b.tube('glass', (x, D + 5.4, z * 5.4), (x, D + 5.4, z * 5.56), .3, n=8)
        b.box('dark', 11, D + 4.2, z * 5.5, 1.1, 2.2, .1)
    b.tube('house', (8, D + 4, 0), (8, D + 12.4, 0), 2.1, 1.9, n=16)
    b.tube('band', (8, D + 9.6, 0), (8, D + 11, 0), 2.06, 2, n=16)
    b.tube('sooty', (8, D + 12.3, 0), (8, D + 13, 0), 1.9, 1.8, n=16)
    b.box('house', 8, D, 0, 6, 4.2, 9)
    b.tube('steel', (17, D + 12.4, 0), (17, D + 23, 0), .34, .2, n=8)
    b.tube('steel', (17, D + 19, -3), (17, D + 19, 3), .12, n=4)
    bar_radar(s, 'radar_0', 18.2, D + 15)
    b.tube('steel', (18.2, D + 12.4, 0), (18.2, D + 15, 0), .2, n=6)
    # the big stern frame, winch and crane
    for z in (-1, 1):
        b.tube('crane', (-34, D, z * 5.4), (-39, D + 13, z * 3.4), .5, n=8)
        b.tube('crane', (-27, D, z * 5.4), (-38.8, D + 12.6, z * 3.5), .26, n=6)
    b.tube('crane', (-39, D + 13, -4), (-39, D + 13, 4), .55, n=8)
    b.tube('dark', (-39, D + 12.6, 0), (-13, D + 2, 0), .1, n=3)
    b.tube('dark', (-39, D + 12.6, 0), (-43.4, -1, 0), .1, n=3)
    b.tube('steel', (-13, D + 1.9, -2.4), (-13, D + 1.9, 2.4), 1.5, n=14)
    for z in (-2.6, 2.6): b.tube('crane', (-13, D + 1.9, z - .15), (-13, D + 1.9, z + .15), 2.1, n=14)
    b.box('steel', -13, D, 0, 4.4, .6, 6.4)
    b.tube('crane', (-2, D, 4.4), (-2, D + 7, 4.4), .8, .7, n=10)
    b.tube('crane', (-2, D + 6.8, 4.4), (-19, D + 12, 4.4), .42, .26, n=6)
    b.tube('dark', (-2, D + 9.4, 4.4), (-19, D + 12.2, 4.4), .07, n=3)
    b.tube('crane', (-2, D + 6, 4.4), (-2, D + 9.6, 4.4), .3, n=6)
    for i in range(7): b.tube('band' if i % 2 else 'crane', (-22 - i * 1.7, D, -5), (-22 - i * 1.7, D + 1.6, -5), .7, n=8)
    b.box('wood', -6, D, -3.6, 6, 1.6, 3)
    boats(b, (3,), D + 2.4, 6)
    s.ports(range(16, 36, 4), 2.2)
    s.rails('pale', -40, 8, 8)
    s.rails('pale', 24, 38, 6)
    for z in (-1, 1): b.box('dark', 33, 5.6, z * s.side(33, 6), 1.1, 1.1, .4)
    for n, at in (('smoke_0', (8, D + 13.4, 0)), ('fire_0', (4, D + 4, 0)), ('fire_1', (-16, D + 1, 0))): s.point(n, at)
    s.build()
    return s


def sweeper():
    """A little minesweeper: high bow, small grey house, reels and floats on a low open stern."""
    s = Ship('sweeper', {**RED, 'side': '#75827f', 'house': '#84918e', 'pale': '#97a29d', 'boot': '#23282a', 'steel': '#606b69'})
    s.hull(bow=lambda y: clip(26, y, .8), stern=lambda y: -29 + max(0, -y) * 1.2, keel=curve([(0, -1.8), (.2, -2.9), (.9, -3), (1, -2.4)]),
           deck=lambda k: 2.4 + (2 if k > .4 else 0) + 1.5 * max(0, (k - .5) / .5) ** 1.6, beam=curve([(0, 4), (.2, 4.7), (.65, 4.7), (.85, 3.2), (.97, 1), (1, .3)]),
           water=curve([(0, 3.5), (.3, 4.4), (.6, 4.3), (.82, 2.3), (.95, .8), (1, .1)]), n=26)
    b, D = s.body, 4.4
    b.box('house', 6, D - .2, 0, 14, 2.6, 7.4)
    b.box('house', 9, D + 2.3, 0, 7, 2.6, 6.6)
    b.windows('glass', 12.55, D + 3.5, 0, 6, 6)
    for z in (-1, 1): b.windows('glass', 9.6, D + 3.5, z * 3.32, 4, 3, turn=90)
    b.box('house', 0, D + 2.2, 0, 4, 3.4, 3.4, top=(.8, .8))
    b.box('sooty', 0, D + 5.5, 0, 3, .6, 2.6)
    b.mast('steel', 5, D + 4.8, 0, 9, 1.8, .7, thick=.13, bays=4)
    bar_radar(s, 'radar_0', 5, D + 14, 2.8)
    b.tube('steel', (5, D + 10.8, -1.9), (5, D + 10.8, 1.9), .08, n=3)
    b.tube('steel', (17.5, s.edge(17.5)[0] - .1, 0), (17.5, s.edge(17.5)[0] + .8, 0), 1.2, n=10)
    b.ball('pale', 17.5, s.edge(17.5)[0] + .9, 0, 1.15, n=10, dome=True)
    for z in (-.3, .3): b.tube('dark', (18, s.edge(17.5)[0] + 1.4, z), (20.6, s.edge(17.5)[0] + 1.9, z), .1, n=5)
    E = 2.4
    b.tube('steel', (-11, E + 1.4, -1.8), (-11, E + 1.4, 1.8), 1.1, n=12)
    for z in (-1.9, 1.9): b.tube('crane', (-11, E + 1.4, z - .1), (-11, E + 1.4, z + .1), 1.6, n=12)
    for z in (-1, 1):
        b.tube('crane', (-26, E, z * 2.6), (-28.4, E + 5, z * 3), .22, n=6)
        for i in range(3): b.tube('band', (-16 - i * 2.6, E + .6, z * 2.8), (-18 - i * 2.6, E + .6, z * 2.8), .46, .2, n=8)
    b.tube('crane', (-28.4, E + 5, -3.2), (-28.4, E + 5, 3.2), .2, n=6)
    boats(b, (1.5,), D - .4, 4.2)
    s.ports(range(-2, 22, 4), 1.6, .2)
    s.rails('pale', -27, -8, 6, .15)
    s.rails('pale', 13, 27, 5, .15)
    for n, at in (('smoke_0', (0, D + 6.3, 0)), ('fire_0', (2, D + 2, 0)), ('fire_1', (-14, E + 1, 0))): s.point(n, at)
    s.build()
    return s


SHIPS = {f.__name__: f for f in (destroyer, frigate, flagship, hunter, barge, salvage, sweeper)}
