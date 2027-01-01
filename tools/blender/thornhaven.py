"""The Thornhaven, as you serve on her in acts two and three of the Western side. She is flagship() in fleet.py, the ship the East
meets, with everything that opens, turns or shoots put in as parts of its own. Change her shape there, and build both."""
import sys
from escort import hatch_deck, LID
from fleet import cells, flagship

COLOURS = {'lid': '#b4bcbc', 'longlid': '#2f5577', 'biglid': '#1d3656', 'black': '#24282b', 'blue': '#274a6e'}
# Launch hatches: (x, z, long, size). The same numbers are in src/data/ships.js. The last two, nearest the bridge, are extra large.
HATCHES = [(48.2 + (i // 2) * 3.2, 1.45 if i % 2 else -1.45, i >= 4) for i in range(10)] + [(44.5, z, True, 3) for z in (-1.75, 1.75)]


def build():
    return flagship(sys.modules[__name__])


def arm(s, D):
    b = s.body
    deck = lambda x: s.edge(x)[0]
    hatch_deck(s, HATCHES, 42.6, 62.7, deck(42.6), 11.5, 3.6)
    for z in (-1, 1):  # the breakwater, ahead of the gun here
        b.plate('house', [(70.2, deck(70), 0), (68.6, deck(68.6), z * 3.6), (68.9, deck(68.6) + .9, z * 3.6), (70.5, deck(70) + 1, 0)], .12)
    gun(s, 'gun_bow', 66, deck(66))
    gun(s, 'gun_stern', -75, deck(-75))
    # Air defence. Two box launchers that turn: one between the funnels, one on the after block
    box(s, 'sam_fore', -1.2, D + 3.7)
    box(s, 'sam_aft', -32, D + 13.4)
    # and the cold-launched ones, under four square lids in the after cells
    y = deck(-64) - .1
    cells(b, -64, y, 3, 8)
    for i, (x, z) in enumerate(LONG):
        b.box('steel', x, y, z, 2.9, .4, 2.9, top=(.96, .96)), b.box('black', x, y + .38, z, 2.2, .05, 2.2)
        lid = s.part(f'lrsam_{i + 1}', (x - 1.5, y + .44, z))
        lid.box('lid', 1.5, 0, 0, 2.5, .18, 2.5, top=(.93, .93))
        for q in (-.7, .7): lid.box('steel', 1.5, .16, q, 1.8, .08, .1, cut='b'), lid.tube('steel', (.24, .1, q - .2), (.24, .1, q + .2), .12, n=7)
    # Her ensign flies from a gaff on the foremast
    b.tube('steel', (16.8, D + 23.6, 0), (11.2, D + 26, 0), .1, .06, n=5), b.wire((11.3, D + 25.9, 0), (17, D + 28, 0)), b.wire((11.3, D + 25.9, 0), (13.4, D + 16, 0))
    s.point('flag_e', (11.4, D + 24, 0))


LONG = [(-60.8, -2.6), (-60.8, 2.6), (-67.2, -2.6), (-67.2, 2.6)]


def gun(s, name, x, y, r=1.9, barrel=6.2):
    """The same slim gun in its faceted house as in fleet.py, with the barrel as a part that tips."""
    s.body.tube('steel', (x, y - .2, 0), (x, y + .3, 0), r * 1.15, n=20)
    h = s.part(name, (x, y + .3, 0))
    foot = [(-r * 1.3, -r * .7), (-r, -r), (r * .5, -r), (r * 1.2, -r * .4), (r * 1.2, r * .4), (r * .5, r), (-r, r), (-r * 1.3, r * .7)]
    h.prism('pale', foot, 0, r * .5)
    h.prism('pale', foot, r * .5, r * 1.35, top=.74, mid=(-r * .2, 0))
    h.box('black', r * .84, r * .5, 0, r * .5, r * .62, r * .42)
    h.box('steel', -r * .35, r * 1.33, -r * .25, r * .5, .12, r * .45), h.box('steel', -r * 1.27, r * .2, 0, .1, r * .8, r * .55)
    for z in (-1, 1): h.box('steel', -r * .3, r * .3, z * r, r * .7, r * .3, .1), h.ladder(-r * .7, .1, z * r * .98, 0, z, .8)
    g = s.part(name + '_barrels', (r * .7, r * .85, 0), name)
    g.tube('steel', (-.1, 0, 0), (1.5, 0, 0), .27, .23, n=10), g.tube('steel', (1.5, 0, 0), (barrel - r * .7, 0, 0), .16, .13, n=10)
    g.tube('steel', (2.3, 0, 0), (2.8, 0, 0), .21, n=10), g.tube('black', (barrel - r * .7, 0, 0), (barrel - r * .7 + .45, 0, 0), .19, n=10)
    s.point(name + '_muzzle', (barrel - r * .7 + .5, 0, 0), name + '_barrels')


def box(s, name, x, y):
    """A box of eight interceptors on a turning stand. Nodes in the same form as the cruiser's two-armed launchers."""
    s.body.tube('steel', (x, y - .2, 0), (x, y + .3, 0), 1.5, n=18)
    h = s.part(name, (x, y + .3, 0))
    h.tube('pale', (0, 0, 0), (0, .9, 0), 1.1, .9, n=14)
    for z in (-1, 1): h.box('pale', -.1, .6, z * 1.75, 1.5, 1.7, .3, top=(.6, 1))
    h.box('pale', -.1, .55, 0, 1.3, .5, 3.6)
    g = s.part(name + '_arms', (0, 1.9, 0), name)
    g.box('pale', .1, -.75, 0, 3.9, 1.7, 3), g.tube('steel', (0, 0, -1.7), (0, 0, 1.7), .22, n=8)
    for x in (-1.5, 1.6): g.box('steel', x, -.8, 0, .16, 1.8, 3.1)
    for i in range(4):
        for j in (0, 1): g.box('lid', 2.07, -.66 + j * .8, (i - 1.5) * .72, .1, .7, .62), g.box('black', -1.87, -.6 + j * .8, (i - 1.5) * .72, .08, .58, .5)
    s.point(name + '_muzzle', (2.3, 0, 0), name + '_arms')
