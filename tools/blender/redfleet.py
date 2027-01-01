"""The Eastern ships the Western side shoots at. Crowded, rust-decked and bristling, with everything bolted on top, so they read as
the cruiser's little sisters. Targets only: nothing opens, but the radars turn and the guns follow a missile."""
import math
from fleet_shapes import Ship, curve, sail, signs
from fleet import RED, bar_radar, clip, rafts

GREY = {**RED, 'side': '#6f7d80', 'low': '#7d2c22', 'boot': '#23282a', 'floor': '#74402f', 'roof': '#6b4336', 'house': '#829092', 'pale': '#95a19f', 'steel': '#5d686a',
        'tube': '#78878a', 'cap': '#9a3a28', 'white': '#c4c8bb', 'sooty': '#33373a', 'mark': '#c9ccbf', 'dark': '#2a3031'}


def twin(s, name, x, y, r=1.5, barrel=4, thick=.12):
    """A round twin gun, all in one piece. It always faces ahead here; the game turns it."""
    s.body.tube('steel', (x, y - .3, 0), (x, y + .25, 0), r * 1.12, n=16)
    h = s.part(name, (x, y + .25, 0))
    h.tube('pale', (0, 0, 0), (0, r * .62, 0), r, r * .98, n=16, caps=False), h.ball('pale', 0, r * .6, 0, r * .98, squash=.62, n=16, dome=True)
    h.box('dark', r * .8, r * .3, 0, r * .4, r * .6, r * .8)
    h.box('steel', -r * .9, r * .1, 0, .3, r * .7, r * .7), h.box('steel', -r * .2, r * 1.05, r * .3, r * .5, r * .25, r * .4)
    for z in (-.22, .22):
        h.tube('steel', (r * .6, r * .62, z * r), (r + barrel * .4, r * .7, z * r), thick * 1.5, n=8)
        h.tube('steel', (r + barrel * .35, r * .69, z * r), (r + barrel, r * .8, z * r), thick, thick * .85, n=7)
        h.tube('dark', (r + barrel, r * .8, z * r), (r + barrel + .35, r * .81, z * r), thick * 1.4, n=7)


def drum_radar(s, name, x, y, r=1.1):
    """A fire control radar: a fat drum on a yoke, as on the cruiser's bridge roof."""
    s.body.tube('steel', (x, y, 0), (x, y + .7, 0), r * .75, r * .65, n=10)
    p = s.part(name, (x, y + .7, 0))
    p.tube('white', (-r * .3, r * .95, 0), (r * .75, r * .95, 0), r, r * .95, n=18), p.tube('steel', (r * .7, r * .95, 0), (r * 1.35, r * .95, 0), .1, .07, n=5)
    p.tube('steel', (r * .5, r * .95, 0), (r * .8, r * .95, 0), r * 1.02, r, n=18, caps=False)
    p.box('steel', -r * .5, 0, 0, r * .8, r * 1.7, r * 1.2, top=(.7, .9))
    for z in (-1, 1): p.tube('white', (0, r * 1.95, z * r * .6), (r * .6, r * 1.95, z * r * .6), r * .27, r * .3, n=9), p.box('steel', -r * .1, 0, z * r, r * .5, r * 1.1, .16)


def pot(b, x, y, z, way=1):
    """A small gatling gun in its round pot. It doesn't move."""
    b.tube('steel', (x, y, z), (x, y + .25, z), 1, n=12), b.tube('pale', (x, y + .2, z), (x, y + 1.1, z), .84, .8, n=12), b.ball('pale', x, y + 1.1, z, .8, n=12, dome=True)
    b.tube('dark', (x + way * .4, y + 1.3, z), (x + way * 1.8, y + 1.6, z), .14, n=7), b.box('steel', x - way * .7, y + .3, z, .4, .7, .7)


def launch_tube(b, x, y, z, long, r, tilt, paint='tube', turn=0, way=1, n=14):
    """One fat ribbed launch tube with a domed back and a red cap. (x, y, z) is its back end."""
    c, k, t = math.cos(math.radians(tilt)) * way, math.sin(math.radians(tilt)), math.sin(math.radians(turn))
    at = lambda q: (x + long * q * c, y + long * q * k, z + long * q * t)
    b.tube(paint, at(0), at(1), r, n=n), b.ball(paint, *at(0), r * .96, n=n)
    for q in (.05, .28, .52, .76, .95): b.tube('steel', at(q), at(q + .3 / long), r * 1.1, n=n)
    b.tube('cap', at(1), at(1 + .35 / long), r * 1.05, r * .78, n=n)


def mooring(s, xs):
    for x in xs:
        y, w = s.edge(x)
        for z in (-1, 1): s.body.bitts(x, y, z * max(.5, w - .6))


def patrol():
    """The guard ship you meet again and again: long raked bow, a box of four missiles ahead of a stepped bridge, one squat funnel."""
    s = Ship('patrol', GREY)
    L = 52
    s.hull(bow=lambda y: clip(L - 7, y, 1), stern=lambda y: -L + max(0, -y) * 1.3 - y * .1, keel=curve([(0, -1.6), (.15, -3.4), (.4, -4.2), (.9, -4), (1, -3)]),
           deck=lambda k: 3.4 if k < .16 else 5.2 + 2.6 * max(0, (k - .5) / .5) ** 1.7, beam=curve([(0, 5), (.15, 5.8), (.4, 6.3), (.6, 6.2), (.78, 5), (.9, 2.9), (.97, 1.2), (1, .3)]),
           water=curve([(0, 4), (.2, 5.5), (.5, 5.9), (.7, 4.5), (.85, 2.3), (.95, .8), (1, .1)]), n=40, bulb=.5)
    b, D = s.body, 5.2
    e = lambda x: s.edge(x)[0]

    # Foredeck: breakwater, the twin gun, then four missiles in one big tipped box
    for z in (-1, 1): b.plate('house', [(38.4, e(38), 0), (36, e(36), z * 3.6), (36, e(36) + .9, z * 3.6), (38.4, e(38) + 1, 0)], .12)
    s.foredeck(41.4, 4)
    twin(s, 'gun_0', 31.6, e(31.6), 1.75, 4.6, .14)
    b.box('steel', 23.4, e(23) - .1, 0, 5.4, .9, 4.6, top=(.9, .9))
    for z in (-1.75, -.59, .59, 1.75): launch_tube(b, 19.9, e(21) + 1.3, z, 8.2, .54, 13, n=12)
    for x, h in ((21.4, 1.2), (25.6, 2)): b.box('steel', x, e(23) + .5, 0, .5, h, 5.1), b.box('steel', x, e(23) + h + 1.05, 0, .5, .3, 5.1)
    for z in (-1, 1): b.plate('house', [(20, e(20), z * 2.75), (27.4, e(27), z * 2.75), (27.4, e(27) + 2.6, z * 2.75), (20, e(20) + 1, z * 2.75)], .1)
    b.plate('steel', [(18.9, e(19), -2.8), (18.9, e(19), 2.8), (17.9, e(18) + 2.4, 2.8), (17.9, e(18) + 2.4, -2.8)], .14)  # blast screen
    b.reel(35, e(35), 1.8, wide=1.2, r=.45), b.vent(34.6, e(34.6), -2.2, .9, .3), b.locker(28.6, e(28.6), 3.6, 1.6, .8, .8), b.locker(28.8, e(28.8), -3.6, 1.6, .8, .8)

    # Bridge: three stepped floors, wide wings, then the drum radar on its roof
    b.prism('house', [(15.4, -4.4), (16.8, -3), (16.8, 3), (15.4, 4.4), (0, 4.9), (0, -4.9)], D - .2, D + 2.8)
    b.block(7.4, D - .2, 0, 15, 3, 9.9, skip='fa', rail='', clutter=0, lip=0, busy=1.3)
    b.box('roof', 8.2, D + 2.75, 0, 17.4, .12, 10.2)
    b.rail('pale', [(.2, D + 2.85, -4.9), (15.4, D + 2.85, -4.5), (16.8, D + 2.85, -3), (16.8, D + 2.85, 3), (15.4, D + 2.85, 4.5), (.2, D + 2.85, 4.9)], gap=2)
    b.block(7.6, D + 2.8, 0, 12.4, 2.6, 7.6, busy=1.2, clutter=.3, open=((10, 5),))
    b.prism('house', [(13, -6), (14.4, -3.6), (14.4, 3.6), (13, 6), (10, 6), (10, 3.7), (4.4, 3.7), (4.4, -3.7), (10, -3.7), (10, -6)], D + 5.4, D + 8)
    b.bridge(14.4, D + 5.4, 7, 2.6, n=8)
    for z in (-1, 1):
        b.windows('glass', 13.75, D + 6.6, z * 4.8, 2.3, 2, turn=-z * 30)
        b.box('glass', 11.6, D + 6.5, z * 6.01, 1.5, .85, .1), b.door(8.4, D + 5.5, z * 3.7, 0, z), b.scuttle(6.4, D + 7, z * 3.7, 0, z), b.scuttle(5.2, D + 7, z * 3.7, 0, z)
        b.tube('steel', (11.6, D + 5.4, z * 5.6), (11.6, D + 3.4, z * 3.8), .1, n=4), b.searchlight(11, D + 8.1, z * 5)
        for i in range(3): b.scuttle(4.4 + i * 2.6, D + 4.5, z * 3.8, 0, z)
    for i in (-1, 0, 1): b.scuttle(16.8, D + 1.7, i * 1.9, 1, 0), b.scuttle(13.8, D + 4.3, i * 1.9, 1, 0)
    b.box('roof', 9.2, D + 8, 0, 10.4, .16, 8)
    b.rail('pale', [(4.4, D + 8.1, -3.8), (14, D + 8.1, -3.8), (14, D + 8.1, 3.8), (4.4, D + 8.1, 3.8)], gap=2)
    drum_radar(s, 'radar_1', 11.4, D + 8.1, 1.15)
    for z in (-2.8, 2.8): b.ball('white', 7.6, D + 8.9, z, .75, n=12), b.tube('steel', (7.6, D + 8, z), (7.6, D + 8.5, z), .5, n=9)

    # Mast: a solid foot, then a heavy lattice crowded with aerials, and the curved lopsided search sail on top
    M = 4.6
    b.box('house', M, D + 8, 0, 4.6, 3.6, 4.2, top=(.7, .7)), b.door(M - 2, D + 8.1, 0, -1, 0)
    b.mast('steel', M, D + 11.4, 0, 8.6, 3, 1.5, thick=.14, bays=4)
    b.grating('steel', M, D + 11.5, 0, 4.4, 4.4), b.grating('steel', M + .4, D + 15.4, 0, 3.6, 3.4), b.grating('steel', M, D + 19.9, 0, 2.6, 2.6)
    for z in (-1, 1):
        b.drum(M + 1.4, D + 11.6, z * 1.6, .45, .9), b.drum(M + 1, D + 15.5, z * 1.2, .34, .7), b.box('steel', M - 1, D + 12, z * 1.9, .9, 1, .4)
        b.tube('steel', (M, D + 14.4, z * .9), (M, D + 15, z * 3.4), .09, n=4)
        for q in (2.2, 3.2): b.tube('dark', (M, D + 14.6, z * q), (M, D + 16.6, z * q), .05, n=3)
        b.wire((M, D + 17.6, z * 3), (13, D + 8.2, z * 3.6)), b.wire((M, D + 17.6, z * 2), (-11, D + 9.6, z * 1.4), .5, steps=5)
        b.whip(1, D + 2.9, z * 4.4, 8, (-1.4, z * .9))
    b.yard(M, D + 17.6, 0, 3.4, 3)
    b.tube('steel', (M, D + 20, 0), (M, D + 20.8, 0), .45, n=9)
    top = s.part('radar_0', (M, D + 20.8, 0))
    sail(top, .9, 1.5, 6, 2.5, 1), sail(top, -.9, 1.3, 4, 1.4, -1)
    top.box('steel', 0, 0, 0, 2, .7, 1)
    b.tube('steel', (M - 1.6, D + 19.8, 0), (M - 1.8, D + 26.4, 0), .12, .05, n=4)

    # Waist: torpedo tubes swung out each side, boats, and the squat sloping funnel
    b.block(-9.6, D - .2, 0, 17, 3, 9, busy=1.1, clutter=.4, open=((-10, 4.5), (-2.4, 2)))
    b.box('house', -10, D + 2.8, 0, 7.4, 5.4, 5.4, top=(.76, .8), shift=-.9)
    b.box('sooty', -10.9, D + 8.1, 0, 5.4, .9, 4.2, top=(.94, .9))
    b.box('band', -10.66, D + 6.3, 0, 6.1, .7, 4.72, top=(.98, .98))
    for x in (-12.4, -10.9, -9.4): b.tube('sooty', (x, D + 8.9, 0), (x - .25, D + 9.9, 0), .62, .58, n=11), b.disc('dark', (x - .26, D + 9.92, 0), (-.2, 1, 0), .5, 11)
    for z in (-1, 1):
        b.louvre(-9, D + 3.3, z * 2.6, 0, z, 3, 1.3), b.ladder(-12.2, D + 2.8, z * 2.5, 0, z, 4.6), b.tube('steel', (-6.9, D + 2.9, z * 2), (-8, D + 8, z * 1.6), .12, n=5)
        b.boat(-3.6, D + 1.4, z * 5.7, z, 5.6, paint='pale')
        b.tube('steel', (-15, D - .1, z * 5.2), (-15, D + .5, z * 5.2), .6, n=10)
        for dz in (-.55, 0, .55):
            b.tube('tube', (-17.9, D + .85 + (dz == 0) * .5, z * 5.1 + dz), (-12, D + .85 + (dz == 0) * .5, z * 5.1 + dz), .3, n=9)
            b.disc('cap', (-11.98, D + .85 + (dz == 0) * .5, z * 5.1 + dz), (1, 0, 0), .26, 9)
    b.mast('steel', -17, D + 2.8, 0, 6.6, 1.8, 1, thick=.1, bays=4), b.grating('steel', -17, D + 9.4, 0, 2, 2.2)
    bar_radar(s, 'radar_2', -17, D + 9.5, 2.6)
    b.tube('steel', (-17.4, D + 8, 0), (-20.6, D + 9.8, 0), .07, .05, n=4)

    # After house with pots and a second drum, then the raised gun and the low, cluttered stern
    b.block(-25.6, D - .2, 0, 13, 3, 8.6, busy=1.2, clutter=.5, open=((-23, 2.4), (-29.6, 3)), skip='a')
    b.box('house', -23, D + 2.8, 0, 3.4, 1.5, 3.4, top=(.85, .85)), drum_radar(s, 'radar_3', -23, D + 4.3, .9)
    for z in (-1, 1): pot(b, -26.4, D + 2.9, z * 2.9, -1)
    b.tube('house', (-29.9, D + 2.7, 0), (-29.9, D + 3.4, 0), 2, n=18), twin(s, 'gun_1', -29.9, D + 3.4, 1.5, 3.8, .12)
    S = 3.4
    b.box('house', -35.1, S - .1, 0, .3, 2, 10.6), b.door(-35.3, S, 2.6, -1, 0), b.door(-35.3, S, -2.6, -1, 0)
    for z in (-1, 1):  # rails of depth charges, and the towed-gear winch between them
        b.box('steel', -45, S, z * 3.6, 10, .3, 1.3)
        for i in range(8): b.tube('dark' if i % 4 else 'band', (-41 - i * 1.15, S + .75, z * 3.6 - .55), (-41 - i * 1.15, S + .75, z * 3.6 + .55), .46, n=9)
        b.ladder(-35.3, S, z * 4.4, -1, 0, 2)
    b.tube('steel', (-43, S + 1.3, -1.4), (-43, S + 1.3, 1.4), 1, n=12)
    for z in (-1.5, 1.5): b.tube('crane', (-43, S + 1.3, z - .1), (-43, S + 1.3, z + .1), 1.4, n=12)
    b.tube('crane', (-48, S, 1.4), (-51.6, S + 3, .5), .16, n=5), b.tube('crane', (-48, S, -1.4), (-51.6, S + 3, -.5), .16, n=5), b.tube('dark', (-43, S + 2.2, 0), (-51.6, S + 3, 0), .05, n=3)
    b.reel(-38, S, 2.6, wide=1.1, r=.42), b.locker(-38, S, -3, 1.8, .9, .9), b.vent(-37, S, 0, 1, .3)
    rafts(b, (1.4, -.2), D + 2.9, 3.9), rafts(b, (-19.4, -20.9), D - .1, 5)

    s.trim(drops=(.9, 4.3)), s.ports([x for x in range(-30, 34, 4)], 1.9, .18), s.spurs(range(-46, 42, 7)), s.anchor(39, 2, .8)
    s.rails('pale', -51, -36, 3.6), s.rails('pale', 17.5, 50, 3.6)
    mooring(s, (-49.4, -36.6, 17.6, 37.4))
    s.number('814', 29, 2, 2.3, 'mark')
    b.tube('steel', (-51.3, S, 0), (-52.4, S + 3.8, 0), .07, n=4)
    signs(s, sides=(12.6, D + 7, 6.1), masthead=(M + 1, D + 18.8), top=(M - 1.8, D + 26.5), pennant=(M - 1.8, D + 24.8), ensign=(-52.3, S + 3.2), stern=(-51.2, S + 1.6),
          deck=((17, D + 4.6), (-32.2, D + 2.4), (-.2, D + 4.6), (2, D + 2.2, 5), (2, D + 2.2, -5)))
    for n, at in (('smoke_0', (-10.9, D + 10, 0)), ('fire_0', (4, D + 5, 0)), ('fire_1', (-24, D + 3, 0))): s.point(n, at)
    s.build()
    return s


def raider():
    """A fast missile boat: four fat tubes as long as half the hull, tipped up and splayed out, and a ball on the mast."""
    s = Ship('raider', GREY)
    s.hull(bow=lambda y: clip(23.6, y, 1.15), stern=lambda y: -28 - y * .1 + max(0, -y) * .5, keel=curve([(0, -1.3), (.3, -2.2), (.8, -2.4), (1, -1.6)]),
           deck=lambda k: 3 + 1.7 * max(0, (k - .45) / .55) ** 1.5, beam=curve([(0, 4.7), (.4, 5.1), (.62, 4.9), (.8, 3.3), (.93, 1.4), (1, .2)]),
           water=curve([(0, 4.1), (.4, 4.4), (.65, 3.2), (.85, 1.3), (1, .1)]), n=34)
    b, D = s.body, 3
    e = lambda x: s.edge(x)[0]
    # A rounded turtleback bridge, low and far forward, with small armoured windows
    b.block(1, D - .2, 0, 20, 2.3, 4.6, top=(.97, .9), busy=1.2, clutter=.3, rail='', open=((6, 5), (-3, 3.4), (1, 2)))
    b.box('house', 6, D + 2, 0, 7.4, 2.4, 4.4, top=(.72, .84), shift=-.7)
    b.box('roof', 5.3, D + 4.38, 0, 5.6, .12, 3.9)
    b.bridge(8.65, D + 1.95, 3.9, 2.3, n=5, glass=.65, lean=-.5)
    for z in (-1, 1):
        for i in range(3): b.box('glass', 7.3 - i * 1.3, D + 3.2, z * 2.03, .9, .6, .1, roll=z * -8)
        b.door(3.2, D + 2.05, z * 2.15, 0, z), b.box('steel', 2.4, D + 2.9, z * 2.1, .6, .7, .3)
    b.rail('pale', [(2.6, D + 4.5, -1.8), (7.8, D + 4.5, -1.8), (7.8, D + 4.5, 1.8), (2.6, D + 4.5, 1.8)], .9, 1.5)
    b.searchlight(7, D + 4.5, 1.1), b.whip(3, D + 4.4, -1.6, 5.4, (-.8, -.4)), b.whip(-1.4, D + 2.1, 2, 6.4, (-1, .6))
    # Mast: short and thick, the ball forward on its own shelf
    b.box('house', .8, D + 2, 0, 2.6, 3.4, 2.4, top=(.7, .7))
    b.mast('steel', .8, D + 5.2, 0, 5.6, 1.7, .9, thick=.1, bays=4)
    b.grating('steel', 1.8, D + 6.6, 0, 3.4, 2.4, high=.8), b.grating('steel', .8, D + 10.8, 0, 1.6, 1.8, high=.7)
    b.tube('steel', (2.6, D + 6.7, 0), (2.6, D + 7.2, 0), .7, n=10), b.ball('white', 2.6, D + 8.3, 0, 1.25, n=16), b.tube('steel', (2.6, D + 7.5, 0), (2.6, D + 7.62, 0), 1.1, 1.14, n=16, caps=False)
    bar_radar(s, 'radar_0', .8, D + 10.9, 3)
    b.yard(.8, D + 9.4, 0, 2.2, r=.07)
    b.tube('steel', (0, D + 10.6, 0), (-.2, D + 14.6, 0), .09, .04, n=4)
    for z in (-1, 1): b.drum(.4, D + 6.7, z * .95, .26, .5), b.wire((.8, D + 9.4, z * 2), (7.2, D + 4.6, z * 1.6), r=.018), b.wire((.8, D + 9.4, z * 1.8), (-13, D + 3, z * 1), .2, r=.018, steps=3)
    # The four tubes
    for z in (-1, 1):
        for x, y, zz in ((-16.6, D + 1.35, 3.3), (-5.2, D + 1.35, 3.45)):
            launch_tube(b, x, y, z * zz, 9.6, 1.12, 11, turn=z * 3.5, n=16)
            for q, h in ((1.6, .6), (7, 1.7)): b.box('steel', x + q, D - .1, z * (zz + q * .06), .6, h, 2.3, top=(1, .8))
            b.plate('steel', [(x - 1.4, D, z * (zz - 1)), (x - 1.4, D, z * (zz + 1)), (x - 2.3, D + 1.9, z * (zz + 1)), (x - 2.3, D + 1.9, z * (zz - 1))], .1)
    # Engine casing with grilles, exhausts out of the stern, the after radar drum and gun
    b.block(-13.6, D - .1, 0, 9, 1.7, 2.7, doors=0, ports=0, rail='', clutter=.4, busy=1.2, open=((-16, 2.4),))
    b.box('house', -16, D + 1.5, 0, 2.2, 1.6, 2, top=(.8, .8)), drum_radar(s, 'radar_1', -16, D + 3.1, .8)
    for i in range(3): b.box('dark', -10.6 - i * 1.1, D + 1.72, 0, .7, .1, 1.8)
    b.box('sooty', -4.6, D + 2, 0, 2.4, 1.3, 2.4, top=(.8, .8))
    for z in (-.6, .6): b.tube('dark', (-4.8, D + 3.2, z), (-5.1, D + 3.8, z), .36, n=8)
    for z in (-2.4, 0, 2.4): b.tube('sooty', (-27.9, 1.3, z), (-28.5, 1.25, z), .5, n=10), b.disc('dark', (-28.52, 1.25, z), (-1, 0, 0), .4, 10)
    twin(s, 'gun_0', 14.4, e(14.4), 1.25, 3.2, .1), twin(s, 'gun_1', -21.6, D, 1.25, 3.2, .1)
    for z in (-1, 1): b.box('steel', -25.4, D, z * 3, 1.5, .8, 1.2, tip=20), [b.tube('dark', (-25.6 + i * .4, D + .7, z * 3 - .3 + j * .3), (-25.9 + i * .4, D + 1.3, z * 3 - .3 + j * .3), .11, n=6) for i in range(3) for j in range(3)]  # smoke pots
    b.reel(-25.6, D, 0, wide=1, r=.35), b.raft(-18.6, D, 2.6), b.raft(-18.6, D, -2.6), b.vent(10.8, e(10.8), 1.3, .7, .25), b.locker(11.2, e(11.2), -1.5, 1.2, .7, .8), b.vent(18.4, e(18.4), 0, .6, .24)
    s.trim(drops=(.8,)), s.rails('pale', -27.4, -19.6, 2.6, .15), s.rails('pale', 9.6, 24, 3, .15), s.ports(range(-4, 16, 4), 1.1, .17), s.spurs(range(-25, 20, 6), .5), s.anchor(20, 1.3, .45)
    mooring(s, (-24, 9.4, 19))
    b.tube('steel', (-27.8, D, 0), (-28.8, D + 3.2, 0), .06, n=3)
    s.number('67', 11.6, 1, 1.35, 'mark')
    signs(s, sides=(5.6, D + 4.6, 2), masthead=(1.6, D + 10), top=(-.2, D + 14.7), pennant=(-.15, D + 13.2), ensign=(-28.7, D + 2.7), stern=(-27.7, D + 1.5), deck=((-8.8, D + 2.4), (10.4, D + 2)))
    for n, at in (('smoke_0', (-5, D + 4, 0)), ('fire_0', (1, D + 2.4, 0)), ('fire_1', (-13, D + 2, 0))): s.point(n, at)
    s.build()
    return s


def tender():
    """The supply ship that keeps the others firing: slab sides, a tall old house amidships, a big crane, and reloads lashed on deck. Unarmed."""
    s = Ship('tender', {**GREY, 'side': '#59656a', 'house': '#8c9790', 'pale': '#a3aaa0', 'crane': '#a9772f'})
    s.rusty = {'side': 1.3, 'house': 1.2, 'crane': 1.3}
    s.hull(bow=lambda y: clip(39, y, .75), stern=lambda y: -45 + max(0, -y) * 1.3 - y * .06, keel=curve([(0, -2.2), (.15, -4.6), (.9, -4.8), (1, -3.6)]),
           deck=lambda k: 5.6 + (2.2 if k > .84 else 0) + 1.4 * max(0, (k - .6) / .4) ** 1.6, beam=curve([(0, 6), (.1, 7), (.25, 7.5), (.75, 7.5), (.88, 5.4), (.96, 2.6), (1, .4)]),
           water=curve([(0, 5), (.18, 7), (.7, 7.1), (.85, 4), (.95, 1.3), (1, .1)]), n=34)
    b, D = s.body, 5.6
    e = lambda x: s.edge(x)[0]
    # Working deck forward: an open hold, missiles in wooden cradles, the crane that lifts them
    b.box('steel', 23, D - .1, 0, 12.6, 1.1, 6.6), b.box('dark', 23, D + .95, 0, 11.8, .1, 5.8)
    for i in range(3): b.box('roof', 19 + i * 1.5, D + 1 + i * .3, 0, 3.4, .3, 6.4)  # hatch boards slid back in a stack
    launch_tube(b, 20.4, D + 1.5, -1.6, 8, .72, 2, 'pale')
    for x0, z in ((13.6, -5.6), (23.6, -5.3), (13.6, 5.6), (23.2, 5.2)):
        launch_tube(b, x0, D + 1.05, z, 7.6, .66, 0, n=12)
        for q in (1.4, 6): b.box('wood', x0 + q, D, z, .5, .7, 1.9), b.box('rope', x0 + q + .5, D + .1, z, .1, 1.68, 1.5, top=(1, .5))
    b.tube('crane', (14.4, D, 0), (14.4, D + 7.4, 0), 1.15, 1, n=14), b.box('crane', 14.4, D + 7.2, 0, 3, 2.4, 2.8), b.box('glass', 15.95, D + 8.1, 0, .1, 1.1, 2), b.box('steel', 12.2, D + 7.4, 0, 1.6, 1.8, 2.6)
    for z in (-.7, .7):  # the jib, a box lattice
        for h in (0, 1): b.tube('crane', (15.6, D + 8.2 + h * 1.1, z), (32.4, D + 14.6 + h * .5, z * .5), .13, n=5)
        for i in range(10): b.tube('crane', (15.6 + i * 1.68, D + 8.2 + i * .64 + (i % 2) * 1.05, z * (1 - i * .05)), (17.28 + i * 1.68, D + 8.84 + i * .64 + (1 - i % 2) * 1, z * (.95 - i * .05)), .07, n=3)
    for i in range(1, 10): b.tube('crane', (15.6 + i * 1.68, D + 8.2 + i * .64, -.7 * (1 - i * .05)), (15.6 + i * 1.68, D + 8.2 + i * .64, .7 * (1 - i * .05)), .07, n=3)
    b.tube('crane', (14, D + 9.6, 0), (12.6, D + 13, 0), .22, n=6), b.tube('dark', (12.6, D + 13, 0), (32.4, D + 15, 0), .06, n=3), b.tube('dark', (12.6, D + 13, 0), (11.8, D + 9, 0), .06, n=3)
    b.tube('dark', (32.5, D + 14.6, 0), (32.5, D + 6, 0), .05, n=3), b.box('band', 32.5, D + 5, 0, .6, 1.1, .5)
    # House amidships, four floors
    b.block(-2, D - .2, 0, 21, 3.1, 13, busy=1.2, clutter=.4, open=((-1, 9.4),))
    b.block(-.4, D + 2.9, 0, 16, 2.8, 11.4, busy=1, clutter=.4, open=((-.4, 7.4),))
    b.block(1.4, D + 5.7, 0, 11.4, 2.7, 10, busy=.9, clutter=0)
    b.box('house', 3, D + 8.4, 0, 7.4, 2.8, 12.6), b.bridge(6.7, D + 8.4, 11.8, 2.8, n=9)
    for z in (-1, 1):
        for i in range(3): b.box('glass', 5.6 - i * 1.7, D + 9.6, z * 6.31, 1.3, .9, .1)
        b.door(.2, D + 8.5, z * 6.3, 0, z), b.box('pale', 3.4, D + 10.6, z * 6.5, 6.6, .12, .5), b.searchlight(5.4, D + 11.4, z * 4.4)
    b.box('roof', 3, D + 11.2, 0, 8, .14, 13.2), b.rail('pale', [(-.8, D + 11.3, -6.3), (6.6, D + 11.3, -6.3), (6.6, D + 11.3, 6.3), (-.8, D + 11.3, 6.3), (-.8, D + 11.3, -6.3)], gap=2)
    b.drum(1, D + 11.3, 3.4, .7, 1.2), b.drum(1, D + 11.3, -3.4, .5, 1)
    b.mast('steel', 2.6, D + 11.2, 0, 9, 2, .9, thick=.12, bays=5), b.grating('steel', 3.2, D + 15, 0, 2.8, 2.2, high=.8), b.tube('steel', (2.6, D + 20, 0), (2.5, D + 24.4, 0), .1, .05, n=4)
    bar_radar(s, 'radar_0', 3.8, D + 15.1, 3.2), b.yard(2.6, D + 18, 0, 3, 3)
    for z in (-1, 1): b.wire((2.6, D + 20, 0), (-21, D + 11, z * 2.6), .5, steps=5), b.wire((2.6, D + 18, z * 2.6), (6, D + 11.5, z * 5.8)), b.whip(-.4, D + 11.2, z * 5.4, 6.4, (-.8, z * .5))
    # Funnel, tall and sooty, then the after deck with a gantry, cable drums and a workshop
    b.tube('house', (-7.6, D + 5.6, 0), (-8.2, D + 13, 0), 2, 1.8, n=18), b.tube('band', (-8, D + 10.4, 0), (-8.1, D + 11.6, 0), 1.96, 1.9, n=18), b.tube('sooty', (-8.2, D + 12.9, 0), (-8.3, D + 13.7, 0), 1.84, 1.76, n=18)
    for z in (-.7, .7): b.tube('sooty', (-8.3, D + 13.5, z), (-8.5, D + 14.7, z), .42, n=9)
    b.ladder(-9.9, D + 5.8, 0, -1, 0, 6.4), b.tube('steel', (-5.7, D + 5.7, .8), (-6.4, D + 12.4, .8), .14, n=5)
    for z in (-1, 1): b.boat(-4.6, D + 4.6, z * 6.6, z, 6.8, paint='buff', davit='pale'), b.raft(-11, D + 3, z * 5), b.raft(5.4, D + 5.8, z * 5)
    for z in (-1, 1): b.tube('crane', (-20.4, D, z * 5.6), (-21, D + 10.6, z * 3), .34, n=8), b.tube('crane', (-26, D, z * 5.6), (-21.2, D + 10.2, z * 3.1), .2, n=6), b.ladder(-20.1, D, z * 5.9, 0, z, 6)
    b.tube('crane', (-21, D + 10.6, -3.6), (-21, D + 10.6, 3.6), .4, n=8)
    for z, t in ((-1.5, 31), (1.5, 29)): b.tube('crane', (-21.4, D + 1.4, z), (-t, D + 9.4, z * 1.8), .22, .14, n=6), b.tube('dark', (-21, D + 10.6, z), (-t, D + 9.4, z * 1.8), .05, n=3), b.tube('dark', (-t, D + 9.4, z * 1.8), (-t, D + 3.4, z * 1.8), .04, n=3)
    b.block(-37, D - .1, 0, 9, 2.7, 9, busy=1.2, clutter=.7, doors=1)
    b.box('steel', -28.4, D - .1, 0, 7, .9, 5.4), b.box('roof', -28.4, D + .8, 0, 7.2, .14, 5.6)
    for i in range(5): b.tube('band' if i % 2 else 'crane', (-16 - i * .1, D, -5.9 + i * 1.3), (-16 - i * .1, D + 1.2, -5.9 + i * 1.3), .52, n=9)
    b.box('wood', -15.6, D, 4, 3, 1.7, 2.6), b.box('wood', -15.2, D + 1.7, 4.2, 2, 1, 1.8), b.box('cover', -25.6, D, 5.9, 4.6, 1.3, 1.9, top=(.8, .7)), b.box('cover', -25.6, D, -5.9, 4.6, 1.3, 1.9, top=(.8, .7))
    b.reel(-42.6, D, 2.4, wide=1.4, r=.55), b.reel(-42.6, D, -2.4, 'dark', 1.4, .55), b.vent(-31.4, D + 2.6, 0, 1.2, .4)
    s.foredeck(36, 4), b.vent(31, e(31), 3, 1, .34), b.locker(31, e(31), -3.4, 1.6, 1, .9)
    s.trim(drops=(1, 3.7)), s.ports(range(-38, 30, 3), 1.9, .2), s.ports(range(-32, 24, 4), 3.9, .18), s.spurs(range(-40, 36, 7)), s.anchor(35.6, 2.7, .85)
    s.rails('pale', -44, -13, 3.6), s.rails('pale', 9.5, 29, 3.6), s.rails('pale', 32.6, 44, 3)
    mooring(s, (-41.6, -14, 10.4, 33))
    for i in range(10):  # tyres hung along her sides, for ships lying against her
        for z in (-1, 1): x = -35 + i * 6.4; b.tube('dark', (x, 2.4, z * (s.side(x, 2.4) - .05)), (x, 2.4, z * (s.side(x, 2.4) + .36)), .6, n=9), b.tube('rope', (x, 2.9, z * (s.side(x, 3) + .1)), (x, D, z * (s.side(x, D) + .06)), .05, n=3)
    b.tube('steel', (-45, D, 0), (-46, D + 3.6, 0), .07, n=4)
    s.number('PM9', 27, 2.5, 1.8, 'mark')
    signs(s, sides=(4, D + 10, 6.6), masthead=(3.5, D + 19), top=(2.5, D + 24.5), pennant=(2.5, D + 22.8), ensign=(-45.9, D + 3.1), stern=(-45, D + 1.7), deck=((9, D + 4.6), (-13, D + 4.6), (-32, D + 2.2), (15.9, D + 7), (-21, D + 9.8)))
    for n, at in (('smoke_0', (-8.5, D + 14.8, 0)), ('fire_0', (-3, D + 5, 0)), ('fire_1', (22, D + 2, 0))): s.point(n, at)
    s.build()
    return s


def launchbarge():
    """A river barge turned into a launcher: a flat rusty pontoon with two truck launchers chained down, a radar hut, nets and sandbags."""
    s = Ship('launchbarge', {**GREY, 'side': '#5c5a50', 'low': '#5a2b22', 'floor': '#6d4536', 'house': '#8a8f78', 'pale': '#a09f86', 'army': '#59624a', 'net': '#565c3d', 'sand': '#a08a5c', 'rusty': '#7a4a32'})
    s.rusty = {'side': 1.8, 'low': 1.5, 'house': 1.3, 'army': .6, 'net': .2, 'sand': .2}
    s.hull(bow=lambda y: 31 + y * 1.1, stern=lambda y: -32.6 - y * .5, keel=lambda k: -1.5 + 1.1 * max(0, abs(k - .5) - .4) / .1, deck=lambda k: 1.9,
           beam=curve([(0, 6), (.06, 6.5), (.92, 6.5), (1, 5.6)]), water=curve([(0, 5.9), (.06, 6.4), (.92, 6.4), (1, 5.4)]), n=20)
    b, D = s.body, 1.9
    # Two eight-wheeled launchers, each with a pair of tubes raised and leaning over the cab
    for x0, tilt in ((3, 32), (17, 24)):
        b.box('army', x0, D + 1, 0, 11, .6, 2.6), b.box('dark', x0, D + .7, 0, 10.4, .35, 1.6)
        for i in range(4):
            for z in (-1, 1): q = (-4, -2.4, 2, 3.6)[i]; b.tube('dark', (x0 + q, D + .7, z * 1.05), (x0 + q, D + .7, z * 1.6), .68, n=12), b.disc('army', (x0 + q, D + .7, z * 1.62), (0, 0, z), .32, 9)
        b.box('army', x0 + 4.6, D + 1.5, 0, 2, 1.9, 2.7, top=(.8, .94)), b.box('glass', x0 + 5.5, D + 2.5, 0, .1, .7, 2.1, tip=-10), b.box('glass', x0 + 4.7, D + 2.5, 1.33, 1, .6, .1), b.box('glass', x0 + 4.7, D + 2.5, -1.33, 1, .6, .1)
        for z in (-.95, .95): launch_tube(b, x0 - 5, D + 2.1, z, 10.6, .78, tilt, 'army')
        for z in (-1, 1):
            b.tube('steel', (x0 - .8, D + 1.5, z * .9), (x0 - .4, D + 2.1 + 4.4 * math.tan(math.radians(tilt)), z * .9), .16, n=7)
            for q in (-3.4, 3): b.box('steel', x0 + q, D, z * 2, .3, 1.5, .3), b.box('wood', x0 + q, D, z * 2, .9, .2, .9), b.tube('dark', (x0 + q, D + 1.2, z * 1.5), (x0 + q + .8, D, z * 4.4), .05, n=3)
        b.box('sooty', x0 - 6.6, D + .02, 0, 4, .05, 4.4, cut='b')
        b.plate('rusty', [(x0 - 7, D, -2.4), (x0 - 7, D, 2.4), (x0 - 7.8, D + 2.2, 2.4), (x0 - 7.8, D + 2.2, -2.4)], .14)
    # Radar hut on a truck bed, the wheelhouse aft, a generator with its cable
    b.box('army', -12, D + .8, 0, 6, 2.5, 2.8), b.door(-12.6, D + .9, 1.4, 0, 1), b.louvre(-10.6, D + 1.6, 1.4, 0, 1, 1.2, .8), b.louvre(-11, D + 1.6, -1.4, 0, -1, 1.4, .8), b.ladder(-15, D + .2, 0, -1, 0, 2.8)
    for x in (-14, -10): [b.tube('dark', (x, D + .6, z * 1), (x, D + .6, z * 1.5), .6, n=12) for z in (-1, 1)]
    b.tube('steel', (-11.4, D + 3.3, 0), (-11.4, D + 5.2, 0), .34, .28, n=9)
    top = s.part('radar_0', (-11.4, D + 5.2, 0))
    sail(top, .5, 1.1, 4.6, 1.9, 1), top.box('steel', 0, 0, 0, .9, .6, .8)
    b.block(-23.6, D - .1, 0, 9, 2.6, 8, busy=1.2, clutter=.5, open=((-21.6, 2.6), (-26.4, 1.6)))
    b.box('house', -21.8, D + 2.5, 0, 4, 2.5, 5, top=(.94, .95)), b.bridge(-19.85, D + 2.5, 4.6, 2.5, n=5, glass=.9, lean=.1), b.box('roof', -21.8, D + 5, 0, 4.8, .13, 5.8)
    for z in (-1, 1): b.box('glass', -21, D + 3.6, z * 2.5, 1.3, .8, .1), b.door(-22.8, D + 2.5, z * 2.46, 0, z), b.whip(-23.4, D + 5, z * 2, 5, (-.6, z * .4))
    b.searchlight(-20.6, D + 5.1, 1.6), b.mast('steel', -23, D + 5, 0, 4.4, .9, .5, thick=.07, bays=4), b.yard(-23, D + 9, 0, 1.4, r=.06)
    b.tube('sooty', (-26.6, D + 2.5, 1.4), (-26.7, D + 5.6, 1.4), .36, n=9), b.tube('sooty', (-26.6, D + 2.5, -1.4), (-26.7, D + 5.4, -1.4), .28, n=9)
    b.box('band', -5.6, D + .1, 4.4, 2.6, 1.3, 1.3), b.tube('sooty', (-6.4, D + 1.4, 4.4), (-6.4, D + 2.2, 4.4), .1, n=5), b.wire((-7, D + .5, 4.2), (-10, D + 1.2, 1.5), .2, .06, 4)
    # Sandbags round a twin gun on the bow and along the edge, camouflage nets on poles between the trucks, drums and crates
    b.tube('sand', (26, D - .1, 0), (26, D + .2, 0), 2.6, n=18), twin(s, 'gun_0', 26, D + .2, 1, 2.8, .09)
    for h in range(3):
        for i in range(16):
            a = (i + h * .5) / 16 * math.tau
            b.ball('sand', 26 + math.cos(a) * 2.9, D + .22 + h * .32, math.sin(a) * 2.9, .58, squash=.36, n=7)
    for z in (-1, 1):
        for i in range(9): b.ball('sand', -16.6 + i * 1.05, D + .2, z * 5.3, .6, squash=.36, n=7), b.ball('sand', -16.1 + i * 1.05, D + .52, z * 5.3, .58, squash=.36, n=7)
        # a net slung from the side, sagging between its poles
        xs, n = (-15.4, -11.8, -8), 6
        for x in xs: b.tube('wood', (x, D, z * 4.8), (x, D + 3.8, z * 4.6), .08, n=5)
        row = [(xs[0] + (xs[-1] - xs[0]) * i / n, D + 3.8 - .5 * abs(math.sin(i * math.pi / 3)), z * 4.6) for i in range(n + 1)]
        for p, q in zip(row, row[1:]): b.plate('net', [p, q, (q[0] + .2, D + 1, z * 5.5), (p[0] - .2, D + 1.2, z * 5.6)], .05), b.plate('net', [p, q, (q[0], D + 3.9, z * 1.8), (p[0], D + 3.8, z * 1.8)], .05)
        for i in range(8): b.tube('dark', (-27 + i * 7.6, D - .8, z * (s.side(-27 + i * 7.6, 1) - .05)), (-27 + i * 7.6, D - .8, z * (s.side(-27 + i * 7.6, 1) + .36)), .56, n=9)
    for i in range(7): b.tube('rusty' if i % 3 else 'crane', (9.2 + (i % 4) * 1.1, D, -4.6 - (i // 4) * .9), (9.2 + (i % 4) * 1.1, D + 1.1, -4.6 - (i // 4) * .9), .46, n=9)
    b.box('wood', 9, D, 4.7, 3.4, .9, 1.6), b.box('wood', 9.4, D + .9, 4.8, 2.2, .7, 1.3), b.box('wood', -2, D, -4.9, 5.4, .8, 1.2), b.box('cover', 21, D, 4.5, 3, 1.1, 1.8, top=(.8, .7))
    b.boat(-28.6, D + 1.3, 3.4, 1, 4.6, paint='army'), b.reel(-30.6, D, -2, wide=1.2, r=.45), b.tube('dark', (30.4, D, 0), (30.4, D + .9, 0), .42, .34, n=9)
    b.tube('steel', (29.6, D, 4), (33.4, D + 1.6, 4), .16, n=5), b.tube('steel', (29.6, D, -4), (33.4, D + 1.6, -4), .16, n=5), b.plate('rusty', [(32.2, D + .4, -4.4), (32.2, D + .4, 4.4), (34.8, D + 2.6, 4.4), (34.8, D + 2.6, -4.4)], .14)  # loading ramp, hauled up
    for x in (-29, -6, 12, 28): [b.bitts(x, D, z * 5.6, 'rusty') for z in (-1, 1)]
    s.trim(drops=(.7,), paint='rusty'), s.rails('pale', -32, -18, 3), s.rails('pale', 2, 14, 3)
    b.tube('steel', (-32.8, D, 0), (-33.6, D + 2.8, 0), .06, n=3)
    s.number('B-41', 22, .55, .95, 'mark')
    signs(s, sides=(-21, D + 4.6, 2.6), masthead=(-22.6, D + 8.4), ensign=(-33.5, D + 2.3), stern=(-32.8, D + 1.2), deck=((-19, D + 2.2), (-15.3, D + 2.9), (-28.3, D + 2.2)))
    for n, at in (('smoke_0', (-26.7, D + 5.8, 0)), ('fire_0', (4, D + 2, 0)), ('fire_1', (-14, D + 2, 0))): s.point(n, at)
    s.build()
    return s


SHIPS = {f.__name__: f for f in (patrol, raider, tender, launchbarge)}
