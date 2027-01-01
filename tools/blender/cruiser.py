"""The cruiser: act two's ship. Long, low and crowded, with big angled launch tubes along both sides."""
import math
from fleet_shapes import Ship, curve, sail, signs

LONG, WIDE = 186, 20.8
# Launch hatches: (x, z, long). The same numbers are in src/data/ships.js; tools/ships.test.mjs checks they agree.
HATCHES = [(34.0 + (i // 2) * 3.3, 1.75 if i % 2 else -1.75, i >= 4) for i in range(10)]
TUBES = [(-6 + i * 10.6) for i in range(4)]  # x of each pair of side tubes, back to front
TILT = 15  # degrees the side tubes point up


def build():
    s = Ship('cruiser', {
        'side': '#6f7d80', 'low': '#7d2c22', 'boot': '#23282a', 'floor': '#74402f', 'house': '#829092', 'pale': '#95a19f',
        'dark': '#2a3031', 'glass': '#18262b', 'tube': '#78878a', 'cap': '#9a3a28', 'steel': '#5d686a', 'white': '#c4c8bb',
        'sooty': '#33373a', 'lid': '#8b9896', 'longlid': '#a3402c', 'wood': '#74402f', 'buff': '#b89a62', 'roof': '#6b4336', 'band': '#8f3426', 'mark': '#c9ccbf',
    })
    deck = curve([(0, 5.4), (.2, 5.6), (.205, 7.6), (.55, 7.7), (.75, 8.6), (.9, 10.6), (1, 12.2)])
    s.hull(
        bow=lambda y: 83 + (y * .92 if y > 0 else y * .55), stern=lambda y: -91 + max(0, -y) * 1.3 - y * .15,
        keel=curve([(0, -2.2), (.12, -4.6), (.3, -6.2), (.8, -6.4), (.95, -6), (1, -4.8)]),
        deck=lambda k: 7.7 if .2 < k < .55 else (5.5 if k <= .2 else deck(k)),
        beam=curve([(0, 8.4), (.12, 9.6), (.3, 10.4), (.6, 10.4), (.75, 9.2), (.88, 6), (.96, 2.6), (1, .3)]),
        water=curve([(0, 6.6), (.15, 9), (.35, 10.1), (.55, 9.9), (.72, 7.6), (.86, 4), (.95, 1.5), (1, .1)]), n=44, bulb=.8)
    b = s.body
    D = 7.7

    # Foredeck: breakwater, anchor gear, and the raised block the hatches are set into
    for z in (-1, 1): b.plate('house', [(71.5, 9.7, 0), (68, 9.3, z * 5), (68, 10.5, z * 5), (71.5, 10.7, 0)], .15)
    for z in (-1, 1):
        for i in range(4): b.plate('steel', [(70.6 - i * .9, s.edge(70)[0], z * (1.2 + i * 1.2)), (71.4 - i * .9, s.edge(70)[0] + .9, z * (1.2 + i * 1.2)), (69.4 - i * .9, s.edge(70)[0], z * (1.2 + i * 1.2))], .1)
    s.foredeck(76, 10)
    for x, z in ((70, 3.4), (58, 5.6), (50.6, 6.4), (47, -6)): b.vent(x - 4, s.edge(x - 4)[0], z, 1.1, .38)
    for x, z in ((66.4, -5.4), (58, -6.2), (49.6, 6.8), (28, 9)): b.locker(x, s.edge(x)[0], z, 2.2, 1.1, 1)
    b.reel(68.6, s.edge(68)[0], 0, wide=1.8, r=.6)
    b.box('house', 40.6, 7.6, 0, 18.4, 1.9, 7.4, top=(.98, .95))
    for z in (-1, 1):  # ribs, pipes and steps along the launcher block, and a striped edge
        for i in range(8): b.box('steel', 32.6 + i * 2.3, 7.6, z * 3.72, .14, 1.75, .16, cut='b')
        b.tube('steel', (32, 8.9, z * 3.86), (49, 8.9, z * 3.86), .09, n=5)
        for i in range(3): b.box('steel', 33.6 + i * .5, 7.6 + i * .5, z * (4.7 - i * .3), .9, .12, .5)
        for i in range(28): b.box('mark' if i % 2 else 'dark', 32.2 + (i + .5) * .61, 9.5, z * 3.38, .6, .03, .2, cut='b')
    TOP = 9.5
    # the lids, hinges and shafts themselves are silos.py's
    s.cells(TOP, [(x, z, 1.16, 'longlid' if big else 'lid') for x, z, big in HATCHES])
    b.box('house', 40.6, TOP - .05, 0, 16.6, .42, .62, top=(.99, .8))  # the trunk down the middle that feeds both rows
    for z in (-.17, .17): b.tube('steel', (32.5, TOP + .44, z), (48.7, TOP + .44, z), .075, n=7)
    for i in range(6): b.box('steel', 32.35 + i * 3.3, TOP, 0, .34, .58, .74, top=(.8, .9), cut='b')

    # Bridge block, stepped, with the wide wings of the bridge itself
    b.prism('house', [(29, -5.7), (31, -4.2), (31, 4.2), (29, 5.7), (4, 5.7), (4, -5.7)], D - .2, D + 5.6)
    b.box('roof', 16.6, D + 2.6, 0, 25.4, .12, 11.7)  # a ledge round the house at each floor
    b.box('roof', 16.4, D + 5.5, 0, 25.6, .13, 12)
    b.box('roof', 16, D + 8.3, 0, 19.6, .12, 11.7)
    b.prism('house', [(25, -5.6), (26.4, -4.2), (26.4, 4.2), (25, 5.6), (7, 5.6), (7, -5.6)], D + 5.4, D + 8.4)
    b.prism('house', [(26.5, -8.8), (28.4, -5), (28.4, 5), (26.5, 8.8), (22, 8.8), (22, 5), (9, 5), (9, -5), (22, -5), (22, -8.8)], D + 8.4, D + 11.2)
    b.bridge(28.4, D + 8.4, 9.8, 2.8, n=10)
    for z in (-1, 1):
        b.windows('glass', 27.5, D + 9.6, z * 6.9, 3.6, 3, turn=-z * 27)
        for i in range(2): b.box('glass', 25.4 - i * 1.7, D + 9.6, z * 8.81, 1.4, .9, .1)
        b.box('pale', 24.3, D + 10.7, z * 8.95, 4.4, .12, .5)
        for d in (-1.6, 1.4): b.tube('steel', (24.2 + d, D + 8.4, z * 8.4), (24.2 + d, D + 5.6, z * 5.6), .1, n=4)
        for i in range(4): b.scuttle(10.4 + i * 3, D + 10, z * 5, 0, z)
        b.door(20.8, D + 8.5, z * 5, 0, z)
        for i in range(6): b.scuttle(8.4 + i * 2.9, D + 7.2, z * 5.6, 0, z)
        b.door(24.2, D + 5.6, z * 5.6, 0, z)
        for i in range(8): b.scuttle(6 + i * 2.9, D + 4.5, z * 5.7, 0, z)
        for i in (0, 1, 3, 5): b.scuttle(6 + i * 2.9, D + 1.7, z * 5.7, 0, z)
        b.door(12.5, D - .1, z * 5.7, 0, z), b.door(24, D - .1, z * 5.7, 0, z), b.door(18.2, D + 2.7, z * 5.7, 0, z)
        for x, h in ((9.2, .4), (15.4, 3.1), (27.4, .6), (22.6, 3.2), (12.8, 6)): b.louvre(x, D + h, z * (5.7 if h < 5 else 5.6), 0, z, 1.5, 1)
        for x, h in ((16.2, .5), (20.8, 1), (7.4, 3), (26.4, 3.4), (18.6, 6.2)): b.box('steel', x, D + h, z * 5.85, s.any.uniform(.6, 1.3), s.any.uniform(.5, 1.1), .34)
        for x in (10.6, 21.8): b.tube('steel', (x, D, z * 5.84), (x, D + 8.2, z * 5.84), .1, n=5)
        b.box('band', 14.2, D + 1, z * 5.85, .7, .8, .3)
        b.disc('orange', (22.8, D + 4.4, z * 5.8), (0, 0, z), .4, 10), b.disc('house', (22.8, D + 4.4, z * 5.82), (0, 0, z), .21)
        b.ladder(6.4, D, z * 5.7, 0, z, 8.2)
        b.rail('pale', [(4.2, D + 5.6, z * 5.9), (29, D + 5.6, z * 5.9)], gap=2.4)
        b.rail('pale', [(6.4, D + 8.4, z * 5.75), (21.8, D + 8.4, z * 5.75)], gap=2.2)
        b.searchlight(23, D + 11.4, z * 8)
    for i in range(3): b.scuttle(31, D + 4.4, (i - 1) * 2.3, 1, 0), b.scuttle(26.4, D + 7.2, (i - 1) * 2.3, 1, 0)
    b.box('roof', 18, D + 11.2, 0, 17, .25, 11)
    b.rail('pale', [(9.8, D + 11.4, -5.3), (26.3, D + 11.4, -5.3), (26.3, D + 11.4, 5.3), (9.8, D + 11.4, 5.3)], gap=2.2)
    b.block(21, D + 11.2, 0, 7, 2.4, 6, top=(.92, .9), doors=.6, ports=.6, clutter=0, busy=.8)
    # Fire control: a drum on the bridge roof, and two smaller ones in its wings
    b.tube('steel', (22, D + 13.4, 0), (22, D + 15.4, 0), 1.5, 1.3)
    fc = s.part('radar_2', (22, D + 15.4, 0))
    fc.tube('white', (-.6, 1.6, 0), (1.5, 1.6, 0), 2, 1.9, n=20)
    fc.tube('steel', (1.1, 1.6, 0), (1.62, 1.6, 0), 2.02, 1.98, n=20, caps=False)
    fc.tube('steel', (1.5, 1.6, 0), (2.6, 1.6, 0), .16, .1, n=6)
    fc.box('steel', -1, 0, 0, 1.6, 3, 2.4, top=(.7, .9))
    for z in (-1, 1): fc.tube('white', (.2, 3.2, z * 1.4), (1.3, 3.2, z * 1.4), .5, .56, n=10), fc.box('steel', -.2, 0, z * 1.95, 1, 2.2, .24)
    for z in (-7, 7):
        b.tube('steel', (24, D + 11.2, z), (24, D + 11.6, z), .8, n=10)
        b.ball('white', 24, D + 12.4, z, 1.1, n=14)

    # The great pyramid mast: solid sides, stepping in as it climbs, with aerials on every ledge
    M = 11.5
    b.box('house', M, D + 8, 0, 11, 9, 9.4, top=(.72, .72), shift=-.6)
    b.box('pale', M - .6, D + 17, 0, 8.6, .35, 7.4)
    b.box('house', M - .6, D + 17.3, 0, 7.2, 7, 6, top=(.62, .62), shift=-.4)
    b.box('pale', M - 1, D + 24.3, 0, 6, .3, 5)
    b.box('house', M - 1, D + 24.6, 0, 3.8, 3.8, 3.2, top=(.7, .7))
    ledge = lambda x, y, l, w: b.rail('pale', [(x - l, y, -w), (x + l, y, -w), (x + l, y, w), (x - l, y, w), (x - l, y, -w)], .9, 1.9)
    ledge(M - .6, D + 17.3, 4.2, 3.6), ledge(M - 1, D + 24.6, 2.9, 2.4)
    b.grating('steel', M - .3, D + 13, 0, 11.4, 9.6)
    b.grating('steel', M - .8, D + 21, 0, 7.4, 6.4, rail=False)
    b.ladder(M - 6, D + 11.4, 0, -1, 0, 1.4), b.ladder(M - 4.4, D + 17.4, -1.2, -1, 0, 3.4)
    for i in range(3): b.scuttle(M + 4.9 - .1, D + 11.6, (i - 1) * 1.9, 1, 0), b.scuttle(M + 2.86, D + 18.7, (i - 1) * 1.4, 1, 0)
    for z in (-1, 1):
        for x in (M + 1.5, M - 3.8):
            b.tube('steel', (x, D + 17.4, z * 3.4), (x, D + 17.9, z * 3.4), .7, n=8)
            b.ball('white', x, D + 18.7, z * 3.4, 1, n=12)
        b.box('steel', M + 3.6, D + 13.2, z * 4.5, 2.4, 1.8, .6)
        b.box('steel', M - 3.4, D + 13.2, z * 4.5, 1.6, 1.4, .6)
        b.tube('steel', (M, D + 13.2, z * 4.4), (M, D + 14.4, z * 4.4), .5, .7, n=9)
        b.door(M - 2, D + 13.1, z * 3.85, 0, z), b.louvre(M + 1.6, D + 9.6, z * 4.48, 0, z, 2, 1.4), b.louvre(M - 2.4, D + 18, z * 2.95, 0, z, 1.5, 1)
        b.scuttle(M + 1.2, D + 15.6, z * 3.68, 0, z), b.scuttle(M + .8, D + 19.4, z * 2.72, 0, z)
        b.tube('steel', (M - 1, D + 21, z * 1.5), (M - 1, D + 22.2, z * 7.6), .16, n=5)
        b.tube('steel', (M - 1, D + 24.2, z * 1.6), (M - 1, D + 22, z * 6), .07, n=4)
        for k in (4.6, 6, 7.4): b.tube('dark', (M - 1, D + 21.8, z * k), (M - 1, D + 25.6, z * k), .06, n=3), b.box('steel', M - 1, D + 21.6, z * k, .24, .3, .24)
        b.wire((M - 1, D + 22, z * 7), (22, D + 11.4, z * 5.2))
        b.wire((M - 1.4, D + 24.4, z * 2), (-3.2, D + 20, z * 1), .8, steps=5)
        b.wire((-3.2, D + 20, z * 1), (-50, D + 9.6, z * 2.6), 1.4, steps=7)
        b.tube('steel', (M + 2, D + 25, z * 2.2), (M + 2, D + 26.4, z * 2.2), .55, .45)
    # The big search radar: two curved lattice sails back to back
    b.tube('steel', (M - 1, D + 28.4, 0), (M - 1, D + 30, 0), .8, .6)
    top = s.part('radar_0', (M - 1, D + 30, 0))
    sail(top, 1.5, 2.2, 8.2, 3.7, 1)
    sail(top, -1.4, 2.4, 6, 2.2, -1)
    top.box('steel', 0, 0, 0, 3.4, .8, 1.4)
    b.tube('steel', (M - 4.6, D + 24.4, 0), (M - 4.8, D + 38, 0), .22, .08, n=5)
    for h in (32, 35): b.tube('steel', (M - 4.7, D + h, -1.8), (M - 4.7, D + h, 1.8), .07, n=3)

    # The side tubes: eight pairs of drums, stepped down the deck edge, angled up and ahead
    c, k = math.cos(math.radians(TILT)), math.sin(math.radians(TILT))
    for z in (-1, 1):
        for i, x in enumerate(TUBES):
            for j in (0, 1):
                y0, zz, r, l = D + 1.7, z * (7.1 + j * 2.75), 1.26, 12.6
                fires = i == 3 and j == 0  # the front inner pair open, so they are left hollow. They are fatter, for the biggest missile
                if fires: y0, r = y0 + .45, 1.68
                elif i == 3: zz += z * .4
                a, e = (x, y0, zz), (x + l * c, y0 + l * k, zz)
                b.tube('tube', a, e, r, n=20, caps='a' if fires else True)
                for q in (.06, .3, .54, .78, .96):
                    p = (x + l * q * c, y0 + l * q * k, zz)
                    o = (p[0] + .34 * c, p[1] + .34 * k, zz)
                    b.tube('steel', p, o, r * 1.1, n=20, caps=not fires)
                    if fires:  # a hoop you can see through: just its two edges
                        b.tube('steel', (p[0] - .02 * c, p[1] - .02 * k, zz), p, r * .99, r * 1.1, n=20, caps=False)
                        b.tube('steel', o, (o[0] + .02 * c, o[1] + .02 * k, zz), r * 1.1, r * .99, n=20, caps=False)
                b.ball('tube', *a, r * .96, n=20)
                if fires:
                    s.point(f'hatch_{10 if z < 0 else 11}', e)
                    next(p for p in s.parts if p.name == 'lids').tube('cap', e, (e[0] + .42 * c, e[1] + .42 * k, zz), r * 1.06, r * .8, n=20)
                else: b.tube('cap', e, (e[0] + .42 * c, e[1] + .42 * k, zz), r * 1.06, r * .8, n=20)
            b.box('steel', x + 2, D - .1, z * 8.1, 1, 1.5, 4.2)
            b.box('steel', x + 9.6, D - .1, z * (7.7 if i == 3 else 8.1), 1, 3.1, 3.2 if i == 3 else 4.2)

    # Amidships house, twin funnels side by side with a crane between them
    b.block(-12, D - .2, 0, 34, 4.2, 11, busy=1.1, clutter=.25, open=((-20, 6.6), (-27.5, 3), (-9, 7.4)), lip=.12)
    b.block(-9, D + 4, 0, 14, 2.4, 9, clutter=.35, lip=.15, ports=.6, open=((-3.2, 3), (-13, 2), (-11, 2.4)))
    for z in (-1, 1):
        b.box('house', -20, D + 4, z * 3.7, 11, 8.6, 4.2, top=(.82, .86), shift=-.8)
        b.box('sooty', -20.8, D + 12.5, z * 3.7, 8.6, 1.3, 3.4, top=(.94, .9))
        for h in (3.2, 6.4): b.box('steel', -20 - .8 * h / 8.6, D + 4 + h, z * 3.7, 11 * (1 - .18 * h / 8.6) + .2, .12, 4.2 * (1 - .14 * h / 8.6) + .2)
        for x in (-23.4, -20.8, -18.2): b.tube('sooty', (x, D + 13.6, z * 3.7), (x - .3, D + 14.6, z * 3.7), .85, .8, n=10), b.disc('dark', (x - .3, D + 14.62, z * 3.7), (0, 1, 0), .72, 10)
        b.rail('pale', [(-25.4, D + 12.6, z * 5.4), (-16.6, D + 12.6, z * 5.4)], .9, 1.8)
        b.ladder(-15.6, D + 4, z * 5.6, 0, z, 8), b.tube('steel', (-24.6, D + 4, z * 5.86), (-24.4, D + 12.4, z * 5.5), .16, n=6)
        for x in (-23.4, -20.8, -18.2): b.box('dark', x, D + 13.7, z * 3.7, 1.7, .5, 2.4)
        for h in (5.6, 7, 8.4): b.box('dark', -19.8, D + h, z * 5.72, 6.6, .55, .3)
    b.tube('steel', (-13, D + 6.2, 0), (-13, D + 10, 0), .8, .7)
    b.tube('steel', (-13, D + 9.6, 0), (-27.5, D + 12.6, 0), .42, .25, n=6)
    b.tube('dark', (-13, D + 11, 0), (-27, D + 12.8, 0), .06, n=3)
    b.tube('steel', (-13, D + 10, 0), (-13, D + 11.2, 0), .3)
    b.box('steel', -13, D + 9.2, 0, 1.9, 1.5, 1.7), b.box('glass', -13.96, D + 9.7, 0, .1, .7, 1.1)
    b.tube('dark', (-27.4, D + 12.4, 0), (-27.4, D + 9.4, 0), .05, n=3), b.box('dark', -27.4, D + 9, 0, .4, .5, .3)
    # Aft mast, a flat search radar and its own light lattice
    b.box('house', -3.2, D + 6.4, 0, 5, 5.4, 5, top=(.7, .7))
    b.grating('steel', -3.2, D + 9.4, 0, 5.4, 5.4), b.grating('steel', -3.2, D + 15.6, 0, 3.2, 3.6), b.grating('steel', -3.2, D + 20, 0, 2.4, 2.4)
    for z in (-1, 1): b.door(-3.2, D + 6.5, z * 2.44, 0, z), b.drum(-2.2, D + 15.7, z * 1.3, .36, .7), b.louvre(-1.6, D + 7.2, z * 2.36, 0, z, 1, 1)
    b.yard(-3.2, D + 18, 0, 3.6)
    b.mast('steel', -3.2, D + 11.6, 0, 8.4, 3, 1.5, bays=4)
    b.tube('steel', (-3.2, D + 20, 0), (-3.2, D + 21, 0), .5)
    aft = s.part('radar_1', (-3.2, D + 21, 0))
    aft.box('white', .5, .5, 0, .24, 4.4, 6.4, tip=-12)
    aft.box('steel', 0, 0, 0, 1.2, 2.6, 1, top=(.6, .8))
    for i in range(8): aft.box('steel', .76 + i * .1, .8 + i * .52, 0, .1, .09, 6.2)
    for i in range(5): aft.box('steel', .3, .5, (i - 2) * 1.45, .3, 4.3, .12, tip=-12)
    aft.tube('steel', (.2, 1, 0), (3, .9, 0), .1, n=4), aft.box('steel', 3, .7, 0, .4, .4, 2.6)

    # Aft deck: eight round lids for the air defence drums, then the big ball radar on its tower
    b.block(-37.5, D - .2, 0, 17, 1.3, 12, doors=0, ports=0, clutter=0, rail='', busy=.8, lip=0)
    for i in range(8):
        x, z = -43 + (i // 2) * 3.8, (-1 if i % 2 else 1) * 2.7
        b.tube('steel', (x, D + 1, z), (x, D + 1.5, z), 1.75, n=18)
        if i >= 4:  # the front four open, late in the game
            b.tube('dark', (x, D + 1.4, z), (x, D + 1.53, z), 1.45, n=18)
            lid = s.part(f'lrsam_{i - 3}', (x - 1.5, D + 1.56, z))
            lid.tube('lid', (1.5, 0, 0), (1.5, .22, 0), 1.5, 1.35, n=18)
            for q in range(8):
                a = q * math.pi / 4
                lid.tube('dark', (1.5 + math.cos(a) * 1.05, .2, math.sin(a) * 1.05), (1.5 + math.cos(a) * 1.05, .28, math.sin(a) * 1.05), .22, n=6)
            continue
        b.tube('lid', (x, D + 1.5, z), (x, D + 1.72, z), 1.5, 1.35, n=18)
        for q in range(8):
            a = q * math.pi / 4
            b.tube('dark', (x + math.cos(a) * 1.05, D + 1.7, z + math.sin(a) * 1.05), (x + math.cos(a) * 1.05, D + 1.78, z + math.sin(a) * 1.05), .22, n=6)
    b.block(-51, D - .2, 0, 9, 3.4, 10, rail='', busy=1.2, skip='a')
    b.block(-51, D + 3.2, 0, 8.8, 3.2, 9.8, busy=1, skip='a', clutter=.5, open=((-51, 3.4),))
    b.box('house', -51, D + 6.4, 0, 6, 3.2, 6, top=(.8, .8))
    for z in (-1, 1): b.door(-50, D + 6.5, z * 2.9, 0, z), b.box('steel', -52.4, D + 7, z * 2.8, 1, 1.2, .4)
    big = s.part('radar_3', (-51, D + 9.6, 0))
    big.box('steel', 0, 0, 0, 3, 1.4, 3)
    big.ball('white', -.8, 3.2, 0, 2.5, n=22)
    big.tube('white', (-.6, 3.2, 0), (-3, 3.4, 0), 2.45, 2.2, n=22)
    big.tube('steel', (-1.5, 3.28, 0), (-1.75, 3.3, 0), 2.44, 2.42, n=22)
    for z in (-1, 1): big.box('steel', -.6, 1, z * 2.3, 1.3, 2.6, .5, top=(.7, 1)), big.tube('white', (-1.4, 5.6, z * 1.3), (-2.8, 5.7, z * 1.3), .5, .56, n=10)
    # Step down to the flight deck, with the hangar door under it
    b.box('house', -56.5, 5.4, 0, 4, 6, 10)
    b.box('dark', -58.55, 5.5, 0, .1, 4.4, 6.4)
    for i in range(6): b.box('steel', -58.62, 6 + i * .65, 0, .06, .08, 6.4)
    for z in (-1, 1): b.box('steel', -58.6, 5.5, z * 3.4, .2, 4.7, .3), b.door(-58.5, 5.5, z * 4.3, -1, 0)
    b.tube('mark', (-73, 5.62, 0), (-73, 5.66, 0), 5.6, n=32)
    b.tube('floor', (-73, 5.64, 0), (-73, 5.7, 0), 5.3, n=32)
    y = s.edge(-80)[0]
    b.reel(-87, s.edge(-87)[0], 2.6, wide=1.8, r=.6), b.reel(-87, s.edge(-87)[0], -2.6, wide=1.8, r=.6)
    b.tube('dark', (-84, y - .1, 0), (-84, y + .9, 0), .5, .4, n=10)
    for z in (-1, 1): b.vent(-60.4, 5.5, z * 6.8, 1.1, .36), b.locker(-62.6, 5.5, z * 7.6, 2, 1, .9)
    for x in (-88, -80, -64, -46, 46, 60):
        y, w = s.edge(x)
        for z in (-1, 1): b.bitts(x, y, z * (w - .7))
    for z in (-1, 1): b.box('mark', -73, 5.69, z * 1.2, 4, .04, .4)
    b.box('mark', -73, 5.69, 0, .4, .04, 2.4)

    # Small gatling guns in their round pots, boats, vents, lockers and rafts: the clutter that makes a ship look lived in
    for x, y in ((-11, D + 6.4), (28.7, D + 5.6)):
        for z in (-1, 1):
            zz = z * (3.6 if x < 0 else 2.7)
            b.tube('steel', (x, y, zz), (x, y + .3, zz), 1.3, n=14)
            b.tube('pale', (x, y + .2, zz), (x, y + 1.4, zz), 1.12, 1.05, n=14)
            b.ball('pale', x, y + 1.4, zz, 1.05, n=14)
            b.tube('steel', (x + .5, y + 1.66, zz + z * .25), (x + 1.3, y + 1.84, zz + z * .45), .32, n=8)
            b.tube('dark', (x + .6, y + 1.7, zz + z * .3), (x + 2.4, y + 2.1, zz + z * .7), .19, n=7)
            b.box('steel', x - .9, y + .4, zz, .5, .9, .9)
    for z in (-1, 1):
        b.boat(-31, D + 1.5, z * 8, z, 7.4, paint='pale', cover='cover')
        for x in (-49, -47.2, -45.4): b.raft(x, D, z * 8.2)
    # No staffs at bow or stern: they would stand in the gun sights. Her flag flies from a gaff on the after mast.
    b.tube('steel', (-4, D + 17.4, 0), (-8.6, D + 19.6, 0), .09, .06, n=5), b.wire((-8.5, D + 19.5, 0), (-3.8, D + 20, 0)), b.wire((-8.5, D + 19.5, 0), (-9, D + 6.4, 0))
    b.box('steel', -90.4, 5.4, 0, .3, .5, .4)
    s.anchor(74, 2.9, 1.15)
    s.trim(drops=(1.4, 3.4), x0=-88)
    s.spurs(range(-84, 78, 9))
    for z in (-1, 1):  # a boat boom and ladder folded along each side
        b.tube('steel', (-22, 6.2, z * (s.side(-22, 6.2) + .2)), (-8, 6.2, z * (s.side(-8, 6.2) + .2)), .16, n=6)
        for i in range(14): b.box('steel', -44 + i * .8, 5.2 + i * .13, z * (s.side(-40, 5.6) + .16), .7, .1, .4)
        b.tube('steel', (-44.4, 5.3, z * (s.side(-40, 5.6) + .34)), (-33, 7.2, z * (s.side(-34, 6.6) + .34)), .07, n=4)
    signs(s, sides=(25.6, D + 9.8, 8.9), masthead=(M + 1.6, D + 25.4), top=(M - 4.8, D + 38.2), pennant=(M - 4.8, D + 36.4), ensign=(-8.45, D + 17.7), stern=(-90.6, 5.8),
          deck=((31.6, D + 5.4), (-34, D + 4.4), (-59, D + 4.6), (4, D + 5.2, 5.4), (4, D + 5.2, -5.4), (28.9, D + 8, 0)))

    # The main gun: one big rounded house with two long barrels. A second, small mount watches the stern.
    gun(s, 'gun_bow', 63.5, s.edge(63.5)[0], 3.3, 9.5, .3)
    b.box('house', -55.5, 11.3, 0, 5, .6, 5)
    gun(s, 'gun_stern', -56.4, 11.9, 1.9, 4.6, .17)

    twin_arm(s, 'sam_fore', 54.6, s.edge(54.6)[0])
    twin_arm(s, 'sam_aft', -27.5, D + 4)
    s.number('283', 60, 3.1, 3.4, 'mark')

    s.ports([x for x in range(-52, 72, 5) if not 52 < x < 69], r=.24)
    s.ports([x for x in range(-44, 50, 7)], 4.4, .2)
    s.rails('pale', -88, -59, 4.5)
    s.rails('pale', -52, -9, 4.3)
    s.rails('pale', 48, 90, step=4.2)
    for z in (-1, 1): b.rail('pale', [(22, D + 11.2, z * 8.7), (26.4, D + 11.2, z * 8.7)])
    for name, at in (('smoke_0', (-20.8, D + 14.4, 3.7)), ('smoke_1', (-20.8, D + 14.4, -3.7)), ('fire_0', (5, D + 6, 0)), ('fire_1', (-34, D + 2, 0))): s.point(name, at)
    s.build()
    return s


def twin_arm(s, name, x, y):
    """A two-armed missile launcher: the pedestal turns, the arms tip. Nodes in the same form as a gun."""
    s.body.tube('steel', (x, y - .3, 0), (x, y + .3, 0), 1.7, n=16)
    h = s.part(name, (x, y + .3, 0))
    h.tube('pale', (0, 0, 0), (0, 1.5, 0), 1.05, .8, n=12)
    h.box('pale', 0, 1.3, 0, 1.5, 1.3, 1.3, top=(.8, 1))
    g = s.part(name + '_arms', (0, 2.1, 0), name)
    g.tube('steel', (0, 0, -1.5), (0, 0, 1.5), .3, n=8)
    for z in (-1.25, 1.25):
        g.box('pale', .5, -.12, z, 4.2, .34, .42)
        g.box('steel', .5, -.42, z, 2.6, .3, .26)
    s.point(name + '_muzzle', (2.8, .35, 0), name + '_arms')


def gun(s, name, x, y, r, barrel, thick):
    """A gun mount as three nodes: the house turns, the barrels tip, and the muzzle marks where the flash goes."""
    s.body.tube('steel', (x, y - .3, 0), (x, y + .35, 0), r * 1.08, n=18)
    h = s.part(name, (x, y + .35, 0))
    lo = [(-r * 1.15, -r * .72), (-r * .8, -r), (r * .55, -r), (r * 1.1, -r * .62), (r * 1.1, r * .62), (r * .55, r), (-r * .8, r), (-r * 1.15, r * .72)]
    h.prism('pale', lo, 0, r * .55)
    h.prism('pale', lo, r * .55, r * 1.12, top=.72, mid=(-r * .15, 0))
    h.box('dark', r * .98, r * .3, 0, r * .35, r * .55, r * .95)
    for z in (-1, 1): h.box('steel', -r * .3, r * .12, z * r, r * .8, r * .36, .12), h.box('steel', r * .2, r * 1.1, z * r * .5, r * .3, r * .12, r * .3), h.ladder(-r * .7, 0, z * r, 0, z, r * .7)
    h.box('steel', -r * 1.15, r * .1, 0, .14, r * .42, r * .7)
    h.box('steel', -r * .3, r * 1.1, r * .3, r * .5, r * .22, r * .4)
    g = s.part(name + '_barrels', (r * .75, r * .62, 0), name)
    for z in (-1, 1):
        zz = z * r * .24
        g.tube('steel', (-r * .1, 0, zz), (barrel * .42, 0, zz), thick * 1.45, thick * 1.3, n=8)
        g.tube('steel', (barrel * .4, 0, zz), (barrel, 0, zz), thick, thick * .85, n=8)
        g.tube('dark', (barrel, 0, zz), (barrel + thick * 2.4, 0, zz), thick * 1.3, n=8)
    s.point(name + '_muzzle', (barrel + thick * 3, 0, 0), name + '_barrels')
