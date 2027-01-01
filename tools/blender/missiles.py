"""Models, paints and exports the three Eastern missiles, one .glb each, with every part a player can pick.

    pip install bpy pillow numpy
    python tools/blender/missiles.py            # all three at full size (a few minutes each)
    python tools/blender/missiles.py kolun 512  # one, with a small picture, for trying things out

The tools and the notes on each node are in missile_kit.py. Outside shape and paint only: these are game parts.
The East builds heavy and by hand: thick welds, big bolts, red lead under the white, and no two plates quite the same shade.
"""
import math, sys
import missile_kit as K   # first: it loads Blender
from missile_kit import MATS, Sheet, Plate, TAU, block, cross, dense, dome, fin, glass, half, jets, lathe, lens, material, node, nozzle, pipe, spine, twin

C = dict(paint='#cfcfc2', grey='#8d9893', red='#a5301f', dark='#25292b', steel='#85898a', burnt='#5b4a3f', olive='#5c6146', yellow='#d09a2a', orange='#c5672a', rubber='#1a1b1c',
         brass='#a88a4a', primer='#7d4a38', soot='#1b1714', void='#050505', gold='#c79a3c')
INK = '#24282a'


def paints(soot):
    """The plain paints. Skins with panel lines are made where they are used, by skin()."""
    K.LOOK.update(primer='#7d4a38', bare='#a7aaa5', streak='#4b4438')
    for k in ('grey', 'red', 'olive', 'yellow', 'orange'): MATS[k] = material(k, C[k], soot=soot)
    for k, r in (('dark', .6), ('rubber', .9)): MATS[k] = material(k, C[k], r, wear=.35, dirt=.7)
    MATS['steel'] = material('steel', C['steel'], .42, .85, .5, 1, grain=1); MATS['brass'] = material('brass', C['brass'], .4, .85, .4, .8); MATS['gold'] = material('gold', C['gold'], .25, .95, 0, 0)
    MATS['burnt'] = material('burnt', C['burnt'], .6, .6, .5, 1.5, soot=soot, grain=1); MATS['soot'] = material('soot', C['soot'], .95, wear=0, dirt=.4); MATS['void'] = material('void', C['void'], 1, wear=0, dirt=0)
    for k, c in (('lens', '#1d1030'), ('lens-red', '#3a0c0a'), ('lens-teal', '#0b2c30')): MATS[k] = lens(k, c)
    for k, c, a in (('amber', '#d99a3a', .26), ('ember', '#8e2a18', .55), ('teal', '#3f9d93', .4), ('lamp', '#ffb44d', .85)): MATS[k] = glass(k, c, a)
def skin(name, col, sheet, **k): MATS[name] = material(name, C.get(col, col), sheet=sheet, **k); return name


# ---------------------------------------------------------------- pieces every one of them has, sized to fit
def bolts(name, x, r, n, parent, k=.03, mat='steel', way=1):
    """A ring of real bolt heads facing forward."""
    b = None
    for i in range(n):
        a = (i + .5) / n * TAU; at = (x, r * math.cos(a), r * math.sin(a))
        b = twin(b, at) if b else lathe(name, [(0, k, mat), (k * .9 * way, k, mat), (k * .9 * way, 0, mat)], parent, at, 6, smooth=10)

def camera(name, parent, x, r, glassy, at=(0, 0), body='dark', deep=.3):
    """A lens in its barrel, x is the front of it."""
    lathe(name + '.barrel', [(x - deep, r * .7, body), (x - deep * .55, r * .75, body), (x - deep * .5, r, 'steel'), (x - deep * .2, r, body), (x, r, body), (x, r * .84, body), (x - .04, r * .78, 'soot')], parent, (0, *at), 20)
    dome(name + '.glass', r * .8, x - .05, glassy, parent, 20, .35, rows=4).location = (0, *at)

def eyes(root, x, r, k=1):
    """Four noses you can tell apart. Old: a big bare tube behind a guard. Sharp: a ball on a yoke under an amber dome. Heat: a
    gold dish behind cut glass. Match: two eyes and a ring of lamps, with a window on each side."""
    dense(1.5)
    e = node('eye.old', root, tip=x + .2 * k); lathe('old.ring', [(x, r, 'steel'), (x + .05 * k, r * 1.04, 'steel'), (x + .12 * k, r * 1.04, 'dark'), (x + .17 * k, r * .98, 'dark'), (x + .17 * k, r * .84, 'dark'), (x - .06 * k, r * .8, 'soot'), (x - .06 * k, 0, 'soot')], e, n=32)
    camera('old.tube', e, x + .15 * k, r * .58, 'lens'); bolts('old.bolt', x + .165 * k, r * .91, 8, e, .028 * k)
    for y in (-1, 0, 1): pipe(f'old.guard{y}', [(x + .1 * k, y * r * .42, -r * .84), (x + .24 * k, y * r * .42, -r * .5), (x + .27 * k, y * r * .42, 0), (x + .24 * k, y * r * .42, r * .5), (x + .1 * k, y * r * .42, r * .84)], .022 * k, 'steel', e, 5)
    e = node('eye.sharp', root, tip=x + .12 * k + r); lathe('sharp.ring', [(x, r, 'grey'), (x + .04 * k, r * 1.03, 'steel'), (x + .1 * k, r * 1.03, 'dark'), (x + .14 * k, r * .97, 'dark'), (x + .14 * k, r * .88, 'dark'), (x - .1 * k, r * .84, 'soot'), (x - .1 * k, 0, 'soot')], e, n=32)
    dome('sharp.dome', r * .9, x + .1 * k, 'amber', e, 28, 1.05); g = r * .52; q = x + .2 * k
    lathe('sharp.yoke', [(q - .05, g * 1.35, 'brass'), (q + .03, g * 1.35, 'brass'), (q + .03, g * 1.16, 'brass'), (q - .05, g * 1.16, 'brass')], e, n=24)
    dome('sharp.ball', g, q, 'dark', e, 20, start=-math.pi / 2 + .01, rows=9); camera('sharp.eye', e, q + g * 1.12, g * .6, 'lens', deep=.16); camera('sharp.finder', e, q + g * .92, g * .2, 'lens-red', (g * .55, g * .45), 'steel', .12)
    for y in (-1, 1): block(f'sharp.arm{y}', (.1 * k, .06, g * .5), 'brass', e, (q, y * g * 1.1, 0), .015)
    e = node('eye.heat', root, tip=x + .33 * k + r * .7)
    lathe('heat.cone', [(x, r, 'dark')] + [s for i in range(4) for s in ((x + (.05 + i * .06) * k, r * (.98 - i * .075), 'steel'), (x + (.075 + i * .06) * k, r * (.98 - i * .075), 'dark'), (x + (.08 + i * .06) * k, r * (.9 - i * .075), 'dark'), (x + (.105 + i * .06) * k, r * (.9 - i * .075), 'steel'))] + [(x + .33 * k, r * .64, 'steel'), (x + .37 * k, r * .64, 'steel'), (x + .37 * k, r * .57, 'steel'), (x + .1 * k, r * .5, 'soot'), (x + .1 * k, 0, 'soot')], e, n=32)
    lathe('heat.window', [(x + .33 * k, r * .58, 'ember'), (x + .33 * k + r * .42, r * .43, 'ember'), (x + .33 * k + r * .66, r * .17, 'ember'), (x + .33 * k + r * .7, 0, 'ember')], e, n=8, smooth=5)
    lathe('heat.dish', [(x + .36 * k, r * .46, 'gold'), (x + .27 * k, r * .36, 'gold'), (x + .22 * k, r * .18, 'gold'), (x + .2 * k, .02, 'gold')], e, n=20); lathe('heat.post', [(x + .2 * k, r * .07, 'dark'), (x + .33 * k + r * .25, r * .07, 'dark'), (x + .33 * k + r * .27, r * .13, 'gold'), (x + .33 * k + r * .36, r * .1, 'lens-red'), (x + .33 * k + r * .4, 0, 'lens-red')], e, n=12)
    e = node('eye.match', root, tip=x + .22 * k + r * .56); lathe('match.ring', [(x, r, 'grey'), (x + .06 * k, r * 1.02, 'grey'), (x + .2 * k, r * 1.0, 'dark'), (x + .28 * k, r * .9, 'dark'), (x + .28 * k, r * .76, 'dark'), (x + .05 * k, r * .72, 'soot'), (x + .05 * k, 0, 'soot')], e, n=32)
    dome('match.dome', r * .77, x + .23 * k, 'teal', e, 28, .6, rows=5)
    for y in (-1, 1): camera(f'match.eye{y}', e, x + (.34 if y > 0 else .3) * k, r * (.3 if y > 0 else .2), 'lens-teal', (y * r * .34, r * .06), 'steel' if y < 0 else 'dark', .24)
    b = None
    for i in range(8):
        a = (i + .5) / 8 * TAU; at = (x + .29 * k, r * .84 * math.cos(a), r * .84 * math.sin(a)); b = twin(b, at) if b else dome('match.lamp', .035 * k, 0, 'gold', e, 8, .7, rows=3); b.location = at
    for s in (-1, 1): block(f'match.side{s}', (.38 * k, .12, .24 * k), 'grey', e, (x - .24 * k, s * (r + .06), 0), .035); block(f'match.pane{s}', (.24 * k, .05, .13 * k), 'lens-teal', e, (x - .22 * k, s * (r + .1), 0), .015)
    dense(1)

def head(root, id, x0, x1, r0, r1, bulge, col, n=40, tail=None):
    """The warhead section: from the body (x0, r0) to the eye (x1, r1). Heavier ones are fatter and darker. tail: more rings, for a hollow one."""
    h, L = node('head.' + id, root), x1 - x0; r = lambda t: r0 + (r1 - r0) * t ** 2.2; dense(1.15)
    s = Sheet(f'{root.name}-{id}', x0 - .05, x1 + .1, (r0 + r1) / 2 + .05); at = lambda t: x0 + L * t; s.ring(at(.02)); name = f'skin-{id}'
    if id == 'light':
        p = [(0, 0), (.1, 0), (.25, 0), (.4, 0), (.55, 0), (.7, 0), (.82, 0), (.92, 0), (1, 0)]; s.panels([at(t) for t in (0, .28, .62, 1)], 4); s.band(at(.11), at(.23), C['red']); s.ring(at(.28), 12); s.ring(at(.62)); s.ring(at(.95), 10)
        for q in ('left', 'right'): s.hatch(at(.34), q, L * .2, .24); s.note(['УЧ. 3', '15 КГ'], at(.75), q, .06)
        s.hatch(at(.68), 'top', L * .16, .2); k = skin(name, col, s)
    elif id == 'heavy':
        p = [(0, 0), (.05, .02), (.1, bulge * .6), (.17, bulge), (.3, bulge), (.45, bulge), (.62, bulge), (.7, bulge * .62), (.8, .02), (.9, 0), (1, 0)]; s.panels([at(t) for t in (0, .17, .62, 1)], 2, .1); s.band(at(.19), at(.27), C['yellow']); s.band(at(.31), at(.33), C['yellow']); s.ring(at(.1), weld=True); s.ring(at(.64), weld=True); s.ring(at(.84), 14)
        for q in ('left', 'right'): s.text('34', at(.485), q, L * .115, '#d8c9a0'); s.cross(at(.585), q, L * .03, '#d8c9a0'); s.triangle(at(.385), q, L * .035, C['yellow'])
        k = skin(name, 'olive', s, wear=.8); b = None
        for y in (-1, 1): block(f'heavy.ear{y}', (.16, .07, .16), 'steel', h, (at(.45), y * .2, r(.45) + bulge - .02), .02)
    elif id == 'burst':
        p = [(0, 0), (.1, 0), (.2, 0)] + [q for i in range(6) for q in ((.22 + i * .11, .012), (.3 + i * .11, .012), (.305 + i * .11, -.022), (.325 + i * .11, -.022))] + [(.9, 0), (1, 0)]
        s.band(at(.06), at(.18), C['orange'])
        for i in range(6):   # rows of little squares, ready to part
            for j in range(0, s.h, int(.105 * s.S)): s.groove([s.X(at(.225 + i * .11)), j, s.X(at(.3 + i * .11)), j], .014, 120)
        k = skin(name, '#a3a597', s)
    else:
        p = [(0, 0), (.05, .02), (.07, bulge * .8), (.3, bulge * .8), (.5, bulge * .75), (.7, bulge * .6), (.78, .01), (.9, 0), (1, 0)]; s.band(at(.11), at(.16), C['yellow']); s.band(at(.2), at(.25), C['yellow']); s.ring(at(.3), 20); s.ring(at(.72), 16)
        for i in range(8): s.H.rounded_rectangle([s.X(at(.36)), (i + .3) * s.h / 8, s.X(at(.66)), (i + .7) * s.h / 8], 14, fill=95)
        for q in ('left', 'right'): s.text('52', at(.88), q, .2, '#c9cbc6')
        k = skin(name, '#4b4f50', s, metal=.6, rough=.5, grain=1)
    lathe(f'head.{id}.skin', [(at(t), r(t) + b, k) for t, b in p] + (tail or []), h, n=n); dense(1); return h

def gadgets(root, R, belly, back):
    dense(.8); g = node('gadget.hug', root)   # two flat aerials under the belly, in a pan, looking at the ground
    q = block('hug.pan', (1.5, R * .9, .2), 'grey', g, (belly, 0, -R - .03), .05, (.82, .7)); q.rotation_euler.x = math.pi
    for i in (0, 1): block(f'hug.pad{i}', (.46, R * .58, .05), 'orange', g, (belly + .33 - i * .66, 0, -R - .13), .015); block(f'hug.rim{i}', (.52, R * .66, .03), 'dark', g, (belly + .33 - i * .66, 0, -R - .12), .01)
    pipe('hug.cable', [(belly - .7, .1, -R - .02), (belly - .95, .14, -R - .03), (belly - 1.2, .14, -R + .02)], .025, 'rubber', g)
    g = node('gadget.decoy', root)            # a box of tubes on each side, with a strap round it
    for s in (-1, 1):
        y = s * (R + .07); block(f'decoy.box{s}', (1.15, .28, .52), 'olive', g, (back + .3, y, .12), .035); tube = None
        for i in range(2): block(f'decoy.strap{s}{i}', (.07, .32, .56), 'steel', g, (back + .02 + i * .56, y, .12), .015)
        for i in range(4):
            for j in range(2):
                at = (back - .1 + i * .27, s * (R + .19), .0 + j * .24)
                tube = twin(tube, at) if tube else lathe(f'decoy.t{s}', [(0, .095, 'brass'), (.07, .095, 'brass'), (.07, .075, 'brass'), (.045, .07, 'red'), (.045, 0, 'red')], g, at, 12)
                tube.rotation_euler.z = s * math.pi / 2
        pipe(f'decoy.cable{s}', [(back + .88, s * (R + .02), .2), (back + 1.05, s * (R + .03), .26), (back + 1.3, s * (R - .03), .3)], .022, 'rubber', g)
    dense(1); return node('gadget.kick', root, rear=1)

def kick(g, R, r, x0, x1, y, z):
    """Two bottles with their own nozzles, in clamps, with a firing wire to each."""
    dense(.9); L = x1 - x0; o = None
    for s in (-1, 1):
        half = node(f'kick.half{s}', g, own=1); at = (0, s * y, z)
        lathe(f'kick.bottle{s}', [(x1 + r * 1.5, 0, 'yellow'), (x1 + r * 1.3, r * .3, 'yellow'), (x1 + r * .7, r * .66, 'yellow'), (x1, r, 'yellow'), (x1 - L * .1, r, 'dark'), (x1 - L * .14, r, 'yellow'), (x0 + L * .28, r, 'steel'), (x0 + L * .24, r * 1.04, 'steel'), (x0 + L * .2, r, 'grey'), (x0 + L * .06, r, 'burnt'), (x0, r * .7, 'burnt')], half, at, 20)
        nozzle(f'kick{s}', x0 - r * 1.1, r * .72, half, neck=r * .6, long=r * 1.15, n=18, at=(s * y, z), rings=0)
        for i in (.25, .75): block(f'kick.clamp{s}{i}', (.1, abs(y) - R * .7 + r * .6, r * .9), 'steel', half, (x0 + L * i, s * (R * .7 + abs(y)) / 2, z * .85), .02); lathe(f'kick.band{s}{i}', [(x0 + L * i - .05, r + .015, 'steel'), (x0 + L * i + .05, r + .015, 'steel')], half, at, 20)
        pipe(f'kick.wire{s}', [(x0 + .05, s * y, z + r), (x0 + L * .4, s * y, z + r + .03), (x1 - .1, s * y, z + r + .03), (x1 + .15, s * (R - .02), z + r + .05)], .016, 'rubber', half, 5)
    g['jets'] = jets(*[(x0 - r * 1.1, s * y, z, r * .72) for s in (-1, 1)]); g['tail'] = x0 - r * 1.1; dense(1)

def aerial(root, R, x):
    g = node('gadget.link', root); p = Plate('link', -.34, .34, .6); p.rib((-.28, .08), (.28, .08)); p.band(-.4, .4, C['yellow'], .78, .84); MATS['link'] = material('link', C['dark'], .5, sheet=p)
    block('link.foot', (.86, .2, .07), 'grey', g, (x, 0, R), .025); b = node('link.hinge', g, (x, 0, R), fold_x=1.95, when='fins'); fin('link.blade', [(-.32, 0), (.32, 0), (.06, .58), (-.26, .58)], 'link', b, (0, 0, 0), .07)   # both lie down in the tube
    block('link.pot', (.22, .2, .16), 'steel', g, (x - .75, 0, R + .03), .03); h = node('link.spring', g, (x - .75, 0, R + .08), fold_z=1.17, when='fins'); w = lathe('link.whip', [(0, .035, 'rubber'), (.16, .03, 'rubber'), (.2, .014, 'steel'), (1.05, .008, 'steel'), (1.06, .02, 'red'), (1.1, .02, 'red'), (1.12, 0, 'red')], h, (0, 0, 0), 6); w.rotation_euler.y = -math.pi / 2 - .35
    pipe('link.cable', [(x - .62, 0, R + .03), (x - .5, .03, R + .06), (x - .4, 0, R + .03)], .02, 'rubber', g)

def brains(root, R, x, ids):
    node('brain.hand', root)
    if 'auto' in ids:   # a gyro box under a lid with slots to cool it
        b = node('brain.auto', root); block('auto.lid', (1.1, .36, .2), 'grey', b, (x, 0, R + .03), .05, (.75, .85)); s = None
        for i in range(5): at = (x - .28 + i * .12, 0, R + .13); s = twin(s, at) if s else block('auto.slot', (.05, .2, .03), 'void', b, at, .008)
        for y in (-1, 1): block(f'auto.latch{y}', (.1, .04, .1), 'steel', b, (x + .2, y * .18, R + .06), .01)
        pipe('auto.cable', [(x - .5, .05, R + .04), (x - .75, .07, R + .04), (x - 1.0, .07, R + .03), (x - 1.15, .07, R - .03)], .024, 'rubber', b)
    if 'route' in ids:  # a long back with flat aerials that look at the sky
        b = node('brain.route', root); spine('route.spine', x - 1.75, x + 1.0, .44, .24, 'grey', b, (0, 0, R - .03)); q = None
        for i in range(3): at = (x + .25 - i * .62, 0, R + .2); q = twin(q, at) if q else block('route.patch', (.42, .24, .05), 'dark', b, at, .015)
        for i in range(2): block(f'route.band{i}', (.05, .47, .1), 'steel', b, (x - .06 - i * .62, 0, R + .02), .01)
    if 'pack' in ids:   # the same, dark, with combs to talk to the others and two lamps
        b = node('brain.pack', root); spine('pack.spine', x - 1.75, x + 1.0, .5, .3, 'dark', b, (0, 0, R - .03)); c = None
        for i in range(5): at = (x - 1.15 + i * .2, 0, R + .25); c = twin(c, at) if c else fin('pack.comb', [(-.07, 0), (.07, 0), (-.01, .17), (-.07, .17)], 'steel', b, at, .03)
        for i in range(2): q = (x + .4 - i * .36, 0, R + .24); lathe(f'pack.cup{i}', [(0, .12, 'steel'), (.05, .12, 'steel'), (.05, .095, 'steel'), (.03, .09, 'gold'), (.03, 0, 'gold')], b, q, 14).rotation_euler.y = -math.pi / 2; d = dome(f'pack.lamp{i}', .095, .03, 'lamp', b, 14, rows=4); d.location = q; d.rotation_euler.y = -math.pi / 2

def vanes(a, x, r, k=1):
    """Paddles standing in the jet, on a collar round the bell with a motor for each."""
    lathe('vane.collar', [(x + .32 * k, r + .06, 'steel'), (x + .1 * k, r + .1, 'steel'), (x - .04, r + .1, 'dark'), (x - .04, r + .03, 'dark'), (x + .32 * k, r + .03, 'steel')], a, n=32); p = b = None
    for i in range(4):
        t = i * TAU / 4; arm = node(f'vane.arm{i}', a); arm.rotation_euler.x = t
        p = twin(p, parent=arm) if p else fin('vane.paddle', [(-.2 * k, -r * .6), (.2 * k, -r * .6), (.16 * k, .03), (-.18 * k, .03)], 'burnt', arm, (x - .12, 0, r), .06 * k); b = twin(b, parent=arm) if b else block('vane.motor', (.28 * k, .17 * k, .13 * k), 'dark', arm, (x + .12 * k, 0, r + .1 * k), .025)


# ---------------------------------------------------------------- the three missiles
def kolun():
    """Small, blunt and hand made. A fat little body, canards up front, welded pipes and mismatched red fins."""
    R, root = .6, node('kolun'); paints(-4.3)
    s = Sheet('kolun', -1.7, 2.2, R); s.panels([-1.6, -.5, .9, 2.1], 5, .09)
    for x, b in ((-1.52, 14), (.9, 12), (2.0, 14)): s.ring(x, b)
    s.ring(-.5, weld=True); s.along(-1.5, 2, .37); s.along(-1.5, .9, .63); s.hatch(-.25, .41, .75, .34); s.hatch(1.15, .6, .5, .3); s.hatch(-1.3, .67, .5, .25); s.hatch(-1.2, .3, .4, .22); s.hatch(1.2, .42, .45, .22, proud=True); s.hatch(-.2, .58, .5, .3)
    s.patch(.2, .69, .5, .35, '#dcdccb'); s.patch(-1.15, .2, .5, .3, '#bdbfb0'); s.patch(1.3, .25, .45, .26, '#d9d6bd')
    for q in ('left', 'right'):
        s.text('КОЛУН', .2, q, .3); s.text('07', -1.05, q, .44, INK); s.triangle(1.62, q); d = 1 if q == 'left' else -1
        s.note(['НЕ БРАТЬСЯ'], 1.5, .25 + .075 if q == 'left' else .675, .07, '#a5301f'); s.note(['ИЗД. 07-4', 'ПРОВЕРЕНО', '12 · III'], -.62, .25 - .09 if q == 'left' else .84, .055, box=True); s.cross(.75, .25 - .09 if q == 'left' else .84, .07)
    s.text('ВЕРХ', -.1, 'top', .15, INK); s.arrow(.2, 'top', .3, INK); skin('paint', 'paint', s, wear=.8, dirt=1.15); dense(1.35)
    b = node('base', root); lathe('mid', [(-1.6, .6, 'paint'), (-1.58, .615, 'paint'), (-1.46, .615, 'paint'), (-1.44, .6, 'paint'), (-.5, .6, 'paint'), (.84, .6, 'paint'), (.86, .612, 'paint'), (.94, .612, 'paint'), (.96, .6, 'paint'), (1.95, .6, 'paint'), (1.97, .615, 'dark'), (2.08, .615, 'dark'), (2.1, .6, 'dark')], b, n=44); dense(.9)
    for y in (-1, 1):   # a pipe and a cable down each side, held by straps
        pipe(f'pipe{y}', [(-1.55, y * .5, -.33), (-1.4, y * .56, -.37), (1.5, y * .56, -.37), (1.7, y * .5, -.33)], .055, 'grey', b, 8); pipe(f'cable{y}', [(-1.5, y * .44, -.42), (-1.3, y * .49, -.46), (.7, y * .49, -.46), (.95, y * .42, -.42)], .03, 'rubber', b)
        k = None
        for i in range(4): at = (-1.15 + i * .8, y * .53, -.4); k = twin(k, at) if k else block(f'strap{y}', (.08, .17, .22), 'steel', b, at, .02)
    for i, x in enumerate((-.9, 1.3)): block(f'lug{i}', (.34, .17, .07), 'steel', b, (x, 0, .61), .02); block(f'ear{i}', (.16, .07, .18), 'steel', b, (x, 0, .68), .025)
    lathe('plug', [(0, .15, 'steel'), (.05, .15, 'steel'), (.05, .12, 'dark'), (.09, .12, 'dark'), (.09, .05, 'brass'), (.1, 0, 'brass')], b, (-1.05, .595, .16), 16).rotation_euler.z = math.pi / 2; block('plug.plate', (.42, .05, .4), 'grey', b, (-1.05, .575, .16), .02)
    for id, tail, aft, w in (('std', -4.45, 0, .6), ('long', -6.15, -1.7, .7)):
        m = node('motor.' + id, root, aft=aft, tail=tail, jets=jets((tail, 0, 0, .46)), kind='rocket'); e = -3.55 + aft; s = Sheet('kolun-' + id, e - .1, -1.5, w); s.panels([e, e + .9, e + 1.5, -1.6], 4, .1)
        for x in (e + .12, -2.4) if not aft else (e + .12, e + 1.4, -2.3): s.ring(x, 12)
        s.ring(e + .8, weld=True); s.band(e + .0, e + .22, C['red']); s.hatch(-2.25, .66, .5, .24) if not aft else s.hatch(-3.4, .66, .6, .26)
        for q in ('left', 'right'): s.text('НЕ БРАТЬСЯ', -2.05 if not aft else -3.0, q, .13, INK); s.triangle(e + .45, q, .1); s.note(['ДВИГАТЕЛЬ', f'№ {"117" if aft else "042"}', 'СРОК 5 ЛЕТ'], e + .6 if aft else -2.85, .25 + .12 if q == 'left' else .63, .055)
        k = skin('skin-' + id, '#a9aca0' if aft else 'paint', s, soot=e - .6, wear=.85); dense(1.15)
        front = [(-1.6, .6, 'dark'), (-1.68, .6, k)] if not aft else [(-1.6, .6, 'dark'), (-1.68, .6, 'steel'), (-1.9, .6, 'steel'), (-2.05, .7, 'steel'), (-2.12, .715, 'steel'), (-2.2, .7, k)]
        lathe(id + '.can', front + [(-2.35, w, k), ((e - 2.35) / 2, w, k), (e + .1, w, k), (e, w, 'burnt'), (e - .12, w * .97, 'burnt'), (e - .32, w * .8, 'burnt'), (e - .38, .46, 'burnt')], m, n=44); dense(1); nozzle(id, tail, .46, m, neck=.46, long=.52); bolts(id + '.bolt', e - .22, w * .84, 12, m, .03, way=-1)
        for y in (-1, 1): pipe(f'{id}.pipe{y}', [(-1.62 if not aft else -2.2, y * w * .72, .72 * w), (e + .3, y * w * .74, .74 * w), (e - .05, y * w * .7, .7 * w), (e - .35, y * .35, .35)], .035, 'steel', m)
    for id in ('light', 'heavy', 'burst'): head(root, id, 2.1, 3.55, .6, .42, .13, 'paint')
    eyes(root, 3.55, .42); body = {}
    for id, k in (('small', 1), ('big', 1.42), ('vane', 1.12)):
        f = node('fins.' + id, root); p = Plate('canard-' + id, -.42 * k, .36 * k, .62 * k); p.band(-1, 1, C['red'], .8, 1); p.rib((-.25 * k, .05), (-.2 * k, .5 * k)); p.rib((-.36 * k, .16 * k), (.2 * k, .16 * k)); MATS['canard-' + id] = material('canard-' + id, C['paint'], sheet=p, wear=.9)
        dense(1.2); cross(f'{id}.canard', f, [(-.4 * k, 0), (.34 * k, 0), (.06 * k, .62 * k), (-.32 * k, .62 * k)], ['canard-' + id], 1.5, .6, root=(.5 * k, .16, .12, 'grey'), thick=.08)
        a = node(f'fins.{id}.rear', f, rear=1); names = []
        for c in ('paint', 'red'):
            p = Plate(f'tail-{id}-{c}', -.75 * k, .8 * k, 1.12 * k); p.panels([-.8 * k, 0, .9 * k], 2, .12)
            for t in (.22, .55, .8): p.rib((-.72 * k, 1.12 * k * t), ((.8 - .9 * t) * k, 1.12 * k * t))
            p.rib((-.42 * k, .06), (-.42 * k, 1.1 * k)); p.groove([p.X(-.56 * k), p.Y(.1 * k), p.X(-.56 * k), p.Y(1.0 * k)], .03, 200); p.band(-2, 2, C['red'] if c == 'paint' else C['paint'], .86, 1); p.text('7' if c == 'paint' else '4', .02 * k, .38 * k, .3 * k, INK if c == 'paint' else '#dcd7c8'); MATS[p.name] = material(p.name, C[c], sheet=p, soot=-4.1, wear=.95); names.append(p.name)
        cross(f'{id}.tail', a, [(-.75 * k, 0), (.8 * k, 0), (-.1 * k, 1.12 * k), (-.7 * k, 1.12 * k)], names, -2.72, .6, thick=.1, root=(.95 * k, .2, .15, 'grey')); dense(1)
        if id == 'vane': vanes(a, -4.45, .46)
    g = gadgets(root, R, .2, -1.2); kick(g, R, .22, -3.75, -2.0, .7, -.36); aerial(root, R, .5); brains(root, R, .75, ['auto'])
    # The booster: a fat can with four nozzles splayed outwards, stub fins, and a skirt over the motor's own.
    w, x0, x1 = .7, -5.95, -3.85; o = node('booster', root, rear=1, tail=x0, jets=jets(*[(x0, .36 * y, .36 * z, .2) for y in (-1, 1) for z in (-1, 1)])); s = Sheet('kolun-boost', x0 - .1, x1 + .1, w); s.panels([x0, -5.0, -4.3, x1], 3, .12); s.ring(-4.02, 16); s.ring(-4.32, weld=True); s.ring(-5.35, weld=True); s.band(-4.72, -4.58, C['yellow'])
    for q in ('left', 'right'): s.text('УСКОРИТЕЛЬ', -4.97, q, .11, '#d8c9a0'); s.triangle(-4.44, q, .08, C['yellow']); s.arrow(-4.12, .25 - .09 if q == 'left' else .84, .22, C['yellow'])
    k = skin('skin-boost', '#5f665a', s, soot=-5.75, wear=.9); dense(.95)
    lathe('boost.can', [(x1 - .5, .5, 'soot'), (x1, .6, 'soot'), (x1, .635, k), (x1 - .22, .7, k), (-4.4, w, k), (-5.3, w, k), (-5.42, w, 'burnt'), (-5.5, w * .96, 'burnt'), (-5.56, w * .8, 'burnt'), (-5.56, 0, 'burnt')], o, n=40); bolts('boost.bolt', -5.56, w * .87, 16, o, .03, way=-1); bolts('boost.pin', x1 - .01, .617, 8, o, .02)
    for i, (y, z) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))): nozzle(f'boost{i}', x0, .2, o, neck=.15, long=.34, n=18, at=(.36 * y, .36 * z), rings=1, skin='hot-boost0' if i else None)
    for i in range(4): a = i * TAU / 4; block(f'boost.band{i}', (.1, .2, .09), 'steel', o, (-4.02, -.7 * math.sin(a), .7 * math.cos(a)), .02, tilt=a)
    p = Plate('boost-fin', -.42, .4, .55); p.rib((-.38, .2), (.25, .2)); p.rib((-.2, .05), (-.2, .5)); p.band(-1, 1, C['yellow'], .84, 1); MATS['boost-fin'] = material('boost-fin', '#5f665a', sheet=p, soot=-5.6, wear=.95)
    cross('boost.fin', o, [(-.4, 0), (.38, 0), (.0, .55), (-.4, .55)], ['boost-fin'], -5.0, .7, thick=.07, root=(.6, .15, .1, 'steel')); return root


def verstak():
    """Long and slim, factory made. Wings that swing out of slots, a scoop that drops from the belly, lattice fins on its booster."""
    R, root = .54, node('verstak'); paints(-5.3); col = '#c3c8c1'
    s = Sheet('verstak', -2.7, 3.3, R); s.panels([-2.6, -1.2, .1, 1.6, 3.2], 4, .07)
    for x, b in ((-2.52, 14), (-1.2, 0), (.1, 12), (1.6, 0), (3.1, 14)): s.ring(x, b)
    s.along(-2.5, 3.1, .4); s.along(-2.5, 3.1, .6); s.hatch(1.8, .62, .8, .3); s.hatch(-.9, .37, .6, .28); s.hatch(2.3, .34, .5, .25, proud=True); s.hatch(-2.2, .66, .6, .26); s.hatch(.3, .62, .5, .26); s.hatch(-.2, .43, .4, .2); s.hatch(2.5, .55, .35, .22)
    for q in ('left', 'right'):
        L = q == 'left'; s.text('ВЕРСТАК', 2.28, q, .27); s.text('214', -1.9, .31 if L else .69, .3, INK); s.triangle(1.38, .31 if L else .69, .09); s.note(['НЕ НАСТУПАТЬ'], .55, .35 if L else .65, .06, '#a5301f'); s.note(['ИЗДЕЛИЕ 214', 'ПАРТИЯ 9', 'КОНТРОЛЬ ОТК'], 1.95, .165 if L else .835, .055, box=True)
        s.arrow(-.75, .31 if L else .69, .35, INK); s.note(['КРЫЛО'], -.95, .315 if L else .685, .06, INK); s.cross(1.0, .165 if L else .835, .07); s.cross(-1.55, .165 if L else .835, .07)
    s.text('ВЕРХ', 1.0, 'top', .13, INK); skin('paint', col, s, wear=.6); dense(1.35)
    b = node('base', root); lathe('mid', [(-2.6, R, 'paint'), (-2.58, R + .012, 'paint'), (-2.46, R + .012, 'paint'), (-2.44, R, 'paint'), (-1.2, R, 'paint'), (.1, R, 'paint'), (1.6, R, 'paint'), (3.04, R, 'paint'), (3.06, R + .012, 'dark'), (3.18, R + .012, 'dark'), (3.2, R, 'dark')], b, n=44); dense(.9)
    i = node('scoop', b, (-2.3, 0, -R + .06), fold_z=.27, when='intake')   # hinged at the back, so its mouth drops into the wind
    q = block('scoop.box', (1.55, .48, .42), 'grey', i, (.8, 0, -.19), .07, (.98, .25)); q.rotation_euler.x = math.pi; block('scoop.mouth', (.05, .38, .26), 'void', i, (1.565, 0, -.2), .03); block('scoop.lip', (.06, .46, .05), 'steel', i, (1.57, 0, -.37), .015); block('scoop.split', (.3, .02, .27), 'steel', i, (1.48, 0, -.2), .005)
    block('bay', (1.75, .54, .05), 'dark', b, (-1.5, 0, -R + .0), .02)
    for y in (-1, 1): block(f'slot{y}', (2.75, .05, .13), 'void', b, (-.6, y * (R - .012), 0), .015); block(f'hinge{y}', (.34, .1, .22), 'steel', b, (.62, y * (R - .02), 0), .03); spine(f'race{y}', -2.3, 1.3, .12, .07, 'paint', b, tilt=0).matrix_local = K.Matrix.Rotation(-y * 2.3, 4, 'X') @ K.Matrix.Translation((0, 0, R - .01))
    p = Plate('wing', -.7, .14, 2.5); p.panels([-.7, -.3, .2], 3, .08); p.band(-1, 1, C['red'], .87, 1)
    for t in (.15, .4, .65, .86): p.rib((-.62 + .25 * t, 2.5 * t), (.1 - .07 * t, 2.5 * t))
    p.rib((-.2, .05), (-.12, 2.4)); p.groove([p.X(-.52), p.Y(.3), p.X(-.34), p.Y(2.1)], .02, 190); p.note(['НЕ НАСТУПАТЬ'], -.22, 1.2, .05, '#a5301f'); MATS['wing'] = material('wing', col, sheet=p, wear=.7)
    dense(1.1); cross('wing', b, [(-.68, 0), (.12, 0), (.04, 2.5), (-.42, 2.5)], ['wing'], .62, R - .1, fold=('z', 1.53), angles=[math.pi / 2, -math.pi / 2], thick=.085, when='wings')
    for id, tail, aft, w in (('std', -5.45, 0, .54), ('long', -7.35, -1.9, .6)):
        m = node('motor.' + id, root, aft=aft, tail=tail, jets=jets((tail, 0, 0, .36)), kind='jet'); e = -4.5 + aft; s = Sheet('verstak-' + id, e - .1, -2.5, w); s.panels([e, e + .8, -2.6], 4, .08); s.band(e, e + .18, C['red'] if not aft else C['yellow']); s.ring(e + .25, 14); s.ring(e + .95)
        s.hatch(-3.2, .62, .4, .22) if not aft else (s.hatch(-4.4, .62, .7, .28), s.hatch(-4.2, .38, .5, .26), s.ring(-4.6, 14))
        for q in ('left', 'right'): L = q == 'left'; s.note(['ГОРЯЧО', 'СТРУЯ'], e + .5, .31 if L else .69, .09, '#a5301f' if not aft else '#d8c9a0'); s.triangle(-2.95 if not aft else -3.5, .31 if L else .69, .08, '#a5301f' if not aft else C['yellow'])
        k = skin('skin-' + id, '#7f8570' if aft else col, s, soot=e - .6, wear=.7); dense(1.15)
        front = [(-2.6, R, 'dark'), (-2.68, R, k)] if not aft else [(-2.6, R, 'dark'), (-2.68, R, 'steel'), (-3.0, R, 'steel'), (-3.14, .6, 'steel'), (-3.2, .612, 'steel'), (-3.28, .6, k)]
        lathe(id + '.can', front + [((e - 2.9) / 2, w, k), (e + .05, w, k), (e, w, 'burnt'), (e - .2, w * .95, 'burnt'), (e - .42, .42, 'burnt'), (e - .45, .38, 'burnt')], m, n=44); dense(1)
        nozzle(id, tail, .36, m, neck=.38, long=.48, throat=.72, rings=1); lathe(id + '.cone', [(tail + .02, 0, 'burnt'), (tail + .1, .06, 'burnt'), (tail + .45, .17, 'burnt')], m, n=16); bolts(id + '.bolt', e - .06, w * .94, 14, m, .022, way=-1)
    for id in ('light', 'heavy', 'burst', 'deep'): head(root, id, 3.2, 4.9, R, .37, .12, col)
    eyes(root, 4.9, .37)
    c = node('cover', root, tip=5.76); s = Sheet('verstak-cap', 4.7, 5.8, .4); s.ring(4.95, 10); s.triangle(5.12, 'left', .07, '#e8e2cf'); s.triangle(5.12, 'right', .07, '#e8e2cf'); skin('cap', '#8f3a2a', s, wear=.5); dense(.6)
    lathe('cap', [(4.74, .415, 'cap'), (4.78, .43, 'cap'), (5.0, .43, 'cap'), (5.02, .415, 'cap'), (5.3, .36, 'cap'), (5.52, .26, 'cap'), (5.68, .14, 'cap'), (5.74, .06, 'steel'), (5.76, .01, 'steel'), (5.66, .01, 'soot'), (5.4, .28, 'soot'), (5.0, .395, 'soot'), (4.74, .4, 'soot')], c, n=28); dense(1)
    for id, k in (('small', 1), ('big', 1.4), ('vane', 1.12)):
        a = node('fins.' + id, root, rear=1); names = []
        for c in ('paint', 'red'):
            p = Plate(f'tail-{id}-{c}', -.42 * k, .4 * k, .98 * k); p.panels([-.5 * k, 0, .5 * k], 2, .1); p.band(-2, 2, C['red'] if c == 'paint' else col, .88, 1)
            for t in (.2, .5, .8): p.rib((-.38 * k, .98 * k * t), ((.36 - .26 * t) * k, .98 * k * t))
            p.groove([p.X(-.24 * k), p.Y(.1), p.X(-.24 * k), p.Y(.86 * k)], .025, 200); MATS[p.name] = material(p.name, col if c == 'paint' else C[c], sheet=p, soot=-5.1, wear=.8); names.append(p.name)
        dense(1.2); cross(f'{id}.tail', a, [(-.42 * k, 0), (.4 * k, 0), (.12 * k, .98 * k), (-.42 * k, .98 * k)], names, -3.85, R + .01, thick=.085, root=(.62 * k, .17, .13, 'grey')); dense(1)
        if id == 'vane': vanes(a, -5.45, .36, .9)
    g = gadgets(root, R, 1.4, -2.25); kick(g, R, .22, -4.75, -2.95, .68, -.26); aerial(root, R, -.6); brains(root, R, 1.9, ['auto', 'route', 'pack'])
    # The booster: as slim as the missile, one big bell with four small ones to steer it, and the lattice fins.
    w, x0, x1 = .57, -7.15, -4.85; o = node('booster', root, rear=1, tail=x0, kind='rocket', jets=jets((x0, 0, 0, .36))); s = Sheet('verstak-boost', x0 - .1, x1 + .1, w); s.panels([x0, -6.2, -5.4, x1], 3, .1); s.ring(-5.04, 18); s.ring(-5.45); s.ring(-6.3, 14); s.band(-5.34, -5.24, C['yellow']); s.band(-5.2, -5.16, C['yellow'])
    for q in ('left', 'right'): s.text('УСКОРИТЕЛЬ', -5.9, q, .13, '#d8c9a0'); s.triangle(-6.45, q, .07, C['yellow']); s.note(['ОТДЕЛЯЕТСЯ', 'НЕ СТОЯТЬ СЗАДИ'], -5.85, .345 if q == 'left' else .655, .05, '#d8c9a0')
    k = skin('skin-boost', '#4f5a52', s, soot=-6.85, wear=.7); dense(.95)
    lathe('boost.can', [(x1 - .6, .44, 'soot'), (x1, .52, 'soot'), (x1, .55, k), (x1 - .1, w, k), (-5.5, w, k), (-6.4, w, k), (-6.52, w, 'burnt'), (-6.6, w * .95, 'burnt'), (-6.64, w * .8, 'burnt'), (-6.64, 0, 'burnt')], o, n=40); bolts('boost.pin', x1 - .01, .535, 10, o, .018); bolts('boost.bolt', -6.64, w * .88, 14, o, .022, way=-1)
    nozzle('boost', x0, .36, o, neck=.24, long=.5, rings=2)
    for i in range(4): a = TAU / 8 + i * TAU / 4; nozzle(f'vern{i}', -6.86, .085, o, neck=.06, long=.18, n=12, at=(.45 * math.cos(a), .45 * math.sin(a)), rings=0, skin='hot-vern0' if i else None)
    spine('boost.race', -6.35, -4.95, .14, .09, 'dark', o, (0, 0, w - .01)); dense(.8); K.lattice('boost.grid', o, -5.72, w + .02, .58, .6, 4, 'steel', turn=TAU / 8); dense(1); return root

def zhernov():
    """As big as a small aircraft. An open nose with a cone standing in it, swept wings, a tall tail. It looks like a threat."""
    R, root = 1.12, node('zhernov'); paints(-6.5); col = '#87938f'
    s = Sheet('zhernov', -3.3, 3.7, R); s.S; s.panels([-3.2, -1.6, .2, 2.0, 3.6], 7, .1)
    for x, b in ((-3.1, 26), (-1.6, 0), (.2, 24), (2.0, 0), (3.48, 26)): s.ring(x, b)
    for at in (.34, .44, .56, .66): s.along(-3.1, 3.45, at)
    for h in ((.5, .39, .9, .45), (2.3, .61, .8, .45), (-1.2, .61, .9, .5), (-2.8, .39, .7, .4), (2.5, .41, .6, .4), (-.9, .41, .5, .35), (-2.7, .6, .6, .35), (1.3, .6, .45, .3), (-2.2, .18, .8, .45), (.6, .82, .8, .45), (1.0, .17, .6, .4), (-1.3, .83, .6, .4)): s.hatch(*h)
    s.hatch(2.4, .2, .7, .5, proud=True); s.hatch(-.5, .8, .5, .4, proud=True); s.patch(-.9, .3, .8, .5, '#96a19b', 120); s.patch(1.2, .72, .7, .5, '#7c8984', 130)
    for side in (.3, .7):
        L = side < .5; s.text('ЖЕРНОВ', 1.1, side, .42); s.text('02', -2.3, side, .62, '#1d2122'); s.triangle(2.95, side, .15); s.note(['ОПАСНО', 'ВОЗДУХОЗАБОРНИК'], 2.9, .36 if L else .64, .075, '#a5301f'); s.note(['ИЗДЕЛИЕ 02', 'МАССА С ТОПЛИВОМ', 'СМ. ФОРМУЛЯР'], -1.15, .19 if L else .75, .07, '#1d2122', True)
        s.cross(1.75, .2 if L else .78, .11); s.cross(-1.95, .2 if L else .88, .11); s.arrow(-.3, .36 if L else .64, .5, '#1d2122'); s.note(['НЕ НАСТУПАТЬ'], -.55, .333 if L else .667, .07, '#a5301f')
    skin('skin', col, s, wear=.75, dirt=.7); dense(1.3)
    b = node('base', root); lathe('mid', [(-3.2, R, 'skin'), (-3.17, R + .018, 'skin'), (-3.02, R + .018, 'skin'), (-2.99, R, 'skin'), (-1.6, R, 'skin'), (.2, R, 'skin'), (2.0, R, 'skin'), (3.38, R, 'skin'), (3.41, R + .018, 'dark'), (3.56, R + .018, 'dark'), (3.6, R, 'dark')], b, n=56)
    s = Sheet('zhernov-back', -2.8, 3.0, .5); s.ring(-1.2); s.ring(.3); s.ring(1.7); s.hatch(-.7, 'top', .7, .25); s.hatch(.7, 'top', .6, .25); skin('back', '#7a8682', s); spine('back', -2.7, 2.95, .62, .2, 'back', b, (0, 0, R - .03), .9, .6); dense(.9)
    for y in (-1, 1):
        q = Plate(f'strake', -2.1, 2.7, .3); MATS.setdefault('strake', material('strake', '#7a8682', sheet=q)); block(f'root{y}', (4.3, .22, .2), 'strake', b, (-.32, y * (R - .01), 0), .05); pipe(f'pipe{y}', [(-3.1, y * .62, -.9), (-2.9, y * .68, -.92), (2.9, y * .68, -.92), (3.3, y * .6, -.9)], .06, 'grey', b, 8); k = None
        for i in range(6): at = (-2.5 + i * 1.0, y * .66, -.93); k = twin(k, at) if k else block(f'strap{y}', (.1, .2, .16), 'steel', b, at, .02)
    for i, x in enumerate((-2.2, 2.4)): block(f'lug{i}', (.5, .3, .1), 'steel', b, (x, 0, R + .1), .03); block(f'ear{i}', (.24, .1, .2), 'steel', b, (x, 0, R + .17), .04)
    p = Plate('wing', -1.95, 2.55, 2.3); p.panels([-1.9, -1.2, -.2, 1.0, 2.5], 3, .1); p.band(-3, 3, C['red'], .9, 1)
    for t in (.06, .3, .55, .78): p.rib((-1.82, 2.3 * t), (2.35 - 3.25 * t, 2.3 * t))
    p.rib((-1.35, .05), (-1.35, 2.2)); p.rib((-.5, .05), (-1.05, 2.1)); p.groove([p.X(-1.62), p.Y(.2), p.X(-1.62), p.Y(1.95)], .035, 210); p.hatch(-.9, .95, .5, .35); p.note(['НЕ НАСТУПАТЬ'], -.2, .9, .08, '#a5301f'); p.text('02', .25, .55, .42, '#1d2122'); MATS['wing'] = material('wing', col, sheet=p, wear=.9)
    dense(1.05); cross('wing', b, [(-1.9, 0), (2.5, 0), (-.9, 2.3), (-1.8, 2.3)], ['wing'], -.6, R + .04, fold=('x', 1.5), angles=[math.pi / 2, -math.pi / 2], thick=.18, when='wings', tuck=.74)
    for id, tail, aft, w, kind, r in (('std', -6.6, 0, R, 'rocket', .78), ('long', -8.3, -1.7, 1.2, 'rocket', .88), ('ram', -7.0, -.3, 1.16, 'ram', 1.02)):
        m = node('motor.' + id, root, aft=aft, tail=tail, jets=jets((tail, 0, 0, r)), kind=kind); e = {'std': -5.35, 'long': -7.1, 'ram': -5.6}[id]; s = Sheet('zhernov-' + id, e - .2, -3.1, w); s.panels([e, e + .8, -4.0, -3.2], 6, .1); s.ring(e + .3, 24); s.ring(-4.1); s.hatch(-3.95, .62, .7, .4); s.hatch(-3.9, .38, .5, .35)
        ink = '#a5301f' if id == 'std' else '#d8c9a0'
        if id == 'std': s.band(e, e + .25, C['red'])
        if id == 'long': s.band(e + .36, e + .6, C['yellow']); s.ring(-5.6, 24); s.hatch(-5.4, .6, .8, .5); s.hatch(-6.3, .4, .5, .4)
        if id == 'ram':
            for i in range(5): s.ring(e + .5 + i * .28)
        for side in (.31, .69): s.text('ОПАСНО  СТРУЯ', -4.5 if aft < -1 else -4.25, side, .15, ink); s.triangle(e + .62 if id != 'long' else e + 1.0, side, .12, ink)
        k = skin('skin-' + id, {'std': col, 'long': '#5f6857', 'ram': '#7d756c'}[id], s, soot=e - .7, wear=.75, **(dict(metal=.7, rough=.45, grain=1) if id == 'ram' else {})); dense(1.1)
        front = [(-3.2, R, 'dark'), (-3.3, R, k)] if id == 'std' else [(-3.2, R, 'dark'), (-3.3, R, 'steel'), (-3.75, R, 'steel'), (-3.95, w, 'steel'), (-4.02, w + .015, 'steel'), (-4.1, w, k)]
        end = [((e - 3.9) / 2, w, k), (e + .02, w * (.97 if id == 'std' else 1), k), (e, w * .97, 'burnt'), (e - .25, w * .9, 'burnt')]
        if id == 'ram':   # one long open pipe, belled at the end
            lathe('ram.can', front + end + [(e - .5, .9, 'burnt'), (-6.25, .88, 'burnt'), (-6.5, .95, 'burnt'), (tail, 1.07, 'burnt'), (tail, 1.02, 'soot'), (-6.5, .9, 'soot'), (-6.25, .82, 'soot'), (-5.4, .8, 'soot'), (-5.3, .8, 'void'), (-5.3, 0, 'void')], m, n=56); dense(.9)
            for i in range(3): lathe(f'ram.hoop{i}', [(-5.9 - i * .3, .9 + (.05 if i == 2 else 0), 'steel'), (-5.9 - i * .3, .95 + (.06 if i == 2 else 0), 'steel'), (-5.98 - i * .3, .95 + (.06 if i == 2 else 0), 'steel'), (-5.98 - i * .3, .9 + (.05 if i == 2 else 0), 'steel')], m, n=40)
            for i, q in enumerate((.66, .36)): lathe(f'ram.gutter{i}', [(-5.6, q, 'burnt'), (-5.75, q + .05, 'burnt'), (-5.75, q - .05, 'burnt'), (-5.6, q, 'burnt')], m, n=28)
            for y in (-1, 1): block(f'ram.duct{y}', (3.5, .46, .8), k, m, (-3.15, y * (R + .1), -.25), .1, (.72, .9)); block(f'ram.mouth{y}', (.06, .34, .58), 'void', m, (-1.415, y * (R + .1), -.27), .04); block(f'ram.edge{y}', (.07, .44, .06), 'steel', m, (-1.41, y * (R + .1), .09), .02)
        else:
            lathe(id + '.can', front + end + [(e - .42, r + .02, 'burnt'), (e - .45, .62, 'burnt')], m, n=56); dense(.95); nozzle(id, tail, r, m, neck=.6, long=.95, throat=.55, n=40, rings=2); bolts(id + '.bolt', e - .3, w * .84, 20, m, .04, way=-1)
            for i in range(4): a = i * TAU / 4 + .4; pipe(f'{id}.feed{i}', [(e - .3, .8 * math.cos(a), .8 * math.sin(a)), (e - .6, .78 * math.cos(a), .78 * math.sin(a)), (e - .75, .7 * math.cos(a + .2), .7 * math.sin(a + .2)), (e - .7, .5 * math.cos(a + .35), .5 * math.sin(a + .35))], .05, 'steel', m, 7)
    lip = [(5.68, 1.0, 'dark'), (5.74, .97, 'steel'), (5.72, .93, 'steel'), (5.6, .9, 'soot'), (4.5, .84, 'void'), (4.45, 0, 'void')]
    for id in ('light', 'heavy', 'burst', 'deep'): head(root, id, 3.6, 5.62, R, 1.02, .12, col, 56, lip)
    st = None
    for i in range(4): arm = node(f'strut{i}', b); arm.rotation_euler.x = TAU / 8 + i * TAU / 4; st = twin(st, parent=arm) if st else fin('strut', [(-.5, 0), (.5, 0), (.4, .42), (-.5, .42)], 'dark', arm, (4.95, 0, .5), .09)
    s = Sheet('zhernov-cone', 4.4, 6.6, .5); s.ring(4.9); s.ring(5.5, 12); s.ring(6.1); s.triangle(5.25, .3, .08); s.triangle(5.25, .7, .08); skin('cone', '#8a8f8e', s, metal=.75, rough=.38, grain=1, wear=.4); dense(1.2)
    lathe('cone', [(4.46, .58, 'dark'), (4.8, .62, 'cone'), (5.1, .62, 'cone'), (5.5, .565, 'cone'), (6.0, .44, 'cone'), (6.44, .31, 'cone'), (6.5, .3, 'dark'), (6.56, .28, 'dark')], b, n=40); dense(1)
    for i in range(3): lathe(f'bleed{i}', [(5.62 + i * .09, .535 - i * .024, 'void'), (5.65 + i * .09, .528 - i * .024, 'void')], b, n=40)
    eyes(root, 6.55, .28, .8)
    c = node('cover', root, tip=7.5); s = Sheet('zhernov-cap', 5.4, 7.6, .8); s.ring(5.75, 22); s.ring(6.5); s.band(5.95, 6.1, C['yellow'])
    for side in (.3, .7): s.text('НЕ КАСАТЬСЯ', 6.02, side - .1, .09, INK); s.triangle(6.3, side, .11, '#e8e2cf')
    skin('cap', '#7f3526', s, wear=.6); dense(.55); q = half(lathe('cap', [(5.5, 1.045, 'cap'), (5.54, 1.075, 'cap'), (5.84, 1.075, 'cap'), (5.88, 1.045, 'cap'), (6.3, .95, 'cap'), (6.7, .78, 'cap'), (7.05, .55, 'cap'), (7.32, .3, 'cap'), (7.46, .12, 'steel'), (7.5, .01, 'steel'), (7.38, .01, 'soot'), (7.0, .5, 'soot'), (6.3, .9, 'soot'), (5.84, 1.02, 'soot'), (5.5, 1.03, 'soot')], c, n=48)); twin(q, turn=(math.pi, 0, 0)); dense(1)
    for id, k in (('small', 1), ('big', 1.35), ('vane', 1.1)):
        a = node('fins.' + id, root, rear=1); names = []
        for c in ('skin', 'red'):
            p = Plate(f'tail-{id}-{c}', -.95 * k, 1.05 * k, 1.65 * k); p.panels([-1 * k, -.3 * k, .4 * k, 1.1 * k], 3, .1); p.band(-2, 2, C['red'] if c == 'skin' else col, .9, 1)
            for t in (.14, .4, .66, .88): p.rib((-.88 * k, 1.65 * k * t), ((1.0 - 1.28 * t) * k, 1.65 * k * t))
            p.rib((-.45 * k, .05), (-.5 * k, 1.6 * k)); p.groove([p.X(-.68 * k), p.Y(.15 * k), p.X(-.68 * k), p.Y(1.45 * k)], .035, 210); p.text('02' if c == 'skin' else '2', .1 * k, .55 * k, .36 * k, '#1d2122' if c == 'skin' else '#dcd7c8'); MATS[p.name] = material(p.name, col if c == 'skin' else C[c], sheet=p, soot=-6.0, wear=.9); names.append(p.name)
        dense(1.05); cross(f'{id}.tail', a, [(-.95 * k, 0), (1.05 * k, 0), (-.25 * k, 1.65 * k), (-.95 * k, 1.65 * k)], names, -4.5, R + .02, thick=.15, tuck=.6, root=(1.5 * k, .3, .22, 'grey')); dense(1)
        if id == 'vane': vanes(a, -6.6, .8, 1.5)
    g = gadgets(root, R, 1.2, -2.6); kick(g, R, .34, -5.9, -3.5, 1.12, -.62)
    aerial(root, R + .16, -1.6); brains(root, R + .08, 1.9, ['route', 'pack'])
    # The booster: a drum with a ring of six bells round a seventh.
    w, x0, x1 = 1.16, -8.55, -5.62; ring = [(.72 * math.cos(i * TAU / 6), .72 * math.sin(i * TAU / 6)) for i in range(6)]; o = node('booster', root, rear=1, tail=x0, kind='rocket', jets=jets((x0, 0, 0, .34), *[(x0, y, z, .27) for y, z in ring])); s = Sheet('zhernov-boost', x0 - .1, x1 + .1, w); s.panels([x0, -7.5, -6.7, x1], 5, .12); s.ring(-5.9, 28); s.ring(-6.72, weld=True); s.ring(-7.55, weld=True); s.band(-6.6, -6.42, C['yellow']); s.hatch(-7.3, .6, .5, .4); s.hatch(-7.2, .4, .4, .35)
    for q in ('left', 'right'): s.text('УСКОРИТЕЛЬ', -7.15, q, .2, '#d8c9a0'); s.triangle(-6.95, .34 if q == 'left' else .66, .12, C['yellow']); s.note(['ОТДЕЛЯЕТСЯ', 'НЕ СТОЯТЬ СЗАДИ'], -7.1, .18 if q == 'left' else .82, .07, '#d8c9a0')
    k = skin('skin-boost', '#565f50', s, soot=-8.2, wear=.85); dense(.9)
    lathe('boost.can', [(x1 - .8, .85, 'soot'), (x1, 1.08, 'soot'), (x1, 1.13, k), (x1 - .12, w, k), (-6.9, w, k), (-7.75, w, k), (-7.9, w, 'burnt'), (-7.98, w * .97, 'burnt'), (-8.02, w * .88, 'burnt'), (-8.02, 0, 'burnt')], o, n=52); bolts('boost.pin', x1 - .01, 1.105, 14, o, .03); bolts('boost.bolt', -8.02, w * .92, 24, o, .03, way=-1)
    nozzle('boost', x0, .34, o, neck=.24, long=.5, n=22, rings=1)
    for i, at in enumerate(ring): nozzle(f'bell{i}', x0, .27, o, neck=.19, long=.46, n=20, at=at, rings=1, skin='hot-boost')
    for i in range(6): a = (i + .5) * TAU / 6; block(f'boost.clamp{i}', (.2, .3, .12), 'steel', o, (-5.9, -(w + .02) * math.sin(a), (w + .02) * math.cos(a)), .03, tilt=a)
    p = Plate('boost-fin', -.5, .5, .75); p.rib((-.45, .25), (.3, .25)); p.rib((-.2, .05), (-.2, .7)); p.band(-1, 1, C['yellow'], .86, 1); MATS['boost-fin'] = material('boost-fin', '#565f50', sheet=p, soot=-8.0, wear=.9)
    cross('boost.fin', o, [(-.48, 0), (.48, 0), (.0, .75), (-.48, .75)], ['boost-fin'], -7.2, w + .02, thick=.1, root=(.75, .2, .14, 'steel')); return root


if __name__ == '__main__':
    args = sys.argv[1:]; size = int(next((a for a in args if a.isdigit()), 2048))
    for n in [a for a in args if not a.isdigit()] or ['kolun', 'verstak', 'zhernov']: K.make(n, globals()[n], size)
