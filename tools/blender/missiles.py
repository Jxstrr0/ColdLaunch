"""Models, paints and exports the three Eastern missiles, one .glb each, with every part a player can pick.

    pip install bpy pillow numpy
    python tools/blender/missiles.py            # all three at full size (a few minutes each)
    python tools/blender/missiles.py kolun 512  # one, with a small picture, for trying things out

The tools and the notes on each node are in missile_kit.py. Outside shape and paint only: these are game parts.
They should look like an old photograph of the real thing: long, smooth and plain. One dull colour each, small thin fins, stencils you
have to come close to read, and no names, big numbers or bright bands. The three are told apart by their shape and their one colour:
Kolun dull green with little fins up front, Verstak light grey with long wings, Zhernov blue-grey with an open nose and swept wings.
"""
import math, sys
import missile_kit as K   # first: it loads Blender
from missile_kit import MATS, Sheet, Plate, TAU, along, block, cross, dense, dome, fin, glass, half, jets, lathe, lens, material, node, nozzle, ogive, pipe, reach, slab, spine, twin

C = dict(green='#6c7466', pale='#9ca2a1', blue='#727f85', dark='#2b2f30', steel='#7f8484', burnt='#46413d', bare='#74777a', radome='#b5b2a3', rubber='#1d1e1f',
         brass='#8a7a52', soot='#1b1714', void='#050505', gold='#a88c4a')
INK, FAINT, OCHRE, SIDES = '#26292a', '#adaea4', '#97803f', (.3, .7)   # stencils on light and on dark paint, the one thin band of a heavy head, and where the writing goes


def paints(soot, body, heavy):
    """The plain paints. Skins with panel lines are made where they are used, by skin()."""
    K.LOOK.update(primer='#686259', bare='#9da09c', streak='#4d4840', dust='#77736a'); C['body'] = body; C['heavy'] = heavy
    for k in ('body', 'radome'): MATS[k] = material(k, C[k], .62, wear=.45, dirt=.8, soot=soot)
    for k, r in (('dark', .6), ('rubber', .9)): MATS[k] = material(k, C[k], r, wear=.25, dirt=.6)
    MATS['steel'] = material('steel', C['steel'], .45, .8, .4, 1, grain=1); MATS['brass'] = material('brass', C['brass'], .45, .8, .3, .8); MATS['gold'] = material('gold', C['gold'], .3, .9, 0, 0)
    MATS['burnt'] = material('burnt', C['burnt'], .65, .55, .4, 1.3, soot=soot, grain=1); MATS['soot'] = material('soot', C['soot'], .95, wear=0, dirt=.4); MATS['void'] = material('void', C['void'], 1, wear=0, dirt=0)
    for k, c in (('lens', '#14131f'), ('lens-red', '#2a0f0e'), ('lens-teal', '#0d2224')): MATS[k] = lens(k, c)
    for k, c, a in (('smoke', '#5d6663', .34), ('clear', '#8b8a78', .28), ('ember', '#3c1d18', .72)): MATS[k] = glass(k, c, a)
def skin(name, col, sheet, **k): MATS[name] = material(name, C.get(col, col), **{**dict(rough=.62, sheet=sheet, wear=.45, dirt=.85), **k}); return name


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

def window(f, a, k=.03):
    """The ring that holds the glass at the end of a nose that stops at a."""
    r = f(a); return [(a + .01, r * .99, 'dark'), (a + k, r * .96, 'dark'), (a + k, r * .88, 'dark'), (a - .12, r * .84, 'soot'), (a - .12, 0, 'soot')]

def eyes(root, x, f, tip, far=None):
    """Four noses, each the smooth end of the same long curve f. Old: cut off blunt, with a flat window. Sharp: a round glass end with
    a ball behind it. Heat: nearly a point, with a small dark glass. Match: a pale cover right to the tip, with a small window low on each side."""
    dense(1.5); s = Sheet(f'{root.name}-nose', x - .05, tip + .1, f(x)); s.ring(x + .05, 14); own = skin('nose', C['body'], s); at = lambda k: reach(f, f(x) * k, x, tip)
    a = at(.66); r = f(a); e = node('eye.old', root, tip=a + .05 + r * .25); lathe('old.nose', along(f, x, a, own) + window(f, a), e, n=40); dome('old.window', r * .88, a + .02, 'smoke', e, 28, .22, rows=3); camera('old.tube', e, a, r * .55, 'lens')
    a = at(.74); r = f(a); e = node('eye.sharp', root, tip=a + .02 + r * .8); lathe('sharp.nose', along(f, x, a, own) + window(f, a), e, n=40); dome('sharp.dome', r * .95, a + .02, 'clear', e, 28, .8)
    g = r * .5; lathe('sharp.yoke', [(a - .05, g * 1.35, 'dark'), (a + .02, g * 1.35, 'steel'), (a + .02, g * 1.16, 'steel'), (a - .05, g * 1.16, 'dark')], e, n=24)
    dome('sharp.ball', g, a + .05, 'dark', e, 20, .8, start=-math.pi / 2 + .01, rows=9); camera('sharp.eye', e, a + .05 + g * .88, g * .55, 'lens', deep=.14)
    a = at(.42); r = f(a); e = node('eye.heat', root, tip=a + .02 + r); lathe('heat.nose', along(f, x, a, own, 8) + window(f, a, .02), e, n=40); dome('heat.dome', r * .95, a + .01, 'ember', e, 24, 1); dome('heat.dish', r * .5, a - .05, 'gold', e, 16, .5, rows=4)
    s = Sheet(f'{root.name}-radome', x - .05, tip + .1, f(x)); s.ring(x + .05, 18)
    for q in SIDES: s.note(['НЕ КРАСИТЬ'], x + .28, q, .03)
    e = node('eye.match', root, tip=tip + .12); q = skin('radome', 'radome', s, wear=.2, rough=.5)
    lathe('match.nose', along(f, x, x + (tip - x) * .96, q, 9) + [(tip - .01, f(x) * .09, 'steel'), (tip + .03, .03, 'steel'), (tip + .12, .018, 'steel'), (tip + .12, 0, 'steel')], e, n=40)
    for y in (-1, 1):
        w = node(f'match.turn{y}', e); w.rotation_euler.x = y * 2.1; b = x - .3; r = f(b); tilt = math.atan2(f(b + .2) - f(b - .2), .4)
        for name, size, m, up in (('side', (.34, .2, .03), 'dark', 0), ('pane', (.26, .13, .02), 'lens-teal', .014)): block(f'match.{name}{y}', size, m, w, (b, 0, r + up), .01).rotation_euler.y = -tilt
    dense(1)

def head(root, id, x0, x1, f, n=44, tail=None):
    """The warhead section: from the body to the eye, along the same curve. They differ only in their paint and their joints.
    tail: more rings, for a hollow one."""
    h, L = node('head.' + id, root), x1 - x0; dense(1.15); s = Sheet(f'{root.name}-{id}', x0 - .05, x1 + .1, (f(x0) + f(x1)) / 2); at = lambda t: x0 + L * t; s.ring(at(.02)); step, more = (lambda t: 0), {}; col = C['body']
    if id == 'light':
        s.panels([at(t) for t in (0, .5, 1)], 3); s.ring(at(.5), 20)
        for q in SIDES: s.hatch(at(.2), q, L * .14, .12); s.note(['УЧ. 3', '15 КГ'], at(.7), q, .035); s.cross(at(.85), q)
    elif id == 'heavy':   # a hair fatter, a darker paint, one thin band
        col = C['heavy']; step = lambda t: .012 if .05 < t < .99 else 0; s.band(at(.14), at(.14) + .035, OCHRE); s.ring(at(.42), weld=True); s.ring(at(.9), 16)
        for q in SIDES: s.text('34', at(.3), q, .08, FAINT); s.cross(at(.55), q, .03, FAINT); s.note(['ФУГАСНАЯ', 'ОКОНЧ. СНАР.'], at(.72), q, .03, FAINT)
    elif id == 'burst':   # four rows of long panels, ready to part
        s.ring(at(.1), 20); s.band(at(.14), at(.14) + .035, '#6b5140')
        for i in range(4):
            a, b = at(.2 + i * .185), at(.37 + i * .185); s.ring(a); s.ring(b)
            for j in range(10): y = (j + .5) * s.h / 10; s.groove([s.X(a), y, s.X(b), y])
    else:                 # bare hard metal, turned on a lathe
        col, more = C['bare'], dict(metal=.65, rough=.48, grain=1); step = lambda t: .01 if .08 < t < .6 else 0; s.ring(at(.08), 20); s.ring(at(.6), 20)
        for q in SIDES: s.text('52', at(.75), q, .08, INK)
    k = skin(f'skin-{id}', col, s, **more); lathe(f'head.{id}.skin', [(at(t), f(at(t)) + step(t), k) for t in (0, .05, .07, .15, .25, .35, .45, .58, .62, .7, .8, .9, .985, 1)] + (tail or []), h, n=n); dense(1); return h

def gadgets(root, R, belly, back):
    dense(.8); g = node('gadget.hug', root)   # two flat aerials under the belly, looking at the ground
    block('hug.pan', (1.5, R * .8, .07), 'body', g, (belly, 0, -R - .005), .025)
    for i in (0, 1): block(f'hug.pad{i}', (.5, R * .6, .025), 'radome', g, (belly + .33 - i * .66, 0, -R - .045), .01)
    g = node('gadget.decoy', root)            # a slim box of tubes on each side, faired in
    for s in (-1, 1):
        y = s * (R + .03); block(f'decoy.box{s}', (1.1, .16, .34), 'body', g, (back + .3, y, .12), .03); tube = None; spine(f'decoy.nose{s}', back + .7, back + 1.35, .3, .1, 'body', g, nose=.5, tail=.05).matrix_local = K.Matrix.Translation((0, 0, .12)) @ K.Matrix.Rotation(-s * math.pi / 2, 4, 'X') @ K.Matrix.Translation((0, 0, R - .02))
        for i in range(6):
            for j in range(2):
                at = (back - .12 + i * .165, s * (R + .11), .05 + j * .14)
                tube = twin(tube, at) if tube else lathe(f'decoy.t{s}', [(0, .055, 'dark'), (.012, .055, 'dark'), (.012, .045, 'steel'), (.004, .042, 'steel'), (.004, 0, 'steel')], g, at, 10)
                tube.rotation_euler.z = s * math.pi / 2
    dense(1); return node('gadget.kick', root, rear=1)

def kick(g, R, r, x0, x1, y, z):
    """Two slim bottles with their own nozzles, held by two straps each."""
    dense(.9); L = x1 - x0; o = None
    for s in (-1, 1):
        half = node(f'kick.half{s}', g, own=1); at = (0, s * y, z); q = ogive(x1, x1 + r * 3, r)
        lathe(f'kick.bottle{s}', [(a, b, 'body') for a, b, _ in along(q, x1 + r * 3, x1, 0)] + [(x0 + L * .2, r, 'body'), (x0 + L * .06, r, 'burnt'), (x0, r * .7, 'burnt')], half, at, 24)
        nozzle(f'kick{s}', x0 - r * 1.3, r * .7, half, neck=r * .6, long=r * 1.35, n=18, at=(s * y, z), rings=0)
        for i in (.22, .78): block(f'kick.clamp{s}{i}', (.07, abs(y) - R * .7 + r * .4, r * .5), 'steel', half, (x0 + L * i, s * (R * .7 + abs(y)) / 2, z * .85), .015); lathe(f'kick.band{s}{i}', [(x0 + L * i - .03, r + .008, 'steel'), (x0 + L * i + .03, r + .008, 'steel')], half, at, 24)
    g['jets'] = jets(*[(x0 - r * 1.3, s * y, z, r * .7) for s in (-1, 1)]); g['tail'] = x0 - r * 1.3; dense(1)

def aerial(root, R, x):
    g = node('gadget.link', root); p = Plate('link', -.24, .2, .42); MATS['link'] = material('link', C['dark'], .55, sheet=p)
    b = node('link.hinge', g, (x, 0, R), fold_x=1.95, when='fins'); fin('link.blade', [(-.24, 0), (.2, 0), (-.06, .42), (-.24, .42)], 'link', b, (0, 0, 0), .05)   # both lie down in the tube
    h = node('link.spring', g, (x - .75, 0, R), fold_z=1.17, when='fins'); w = lathe('link.whip', [(0, .03, 'dark'), (.1, .022, 'dark'), (.14, .012, 'steel'), (.8, .007, 'steel'), (.82, 0, 'steel')], h, (0, 0, 0), 6); w.rotation_euler.y = -math.pi / 2 - .35

def brains(root, R, x, ids):
    """A lid, or a long low back with aerials let into it."""
    node('brain.hand', root)
    if 'auto' in ids:
        b = node('brain.auto', root); spine('auto.lid', x - .55, x + .5, .26, .07, 'body', b, (0, 0, R - .02), .3, .25); s = None
        for i in range(4): at = (x - .2 + i * .09, 0, R + .045); s = twin(s, at) if s else block('auto.slot', (.035, .12, .02), 'void', b, at, .005)
    if 'route' in ids:  # pale patches that look at the sky
        b = node('brain.route', root); spine('route.spine', x - 1.75, x + 1.0, .32, .12, 'body', b, (0, 0, R - .025)); q = None
        for i in range(3): at = (x + .25 - i * .62, 0, R + .09); q = twin(q, at) if q else block('route.patch', (.3, .15, .02), 'radome', b, at, .008)
    if 'pack' in ids:   # dark blades to talk to the others
        b = node('brain.pack', root); spine('pack.spine', x - 1.75, x + 1.0, .32, .12, 'dark', b, (0, 0, R - .025)); c = None
        for i in range(3): at = (x - 1.0 + i * .55, 0, R + .07); c = twin(c, at) if c else fin('pack.comb', [(-.12, 0), (.1, 0), (-.04, .2), (-.12, .2)], 'dark', b, at, .03)

def vanes(a, x, r, k=1):
    """Paddles standing in the jet, on a collar round the bell with a motor for each."""
    lathe('vane.collar', [(x + .3 * k, r + .04, 'steel'), (x + .1 * k, r + .07, 'steel'), (x - .02, r + .07, 'dark'), (x - .02, r + .03, 'dark'), (x + .3 * k, r + .03, 'steel')], a, n=32); p = b = None
    for i in range(4):
        t = i * TAU / 4; arm = node(f'vane.arm{i}', a); arm.rotation_euler.x = t
        p = twin(p, parent=arm) if p else fin('vane.paddle', [(-.15 * k, -r * .5), (.15 * k, -r * .5), (.12 * k, .03), (-.13 * k, .03)], 'burnt', arm, (x - .1, 0, r), .05 * k); b = twin(b, parent=arm) if b else block('vane.motor', (.22 * k, .11 * k, .08 * k), 'dark', arm, (x + .12 * k, 0, r + .07 * k), .02)

def raceway(name, x0, x1, R, parent, turns, w=.13, h=.05, mat='body'):
    """A low cover along the body for the cables, at each of these angles from the top."""
    for i, a in enumerate(turns): spine(f'{name}{i}', x0, x1, w, h, mat, parent).matrix_local = K.Matrix.Rotation(a, 4, 'X') @ K.Matrix.Translation((0, 0, R - .012))

def tail(name, a, back, front, top, lead, trail, x, r, soot, k=1, thick=.05, **more):
    """Four plain fins. lead and trail are how far forward the tip starts and ends."""
    p = Plate('tail-' + name, back * k, front * k, top * k); p.panels([back * k, front * k], 1)
    for t in (.3, .66): p.rib((back * k + .03, top * k * t), ((front + (lead - front) * t) * k - .04, top * k * t))
    p.groove([p.X((back + .24) * k), p.Y(top * k * .08), p.X((trail + .2) * k), p.Y(top * k * .9)], .012, 150); MATS[p.name] = material(p.name, C['body'], .62, sheet=p, soot=soot, wear=.5, dirt=.9)
    cross(f'{name}.tail', a, [(back * k, 0), (front * k, 0), (lead * k, top * k), (trail * k, top * k)], [p.name], x, r, thick=thick, **more)


# ---------------------------------------------------------------- the three missiles
def kolun():
    """The short one. A plain round body in dull green, a long pointed nose with four little fins behind it, and four more at the tail."""
    R, root = .6, node('kolun'); paints(-4.3, C['green'], '#575e4e'); f = ogive(2.2, 4.55, R)
    s = Sheet('kolun', -1.7, 2.2, R); s.panels([-1.6, -.5, .9, 2.1], 3)
    for x, b in ((-1.5, 18), (-.5, 0), (.9, 18), (2.0, 18)): s.ring(x, b)
    s.along(-1.5, 2, .4); s.along(-1.5, 2, .6); s.hatch(-.2, .44, .4, .16); s.hatch(1.1, .62, .34, .14); s.hatch(-1.25, .67, .3, .12); s.hatch(-1.1, .36, .26, .1); s.hatch(.2, .7, .3, .14); s.hatch(-.3, .58, .3, .14)
    for q in SIDES:
        L = q < .5; s.text('07-117', -1.0, q, .085); s.triangle(1.55, q); s.note(['НЕ БРАТЬСЯ'], .5, q); s.note(['ИЗД. 07-4', 'ПРОВЕРЕНО', '12 · III'], 1.4, .2 if L else .8, .028, box=True); s.cross(-.05, .17 if L else .83); s.arrow(.2, q)
    s.note(['ВЕРХ'], .1, 'top', .035); skin('paint', 'body', s); dense(1.35)
    b = node('base', root); lathe('mid', [(-1.6, R, 'paint'), (-.5, R, 'paint'), (.9, R, 'paint'), (2.1, R, 'paint')], b, n=48); dense(.9); raceway('race', -1.5, 1.9, R, b, (2.35, -2.35))
    for i, x in enumerate((-.9, 1.3)): block(f'lug{i}', (.22, .1, .05), 'steel', b, (x, 0, R), .015)
    for id, end, aft in (('std', -4.45, 0), ('long', -6.15, -1.7)):
        m = node('motor.' + id, root, aft=aft, tail=end, jets=jets((end, 0, 0, .44)), kind='rocket'); e = -3.75 + aft; s = Sheet('kolun-' + id, e - .1, -1.5, R); s.panels([e, e + 1.1, -1.6], 3)
        for x in (e + .12, -2.4) if not aft else (e + .12, e + 1.6, -2.3): s.ring(x, 18)
        s.ring(e + .7, weld=True); s.hatch(-2.15, .64, .3, .13)
        for q in SIDES: s.triangle(e + .5, q); s.note(['ДВИГАТЕЛЬ', f'№ {"117" if aft else "042"}', 'СРОК 5 ЛЕТ'], -2.9, q, .03, FAINT if aft else INK); s.note(['ОПАСНО СТРУЯ'], e + .9, q, .035, FAINT if aft else INK)
        k = skin('skin-' + id, '#62685a' if aft else 'body', s, soot=e - .45); dense(1.15)
        lathe(id + '.can', [(-1.6, R, 'dark'), (-1.63, R, k), ((e - 1.8) / 2, R, k), (e + .1, R, k), (e, R * .995, 'burnt'), (e - .2, R * .94, 'burnt'), (e - .34, R * .8, 'burnt'), (e - .36, .44, 'burnt')], m, n=48); dense(1); nozzle(id, end, .44, m, neck=.44, long=.4, rings=1); raceway(id + '.race', e + .2, -1.7, R, m, (2.35, -2.35), mat=k)
    for id in ('light', 'heavy', 'burst'): head(root, id, 2.1, 3.3, f)
    eyes(root, 3.3, f, 4.55)
    for id, k in (('small', 1), ('big', 1.4), ('vane', 1.12)):
        c = node('fins.' + id, root); p = Plate('canard-' + id, -.26 * k, .26 * k, .44 * k); p.rib((-.24 * k, .2 * k), (.1 * k, .2 * k)); MATS['canard-' + id] = material('canard-' + id, C['body'], .6, sheet=p, wear=.5)
        dense(1.2); cross(f'{id}.canard', c, [(-.26 * k, 0), (.26 * k, 0), (-.06 * k, .44 * k), (-.24 * k, .44 * k)], ['canard-' + id], 1.72, R, thick=.045)
        a = node(f'fins.{id}.rear', c, rear=1); tail(id, a, -.6, .55, .86, -.3, -.6, -3.0, R, -4.1, k, root=(.9 * k, .09, .06, 'body')); dense(1)
        if id == 'vane': vanes(a, -4.45, .44)
    g = gadgets(root, R, .2, -1.2); kick(g, R, .17, -3.7, -1.9, .72, -.3); aerial(root, R, .5); brains(root, R, .75, ['auto'])
    # The booster: the same width as the missile, four nozzles and four stub fins.
    w, x0, x1 = R, -5.85, -4.02; o = node('booster', root, rear=1, tail=x0, jets=jets(*[(x0, .26 * y, .26 * z, .18) for y in (-1, 1) for z in (-1, 1)])); s = Sheet('kolun-boost', x0 - .1, x1 + .1, w); s.panels([x0, -4.8, x1], 2); s.ring(-4.12, 18); s.ring(-4.5); s.ring(-5.3, weld=True)
    for q in SIDES: s.note(['УСКОРИТЕЛЬ'], -4.8, q, .045, FAINT); s.triangle(-4.32, q); s.note(['ОТДЕЛЯЕТСЯ'], -5.05, q, .03, FAINT)
    k = skin('skin-boost', '#5b6055', s, soot=-5.55); dense(.95)
    lathe('boost.can', [(x1 - .5, .5, 'soot'), (x1, .57, 'soot'), (x1, .598, k), (-4.4, w, k), (-5.3, w, k), (-5.4, w, 'burnt'), (-5.5, w * .94, 'burnt'), (-5.52, 0, 'burnt')], o, n=44); bolts('boost.bolt', -5.51, w * .84, 16, o, .018, way=-1)
    for i, (y, z) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))): nozzle(f'boost{i}', x0, .18, o, neck=.13, long=.3, n=18, at=(.26 * y, .26 * z), rings=0, skin='hot-boost0' if i else None)
    p = Plate('boost-fin', -.36, .34, .46); MATS['boost-fin'] = material('boost-fin', '#5b6055', sheet=p, soot=-5.4); cross('boost.fin', o, [(-.36, 0), (.34, 0), (-.1, .46), (-.36, .46)], ['boost-fin'], -5.0, w, thick=.045); return root


def verstak():
    """The long slim one, light grey. Straight wings that swing out of slots, a scoop that drops from the belly, lattice fins on its booster."""
    R, root = .54, node('verstak'); paints(-5.3, C['pale'], '#6b7270'); f = ogive(3.35, 5.72, R, .72)
    s = Sheet('verstak', -2.7, 3.3, R); s.panels([-2.6, -1.2, .1, 1.6, 3.2], 3)
    for x, b in ((-2.5, 18), (-1.2, 0), (.1, 18), (1.6, 0), (3.1, 18)): s.ring(x, b)
    s.along(-2.5, 3.1, .42); s.along(-2.5, 3.1, .58); s.hatch(1.8, .62, .4, .15); s.hatch(-.9, .37, .34, .14); s.hatch(2.3, .36, .3, .12); s.hatch(-2.2, .66, .34, .13); s.hatch(.3, .63, .3, .13); s.hatch(-.2, .46, .26, .1); s.hatch(2.6, .55, .24, .11)
    for q in (.32, .68):
        L = q < .5; s.text('214-09', -1.9, q, .085); s.triangle(1.38, q); s.note(['НЕ НАСТУПАТЬ'], .55, q); s.note(['ИЗДЕЛИЕ 214', 'ПАРТИЯ 9', 'КОНТРОЛЬ ОТК'], 1.95, .18 if L else .82, .028, box=True); s.arrow(-.6, q); s.note(['КРЫЛО'], -.85, q); s.cross(1.0, .17 if L else .83); s.cross(-1.55, .17 if L else .83)
    s.note(['ВЕРХ'], 1.0, 'top', .035); skin('paint', 'body', s); dense(1.35)
    b = node('base', root); lathe('mid', [(-2.6, R, 'paint'), (-1.2, R, 'paint'), (.1, R, 'paint'), (1.6, R, 'paint'), (3.2, R, 'paint')], b, n=48); dense(.9)
    i = node('scoop', b, (-2.3, 0, -R + .06), fold_z=.24, when='intake')   # hinged at the back, so its mouth drops into the wind
    q = block('scoop.box', (1.4, .44, .36), 'body', i, (.72, 0, -.16), .06, (.98, .25)); q.rotation_euler.x = math.pi; block('scoop.mouth', (.03, .34, .24), 'void', i, (1.41, 0, -.17), .03); block('scoop.split', (.3, .02, .24), 'steel', i, (1.33, 0, -.17), .005)
    block('bay', (1.6, .5, .04), 'dark', b, (-1.55, 0, -R + .0), .02)
    for y in (-1, 1): block(f'slot{y}', (2.5, .04, .07), 'void', b, (-.62, y * (R - .012), 0), .012)
    raceway('race', -2.35, 1.4, R, b, (2.5, -2.5), .1, .045)
    p = Plate('wing', -.52, .1, 3.0); p.panels([-.52, .1], 1); [p.rib((-.5 + .2 * t, 3 * t), (.08 - .05 * t, 3 * t)) for t in (.2, .5, .8)]; p.groove([p.X(-.4), p.Y(.4), p.X(-.24), p.Y(2.6)], .012, 150); p.note(['НЕ НАСТУПАТЬ'], -.16, 1.2); MATS['wing'] = material('wing', C['pale'], sheet=p, wear=.45)
    dense(1.1); cross('wing', b, [(-.52, 0), (.1, 0), (.04, 3.0), (-.32, 3.0)], ['wing'], .62, R - .1, fold=('z', 1.53), angles=[math.pi / 2, -math.pi / 2], thick=.06, when='wings')
    for id, end, aft in (('std', -5.45, 0), ('long', -7.35, -1.9)):
        m = node('motor.' + id, root, aft=aft, tail=end, jets=jets((end, 0, 0, .34)), kind='jet'); e = -4.65 + aft; s = Sheet('verstak-' + id, e - .1, -2.5, R); s.panels([e, e + .9, -2.6], 3); s.ring(e + .2, 18); s.ring(e + .95)
        s.hatch(-3.2, .64, .28, .12) if not aft else (s.hatch(-4.4, .64, .4, .14), s.hatch(-4.2, .38, .3, .13), s.ring(-4.6, 18))
        for q in (.32, .68): s.note(['ГОРЯЧО', 'СТРУЯ'], e + .6, q, .04, FAINT if aft else '#8a3528'); s.triangle(e + .36, q)
        k = skin('skin-' + id, '#858a86' if aft else 'body', s, soot=e - .45); dense(1.15)
        lathe(id + '.can', [(-2.6, R, 'dark'), (-2.63, R, k), ((e - 2.9) / 2, R, k), (e + .05, R, k), (e, R * .995, 'burnt'), (e - .3, R * .9, 'burnt'), (e - .45, .4, 'burnt'), (e - .47, .36, 'burnt')], m, n=48); dense(1)
        nozzle(id, end, .34, m, neck=.36, long=.42, throat=.72, rings=0); lathe(id + '.cone', [(end + .02, 0, 'burnt'), (end + .1, .05, 'burnt'), (end + .4, .15, 'burnt')], m, n=16)
    for id in ('light', 'heavy', 'burst', 'deep'): head(root, id, 3.2, 4.7, f)
    eyes(root, 4.7, f, 5.72)
    c = node('cover', root, tip=5.92); s = Sheet('verstak-cap', 4.6, 6, .4); s.ring(4.78, 12); [s.note(['СНЯТЬ', 'ПЕРЕД ПУСКОМ'], 5.05, q, .035, FAINT) for q in SIDES]; skin('cap', '#5e6460', s); dense(.6); g = ogive(3.35, 5.92, R + .035, .72)   # the same nose, one size up
    lathe('cap', along(g, 4.66, 5.84, 'cap', 8) + [(5.92, .01, 'cap'), (5.86, .01, 'soot'), (5.5, g(5.5) - .03, 'soot'), (5.0, g(5.0) - .02, 'soot'), (4.66, g(4.66) - .02, 'soot')], c, n=32); dense(1)
    for id, k in (('small', 1), ('big', 1.4), ('vane', 1.12)):
        a = node('fins.' + id, root, rear=1); dense(1.2); tail(id, a, -.34, .32, .8, .06, -.3, -4.05, R, -5.1, k, root=(.5 * k, .09, .06, 'body')); dense(1)
        if id == 'vane': vanes(a, -5.45, .34, .9)
    g = gadgets(root, R, 1.4, -2.25); kick(g, R, .17, -4.6, -2.85, .68, -.24); aerial(root, R, -.6); brains(root, R, 1.9, ['auto', 'route', 'pack'])
    # The booster: as slim as the missile, one big bell with four small ones to steer it, and the lattice fins.
    w, x0, x1 = R, -7.15, -5.0; o = node('booster', root, rear=1, tail=x0, kind='rocket', jets=jets((x0, 0, 0, .34))); s = Sheet('verstak-boost', x0 - .1, x1 + .1, w); s.panels([x0, -6.2, x1], 2); s.ring(-5.12, 18); s.ring(-5.45); s.ring(-6.3, 18)
    for q in SIDES: s.note(['УСКОРИТЕЛЬ'], -6.0, q, .045, FAINT); s.triangle(-5.3, q); s.note(['ОТДЕЛЯЕТСЯ', 'НЕ СТОЯТЬ СЗАДИ'], -6.0, q + (.07 if q < .5 else -.07), .028, FAINT)
    k = skin('skin-boost', '#656b67', s, soot=-6.7); dense(.95)
    lathe('boost.can', [(x1 - .5, .46, 'soot'), (x1, .515, 'soot'), (x1, w - .002, k), (-5.5, w, k), (-6.4, w, k), (-6.52, w, 'burnt'), (-6.62, w * .93, 'burnt'), (-6.64, 0, 'burnt')], o, n=44); bolts('boost.bolt', -6.63, w * .84, 16, o, .016, way=-1)
    nozzle('boost', x0, .34, o, neck=.23, long=.5, rings=1)
    for i in range(4): a = TAU / 8 + i * TAU / 4; nozzle(f'vern{i}', -6.84, .07, o, neck=.05, long=.16, n=12, at=(.42 * math.cos(a), .42 * math.sin(a)), rings=0, skin='hot-vern0' if i else None)
    dense(.8); K.lattice('boost.grid', o, -5.75, w + .01, .5, .56, 5, 'steel', turn=TAU / 8); dense(1); return root

def zhernov():
    """As big as a small aircraft, blue-grey. An open nose with a cone standing in it, swept wings, a plain round back."""
    R, root = 1.12, node('zhernov'); paints(-6.5, C['blue'], '#556166')
    s = Sheet('zhernov', -3.3, 3.7, R); s.panels([-3.2, -1.6, .2, 2.0, 3.6], 5)
    for x, b in ((-3.08, 32), (-1.6, 0), (.2, 32), (2.0, 0), (3.48, 32)): s.ring(x, b)
    for at in (.34, .44, .56, .66): s.along(-3.1, 3.45, at)
    for x, q, w, h in ((.5, .39, .6, .26), (2.3, .61, .5, .26), (-1.2, .61, .6, .28), (-2.8, .39, .5, .24), (2.5, .41, .4, .2), (-.9, .41, .36, .2), (-2.7, .6, .4, .2), (1.3, .6, .3, .18), (-2.2, .18, .5, .26), (.6, .82, .5, .26), (1.0, .17, .4, .24), (-1.3, .83, .4, .24)): s.hatch(x, q, w, h)
    for q in SIDES:
        L = q < .5; s.text('02-031', -2.2, q, .14); s.triangle(2.95, q, .06); s.note(['ОПАСНО', 'ВОЗДУХОЗАБОРНИК'], 2.6, q, .045, '#8a3528'); s.note(['ИЗДЕЛИЕ 02', 'МАССА С ТОПЛИВОМ', 'СМ. ФОРМУЛЯР'], -1.15, .2 if L else .8, .035, box=True)
        s.cross(1.75, .2 if L else .8, .045); s.cross(-1.95, .2 if L else .8, .045); s.arrow(-.3, q, .25); s.note(['НЕ НАСТУПАТЬ'], .2, .333 if L else .667, .04)
    skin('skin', 'body', s); dense(1.3)
    b = node('base', root); lathe('mid', [(-3.2, R, 'skin'), (-1.6, R, 'skin'), (.2, R, 'skin'), (2.0, R, 'skin'), (3.6, R, 'skin')], b, n=60); dense(.9)
    spine('back', -2.9, 3.2, .34, .12, 'body', b, (0, 0, R - .02), .9, .6); raceway('race', -3.0, 3.3, R, b, (2.5, -2.5), .18, .06)
    for y in (-1, 1): block(f'root{y}', (4.0, .12, .1), 'body', b, (-.4, y * (R - .01), 0), .04)
    for i, x in enumerate((-2.2, 2.4)): block(f'lug{i}', (.3, .14, .06), 'steel', b, (x, .3, R - .03), .02)
    p = Plate('wing', -1.7, 2.2, 1.95); p.panels([-1.7, -1.0, .4, 2.2], 2)
    for t in (.06, .36, .7): p.rib((-1.66, 1.95 * t), (2.1 - 3.0 * t, 1.95 * t))
    p.rib((-1.1, .05), (-1.2, 1.85)); p.groove([p.X(-1.42), p.Y(.2), p.X(-1.5), p.Y(1.7)], .014, 160); p.note(['НЕ НАСТУПАТЬ'], -.3, .9, .045); MATS['wing'] = material('wing', C['blue'], sheet=p, wear=.5)
    dense(1.05); cross('wing', b, [(-1.7, 0), (2.2, 0), (-.95, 1.95), (-1.65, 1.95)], ['wing'], -.6, R + .03, fold=('x', 1.5), angles=[math.pi / 2, -math.pi / 2], thick=.1, when='wings', tuck=.7)
    for id, end, aft, kind, r in (('std', -6.6, 0, 'rocket', .78), ('long', -8.3, -1.7, 'rocket', .84), ('ram', -7.0, -.3, 'ram', 1.0)):
        m = node('motor.' + id, root, aft=aft, tail=end, jets=jets((end, 0, 0, r)), kind=kind); e = {'std': -5.6, 'long': -7.3, 'ram': -5.6}[id]; s = Sheet('zhernov-' + id, e - .2, -3.1, R); s.panels([e, e + .8, -4.0, -3.2], 5); s.ring(e + .25, 32); s.ring(-4.1); s.hatch(-3.95, .62, .44, .24); s.hatch(-3.9, .38, .36, .2)
        ink = INK if id == 'std' else FAINT
        if id == 'long': s.ring(-5.6, 32); s.hatch(-5.4, .6, .5, .26); s.hatch(-6.3, .4, .4, .22)
        if id == 'ram': [s.ring(e + .5 + i * .28) for i in range(5)]
        for q in SIDES: s.note(['ОПАСНО  СТРУЯ'], -4.6, q, .06, ink); s.triangle(-4.3, q, .05)
        k = skin('skin-' + id, {'std': 'body', 'long': '#5f6a6d', 'ram': '#6b6a68'}[id], s, soot=e - .6, **(dict(metal=.7, rough=.5, grain=1) if id == 'ram' else {})); dense(1.1)
        front, end_ = [(-3.2, R, 'dark'), (-3.23, R, k), ((e - 3.9) / 2, R, k), (e + .02, R, k)], [(e, R * .995, 'burnt'), (e - .35, R * .93, 'burnt')]
        if id == 'ram':   # one long open pipe, belled at the end
            lathe('ram.can', front + end_ + [(e - .55, .9, 'burnt'), (-6.25, .88, 'burnt'), (-6.5, .94, 'burnt'), (end, 1.04, 'burnt'), (end, 1.0, 'soot'), (-6.5, .9, 'soot'), (-6.25, .82, 'soot'), (-5.4, .8, 'soot'), (-5.3, .8, 'void'), (-5.3, 0, 'void')], m, n=60); dense(.9)
            for i in range(2): lathe(f'ram.hoop{i}', [(-5.95 - i * .4, .9, 'steel'), (-5.95 - i * .4, .925, 'steel'), (-6.0 - i * .4, .925, 'steel'), (-6.0 - i * .4, .9, 'steel')], m, n=44)
            for i, q in enumerate((.66, .36)): lathe(f'ram.gutter{i}', [(-5.6, q, 'burnt'), (-5.75, q + .05, 'burnt'), (-5.75, q - .05, 'burnt'), (-5.6, q, 'burnt')], m, n=28)
            for y in (-1, 1): block(f'ram.duct{y}', (3.5, .36, .7), k, m, (-3.15, y * (R + .05), -.25), .12, (.72, .9)); block(f'ram.mouth{y}', (.04, .26, .5), 'void', m, (-1.415, y * (R + .05), -.27), .04)
        else:
            lathe(id + '.can', front + end_ + [(e - .42, r + .02, 'burnt'), (e - .45, .62, 'burnt')], m, n=60); dense(.95); nozzle(id, end, r, m, neck=.6, long=.9, throat=.55, n=44, rings=1); raceway(id + '.race', e + .3, -3.3, R, m, (2.5, -2.5), .18, .06, k)
    g = lambda x: R - .2 * max(0, (x - 3.6) / 2.1) ** 2; lip = [(5.7, g(5.7), 'steel'), (5.74, g(5.7) - .03, 'steel'), (5.7, g(5.7) - .06, 'soot'), (4.5, .84, 'void'), (4.45, 0, 'void')]   # a thin sharp lip
    for id in ('light', 'heavy', 'burst', 'deep'): head(root, id, 3.6, 5.66, g, 60, lip)
    st = None
    for i in range(4): arm = node(f'strut{i}', b); arm.rotation_euler.x = TAU / 8 + i * TAU / 4; st = twin(st, parent=arm) if st else fin('strut', [(-.5, 0), (.5, 0), (.4, .42), (-.5, .42)], 'dark', arm, (4.95, 0, .5), .07)
    f = ogive(4.7, 7.3, .62, 1.0); s = Sheet('zhernov-cone', 4.4, 6.5, .5); s.ring(4.9); s.ring(5.9, 14); skin('cone', '#8b8f90', s, metal=.6, rough=.45, grain=1, wear=.3); dense(1.2); lathe('cone', [(4.46, .58, 'dark'), (4.7, .62, 'cone')] + along(f, 4.8, 6.35, 'cone', 7), b, n=44); dense(1)
    was = C['body']; C['body'] = '#82888a'; eyes(root, 6.35, f, 7.3); C['body'] = was
    c = node('cover', root, tip=7.5); s = Sheet('zhernov-cap', 5.4, 7.6, .8); s.ring(5.75, 26); s.ring(6.5)
    for q in SIDES: s.note(['СНИМАЕТСЯ', 'НЕ КАСАТЬСЯ'], 6.05, q, .05, FAINT); s.triangle(6.3, q, .05)
    h = ogive(5.2, 7.5, R - .11, .8); skin('cap', '#525c60', s); dense(.55); q = half(lathe('cap', along(h, 5.5, 7.4, 'cap', 10) + [(7.5, .01, 'cap'), (7.42, .01, 'soot'), (7.0, h(7.0) - .04, 'soot'), (6.3, h(6.3) - .04, 'soot'), (5.5, h(5.5) - .02, 'soot')], c, n=52)); twin(q, turn=(math.pi, 0, 0)); dense(1)
    for id, k in (('small', 1), ('big', 1.3), ('vane', 1.1)):
        a = node('fins.' + id, root, rear=1); dense(1.05); tail(id, a, -.85, .85, 1.35, -.4, -.85, -4.65, R, -6.0, k, .08, tuck=.6, root=(1.3 * k, .14, .1, 'body')); dense(1)
        if id == 'vane': vanes(a, -6.6, .8, 1.4)
    g = gadgets(root, R, 1.2, -2.6); kick(g, R, .28, -5.7, -3.3, 1.2, -.55)
    aerial(root, R + .08, -1.6); brains(root, R + .06, 1.9, ['route', 'pack'])
    # The booster: a drum with a ring of six bells round a seventh.
    w, x0, x1 = R, -8.55, -5.95; ring = [(.68 * math.cos(i * TAU / 6), .68 * math.sin(i * TAU / 6)) for i in range(6)]; o = node('booster', root, rear=1, tail=x0, kind='rocket', jets=jets((x0, 0, 0, .32), *[(x0, y, z, .26) for y, z in ring])); s = Sheet('zhernov-boost', x0 - .1, x1 + .1, w); s.panels([x0, -7.5, -6.7, x1], 4); s.ring(-6.08, 32); s.ring(-6.72); s.ring(-7.55, weld=True); s.hatch(-7.3, .6, .36, .22); s.hatch(-7.2, .4, .3, .2)
    for q in SIDES: s.note(['УСКОРИТЕЛЬ'], -7.1, q, .075, FAINT); s.triangle(-6.5, q, .05); s.note(['ОТДЕЛЯЕТСЯ', 'НЕ СТОЯТЬ СЗАДИ'], -7.1, .2 if q < .5 else .8, .04, FAINT)
    k = skin('skin-boost', '#596365', s, soot=-8.0); dense(.9)
    lathe('boost.can', [(x1 - .7, .9, 'soot'), (x1, 1.07, 'soot'), (x1, w - .003, k), (-6.9, w, k), (-7.75, w, k), (-7.9, w, 'burnt'), (-8.0, w * .95, 'burnt'), (-8.02, 0, 'burnt')], o, n=56); bolts('boost.bolt', -8.01, w * .89, 24, o, .024, way=-1)
    nozzle('boost', x0, .32, o, neck=.23, long=.5, n=22, rings=0)
    for i, at in enumerate(ring): nozzle(f'bell{i}', x0, .26, o, neck=.18, long=.46, n=20, at=at, rings=0, skin='hot-boost')
    p = Plate('boost-fin', -.45, .45, .62); MATS['boost-fin'] = material('boost-fin', '#596365', sheet=p, soot=-7.8); cross('boost.fin', o, [(-.45, 0), (.45, 0), (-.1, .62), (-.45, .62)], ['boost-fin'], -7.2, w, thick=.07); return root


THIN = dict(kolun=.68, verstak=.72, zhernov=.74)   # how much of the width written above is left, see slim()
if __name__ == '__main__':
    args = sys.argv[1:]; size = int(next((a for a in args if a.isdigit()), 2048))
    for n in [a for a in args if not a.isdigit()] or list(THIN): K.make(n, globals()[n], size, THIN[n])
