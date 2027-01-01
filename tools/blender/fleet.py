"""Every ship that isn't yours. The Western ones are taller, cleaner and boxier than the cruiser; the two red working ships
look nothing like a warship, so a careful player can tell them apart."""
import math
from fleet_shapes import Ship, curve, sail, signs

BLUE = {
    'side': '#8a959b', 'low': '#6e2a24', 'boot': '#1f2427', 'floor': '#4d555a', 'roof': '#5b646a', 'house': '#98a3a8', 'pale': '#a5afb3', 'dark': '#262c30',
    'glass': '#16232a', 'steel': '#6d787d', 'white': '#cdd0ca', 'sooty': '#2b2f32', 'lid': '#7c878c', 'panel': '#b3b7ae', 'buff': '#b98a4a', 'band': '#8f3a2a', 'mark': '#d6d8d0',
}
clip = lambda bow, y, k=.9: bow + (y * k if y > 0 else y * .5)  # a raked stem


def hull_blue(s, long, wide, high, low=0, step=.2, sheer=3.4, **more):
    """The common Western hull: a raked bow that sweeps up by sheer, a flat stern, and one unbroken deck (low drops the after end)."""
    h, w = long / 2, wide / 2
    s.hull(
        bow=lambda y: clip(h - high * 1.05, y, .85), stern=lambda y: -h + max(0, -y) * 1.6 - y * .08,
        keel=curve([(0, -1.6), (.12, -4.2), (.3, -5.6), (.85, -5.8), (.97, -5.2), (1, -4.4)]),
        deck=lambda k: high - low if k < step else high + sheer * max(0, (k - .5) / .5) ** 1.8,
        beam=curve([(0, w * .84), (.15, w * .95), (.35, w), (.62, w), (.78, w * .84), (.9, w * .5), (.97, w * .2), (1, .3)]),
        water=curve([(0, w * .74), (.2, w * .93), (.5, w * .96), (.7, w * .76), (.85, w * .4), (.95, w * .14), (1, .1)]), n=44, **more)


def gun(s, name, x, y, r=1.9, barrel=6.2):
    """One slim barrel in a neat faceted house."""
    s.body.tube('steel', (x, y - .2, 0), (x, y + .3, 0), r * 1.15, n=18)
    h = s.part(name, (x, y + .3, 0))
    foot = [(-r * 1.3, -r * .7), (-r, -r), (r * .5, -r), (r * 1.2, -r * .4), (r * 1.2, r * .4), (r * .5, r), (-r, r), (-r * 1.3, r * .7)]
    h.prism('pale', foot, 0, r * .5)
    h.prism('pale', foot, r * .5, r * 1.35, top=.74, mid=(-r * .2, 0))
    h.box('dark', r * .86, r * .48, 0, r * .5, r * .5, r * .42)
    h.tube('steel', (r * .7, r * .75, 0), (barrel * .45, r * .9, 0), .27, .23, n=8)
    h.tube('steel', (barrel * .44, r * .9, 0), (barrel, r * 1.05, 0), .16, .13, n=8)
    h.tube('dark', (barrel, r * 1.05, 0), (barrel + .35, r * 1.06, 0), .19, n=8)
    h.box('steel', -r * .35, r * 1.33, -r * .25, r * .5, .12, r * .45)
    h.box('steel', -r * 1.27, r * .2, 0, .1, r * .8, r * .55)
    for z in (-1, 1): h.box('steel', -r * .3, r * .3, z * r * 1.0, r * .7, r * .3, .1)


def dome_gun(b, x, y, z, face=0):
    """The last-ditch gatling: a white dome on a squat stand."""
    c, s = math.cos(face), math.sin(face)
    b.tube('steel', (x, y, z), (x, y + .35, z), 1.25, n=12)
    b.box('steel', x, y + .3, z, 1.5, 1.1, 1.5, top=(.85, .85))
    for d in (-1, 1): b.box('pale', x - s * d * .72, y + .7, z + c * d * .72, .9, 1.3, .22, turn=-math.degrees(face))
    b.tube('white', (x, y + 1.35, z), (x, y + 3, z), .66, n=12)
    b.ball('white', x, y + 3, z, .66, n=12)
    b.tube('steel', (x - c * .3, y + 1.5, z - s * .3), (x + c * .9, y + 1.6, z + s * .9), .3, n=8)
    b.tube('dark', (x + c * .5, y + 1.6, z + s * .5), (x + c * 2.3, y + 1.8, z + s * 2.3), .16, n=7)
    b.box('steel', x - c * 1.2, y + .3, z - s * 1.2, .7, .9, .9)


def cells(b, x, y, rows, cols, size=.95):
    """A flush block of small square launch lids, with the exhaust slots running between them."""
    b.box('steel', x, y, 0, rows * size + 1.2, .35, cols * size + 1.2, top=(.96, .96))
    for i in range(rows):
        for j in range(cols):
            u, v = x + (i - (rows - 1) / 2) * size, (j - (cols - 1) / 2) * size
            if j % 4 == 1 and i % 4 in (1, 2): b.box('dark', u, y + .34, v, size * .9, .06, size * .5, cut='b')
            else: b.box('lid', u, y + .34, v, size * .86, .14, size * .86, top=(.9, .9), cut='b')
    for d in (-1, 1): b.box('mark', x, y + .36, d * (cols * size / 2 + .4), rows * size + .6, .02, .1)


def canisters(b, x, y, z, side, n=2):
    """Slim missile canisters pointing out over the side, two crossed banks of them."""
    for i in range(n):
        for j in range(2):
            for k in (0, 1):
                a = (x + i * 2.3 + k * .8, y + .5 + j * .85, z - side * 1.6)
                e = (a[0], a[1] + 1.7, z + side * 2.6)
                b.tube('pale', a, e, .34, n=8)
                for q in (.05, .5, .95):
                    p = [a[m] + (e[m] - a[m]) * q for m in range(3)]
                    b.tube('steel', (p[0], p[1] - .03, p[2] - side * .06), (p[0], p[1] + .03, p[2] + side * .06), .4, n=8)
        for q in (-1.1, 1.3): b.box('steel', x + i * 2.3 + .4, y, z + side * q, 1.5, .55 + (q > 0) * .95, .22)


def deck_circle(b, x, y, r):
    b.tube('mark', (x, y, 0), (x, y + .05, 0), r, n=28)
    b.tube('floor', (x, y + .02, 0), (x, y + .08, 0), r * .95, n=28)
    b.tube('mark', (x, y + .02, 0), (x, y + .1, 0), r * .3, n=18)
    b.tube('floor', (x, y + .02, 0), (x, y + .12, 0), r * .24, n=18)
    b.box('mark', x, y + .06, 0, r * 2.6, .04, .22)
    for z in (-1, 1): b.box('mark', x, y + .06, z * r * .5, .22, .04, r * .7)


def nets(s, x0, x1, step=3):
    """Safety nets folded out level round a flight deck."""
    n = max(1, round((x1 - x0) / step))
    for i in range(n):
        x = x0 + (x1 - x0) * (i + .5) / n
        y, w = s.edge(x)
        for d in (-1, 1):
            s.body.box('steel', x, y - .15, d * (w + .62), (x1 - x0) / n - .15, .07, 1.1, roll=d * 8)
            s.body.box('dark', x, y - .1, d * (w + .62), (x1 - x0) / n - .5, .06, .8, roll=d * 8)


def rafts(b, xs, y, z):
    for x in xs:
        for s in (-1, 1): b.raft(x, y, s * z)


def flat_radar(s, name, x, y, wide=7.4, high=3.6, tip=-8):
    """A big slab aerial on its turning gear, ribbed behind."""
    p = s.part(name, (x, y, 0))
    p.tube('steel', (0, 0, 0), (0, .5, 0), .75, n=10)
    p.box('white', .6, .5, 0, .22, high, wide, tip=tip)
    for i in range(6): p.box('steel', .76 - i * .05 * high / 4, .7 + i * high / 6.4, 0, .1, .08, wide * .97)
    for i in range(5): p.box('steel', .42, .5, (i - 2) * wide / 4.4, .3, high * .98, .12, tip=tip)
    p.box('steel', -.1, .4, 0, 1, high * .55, 1.1, top=(.6, .8))
    p.tube('steel', (.1, high * .5, 0), (2, .7, 0), .09, n=4)
    p.box('steel', 2.1, .55, 0, .35, .35, wide * .4)


def bar_radar(s, name, x, y, wide=3.6):
    p = s.part(name, (x, y, 0))
    p.tube('steel', (0, 0, 0), (0, .3, 0), .32, n=8)
    p.box('white', 0, .25, 0, .42, .42, wide, top=(.7, 1))
    p.box('steel', -.24, .3, 0, .1, .3, wide * .9)


def dish(b, x, y, z, r=1, face=0, up=.25, stand=1.2):
    """A guidance dish on its stand, looking out along face (radians, 0 ahead)."""
    c, s = math.cos(face), math.sin(face)
    b.tube('steel', (x, y, z), (x, y + stand, z), r * .5, r * .42, n=10)
    for d in (-1, 1): b.box('steel', x - s * d * r * .72, y + stand * .8, z + c * d * r * .72, r * .5, r * 1.2, r * .16, turn=-math.degrees(face))
    m = (x, y + stand + r * .7, z)
    v = (c, up, s)
    q = lambda k: tuple(m[i] + v[i] * k * r for i in range(3))
    b.tube('steel', q(-.7), q(0), r * .45, r * .55, n=10)
    b.tube('white', q(-.05), q(.4), r * .5, r, n=16)
    b.tube('panel', q(.38), q(.41), r * .97, n=16)
    b.tube('steel', q(.4), q(.95), r * .1, n=5)


def face(b, x, y, z, way):
    """One flat eight-sided radar face in its raised frame. way: 0 ahead, 1 starboard, 2 astern, 3 port."""
    a = way * math.pi / 2
    c, k = math.cos(a), math.sin(a)
    for r, out, paint, thick in ((2.55, .1, 'steel', .2), (2.25, .2, 'panel', .2)):
        pts = []
        for i in range(8):
            q = (i + .5) * math.pi / 4
            u, v = math.cos(q) * r, math.sin(q) * r
            lean = out - v * .06
            pts.append((x + c * lean - k * u, y + v, z + k * lean + c * u))
        b.plate(paint, pts, thick)


def funnel(b, x, y, z, long, high, wide, top=(.86, .82), pipes=2):
    """A square funnel with louvred sides, a black cap and the pipes showing."""
    b.box('house', x, y, z, long, high, wide, top=top)
    b.box('pale', x, y + high * .78, z, long * .93, .16, wide * .93)
    b.box('sooty', x, y + high - .1, z, long * top[0] * .94, 1.1, wide * top[1] * .9, top=(.94, .9))
    for i in range(pipes):
        px = x + (i - (pipes - 1) / 2) * long * top[0] * .8 / pipes
        b.tube('sooty', (px, y + high + .8, z), (px - .3, y + high + 1.7, z), wide * .2, n=10)
        b.tube('dark', (px - .3, y + high + 1.66, z), (px - .32, y + high + 1.72, z), wide * .17, n=10)
    for d in (-1, 1):
        w = wide / 2 * (1 + (top[1] - 1) * .45)
        b.louvre(x + long * .14, y + high * .34, z + d * w, 0, d, long * .42, high * .2)
        b.louvre(x - long * .24, y + high * .34, z + d * w, 0, d, long * .24, high * .2)
        b.ladder(x + long * .42, y, z + d * wide / 2 * .97, 0, d, high * .9)
    b.rail('pale', [(x - long * .44, y + high, z - wide * .4), (x + long * .44, y + high, z - wide * .4), (x + long * .44, y + high, z + wide * .4), (x - long * .44, y + high, z + wide * .4), (x - long * .44, y + high, z - wide * .4)], gap=2)


def finish(s, *, x0, x1, gaps, capstan, ports, number, flat=0, drops=(1.3,), number_high=2.6, number_at=None, staffs=True):
    """Rails, scuttles, anchors, mooring gear and the number on the bow. gaps: where the deck rail stops and starts again."""
    b = s.body
    s.trim(drops=drops)
    s.rails('pale', x0 + flat, gaps[0], step=4.5)
    s.rails('pale', gaps[1], x1, step=4.5)
    s.ports(ports)
    s.spurs([x0 + 6 + i * 11 for i in range(int((x1 - x0) / 11))])
    s.anchor(x1 - 6, 2.3, .8)
    s.foredeck(capstan, x1 - 6 - capstan)
    for x in (x0 + 3, x0 + 16):
        y, w = s.edge(x)
        for z in (-1, 1): b.bitts(x, y, z * (w - .7))
    b.reel(x0 + 2.6, s.edge(x0 + 2.6)[0], 0)
    y = s.edge(x1)[0]
    if staffs:  # a ship you serve on has none: they would stand in the gun sights
        b.tube('steel', (x1, y, 0), (x1 + .4, y + 3.4, 0), .06, n=3)
        b.tube('steel', (x0, s.edge(x0)[0], 0), (x0 - 1.8, s.edge(x0)[0] + 5.4, 0), .09, .05, n=4)
        s.point('flag_e', (x0 - 1.62, s.edge(x0)[0] + 4.4, 0))
    s.point('lamp_s', (x0 + .2, s.edge(x0)[0] + 2.2, 0))
    if number: s.number(number, number_at or x1 - 22, s.edge(x1 - 22)[0] - 2.4 - number_high, number_high, 'mark')


def marks(s, **at):
    signs(s, **at)


def mast(b, x, y, high, foot, head, thick=.17, bays=6, tops=(.55, .8), plate=2.6):
    """A lattice mast with a ladder and a platform or two part way up."""
    b.mast('steel', x, y, 0, high, foot, head, thick=thick, bays=bays)
    for k in tops: b.grating('steel', x, y + high * k, 0, foot + (head - foot) * k + 1.5, foot + (head - foot) * k + plate)
    b.grating('steel', x, y + high, 0, head + 1.2, head + 1.5)
    b.ladder(x - foot * .3, y, 0, -1, 0, high - .6)


def destroyer():
    """Long and tall-sided: two square blocks, each with its own funnel and lattice mast, and a gun at each end."""
    s = Ship('destroyer', BLUE)
    hull_blue(s, 168, 17, 8.2, low=2.6)
    b, D = s.body, 8.2
    # fore block and bridge
    b.block(28, D - .3, 0, 27, 3.4, 13.4, skip='', rail='', busy=1.1)
    b.block(28, D + 3.1, 0, 26.4, 3, 13, doors=.5)
    b.block(30, D + 6, 0, 19, 3, 12, doors=.7, clutter=.6)
    b.prism('house', [(39.4, -6.4), (41.2, -4.8), (41.2, 4.8), (39.4, 6.4), (31, 6.4), (31, -6.4)], D + 9, D + 11.9)
    b.bridge(41.2, D + 9, 9.4, 2.9, n=9)
    for z in (-1, 1):
        for i in range(4): b.box('glass', 38.4 - i * 1.7, D + 10.3, z * 6.41, 1.35, .95, .1)
        b.box('pale', 35.6, D + 11.35, z * 6.55, 8.4, .12, .5)
        # open wings with their own windbreak and a searchlight
        b.box('roof', 37.6, D + 8.9, z * 7.6, 4.4, .14, 2.6)
        for q in ((37.6, z * 8.85, 4.4, .1), (39.75, z * 7.6, .1, 2.6)): b.box('house', q[0], D + 9, q[1], q[2], 1.15, q[3])
        for d in (-1.6, 1.6): b.tube('steel', (37.6 + d, D + 8.9, z * 8.6), (37.6 + d, D + 7, z * 6), .09, n=4)
        b.searchlight(37, D + 9.05, z * 8.1)
    b.block(35, D + 11.9, 0, 9, 2.4, 7, top=(.9, .85), doors=0, ports=0, busy=.6, clutter=.4, open=((36, 2),))
    b.tube('steel', (36, D + 14.2, 0), (36, D + 15.6, 0), .9, .7, n=10)
    b.ball('white', 36, D + 16.8, 0, 1.55, n=16)
    mast(b, 26, D + 9, 19, 4.4, 1.5)
    for h, w in ((20, 5.4), (24, 3.8)): b.yard(26, D + h, 0, w)
    b.whip(26, D + 28, 0, 9)
    bar_radar(s, 'radar_1', 27, D + 28.2)
    for z in (-1, 1):
        b.drum(27.6, D + 19.6, z * 1.9)
        b.box('steel', 26, D + 15.6, z * 2.6, 1.3, 1.5, .8)
        b.wire((26, D + 20, z * 5), (36, D + 14.3, z * 3))
        b.wire((26, D + 23.9, z * 3.4), (2, D + 24.2, z * 1.4), .5, steps=5)
    # fore funnel, set to port
    funnel(b, 15.5, D + 5.8, -2, 9, 8.4, 6.4)
    # low waist with boats and slim canisters
    b.block(6, D - .3, 0, 20, 3.2, 11.4, skip='fa', clutter=0, rail='')
    canisters(b, 3, D + 2.9, -1.4, -1)
    canisters(b, 8.6, D + 2.9, 1.4, 1)
    for z in (-1, 1): b.boat(9.4, D + 2.6, z * 7.4, z, 7.6, paint='pale')
    b.tube('steel', (1.2, D + 3, 3.9), (1.2, D + 7.4, 3.9), .4, .3, n=8)
    b.tube('steel', (1.2, D + 7.2, 3.9), (9.6, D + 9.6, 3.9), .22, .13, n=6)
    b.wire((1.2, D + 8.2, 3.9), (9.4, D + 9.6, 3.9))
    # aft block
    b.block(-19, D - .3, 0, 31, 3.4, 13.4, rail='', busy=1.1, skip='a')
    b.block(-19, D + 3.1, 0, 30.4, 3, 13, skip='a', doors=.5)
    b.block(-15, D + 6, 0, 19, 2.6, 11, clutter=.7)
    funnel(b, -13.5, D + 8.5, 2, 9, 6.4, 6.4)
    mast(b, -4.5, D + 8.6, 17.4, 4.2, 1.8)
    flat_radar(s, 'radar_0', -4.5, D + 26.2, 8, 4)
    b.yard(-4.5, D + 19.4, 0, 4.4)
    dish(b, 33, D + 14.4, 0, .8)
    dish(b, -24, D + 9, 0, 1.15, math.pi)
    b.block(-26.5, D + 6, 0, 5, 3, 5, doors=0, ports=0, rail='')
    dish(b, -27, D + 9, 0, 1, math.pi, stand=.6)
    # hangar door, flight deck, stern launcher
    b.box('steel', -34.6, D - .1, 0, .2, 5.4, 7.6)
    for i in range(8): b.box('pale' if i % 2 else 'lid', -34.74, D + .1 + i * .62, 0, .1, .6, 7)
    b.tube('dark', (-34.8, D + 5.7, -4), (-34.8, D + 5.7, 4), .1, n=4)
    deck_circle(b, -47, D + .02 if s.edge(-47)[0] > 7 else s.edge(-47)[0] + .02, 5.4)
    nets(s, -56, -38)
    y1 = s.edge(-62)[0]
    b.tube('steel', (-62, y1 - .1, 0), (-62, y1 + .3, 0), 2.6, n=16)
    b.box('steel', -62, y1 + .2, 0, 2.6, 1.2, 2.8, top=(.8, .9))
    b.box('pale', -62, y1 + 1.4, 0, 4.6, 2.2, 4.8, tip=8)
    for i in range(4):
        for j in range(2): b.box('lid', -59.62, y1 + 1.95 + j * 1, (i - 1.5) * 1.12, .12, .84, .96, tip=8)
    gun(s, 'gun_1', -72, s.edge(-72)[0])
    gun(s, 'gun_0', 62, s.edge(62)[0])
    cells(b, 51, s.edge(51)[0] - .1, 8, 8)
    for z in (-1, 1): b.plate('house', [(58.4, s.edge(58)[0], 0), (56.6, s.edge(57)[0], z * 5), (56.9, s.edge(57)[0] + 1, z * 5), (58.7, s.edge(58)[0] + 1.2, 0)], .12)
    dome_gun(b, 24, D + 9, -4.6)
    dome_gun(b, -22, D + 8.7, 4, math.pi)
    rafts(b, (19.5, 17.6, 15.7, -27.4, -29.4), D + 6.2, 5.9)
    b.dinghy(-31.6, D + 6.2, -3, 5.6)
    finish(s, x0=-82, x1=76, gaps=(-37, 43), capstan=67.5, ports=range(-60, 58, 7), number='H31')
    marks(s, sides=(37.6, D + 10.4, 9), masthead=(26.6, D + 26.4), top=(26, D + 28.6), pennant=(26, D + 27.6, -1.2), deck=((41.6, D + 8.4), (-34.9, D + 5.2), (6, D + 5.4), (15, D + 5.6)))
    for n, at in (('smoke_0', (15.5, D + 15.9, -2)), ('smoke_1', (-13.5, D + 16.5, 2)), ('fire_0', (12, D + 5, 0)), ('fire_1', (-26, D + 5, 0))): s.point(n, at)
    s.build()
    return s


def frigate():
    """Smaller and plainer: one long box from bridge to hangar, a single-arm launcher on the bow, an egg dome on the roof."""
    s = Ship('frigate', BLUE)
    hull_blue(s, 134, 14, 7.2)
    b, D = s.body, 7.2
    b.block(-5, D - .3, 0, 62, 2.9, 12.6, rail='', busy=1.1, skip='a')
    b.block(-5, D + 2.6, 0, 61.4, 2.7, 12.2, busy=.8, doors=.5, clutter=.35, skip='a', open=((-18, 6), (-30, 7), (12, 10), (20, 9), (-2, 3), (-9.5, 4)))
    b.block(18, D + 5.2, 0, 15, 2.8, 11.4, clutter=.3)
    b.box('house', 20.5, D + 7.9, 0, 8, 2.9, 11.2)
    b.bridge(24.5, D + 7.9, 10.6, 2.9, n=10)
    for z in (-1, 1):
        for i in range(4): b.box('glass', 23.3 - i * 1.55, D + 9.2, z * 5.62, 1.2, .95, .1)
        b.box('pale', 21, D + 10.3, z * 5.8, 7.6, .12, .5)
        b.box('roof', 22.4, D + 7.8, z * 6.7, 3.6, .14, 2.2)
        b.box('house', 22.4, D + 7.9, z * 7.75, 3.6, 1.1, .1)
        b.box('house', 24.15, D + 7.9, z * 6.7, .1, 1.1, 2.1)
        b.searchlight(21.8, D + 7.95, z * 7.1)
    b.rail('pale', [(16.7, D + 10.9, -5.5), (24.3, D + 10.9, -5.5), (24.3, D + 10.9, 5.5), (16.7, D + 10.9, 5.5), (16.7, D + 10.9, -5.5)], gap=2)
    b.tube('steel', (20.5, D + 10.7, 0), (20.5, D + 12.4, 0), 1.2, 1, n=12)
    b.ball('white', 20.5, D + 14.2, 0, 1.85, squash=1.25, n=16)
    mast(b, 12.5, D + 5.2, 17, 3.8, 1.4)
    flat_radar(s, 'radar_0', 12.5, D + 22.3, 7, 2.6)
    b.yard(12.5, D + 17.5, 0, 4.6)
    for z in (-1, 1):
        b.drum(13.6, D + 14.8, z * 1.7)
        b.box('steel', 12.5, D + 11, z * 2.3, 1.2, 1.4, .8)
        b.wire((12.5, D + 17.4, z * 4.2), (19, D + 10.9, z * 5))
        b.wire((12.3, D + 21.6, z * .8), (-2, D + 19.6, z * .6), .4, steps=4)
        b.wire((-2, D + 19.6, z * .6), (-34, D + 6.6, z * 3), .4, steps=4)
    mast(b, -2, D + 5.2, 15, 3, 1.1, thick=.14, tops=(.6,), plate=1.8)
    bar_radar(s, 'radar_1', -2, D + 20.3)
    b.whip(-2.6, D + 20, .5, 7.5)
    dish(b, 4.5, D + 5.3, 0, 1.1, 0)
    b.block(-9.5, D + 5.2, 0, 4, 1.2, 5, doors=0, ports=0, rail='', clutter=0)
    gun(s, 'gun_0', -9.5, D + 6.4, 1.6, 4.8)
    funnel(b, -18, D + 5.2, 0, 8.5, 4.6, 7)
    b.block(-30, D + 5.2, 0, 11, 1.4, 11.2, doors=0, ports=0, busy=.5, clutter=.4, open=((-31, 2.5),))
    dome_gun(b, -31, D + 6.7, 0, math.pi)
    for z in (-3.1, 3.1):
        b.box('steel', -36.05, D - .1, z, .16, 5.2, 5)
        for i in range(8): b.box('pale' if i % 2 else 'lid', -36.16, D + i * .6, z, .1, .58, 4.5)
    deck_circle(b, -48, s.edge(-48)[0] + .02, 5.2)
    nets(s, -58, -38)
    # single-arm launcher
    y = s.edge(41)[0]
    b.tube('steel', (41, y - .1, 0), (41, y + .4, 0), 2.7, n=20)
    b.tube('lid', (41, y + .3, 0), (41, y + .7, 0), 2.2, n=20)
    b.tube('pale', (41, y + .6, 0), (41, y + 3, 0), .9, .7, n=10)
    b.box('pale', 41, y + 2.2, 0, 1.6, 1.4, 1.5, top=(.8, .8))
    b.box('pale', 41.6, y + 2.7, .9, 6, .6, .5, tip=12)
    b.box('steel', 41.6, y + 2.4, .9, 4, .4, .3, tip=12)
    b.tube('white', (39.4, y + 3.3, .9), (44, y + 4.3, .9), .2, n=8)
    b.tube('white', (44, y + 4.3, .9), (44.7, y + 4.45, .9), .2, .04, n=8)
    for z in (-1, 1): b.plate('house', [(47.6, s.edge(47)[0], 0), (45.4, s.edge(45)[0], z * 4.4), (45.7, s.edge(45)[0] + 1, z * 4.4), (47.9, s.edge(47)[0] + 1.2, 0)], .12)
    b.locker(35, s.edge(35)[0], 3, 2.4, 1, 1.2)
    b.vent(34, s.edge(34)[0], -2.6, 1.1, .4)
    b.boat(1, D + 6.4, 6.6, 1, 7, paint='pale')
    b.dinghy(3, D + 5.4, -4.4, 5.8)
    rafts(b, (9.4, 7.4, -5.4, -7.4, -24), D + 5.4, 5.5)
    for z in (-1, 1):  # torpedo tubes
        for q in (0, .72): b.tube('steel', (-15, D + 5.6 + (q > 0) * .62, z * (5.1 - q * .5)), (-11.6, D + 5.6 + (q > 0) * .62, z * (5.6 - q * .5)), .3, n=9)
    finish(s, x0=-65, x1=60, gaps=(-37, 27), capstan=51.5, ports=range(-48, 46, 7), number='H58', number_high=2.3)
    marks(s, sides=(22.4, D + 9.2, 7.9), masthead=(13.2, D + 20.8), top=(-2, D + 21.2), pennant=(12.5, D + 21.6, -1.4), deck=((25, D + 7.4), (-36.4, D + 5.2), (3, D + 8.2)))
    for n, at in (('smoke_0', (-18, D + 11.3, 0)), ('fire_0', (2, D + 4, 0)), ('fire_1', (-22, D + 4, 0))): s.point(n, at)
    s.build()
    return s


def flagship(fit=None):
    """The big one: tall slab-sided blocks fore and aft with flat eight-sided radar faces, and two heavy masts.
    fit: thornhaven.py builds the same ship to serve on, and puts in the parts that open, turn and shoot itself."""
    s = Ship('thornhaven', {**BLUE, **fit.COLOURS}) if fit else Ship('flagship', BLUE)
    hull_blue(s, 174, 17.6, 8.6, low=2.4)
    b, D = s.body, 8.6
    b.block(27, D - .3, 0, 25, 3.2, 14.4, rail='', busy=1.1)
    b.block(27, D + 2.9, 0, 24.4, 3, 14.2, doors=.5, clutter=0)
    b.box('house', 28, D + 5.8, 0, 21, 9.6, 13.8, top=(.93, .9))
    for h in (3.2, 6.4): b.box('steel', 28, D + 5.8 + h, 0, 21 * (1 - .07 * h / 9.6) + .24, .12, 13.8 * (1 - .1 * h / 9.6) + .24)  # floor lines
    for z in (-1, 1):
        for i, h in ((0, 1), (1, 1), (2, 1), (5, 4.4), (0, 7.4), (2, 7.4), (4, 7.4)): b.scuttle(20.5 + i * 2.9, D + 6.2 + h, z * 6.9 * (1 - .1 * (h + .4) / 9.6), 0, z)
        b.door(20, D + 5.9, z * 6.88, 0, z)
        b.ladder(36.4, D + 5.9, z * 6.55, 0, z, 9.4)
        b.louvre(22.4, D + 9.8, z * 6.62, 0, z, 1.8, 1.4)
        b.box('steel', 33.6, D + 6.6, z * 6.86, 1.6, 1.4, .4)
        b.box('steel', 19, D + 11.6, z * 6.4, 1.2, .8, .5)
    b.prism('house', [(38, -6.2), (39.6, -4.6), (39.6, 4.6), (38, 6.2), (30, 6.2), (30, -6.2)], D + 15.2, D + 18)
    b.bridge(39.6, D + 15.2, 9, 2.8, n=9)
    for z in (-1, 1):
        for i in range(4): b.box('glass', 37 - i * 1.6, D + 16.5, z * 6.21, 1.25, .95, .1)
        b.box('pale', 34.4, D + 17.6, z * 6.4, 7.8, .12, .5)
        b.box('roof', 36.2, D + 15.1, z * 7.4, 4.4, .14, 2.6)
        b.box('house', 36.2, D + 15.2, z * 8.65, 4.4, 1.15, .1)
        b.box('house', 38.35, D + 15.2, z * 7.4, .1, 1.15, 2.5)
        for d in (-1.6, 1.6): b.tube('steel', (36.2 + d, D + 15.1, z * 8.4), (36.2 + d, D + 12.8, z * 6.2), .09, n=4)
        b.searchlight(35.6, D + 15.25, z * 7.9)
    b.block(29, D + 15.3, 0, 12, 3.6, 9, top=(.88, .85), doors=.6, clutter=.3, open=((33, 2), (26, 3)))
    dish(b, 33, D + 18.9, 0, 1.15)
    for z in (-2.6, 2.6): dish(b, 26, D + 18.9, z, 1, math.copysign(.9, z))
    face(b, 37.95, D + 10.6, 0, 0)
    face(b, 28, D + 10.6, 6.62, 1)
    mast(b, 18, D + 15, 15, 5, 1.8, thick=.2, bays=5)
    bar_radar(s, 'radar_1', 18, D + 30.2, 4.4)
    for h, w in ((21, 6.4), (25.4, 4.6)): b.yard(18, D + h, 0, w, 3)
    b.whip(17, D + 30, 0, 9.4)
    for z in (-1, 1):
        b.drum(19.6, D + 23.4, z * 2, .5, .9)
        b.box('steel', 18, D + 18.4, z * 3, 1.6, 1.7, .9)
        b.wire((18, D + 21, z * 6), (28, D + 18.9, z * 3.6))
        b.wire((18, D + 25.4, z * 4.2), (-20, D + 25.4, z * 1.6), .8, steps=6)
    # funnels
    for x, z in ((8.5, -1.6), (-12, 1.6)): funnel(b, x, D + 3, z, 10.5, 12, 7.4, top=(.84, .8), pipes=3)
    b.block(-2, D - .3, 0, 34, 4, 12.6, skip='fa', clutter=.5, open=((8.5, 6), (-12, 6)))
    for z in (-1, 1): b.boat(-1.5, D + 2.6, z * 8, z, 8, paint='pale')
    # aft block
    b.block(-28, D - .3, 0, 25, 3.2, 15.6, rail='', busy=1.1, skip='a')
    b.block(-28, D + 2.9, 0, 24.4, 3, 15.2, doors=.5, clutter=.2, skip='a')
    b.box('house', -29, D + 5.8, 0, 18, 7.6, 14.4, top=(.92, .9))
    b.box('steel', -29, D + 9.4, 0, 18 * .965, .12, 14.4 * .955 + .24)
    for z in (-1, 1):
        for i, h in ((0, 1), (1, 1), (4, 1), (0, 4.9), (1, 4.9), (4, 4.9)): b.scuttle(-36 + i * 3.4, D + 6.2 + h, z * 7.2 * (1 - .1 * (h + .4) / 7.6), 0, z)
        b.door(-22.6, D + 5.9, z * 7.18, 0, z)
        b.louvre(-24.6, D + 6.6, z * 7.1, 0, z, 1.8, 1.4)
        b.ladder(-36.6, D + 5.9, z * 6.85, 0, z, 7.4)
    b.rail('pale', [(-37, D + 13.4, -6.3), (-21, D + 13.4, -6.3), (-21, D + 13.4, 6.3), (-37, D + 13.4, 6.3), (-37, D + 13.4, -6.3)], gap=2.4)
    for x, z in ((-34, 4), (-27, -4.4), (-25, 3), (-35, -3)): b.vent(x, D + 13.3, z, .9)
    face(b, -37.55, D + 9.6, 0, 2)
    face(b, -29, D + 9.6, -6.95, 3)
    mast(b, -20, D + 13.4, 14, 3.8, 1.8, thick=.19, bays=5)
    flat_radar(s, 'radar_0', -20, D + 27.6, 8, 3.6)
    b.yard(-20, D + 22.4, 0, 4.6)
    if not fit: dish(b, -32, D + 13.3, 0, 1.15, math.pi)
    b.box('steel', -40.6, D - .1, 0, .2, 5.4, 7.6)
    for i in range(8): b.box('pale' if i % 2 else 'lid', -40.74, D + .1 + i * .62, 0, .1, .6, 7)
    deck_circle(b, -52, s.edge(-52)[0] + .02, 5.4)
    nets(s, -58.5, -43)
    if fit: fit.arm(s, D)
    else:
        cells(b, 52, s.edge(52)[0] - .1, 8, 8)
        cells(b, -64, s.edge(-64)[0] - .1, 8, 8)
        gun(s, 'gun_0', 64, s.edge(64)[0])
        gun(s, 'gun_1', -75, s.edge(-75)[0])
        for z in (-1, 1): b.plate('house', [(59.6, s.edge(59)[0], 0), (57.6, s.edge(57)[0], z * 5), (57.9, s.edge(57)[0] + 1, z * 5), (59.9, s.edge(59)[0] + 1.2, 0)], .12)
        canisters(b, -84, s.edge(-83)[0], 0, 1, 1)
    for z in (-1, 1): dome_gun(b, -5, D + 3.8, z * 4.4, math.pi / 2 * z)
    rafts(b, (-17, -19, -39), D + 6, 7)
    rafts(b, (17, 41 - 3.4), D + 6, 7)
    finish(s, x0=-85, x1=78, gaps=(-42, 41), capstan=71.6 if fit else 69.6, ports=range(-60, 60, 7), number='H04', number_high=2.9, staffs=not fit)
    marks(s, sides=(36.2, D + 16.6, 8.8), masthead=(18.9, D + 28.8), top=(17, D + 31.4), pennant=(18, D + 29.6, -1.6), deck=((40, D + 14.6), (-41, D + 5.4), (-2, D + 6), (28, D + 6.4)))
    for n, at in (('smoke_0', (8.5, D + 17, -1.6)), ('smoke_1', (-12, D + 17, 1.6)), ('fire_0', (14, D + 5, 0)), ('fire_1', (-36, D + 5, 0))): s.point(n, at)
    s.build()
    return s


def hunter():
    """A small fast missile boat: a low wedge of a hull with everything stacked amidships."""
    s = Ship('hunter', BLUE)
    s.hull(bow=lambda y: clip(23, y, 1.2), stern=lambda y: -28 - y * .1 + max(0, -y) * .5,
           keel=curve([(0, -1.4), (.3, -2.2), (.8, -2.3), (1, -1.6)]), deck=lambda k: 3 + 1.5 * max(0, (k - .4) / .6) ** 1.6,
           beam=curve([(0, 3.7), (.4, 4), (.65, 3.6), (.85, 2), (1, .2)]), water=curve([(0, 3.2), (.4, 3.5), (.65, 2.6), (.85, 1.1), (1, .1)]), n=34)
    b, D = s.body, 3
    b.block(1, D - .2, 0, 17, 2.6, 5.8, top=(.96, .93), clutter=.4, busy=1.2, open=((4, 5), (0, 2)))
    b.box('house', 4, D + 2.3, 0, 8, 2.5, 5, top=(.8, .88), shift=-.4)
    b.bridge(7.55, D + 2.2, 4.4, 2.5, n=6, glass=.8, lean=-.35)
    for z in (-1, 1):
        for i in range(4): b.box('glass', 6 - i * 1.25, D + 3.5, z * 2.33, 1, .75, .1, roll=z * -7)
        b.door(1.4, D + 2.3, z * 2.42, 0, z)
        b.box('steel', 3, D + 3, z * 2.42, .8, .6, .3)
    b.rail('pale', [(.4, D + 4.8, -2), (6.6, D + 4.8, -2), (6.6, D + 4.8, 2), (.4, D + 4.8, 2)], .9, 1.5)
    b.mast('steel', 0, D + 2.4, 0, 9.5, 2.3, .9, thick=.1, bays=5)
    for h in (4.6, 7.6): b.grating('steel', 0, D + h, 0, 2.2, 2.6, high=.8)
    bar_radar(s, 'radar_0', 0, D + 12, 3.2)
    b.yard(0, D + 9, 0, 2.3, r=.07)
    for z in (-1, 1): b.drum(.7, D + 7.7, z * .9, .28, .5), b.wire((0, D + 9, z * 2.1), (5.4, D + 4.8, z * 1.6), r=.018)
    b.tube('steel', (3, D + 4.7, 0), (3, D + 5.2, 0), .7, .55, n=10)
    b.ball('white', 3, D + 5.9, 0, 1, n=14)
    b.whip(-1, D + 11, 0, 5.4)
    b.whip(-6.4, D + 2.4, 2.2, 6, (-1.2, .6))
    gun(s, 'gun_0', 15, s.edge(15)[0], 1.25, 4.2)
    gun(s, 'gun_1', -21, D, 1, 3)
    for x, z in ((-9, 1), (-13, -1)):
        for k in (-1.3, 1.3):
            b.box('pale', x + k * .6, D + 1.4, z * .4 + k * .2, 1.5, 1.4, 5.4, turn=z * 24)
            for q in (-2.2, -.7, .8, 2.3):
                a = math.radians(z * 24)
                b.box('steel', x + k * .6 + q * math.sin(a), D + 1.34, z * .4 + k * .2 + q * math.cos(a), 1.62, 1.52, .16, turn=z * 24)
        b.box('steel', x, D - .1, z * .3, 2, 1.6, 3, top=(.8, .8))
    b.block(-4.5, D + 2.3, 0, 3, 1, 2.6, doors=0, ports=0, rail='', clutter=0, busy=.5)
    b.box('sooty', -5.7, D + 2.4, 0, 2.2, 1.7, 3, top=(.8, .8))
    for z in (-.7, .7): b.tube('dark', (-5.8, D + 4, z), (-6.1, D + 4.5, z), .4, n=8)
    rafts(b, (-2.6,), D + 2.4, 2.2)
    b.dinghy(-17, D, 1.9, 4.2, turn=0)
    b.reel(-25.6, D, 0, wide=.9, r=.35)
    b.vent(-18, D, -2.4, .8, .25), b.vent(10.8, s.edge(10.8)[0], 1.2, .7, .25), b.locker(11.4, s.edge(11.4)[0], -1.2, 1.2, .7, .8)
    s.trim(drops=(.8,))
    s.rails('pale', -27, -7, 3.4, .15)
    s.rails('pale', 9.5, 23.6, 3, .15)
    s.ports(range(-6, 14, 4), 1.1, .18)
    s.anchor(19.6, 1.3, .45)
    for x in (-24, -8.4, 19):
        y, w = s.edge(x)
        for z in (-1, 1): b.bitts(x, y, z * (w - .5))
    b.tube('steel', (-27.6, D, 0), (-28.6, D + 3.4, 0), .06, n=3)
    s.point('flag_e', (-28.5, D + 2.8, 0))
    s.point('lamp_s', (-27.6, D + 1.6, 0))
    s.number('P19', 12.6, 1.35, 1.5, 'mark')
    marks(s, sides=(5, D + 5, 2.3), masthead=(.8, D + 11.2), top=(-1, D + 12.6), pennant=(0, D + 11.7, -.7), deck=((-3, D + 4), (8.4, D + 2.6)))
    for n, at in (('smoke_0', (-6, D + 4.6, 0)), ('fire_0', (0, D + 2, 0)), ('fire_1', (-12, D + 1, 0))): s.point(n, at)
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
            p.box('plank', x, .2, -o * .24, .24, top * .8, .16)
        for h in (.35, .7): p.box('plank', (min(xs) + max(xs)) / 2, top * h if h < .5 else min(top * h, 6), -o * .22, (max(xs) - min(xs)) * .82, .2, .14)
        # patches where the sheets didn't quite reach, and the lines of screws
        for i in range(int((max(xs) - min(xs)) / 9)):
            x = min(xs) + s.any.uniform(.15, .85) * (max(xs) - min(xs))
            p.box(s.any.choice(('back', 'house', 'side')), x, s.any.uniform(.5, max(.6, min(3, top * .4))), o * .1, s.any.uniform(1, 2.4), s.any.uniform(.7, 1.5), .08)
        return p
    for z in (-1, 1):
        t = 'p' if z < 0 else 's'
        # bow and stern sides that turn a barge into a ship, then the two blocks
        flat(f'sheet_0{t}', (56, 0), [(38, 0), (74, 0), (84, 8), (60, 5.4), (38, 4.6)], z * 7.3, 'side')
        flat(f'sheet_1{t}', (0, 0), [(-74, 0), (38, 0), (38, 4.6), (-40, 4.6), (-40, 2.4), (-74, 2.4)], z * 7.7, 'side')
        q = flat(f'sheet_2{t}', (28, 0), [(14, 4), (41, 4), (41, 15), (31, 15), (31, 17), (22, 17), (19, 13), (14, 13)], z * 6.2)
        for i in range(5): q.box('dark', 4 + i * 1.7, 12.6, z * .1, 1.1, 1, .1, turn=s.any.uniform(-2, 2))
        for i in range(4): q.box('dark', -11 + i * 5.6, 4.6, z * .1, 1, 2, .1)  # painted-on doors
        for i in range(9): q.box('dark', -12.4 + i * 2.9, 8.7, z * .1, .5, .5, .1)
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
    # ropes holding it all up, tarpaulins, tyres down the side, a rowing boat
    for x, h in ((26, 26), (-4.5, 25)):
        for dx in (-13, 13):
            for z in (-1, 1): b.wire((x, D + h, z * .6), (x + dx, D + .3, z * 6.6), .5, .04, 4)
    for x, z, l, w in ((-30, 3, 7, 3.4), (12, -4, 5, 3), (48, 2.6, 6, 4)):
        b.box('cover', x, D, z, l, 1.5, w, top=(.7, .6))
        for d in (-.3, .3): b.box('rope', x + d * l, D + .02, z, .1, 1.53, w * 1.01, top=(1, .62))
    for i in range(12):
        for z in (-1, 1): b.tube('dark', (-66 + i * 12, D - 1.3, z * 8.05), (-66 + i * 12, D - 1.3, z * 8.4), .62, n=9)
    for i in range(3): b.locker(-44 + i * 2.4, D, -5, 2, 1.2, 1.4, 'plank', turn=i * 9)
    b.block(-58, D, -3, 5, 2.6, 4, paint='back', roof='rusty', rail='', busy=.6)
    b.tube('sooty', (-59, D + 2.6, -4), (-59, D + 4.4, -4), .16, n=6)
    for x in (-70, -40, 20, 68):
        for z in (-1, 1): b.bitts(x, D, z * 6.6, 'rusty')
    s.trim(drops=(1.1, 2.2), paint='rusty')
    s.number('H31', 52, 1.0, 1.9, 'mark')
    signs(s, ensign=(-73.4, D + 5.2), deck=((-55, D + 3.4), (2, D + 5)))
    b.tube('rusty', (-73, D, 0), (-73.4, D + 5.8, 0), .1, n=4)
    for n, at in (('smoke_0', (4, D + 9.4, 0)), ('fire_0', (10, D + 1, 0)), ('fire_1', (-20, D + 1, 0))): s.point(n, at)
    s.build()
    return s


RED = {
    'side': '#23282b', 'low': '#7a2b21', 'boot': '#8d8f86', 'floor': '#744232', 'house': '#c9bf9c', 'pale': '#d4cdb2', 'dark': '#262b2c', 'glass': '#16232a',
    'steel': '#7b7459', 'white': '#d0cebf', 'sooty': '#26282a', 'band': '#9c3524', 'crane': '#b8792c', 'buff': '#b8792c', 'wood': '#7d6a4b', 'grey': '#7c8a8c', 'roof': '#6b4334', 'mark': '#d0cebf',
}


def salvage():
    """A stubby salvage ship: black hull, cream house well forward, one fat funnel, and a long working deck with a big frame and winch."""
    s = Ship('salvage', RED)
    s.hull(bow=lambda y: clip(36, y, .75), stern=lambda y: -42 + max(0, -y) * 1.2, keel=curve([(0, -2.4), (.15, -4.4), (.9, -4.8), (1, -3.8)]),
           deck=lambda k: 3.4 + (4.2 if k > .62 else 0) + 2 * max(0, (k - .6) / .4) ** 1.5, beam=curve([(0, 6.6), (.15, 7.4), (.7, 7.4), (.85, 5.6), (.96, 2.4), (1, .4)]),
           water=curve([(0, 5.6), (.2, 7), (.65, 7), (.82, 4.2), (.95, 1.3), (1, .1)]), n=30)
    b, D = s.body, 3.4
    b.block(17.5, D + 3.6, 0, 15, 3.4, 11, rail='pale', busy=1.1, open=((18, 7),))
    b.block(18, D + 6.9, 0, 12, 2.9, 10.4, doors=.8, clutter=.2)
    b.box('house', 19, D + 9.7, 0, 8.6, 2.8, 12.4)
    b.bridge(23.3, D + 9.7, 11.6, 2.8, n=8)
    for z in (-1, 1):
        for i in range(4): b.box('glass', 21.8 - i * 1.7, D + 10.9, z * 6.21, 1.3, .95, .1)
        b.box('pale', 19.4, D + 11.9, z * 6.4, 8, .12, .5)
        b.door(15.6, D + 9.7, z * 6.2, 0, z)
    b.box('roof', 19, D + 12.5, 0, 9.2, .14, 13)
    b.rail('pale', [(14.6, D + 12.6, -6.3), (23.4, D + 12.6, -6.3), (23.4, D + 12.6, 6.3), (14.6, D + 12.6, 6.3), (14.6, D + 12.6, -6.3)], gap=2)
    b.searchlight(22.6, D + 12.6, 4), b.searchlight(22.6, D + 12.6, -4)
    b.drum(16, D + 12.6, 3.6, .7, 1.2)
    b.tube('steel', (20.4, D + 12.6, -2), (20.4, D + 14, -2), .16, n=6)  # a fire monitor on the roof
    b.tube('band', (20, D + 14, -2), (22, D + 14.8, -2), .2, .12, n=7)
    b.tube('house', (8, D + 4, 0), (8, D + 12.4, 0), 2.1, 1.9, n=16)
    b.tube('band', (8, D + 9.6, 0), (8, D + 11, 0), 2.06, 2, n=16)
    b.tube('sooty', (8, D + 12.3, 0), (8, D + 13, 0), 1.9, 1.8, n=16)
    b.box('pale', 8, D + 9.4, 0, .1, .1, .1)
    for q in (-1.2, 0, 1.2): b.tube('sooty', (8 + q * .6, D + 12.8, q * .8), (7.8 + q * .6, D + 14, q * .8), .36, n=8)
    b.ladder(5.9, D + 4, 0, -1, 0, 8)
    b.tube('steel', (10.2, D + 4.2, .9), (10, D + 11.6, .9), .14, n=5)
    b.block(8, D, 0, 6, 4.2, 9, clutter=.6, open=((8, 2.4),))
    b.tube('steel', (17, D + 12.4, 0), (17, D + 23, 0), .34, .2, n=8)
    b.yard(17, D + 19, 0, 3.2)
    b.grating('steel', 17, D + 17, 0, 1.8, 2)
    for z in (-1, 1): b.wire((17, D + 22.6, 0), (9 if z < 0 else 22, D + 12.6, z * 5.6)), b.wire((17, D + 22, 0), (38.4, 9.6, z * .5), 0)
    b.whip(15.2, D + 12.6, -4.6, 7), b.whip(15.2, D + 12.6, 4.6, 6)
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
    for i in range(4): b.box('rope', -8.2 + i * 1.5, D + .02, -3.6, .12, 1.62, 3.05)
    b.box('wood', -24, D, 0, 26, .1, 9)  # planks over the working deck
    for i in range(6): b.box('dark', -24, D + .09, (i - 2.5) * 1.5, 26, .03, .07)
    b.reel(-19, D + .1, 3.6, wide=1.6, r=.8), b.reel(-19, D + .1, -2.4, 'dark', 1.4, .7)
    b.locker(-30, D + .1, 5.2, 2.4, 1.1, 1), b.locker(-9.4, D, 5.6, 1.8, 1, .9), b.vent(1.8, D, -5.4, 1.4, .4), b.vent(1.8, D, 5.6, 1.4, .4)
    for x, z in ((-28, -2), (-25.6, 1.6)): b.ring('dark', x, D + .1, z, .8, .45)
    for i in range(3): b.tube('crane', (-36.2 + i * .9, D + 1 + i * 2.6, -5.15 + i * .4), (-36.2 + i * .9, D + 1 + i * 2.6, 5.15 - i * .4), .13, n=5)
    for z in (-1, 1): b.ladder(-35.4, D, z * 5.9, 0, z, 6)
    for z in (-1, 1): b.boat(9.2, D + 5.6, z * 6.4, z, 6.6, paint='buff', davit='pale')
    b.raft(12.4, D + 7.1, 4.6), b.raft(12.4, D + 7.1, -4.6)
    s.trim(drops=(1, 2.2))
    s.ports(range(12, 34, 3), 2.2)
    s.spurs(range(-38, 34, 8))
    s.rails('pale', -40, 4, 4)
    s.rails('pale', 25, 40, 4)
    s.anchor(33, 2.6, .8)
    s.foredeck(29.6, 6)
    for x in (-38, -6, 38 - 2):
        y, w = s.edge(x)
        for z in (-1, 1): b.bitts(x, y, z * max(.6, w - .7))
    for i in range(9):  # tyres along her sides
        for z in (-1, 1):
            x = -36 + i * 7
            b.tube('dark', (x, 2, z * (s.side(x, 2) - .05)), (x, 2, z * (s.side(x, 2) + .34)), .55, n=9)
    b.tube('steel', (-41.6, D, 0), (-42.8, D + 4, 0), .08, n=4)
    signs(s, sides=(20, D + 11.3, 6.5), masthead=(17.4, D + 21), top=(17, D + 23.3), pennant=(17, D + 21.6), ensign=(-42.7, D + 3.4), stern=(-41.6, D + 2), deck=((-26.2, D + 6), (-37.6, D + 12), (24, D + 8.4), (4.6, D + 5)))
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
    b.block(6, D - .2, 0, 14, 2.6, 7.4, busy=1.2, open=((9, 5), (0, 3)))
    b.box('house', 9, D + 2.3, 0, 7, 2.6, 6.6)
    b.bridge(12.5, D + 2.3, 6.2, 2.6, n=6, glass=.85)
    for z in (-1, 1):
        for i in range(3): b.box('glass', 11.4 - i * 1.6, D + 3.4, z * 3.31, 1.25, .85, .1)
        b.box('pale', 9.6, D + 4.3, z * 3.45, 6, .1, .4)
        b.door(6.4, D + 2.3, z * 3.3, 0, z)
    b.box('roof', 9, D + 4.85, 0, 7.4, .12, 7)
    b.rail('pale', [(5.5, D + 4.9, -3.3), (12.4, D + 4.9, -3.3), (12.4, D + 4.9, 3.3), (5.5, D + 4.9, 3.3), (5.5, D + 4.9, -3.3)], gap=1.8)
    b.searchlight(11.6, D + 4.95, 2.2), b.drum(10, D + 4.95, -2, .5, .8), b.vent(7, D + 4.95, 2.4, .7, .2)
    b.box('house', 0, D + 2.2, 0, 4, 3.4, 3.4, top=(.8, .8))
    b.box('pale', 0, D + 4.8, 0, 3.6, .12, 3)
    b.box('sooty', 0, D + 5.5, 0, 3, .6, 2.6)
    for q in (-.6, .6): b.tube('sooty', (q, D + 6, 0), (q - .15, D + 6.7, 0), .34, n=8)
    for z in (-1, 1): b.louvre(.1, D + 3.4, z * 1.58, 0, z, 1.8, .9)
    b.mast('steel', 5, D + 4.8, 0, 9, 1.8, .7, thick=.1, bays=5)
    b.grating('steel', 5, D + 9.6, 0, 1.9, 2.2, high=.8), b.grating('steel', 5, D + 13.8, 0, 1.3, 1.3, rail=False)
    bar_radar(s, 'radar_0', 5, D + 14, 2.8)
    b.yard(5, D + 10.8, 0, 2, r=.07)
    b.whip(-2.4, D + 2.4, 2.6, 6, (-1, .5)), b.whip(4.4, D + 13.8, .5, 4)
    for z in (-1, 1): b.wire((5, D + 13.4, z * .3), (24.6, s.edge(24)[0] + 1, z * .4)), b.wire((5, D + 10.8, z * 1.8), (0, D + 5.6, z * 1.4))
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
    b.boat(-1.6, D + 1.4, 4, 1, 5.4, paint='pale', davit='steel')
    b.raft(3, D + 2.5, -3), b.raft(-3.4, D + 2.5, -2.6)
    for i in range(3): b.box('crane', -17.4 - i * 2.6, E + .1, 0, .9, .5, 1.6, cut='b'), b.box('crane', -17.4 - i * 2.6, E + .6, 0, .2, .7, 1.2)  # small floats
    b.box('steel', -23, E, 0, 7, .12, 6.4, cut='b')
    b.locker(-14, E, 3.4, 1.6, .9, .8), b.locker(-14, E, -3.4, 1.6, .9, .8), b.reel(-8.6, E, 2.6, wide=1, r=.42)
    b.vent(-8, E, -3, 1, .28), b.vent(14.6, s.edge(14.6)[0], -2.4, .9, .28), b.locker(14.4, s.edge(14.4)[0], 2.2, 1.4, .8, .8)
    s.trim(drops=(.9,))
    s.ports(range(-2, 22, 3), 1.6, .17)
    s.spurs(range(-26, 22, 6))
    s.rails('pale', -27, -8, 3.4, .15)
    s.rails('pale', 13.4, 28, 3, .15)
    s.anchor(23.4, 1.8, .55)
    for x in (-26.4, -7.4, 15.4, 24):
        y, w = s.edge(x)
        for z in (-1, 1): b.bitts(x, y, z * max(.5, w - .5))
    b.tube('dark', (21.4, s.edge(21.4)[0], 0), (21.4, s.edge(21.4)[0] + .9, 0), .4, .3, n=8)
    b.tube('steel', (-28.4, E, 0), (-29.4, E + 3.4, 0), .07, n=3)
    signs(s, sides=(9, D + 5.6, 3.5), masthead=(5.6, D + 13), top=(4.4, D + 18), pennant=(5, D + 13.4, -.6), ensign=(-29.3, E + 2.8), stern=(-28.4, E + 1.6), deck=((-1.6, D + 5.2), (13, D + 2.4), (-27.6, E + 4.8)))
    s.number('64', 17, 2.2, 1.8, 'mark')
    for n, at in (('smoke_0', (0, D + 6.3, 0)), ('fire_0', (2, D + 2, 0)), ('fire_1', (-14, E + 1, 0))): s.point(n, at)
    s.build()
    return s


SHIPS = {f.__name__: f for f in (destroyer, frigate, flagship, hunter, barge, salvage, sweeper)}
