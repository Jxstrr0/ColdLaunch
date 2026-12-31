"""The cruiser: act two's ship. Long, low and crowded, with big angled launch tubes along both sides."""
import math
from fleet_shapes import Ship, curve

LONG, WIDE = 186, 20.8
# Launch hatches: (x, z, long). The same numbers are in src/data/ships.js; tools/ships.test.mjs checks they agree.
HATCHES = [(34.0 + (i // 2) * 3.3, 1.75 if i % 2 else -1.75, i >= 4) for i in range(10)]
TUBES = [(-6 + i * 10.6) for i in range(4)]  # x of each pair of side tubes, back to front
TILT = 15  # degrees the side tubes point up


def build():
    s = Ship('cruiser', {
        'side': '#6f7d80', 'low': '#7d2c22', 'boot': '#23282a', 'floor': '#74402f', 'house': '#829092', 'pale': '#95a19f',
        'dark': '#2a3031', 'glass': '#18262b', 'tube': '#78878a', 'cap': '#9a3a28', 'steel': '#5d686a', 'white': '#c4c8bb',
        'sooty': '#33373a', 'lid': '#8b9896', 'longlid': '#a3402c', 'wood': '#74402f', 'buff': '#b89a62',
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
    for z in (-1.4, 1.4):
        b.tube('dark', (82, 11.2, z), (74, 10.4, z), .16, n=5)
        b.tube('steel', (74, 9.9, z), (74, 11.2, z), .7, n=8)
    b.box('house', 40.6, 7.6, 0, 18.4, 1.9, 7.4)
    TOP = 9.5
    for i, (x, z, big) in enumerate(HATCHES):
        w = 2.9 if big else 2.6
        b.box('dark', x, TOP, z, w, .06, w)
        lid = s.part(f'hatch_{i}', (x - w / 2, TOP + .1, z))
        lid.box('longlid' if big else 'lid', w / 2, 0, 0, w, .26, w, top=(.94, .94))
        lid.box('steel', .1, .1, 0, .35, .3, w * .7)

    # Bridge block, stepped, with the wide wings of the bridge itself
    b.prism('house', [(29, -5.7), (31, -4.2), (31, 4.2), (29, 5.7), (4, 5.7), (4, -5.7)], D - .2, D + 5.6)
    b.prism('house', [(25, -5.6), (26.4, -4.2), (26.4, 4.2), (25, 5.6), (7, 5.6), (7, -5.6)], D + 5.4, D + 8.4)
    b.prism('house', [(26.5, -8.8), (28.4, -5), (28.4, 5), (26.5, 8.8), (22, 8.8), (22, 5), (9, 5), (9, -5), (22, -5), (22, -8.8)], D + 8.4, D + 11.2)
    b.windows('glass', 28.45, D + 9.6, 0, 9.6, 9)
    for z in (-1, 1): b.windows('glass', 27.5, D + 9.6, z * 6.9, 3.6, 3, turn=-z * 27)
    b.box('pale', 18, D + 11.2, 0, 17, .25, 11)
    b.box('house', 21, D + 11.2, 0, 7, 2.4, 6, top=(.85, .85))
    # Fire control: a drum on the bridge roof, and two smaller ones in its wings
    b.tube('steel', (22, D + 13.4, 0), (22, D + 15.4, 0), 1.5, 1.3)
    fc = s.part('radar_2', (22, D + 15.4, 0))
    fc.tube('white', (-.6, 1.6, 0), (1.5, 1.6, 0), 2, 1.9, n=14)
    fc.box('steel', -1, 0, 0, 1.6, 3, 2.4)
    for z in (-7, 7): b.ball('white', 24, D + 12.4, z, 1.15, n=10)

    # The great pyramid mast: solid sides, stepping in as it climbs, with aerials on every ledge
    M = 11.5
    b.box('house', M, D + 8, 0, 11, 9, 9.4, top=(.72, .72), shift=-.6)
    b.box('pale', M - .6, D + 17, 0, 8.6, .35, 7.4)
    b.box('house', M - .6, D + 17.3, 0, 7.2, 7, 6, top=(.62, .62), shift=-.4)
    b.box('pale', M - 1, D + 24.3, 0, 6, .3, 5)
    b.box('house', M - 1, D + 24.6, 0, 3.8, 3.8, 3.2, top=(.7, .7))
    for z in (-1, 1):
        b.ball('white', M + 1.5, D + 18.7, z * 3.4, 1.05, n=10)
        b.ball('white', M - 3.8, D + 18.7, z * 3.4, 1.05, n=10)
        b.box('steel', M + 3.6, D + 12, z * 4.6, 2.6, 1.8, .6)
        b.tube('steel', (M - 1, D + 21, z * 1.5), (M - 1, D + 22.2, z * 7.6), .16, n=5)
        for k in (4.6, 6, 7.4): b.tube('dark', (M - 1, D + 21.8, z * k), (M - 1, D + 25.6, z * k), .06, n=3)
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
                x += 0
                a, e = (x, y0 + j * .0, zz), (x + l * c, y0 + l * k, zz)
                b.tube('tube', a, e, r, n=14)
                for q in (.06, .3, .54, .78, .96):
                    p = (x + l * q * c, y0 + l * q * k, zz)
                    b.tube('steel', p, (p[0] + .34 * c, p[1] + .34 * k, zz), r * 1.1, n=14)
                b.ball('tube', *a, r * .96, n=12)
                if i == 3 and j == 0:
                    lid = s.part(f'hatch_{10 if z < 0 else 11}', (e[0], e[1] + r, zz))
                    lid.tube('cap', (0, -r, 0), (.42 * c, -r + .42 * k, 0), r * 1.06, r * .8, n=14)
                    b.tube('dark', (e[0] - .05, e[1], zz), (e[0] + .03, e[1] + .01, zz), r * .93, n=14)
                else: b.tube('cap', e, (e[0] + .42 * c, e[1] + .42 * k, zz), r * 1.06, r * .8, n=14)
            b.box('steel', x + 2, D - .1, z * 8.1, 1, 1.5, 4.2)
            b.box('steel', x + 9.6, D - .1, z * (7.7 if i == 3 else 8.1), 1, 3.1, 3.2 if i == 3 else 4.2)

    # Amidships house, twin funnels side by side with a crane between them
    b.box('house', -12, D - .2, 0, 34, 4.2, 11)
    b.box('house', -9, D + 4, 0, 14, 2.4, 9)
    for z in (-1, 1):
        b.box('house', -20, D + 4, z * 3.7, 11, 8.6, 4.2, top=(.82, .86), shift=-.8)
        b.box('sooty', -20.8, D + 12.5, z * 3.7, 8.6, 1.3, 3.4, top=(.94, .9))
        for x in (-23.4, -20.8, -18.2): b.box('dark', x, D + 13.7, z * 3.7, 1.7, .5, 2.4)
        for h in (5.6, 7, 8.4): b.box('dark', -19.8, D + h, z * 5.72, 6.6, .55, .3)
    b.tube('steel', (-13, D + 6.2, 0), (-13, D + 10, 0), .8, .7)
    b.tube('steel', (-13, D + 9.6, 0), (-27.5, D + 12.6, 0), .42, .25, n=6)
    b.tube('dark', (-13, D + 11, 0), (-27, D + 12.8, 0), .06, n=3)
    b.tube('steel', (-13, D + 10, 0), (-13, D + 11.2, 0), .3)
    # Aft mast, a flat search radar and its own light lattice
    b.box('house', -3.2, D + 6.4, 0, 5, 5.4, 5, top=(.7, .7))
    b.mast('steel', -3.2, D + 11.6, 0, 8.4, 3, 1.5, bays=4)
    b.tube('steel', (-3.2, D + 20, 0), (-3.2, D + 21, 0), .5)
    aft = s.part('radar_1', (-3.2, D + 21, 0))
    aft.box('white', .5, .5, 0, .3, 4.4, 6.4, tip=-12)
    aft.box('steel', 0, 0, 0, 1.2, 2.6, 1)
    for i in range(5): aft.box('steel', .72, .9 + i * .85, 0, .1, .1, 6.2)
    for z in (-1, 1): b.tube('dark', (-3.2, D + 18, z * .8), (-3.2, D + 24, z * 3.4), .06, n=3)

    # Aft deck: eight round lids for the air defence drums, then the big ball radar on its tower
    b.box('house', -37.5, D - .2, 0, 17, 1.3, 12)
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
    b.box('house', -51, D - .2, 0, 9, 6.6, 10)
    b.box('house', -51, D + 6.4, 0, 6, 3.2, 6, top=(.8, .8))
    big = s.part('radar_3', (-51, D + 9.6, 0))
    big.box('steel', 0, 0, 0, 3, 1.4, 3)
    big.ball('white', -.8, 3.2, 0, 2.5, n=16)
    big.tube('white', (-.6, 3.2, 0), (-3, 3.4, 0), 2.45, 2.2, n=16)
    # Step down to the flight deck, with the hangar door under it
    b.box('house', -56.5, 5.4, 0, 4, 6, 10)
    b.box('dark', -58.55, 5.5, 0, .1, 4.4, 6.4)
    for i in range(6): b.box('steel', -58.62, 6 + i * .65, 0, .06, .08, 6.4)
    b.tube('white', (-73, 5.62, 0), (-73, 5.68, 0), 5.6, n=28)
    b.tube('floor', (-73, 5.64, 0), (-73, 5.73, 0), 5.2, n=28)
    for z in (-1, 1): b.box('white', -73, 5.72, z * 1.2, 4, .04, .4)
    b.box('white', -73, 5.72, 0, .4, .04, 2.4)

    # Small gatling guns in their round pots, boats, vents, lockers and rafts: the clutter that makes a ship look lived in
    for x, y in ((-11, D + 6.4), (28.7, D + 5.6)):
        for z in (-1, 1):
            zz = z * (3.6 if x < 0 else 2.7)
            b.tube('pale', (x, y, zz), (x, y + 1.4, zz), 1.15, 1.05, n=10)
            b.ball('pale', x, y + 1.4, zz, 1.05, n=10)
            b.tube('dark', (x + .6, y + 1.7, zz + z * .3), (x + 2.4, y + 2.1, zz + z * .7), .2, n=6)
    for z in (-1, 1):
        b.ball('buff', -30, D + 2.6, z * 7.6, 1.1, long=3.6, n=10)
        b.box('steel', -30, D + 2.9, z * 7.6, 6.6, .35, 1.9)
        for x in (-32.6, -27.4): b.tube('steel', (x, D, z * 6.6), (x, D + 4.4, z * 7.6), .16, n=5)
        for x in (-49, -47.2, -45.4): b.tube('white', (x - .7, D + .8, z * 8.4), (x + .7, D + .8, z * 8.4), .45, n=8)
        for i in range(5): b.box('steel', -24 + i * 9.4, D + 4, z * 4.9, 1.1, 1, .8)
        b.box('dark', 12.5, D + 1, z * 5.75, 1.1, 2.1, .1)
        b.box('dark', 24, D + 1, z * 5.75, 1.1, 2.1, .1)
        for x in (8, 11, 16, 19): b.tube('glass', (x, D + 3.7, z * 5.65), (x, D + 3.7, z * 5.76), .28, n=8)
        # anchors
        b.box('dark', 73, 8.6, z * 4.05, 1.9, 1.7, .7, roll=z * -28)
    for x, h in ((-59, 12), (66, 6)):
        b.tube('steel', (x, s.edge(x)[0], 0), (x, s.edge(x)[0] + h, 0), .1, .05, n=4)
    b.tube('steel', (-90, 5.4, 0), (-91.5, 9.4, 0), .08, .05, n=4)

    # The main gun: one big rounded house with two long barrels. A second, small mount watches the stern.
    gun(s, 'gun_bow', 63.5, s.edge(63.5)[0], 3.3, 9.5, .3)
    b.box('house', -55.5, 11.3, 0, 5, .6, 5)
    gun(s, 'gun_stern', -56.4, 11.9, 1.9, 4.6, .17)

    twin_arm(s, 'sam_fore', 54.6, s.edge(54.6)[0])
    twin_arm(s, 'sam_aft', -27.5, D + 4)
    s.number('283', 60, 3.1, 3.4)

    s.ports([x for x in range(-52, 72, 9) if x not in (56, 65)])
    s.rails('pale', -88, -59)
    s.rails('pale', -52, -9)
    s.rails('pale', 48, 88, step=6)
    for z in (-1, 1): b.rail('pale', [(22, D + 11.2, z * 8.7), (26.4, D + 11.2, z * 8.7)])
    for name, at in (('smoke_0', (-20.8, D + 14.4, 3.7)), ('smoke_1', (-20.8, D + 14.4, -3.7)), ('fire_0', (5, D + 6, 0)), ('fire_1', (-34, D + 2, 0))): s.point(name, at)
    s.build()
    return s


def sail(p, x, y, wide, high, way):
    """A curved lattice radar, wide across the ship, facing ahead (way 1) or astern (-1)."""
    n = 6
    at = lambda i, h: (x + way * (.9 * (2 * i / n - 1) ** 2), y + (h - .5) * high, (i / n - .5) * wide)
    for i in range(n):
        p.plate('white', [at(i, .06), at(i + 1, .06), at(i + 1, .94), at(i, .94)], .07)
        for h in (0, 1): p.tube('steel', at(i, h), at(i + 1, h), .1, n=4)
    for i in range(0, n + 1, 2): p.tube('steel', at(i, 0), at(i, 1), .1, n=4)
    p.tube('steel', (0, .6, 0), at(n // 2, .5), .18, n=5)
    p.tube('steel', (x + way * 3, y - high * .3, 0), at(n // 2, 0), .09, n=4)
    p.box('steel', x + way * 3, y - high * .35, 0, .5, .5, wide * .4)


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
    h.box('steel', -r * .3, r * 1.1, r * .3, r * .5, r * .22, r * .4)
    g = s.part(name + '_barrels', (r * .75, r * .62, 0), name)
    for z in (-1, 1):
        zz = z * r * .24
        g.tube('steel', (-r * .1, 0, zz), (barrel * .42, 0, zz), thick * 1.45, thick * 1.3, n=8)
        g.tube('steel', (barrel * .4, 0, zz), (barrel, 0, zz), thick, thick * .85, n=8)
        g.tube('dark', (barrel, 0, zz), (barrel + thick * 2.4, 0, zz), thick * 1.3, n=8)
    s.point(name + '_muzzle', (barrel + thick * 3, 0, 0), name + '_barrels')
