"""The escort: the first ship you serve on for the Western side. A light frigate: clean, tall in the middle, flat-sided, with
one smooth domed gun on the bow, six launch hatches set flush in front of the bridge, and a landing deck aft."""
import math
import bpy
from fleet_shapes import Ship, V, sail, signs
from fleet import BLUE, hull_blue, canisters, deck_circle, nets, rafts, dish, bar_radar, funnel

LONG, WIDE = 96, 12.4
D = 5.9  # the main deck, above the water
# Launch hatches: (x, z, long). The same numbers are in src/data/ships.js; tools/ships.test.mjs checks they agree.
HATCHES = [(14.9 + (i // 2) * 3.2, 1.4 if i % 2 else -1.4, i >= 4) for i in range(6)]
LID = 2.35


def build():
    s = Ship('escort', {**BLUE, 'side': '#929ea5', 'house': '#a0abb0', 'pale': '#aeb8bc', 'floor': '#48535a', 'roof': '#525d64',
                        'lid': '#b4bcbc', 'longlid': '#2f5577', 'blue': '#274a6e', 'black': '#24282b', 'boat': '#6f7a78'})
    s.rusty = {'black': .2, 'lid': .5, 'longlid': .5, 'blue': .5, 'white': .5}
    hull_blue(s, LONG, WIDE, D, sheer=2.5)
    b = s.body
    deck = lambda x: s.edge(x)[0]

    # Foredeck: breakwater, anchor gear, and the low block the hatches are set into
    for z in (-1, 1):
        b.plate('house', [(37.2, deck(37), 0), (35.4, deck(35.4), z * 3.5), (35.7, deck(35.4) + .9, z * 3.5), (37.5, deck(37) + 1, 0)], .12)
        for i in range(3): b.plate('steel', [(36.3 - i * .55, deck(36), z * (.9 + i * 1)), (36.9 - i * .55, deck(36) + .8, z * (.9 + i * 1)), (35.4 - i * .55, deck(35.6), z * (.9 + i * 1))], .08)
    s.foredeck(39.4, 3.6)
    b.reel(25.6, deck(25.6), 3.9), b.vent(25.4, deck(25.4), -3.9, .9, .3), b.locker(33.6, deck(33.6), 3.3, 1.5, .7, .8), b.locker(33.8, deck(33.8), -3.3, 1.2, .6, .8)
    hatch_deck(s, HATCHES, 13.1, 23.3, D, 7.7, 3.15)

    # Bridge block: three floors, each a little shorter than the last, with the bridge windows wrapping round the top one
    b.block(2.6, D - .3, 0, 19, 3.1, 11, skip='', rail='', busy=.9, doors=.8)
    b.block(2.2, D + 2.8, 0, 16.6, 2.7, 10.2, doors=.7, busy=.8, clutter=0)
    b.prism('house', [(8.7, -4.9), (10.2, -3.4), (10.2, 3.4), (8.7, 4.9), (-3.6, 4.9), (-3.6, -4.9)], D + 5.5, D + 8.2)
    b.bridge(10.2, D + 5.5, 6.7, 2.7, n=7)
    for z in (-1, 1):
        b.windows('glass', 9.5, D + 6.75, z * 4.2, 2, 2, high=.95, turn=-z * 45)
        for i in range(3): b.box('glass', 7.7 - i * 1.5, D + 6.75, z * 4.91, 1.15, .95, .1)
        b.box('pale', 6, D + 7.8, z * 5.05, 5.6, .12, .45)
        b.door(2.5, D + 5.6, z * 4.9, 0, z), b.scuttle(.6, D + 7, z * 4.9, 0, z), b.scuttle(-1.2, D + 7, z * 4.9, 0, z), b.louvre(-2.6, D + 6.2, z * 4.9, 0, z, 1.2, 1)
        # open wings, with a windbreak, a bearing sight and a signal lamp
        b.box('roof', 4.6, D + 5.4, z * 5.85, 4, .13, 2)
        b.box('house', 4.6, D + 5.5, z * 6.8, 4, 1.1, .09), b.box('house', 6.58, D + 5.5, z * 5.9, .09, 1.1, 1.85), b.box('blue', 4.6, D + 5.78, z * 6.86, 2.6, .5, .05)
        for d in (-1.4, 1.4): b.tube('steel', (4.6 + d, D + 5.4, z * 6.6), (4.6 + d, D + 3.7, z * 5.1), .08, n=4)
        b.searchlight(5.6, D + 5.5, z * 6.2), b.drum(3.6, D + 5.5, z * 6.1, .2, 1.1)
        # decoy mortars: six short tubes on a tilted stand
        b.box('steel', -2, D + 5.5, z * 5.3, 1.5, .4, .8)
        for i in range(3):
            for j in (0, 1): b.tube('pale', (-2.5 + i * .5, D + 5.8, z * (5.05 + j * .35)), (-2.5 + i * .5, D + 6.7, z * (5.5 + j * .35)), .17, n=7), b.disc('black', (-2.5 + i * .5, D + 6.71, z * (5.505 + j * .35)), (0, .9, z * .45), .12, 7)
    b.rail('pale', [(-3.4, D + 8.25, -4.7), (8.6, D + 8.25, -4.7), (9.9, D + 8.25, -3.3), (9.9, D + 8.25, 3.3), (8.6, D + 8.25, 4.7), (-3.4, D + 8.25, 4.7)], gap=1.9)
    b.box('roof', 3, D + 8.17, 0, 13, .08, 9.2)
    # the egg: the gun and missile director under a smooth white cover
    b.block(5.6, D + 8.2, 0, 3.6, 1.5, 3.6, top=(.86, .86), doors=0, ports=0, rail='', clutter=0, busy=.6, lip=0)
    b.tube('steel', (5.6, D + 9.6, 0), (5.6, D + 10, 0), 1.15, 1.05, n=16)
    b.ball('white', 5.6, D + 11.9, 0, 1.65, squash=1.28, n=22)
    b.tube('steel', (5.6, D + 11.05, 0), (5.6, D + 11.2, 0), 1.6, 1.62, n=22, caps=False)
    for z in (-3.4, 3.4): b.drum(8, D + 8.2, z, .35, .8), b.vent(1.6, D + 8.2, z, .8, .24)
    for z in (-1, 1): b.whip(-3, D + 8.2, z * 4.3, 8.5, (-1.1, z * 1.1))

    # Mast: a slim plated tower, black at the top, with the radars on shelves
    M = -1.2
    b.box('house', M, D + 8.1, 0, 4.6, 7.2, 4, top=(.56, .56))
    b.box('steel', M, D + 10.4, 0, 4, .1, 3.5), b.box('steel', M, D + 12.8, 0, 3.4, .1, 3)
    b.door(M - 2.1, D + 8.2, 0, -1, 0), b.ladder(M - 1.55, D + 11, .5, -1, 0, 3.6)
    for z in (-1, 1): b.louvre(M, D + 9, z * 1.9, 0, z, 1.3, .8), b.box('steel', M + .4, D + 11.2, z * 1.6, .9, .8, .4), b.scuttle(M + .9, D + 12.2, z * 1.45, 0, z, .16)
    b.grating('steel', M + .2, D + 15.3, 0, 3.7, 3.6)
    b.box('steel', M + 2.2, D + 12.3, 0, 2, .12, 1.8), b.tube('steel', (M + 2.9, D + 12.3, 0), (M + 1.2, D + 10.9, 0), .1, n=4)
    bar_radar(s, 'radar_1', M + 2.5, D + 12.4, 2.6)
    b.tube('steel', (M, D + 15.3, 0), (M, D + 16.1, 0), .55, .45, n=12)
    top = s.part('radar_0', (M, D + 16.1, 0))
    sail(top, -.5, 1.7, 5.6, 2.5, 1)
    top.box('steel', -.2, 0, 0, 1.3, .7, .9)
    for i in range(4): top.tube('steel', (-.5, 1.7, (i - 1.5) * 1.3), (-.1, .4, 0), .05, n=3)
    P = M - 2.1  # the pole mast behind, for aerials, lamps and flags
    b.tube('steel', (P, D + 13.4, 0), (P, D + 18.6, 0), .26, .2, n=8), b.tube('black', (P, D + 18.6, 0), (P, D + 23.4, 0), .2, .1, n=7)
    b.tube('steel', (P, D + 13.6, 0), (M - .8, D + 13.2, 0), .22, n=6), b.tube('steel', (P, D + 15.5, 0), (M - 1, D + 15.3, 0), .12, n=5)
    b.yard(P, D + 18.8, 0, 3.4, 3), b.yard(P, D + 20.8, 0, 2.1, 1, .07)
    for z in (-1, 1):
        b.tube('steel', (P, D + 17.2, 0), (P, D + 17.6, z * 1), .07, n=4), b.drum(P, D + 17.5, z * 1, .26, .6)
        b.wire((P, D + 18.8, z * 3), (3.4, D + 8.4, z * 4.4)), b.wire((P, D + 18.8, z * 2.2), (-8, D + 3, z * 4))
        b.wire((P, D + 20.8, z * 1.6), (-16.6, D + 10.6, z * 1), .5, steps=5)
    b.tube('black', (P, D + 23.3, 0), (P, D + 26.2, 0), .05, .02, n=3)
    b.tube('steel', (P, D + 16.2, 0), (P - 3.6, D + 18, 0), .08, .05, n=5)  # the gaff her ensign flies from
    b.wire((P - 3.5, D + 17.95, 0), (P, D + 19.6, 0)), b.wire((P - 3.5, D + 17.95, 0), (P - 3, D + 6, 0))

    # The waist: slim canisters crossed over the deck, and the boats
    b.block(-9.6, D - .3, 0, 7, 2.9, 9, skip='fa', clutter=0, rail='', doors=.6)
    canisters(b, -10.9, D + 2.6, -1, -1, 1), canisters(b, -8.6, D + 2.6, 1, 1, 1)
    b.boat(-10, D + 1.6, 5.9, 1, 6, paint='boat'), b.boat(-10, D + 1.6, -5.9, -1, 6, paint='boat')

    # One broad funnel with a blue band and a black cap
    b.block(-17.6, D - .3, 0, 9.6, 3.1, 10.6, rail='', skip='a', busy=.9)
    b.block(-16.8, D + 2.8, 0, 8.4, .9, 8.4, doors=0, ports=0, busy=.4, clutter=.3, open=((-16.6, 4),))
    funnel(b, -16.6, D + 3.6, 0, 7, 6.2, 5.6, top=(.84, .8), pipes=0)
    for x in (-18.4, -16.7, -15):
        for z in (-.85, .85): b.tube('sooty', (x, D + 10.6, z), (x - .35, D + 11.7, z), .5, .46, n=12), b.disc('black', (x - .355, D + 11.72, z), (-.3, 1, 0), .4, 12)
    b.box('blue', -16.6, D + 7.5, 0, 7 * .905, .95, 5.6 * .882, top=(.975, .969))
    for z in (-1, 1): b.tube('sooty', (-19, D + 9.6, z * .9), (-19.3, D + 11, z * .9), .28, n=8), b.vent(-13.3, D + 3.7, z * 3.2, 1.2, .34)
    # torpedo tubes in threes, swung in along the deck edge
    for z in (-1, 1):
        b.tube('steel', (-20.8, D - .1, z * 5.3), (-20.8, D + .5, z * 5.3), .5, n=9)
        for dy, dz in ((.72, -.3), (.72, .3), (1.24, 0)):
            b.tube('pale', (-22.9, D + dy, z * 5.35 + dz), (-18.9, D + dy, z * 5.35 + dz), .27, n=9), b.disc('black', (-18.88, D + dy, z * 5.35 + dz), (1, 0, 0), .2, 9)
            for q in (-22.3, -20.8, -19.4): b.tube('steel', (q, D + dy, z * 5.35 + dz), (q + .1, D + dy, z * 5.35 + dz), .31, n=9)

    # Hangar, with the fast gun on its roof, then the landing deck
    H = D + 5.1
    b.block(-27.3, D - .3, 0, 10.4, 5.4, 9.4, skip='a', busy=.8, doors=.7, clutter=.4, open=((-29.4, 3.6),), ports=.5)
    b.box('steel', -32.55, D - .1, 0, .16, 4.7, 6.4)
    for i in range(9): b.box('pale' if i % 2 else 'lid', -32.66, D + i * .5, 0, .1, .48, 5.9)
    b.tube('dark', (-32.7, D + 5, -3.6), (-32.7, D + 5, 3.6), .09, n=4)
    for z in (-1, 1): b.door(-32.5, D - .1, z * 4, -1, 0), b.box('mark', -32.62, D + .2, z * 3.3, .06, 4.2, .14)
    b.box('glass', -32.6, D + 4.95, 2.3, .1, .5, 1.5), b.box('pale', -32.2, D + 4.7, 2.3, 1, 1, 1.9)
    dish(b, -23.6, H, 0, .9, math.pi)
    b.tube('steel', (-29.4, H - .1, 0), (-29.4, H + .75, 0), 1.75, 1.5, n=16)
    deck_circle(b, -40.2, deck(-40) + .02, 4.3)
    nets(s, -46.4, -34, 2.6)
    b.box('mark', -40.2, deck(-40) + .03, 0, .12, .03, 10.6), [b.box('mark', -33.6 - i * 1.2, deck(-38) + .03, z * 4.9, .7, .03, .1) for i in range(11) for z in (-1, 1)]
    for z in (-1, 1): b.reel(-46.6, deck(-46.6), z * 2.6, wide=1, r=.42)
    rafts(b, (-12.9, -14.8), D + 2.8, 4.7), rafts(b, (-24.4, -26.2), D + 5.2, 4)
    for x in (-3.4, -5.2): [b.raft(x, D + 2.8, z * 4.9) for z in (-1, 1)]

    # The guns. Nothing tall stands at the bow or the stern: it would be in the gun sights
    bubble(s, 'gun_bow', 30.2, deck(30.2))
    fast(s, 'gun_stern', -29.4, H + .75)

    # The flat stern: a towing hatch, mooring ports, and two lamps' brackets
    b.box('steel', -48.5, 2.5, 0, .2, 2.1, 3.4), b.box('pale', -48.56, 2.65, 0, .2, 1.8, 3.1)
    for z in (-1, 1): b.ladder(-48.46, 1.2, z * 2.6, -1, 0, 3.6), [b.disc(c, (-48.5 - o, 4.5, z * 3.9), (-1, 0, 0), r_, 10) for c, o, r_ in (('steel', .0, .42), ('black', .03, .3))]
    for z in (-1, 1): b.scuttle(-48.45, 3.4, z * 3.4, -1, 0, .18)

    # Hull fittings
    s.trim(drops=(1.2,))
    s.rails('pale', 11.8, 44, 3.4)
    s.ports([x for x in range(-27, 36, 5) if x not in (18,)], 2.3, .2)
    s.spurs(range(-44, 40, 8))
    s.anchor(40.4, 2.4, .8)
    for x in (-45, -33.6, 12.4, 27.6, 38):
        y, w = s.edge(x)
        for z in (-1, 1): b.bitts(x, y, z * (w - .65), 'black')
    for z in (-1, 1):  # a boarding ladder folded along each side, and a boat boom
        for i in range(12): b.box('steel', -24 + i * .7, 4 + i * .1, z * (s.side(-20, 4.5) + .14), .6, .09, .34)
        b.tube('steel', (-24.3, 4.1, z * (s.side(-20, 4.5) + .3)), (-15.4, 5.35, z * (s.side(-16, 5.3) + .3)), .06, n=4)
        b.tube('steel', (0, 4.7, z * (s.side(0, 4.7) + .16)), (10, 4.7, z * (s.side(10, 4.7) + .16)), .12, n=6)
    s.number('H27', 27, 2.5, 2.3, 'mark')
    signs(s, sides=(6.9, D + 6.7, 6.7), masthead=(M + 1.2, D + 14.8), top=(P, D + 23.6), pennant=(P, D + 22.4, -.3), ensign=(P - 3.45, D + 16.6), stern=(-47.8, deck(-47.8) + .8),
          deck=((12.3, D + 2.7), (-33, D + 4.9), (-6.4, D + 5), (2.5, D + 5, 5.5), (2.5, D + 5, -5.5), (-12.6, D + 2.5)))
    for n, at in (('smoke_0', (-16.6, D + 12, 0)), ('fire_0', (-2, D + 5, 0)), ('fire_1', (-24, D + 4, 0))): s.point(n, at)
    s.build()
    return s


def hatch_deck(s, hatches, x0, x1, y0, top, half):
    """The low block the launch hatches are set into, from x0 to x1, standing on y0, with one lid to each (x, z, long, size)."""
    b, mid, deck = s.body, (x0 + x1) / 2, lambda x: s.edge(x)[0]
    b.box('house', mid, y0 - .2, 0, x1 - x0, top - y0 + .2, half * 2, top=(.985, .95))
    b.box('roof', mid, top - .03, 0, x1 - x0 - .1, .05, half * 1.9)
    for z in (-1, 1):  # a white edge line, ribs, a pipe and steps up
        b.box('mark', mid, top + .02, z * (half - .29), x1 - x0 - .5, .03, .1, cut='b')
        for i in range(int((x1 - x0) / 1.7)): b.box('steel', x0 + .9 + i * 1.7, y0, z * (half - .01), .12, top - y0 - .1, .14, cut='b')
        b.tube('steel', (x0 + .3, top - .35, z * (half + .07)), (x1 - .3, top - .35, z * (half + .07)), .07, n=5)
        for i in range(3): b.box('steel', x1 - 1 - i * .4, top - 1.3 + i * .4, z * (half + .6 - i * .2), .7, .08, .5)
        for x in (x0 + 3.3, x0 + 12):
            if x < x1: b.locker(x, deck(x), z * (half + .85), 1.6, .7, .6)
        b.box('steel', x0 + 6.9, deck(x0 + 6.9) + .5, z * (half + .15), .8, .7, .3)
    for x in (x0 + .28, x1 - .28): b.box('mark', x, top + .02, 0, .1, .03, half * 2 - .6, cut='b')
    rows = sorted({(h[0], h[3] if len(h) > 3 else LID) for h in hatches})
    for (xa, wa), (xb, wb) in zip(rows, rows[1:]):  # the exhaust slots between the rows
        x = (xa + wa / 2 + xb - wb / 2) / 2
        b.box('dark', x, top + .01, 0, .32, .05, 4.9, cut='b')
        for i in range(9): b.box('steel', x, top + .05, -2.2 + i * .55, .36, .03, .1, cut='b')
    for i, (x, z, big, *size) in enumerate(hatches):
        w, paint = size[0] if size else LID, 'biglid' if size else 'longlid' if big else 'lid'
        b.box('black', x, top, z, w, .05, w)
        for q in (-1, 1): b.box('steel', x, top, z + q * (w / 2 + .05), w + .22, .17, .1, cut='b'), b.box('steel', x + q * (w / 2 + .05), top, z, .1, .17, w, cut='b')
        lid = s.part(f'hatch_{i}', (x - w / 2, top + .12, z))
        lid.box(paint, w / 2, 0, 0, w, .2, w, top=(.93, .93))
        lid.box('steel', .06, .04, 0, .26, .26, w * .62)
        for q in (-.3, .3): lid.tube('steel', (-.06, .14, q * w - .2), (-.06, .14, q * w + .2), .14, n=7)
        lid.box('steel', w / 2, -.1, 0, w * .84, .1, w * .84)  # the underside: a seal round the edge and a cross of ribs
        for q in (-.38, .38): lid.box('black', w / 2, -.15, q * w, w * .8, .06, .1), lid.box('black', w * (.5 + q), -.15, 0, .1, .06, w * .8)
        for q in (-.16, .16): lid.box('pale', w / 2, -.17, q * w, w * .7, .08, .12), lid.box('pale', w * (.5 + q), -.17, 0, .12, .08, w * .7)
        for q in (-.37, .37): lid.box('steel', w * .88, .18, q * w, .2, .1, .2)
        for q in (-.34, .34): lid.box(paint, w * .5, .18, q * w, w * .62, .07, .09, cut='b')
        figure(s, lid, str(i + 1), w * .5, .215, 0, .95, 'mark' if big else 'black')


def figure(s, part, text, x, y, z, high, paint):
    """A number painted flat on a lid, to be read from the bridge side with the bow at the top."""
    c = bpy.data.curves.new('figure', 'FONT')
    c.body, c.size, c.resolution_u, c.align_x, c.align_y = text, high * 1.4, 2, 'CENTER', 'CENTER'
    o = bpy.data.objects.new('figure', c)
    bpy.context.collection.objects.link(o)
    flat = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    v = [part.bm.verts.new(V(x + p.co.y, y, z + p.co.x)) for p in flat.vertices]
    for f in flat.polygons:
        q = part.bm.faces.new([v[j] for j in f.vertices])
        q.normal_update()
        if q.normal.z < 0: q.normal_flip()
        q.material_index = s.paint(paint)
        part.facing.append(q)


def bubble(s, name, x, y):
    """The bow gun: one long barrel in a smooth round house. The house turns, the barrel tips."""
    s.body.tube('steel', (x, y - .3, 0), (x, y + .3, 0), 2.15, 2.05, n=24)
    h = s.part(name, (x, y + .3, 0))
    h.tube('pale', (0, 0, 0), (0, .95, 0), 1.86, 1.9, n=26, caps='a')
    h.ball('pale', 0, .95, 0, 1.9, squash=.86, n=26, dome=True)
    arc = [(1.935, .5)] + [(math.cos(i * .19) * 1.935, .95 + math.sin(i * .19) * 1.665) for i in range(8)]
    for p, q in zip(arc, arc[1:]): h.plate('black', [(*p, -.27), (*q, -.27), (*q, .27), (*p, .27)], .05)  # the slot the barrel moves in
    for z in (-.33, .33):
        for p, q in zip(arc, arc[1:]): h.tube('steel', (*p, z), (*q, z), .06, n=4, caps=False)
    h.ball('pale', -.5, 2.35, -.75, .36, n=10), h.box('steel', -1.75, .25, 0, .3, 1.2, .8), h.box('black', -.1, 2.52, .5, .7, .1, .6)
    for z in (-1, 1): h.box('steel', -.3, .3, z * 1.84, .9, .6, .14)
    g = s.part(name + '_barrels', (.9, 1.35, 0), name)
    g.tube('steel', (.2, 0, 0), (1.9, 0, 0), .25, .2, n=12)
    g.tube('steel', (1.9, 0, 0), (5.3, 0, 0), .125, .1, n=10)
    g.tube('steel', (2.9, 0, 0), (3.5, 0, 0), .17, n=10)
    g.tube('black', (5.2, 0, 0), (5.75, 0, 0), .17, .15, n=10)
    s.point(name + '_muzzle', (5.85, 0, 0), name + '_barrels')


def fast(s, name, x, y):
    """The stern gun: a bundle of thin barrels under a tall white dome that holds its own radar."""
    h = s.part(name, (x, y, 0))
    h.tube('steel', (0, 0, 0), (0, .35, 0), 1.35, n=18)
    h.box('pale', -.1, .3, 0, 1.7, .9, 1.5, top=(.9, .9))
    for z in (-1, 1): h.box('pale', 0, .9, z * .78, 1.1, 1.5, .24, top=(.75, 1)), h.tube('steel', (0, 1.5, z * .9), (0, 1.5, z * .98), .3, n=10)
    h.tube('white', (-.25, 1.75, 0), (-.25, 3.2, 0), .68, n=18), h.ball('white', -.25, 3.2, 0, .68, n=18, dome=True)
    h.tube('steel', (-.25, 2.1, 0), (-.25, 2.2, 0), .7, n=18, caps=False)
    h.box('steel', -1.15, .5, 0, .6, 1, 1.1)
    g = s.part(name + '_barrels', (.1, 1.5, 0), name)
    g.tube('steel', (-.5, 0, 0), (.9, 0, 0), .36, .32, n=12), g.tube('black', (-.3, -.42, 0), (.7, -.42, 0), .34, n=10)
    for i in range(6):
        a = i * math.pi / 3
        g.tube('black', (.8, math.sin(a) * .13, math.cos(a) * .13), (2.7, math.sin(a) * .13, math.cos(a) * .13), .05, n=5)
    for q in (1.5, 2.5): g.tube('steel', (q, 0, 0), (q + .08, 0, 0), .21, n=10)
    s.point(name + '_muzzle', (2.8, 0, 0), name + '_barrels')
