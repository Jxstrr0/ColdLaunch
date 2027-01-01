"""Models, paints and exports the three Western missiles, one .glb each. Same way of working as missiles.py, and the same node
names and notes, with the Western part ids (src/data/weapons-west.js).

    python tools/blender/missiles_west.py                # all three at full size (a few minutes each)
    python tools/blender/missiles_west.py drover 512     # one, with a small picture, for trying things out

Outside shape and paint only. As plain as the Eastern ones and even smoother: machined joints, cool greys and small black stencils in
plain English, with no names, so a new name needs no new paint. Drover is off-white with four wings round its middle, tollgate a grey
tube with long straight wings, kingbolt dark and flat-sided. Folded, drover and tollgate fit a 2 m hatch and kingbolt a 2.6 m one.
"""
import math, sys
import missile_kit as K   # first: it loads Blender
from missile_kit import MATS, Sheet, Plate, Wrap, TAU, along, block, cross, dense, dome, fin, glass, jets, lathe, lens, material, node, nozzle, ogive, pipe, reach, slab, spine, twin
from missiles import bolts, camera, raceway, window

C = dict(white='#a5abab', ghost='#838d92', slate='#4d5a62', dark='#2a2e31', steel='#858a8b', burnt='#47423e', radome='#b2b1a6', navy='#4a5257', rubber='#1c1d1f',
         brass='#8a7a52', gold='#a88c4a', soot='#1b1815', void='#050505')
INK, FAINT, OCHRE, RED, SIDES = '#23282c', '#a9afaf', '#a08a45', '#7f3a30', (.3, .7)


def paints(soot, body):
    K.LOOK.update(primer='#70736c', bare='#a5a9a8', streak='#55534e', dust='#7c7c75'); C['body'] = body
    for k in ('body', 'navy', 'radome'): MATS[k] = material(k, C[k], .55, wear=.22, dirt=.6, soot=soot)
    for k, r in (('dark', .55), ('rubber', .9)): MATS[k] = material(k, C[k], r, wear=.2, dirt=.5)
    MATS['steel'] = material('steel', C['steel'], .4, .85, .3, .7, grain=1); MATS['brass'] = material('brass', C['brass'], .4, .85, .3, .5); MATS['gold'] = material('gold', C['gold'], .3, .9, 0, 0)
    MATS['burnt'] = material('burnt', C['burnt'], .55, .6, .35, 1.2, soot=soot, grain=1); MATS['soot'] = material('soot', C['soot'], .95, wear=0, dirt=.3); MATS['void'] = material('void', C['void'], 1, wear=0, dirt=0)
    for k, c in (('lens', '#0c1118'), ('lens-red', '#260f14'), ('lens-coat', '#1c1730'), ('lens-scene', '#0d2428')): MATS[k] = lens(k, c)
    for k, c, a in (('window', '#47535a', .4), ('coat', '#544c66', .42), ('scene', '#35555c', .5)): MATS[k] = glass(k, c, a)
def skin(name, col, sheet, **k): MATS[name] = material(name, C.get(col, col), **{**dict(rough=.55, sheet=sheet, wear=.25, dirt=.6), **k}); return name


# ---------------------------------------------------------------- round noses
def eyes(root, x, f, tip):
    """Four noses on the same long curve f. Tube: cut off blunt, with a flat window. Zoom: a big round lens. Ear: a pale radome right
    to the tip. Scene: the plain nose, with a cut-glass window under its chin."""
    dense(1.5); s = Sheet(f'{root.name}-nose', x - .05, tip + .1, f(x)); s.ring(x + .05, 18); own = skin('nose', C['body'], s); at = lambda k: reach(f, f(x) * k, x, tip)
    a = at(.62); r = f(a); e = node('eye.tube', root, tip=a + .05 + r * .2); lathe('tube.nose', along(f, x, a, own) + window(f, a), e, n=40); dome('tube.window', r * .88, a + .02, 'window', e, 28, .2, rows=3); camera('tube.eye', e, a, r * .5, 'lens', deep=.22)
    a = at(.74); r = f(a); e = node('eye.zoom', root, tip=a + .03 + r * .5); lathe('zoom.nose', along(f, x, a, own) + window(f, a), e, n=40); dome('zoom.front', r * .9, a + .02, 'coat', e, 32, .5, rows=5); lathe('zoom.inner', [(a - .1, r * .66, 'dark'), (a + .02, r * .7, 'steel'), (a + .03, r * .58, 'dark'), (a - .02, r * .52, 'soot')], e, n=28); dome('zoom.back', r * .55, a - .03, 'lens-coat', e, 24, .35, rows=4)
    s = Sheet(f'{root.name}-radome', x - .05, tip + .1, f(x)); s.ring(x + .05, 20); [s.note(['NO PAINT', 'NO STEP'], x + .28, q, .028) for q in SIDES]
    e = node('eye.ear', root, tip=tip); k = skin('radome', 'radome', s, wear=.12, rough=.48); lathe('ear.nose', along(f, x, x + (tip - x) * .97, k, 10) + [(tip - .01, f(x) * .07, 'steel'), (tip, 0, 'steel')], e, n=40); c = None
    for i in range(4): arm = node(f'ear.arm{i}', e); arm.rotation_euler.x = TAU / 8 + i * TAU / 4; c = twin(c, parent=arm) if c else fin('ear.comb', [(-.1, 0), (.1, 0), (-.02, .07), (-.1, .07)], 'dark', arm, (x - .14, 0, f(x - .14) - .01), .025)
    e = node('eye.scene', root, tip=tip); lathe('scene.nose', along(f, x, x + (tip - x) * .97, own, 10) + [(tip, 0, own)], e, n=40); r = f(x); b = x + (tip - x) * .22; h = -f(b) * .62   # the chin: a small faceted window, set into the curve
    lathe('scene.sill', [(b - .5, r * .1, 'dark'), (b - .36, r * .34, 'dark'), (b - .05, r * .46, 'dark'), (b + .1, r * .46, 'dark'), (b + .11, r * .4, 'soot'), (b, 0, 'soot')], e, (0, 0, h), n=6, smooth=5); lathe('scene.glass', [(b + .1, r * .43, 'scene'), (b + .26, r * .32, 'scene'), (b + .38, r * .14, 'scene'), (b + .4, 0, 'scene')], e, (0, 0, h), n=6, smooth=5)
    for y in (-1, 1): camera(f'scene.eye{y}', e, b + .2, r * (.15 if y > 0 else .11), 'lens-scene', (y * r * .17, h), 'steel', .16)
    dense(1)

def head(root, id, x0, x1, f, n=44):
    """The warhead section, along the same curve as the nose. They differ in their paint and their joints, never in bulk."""
    h, L = node('head.' + id, root), x1 - x0; at = lambda t: x0 + L * t; s = Sheet(f'{root.name}-{id}', x0 - .05, x1 + .1, (f(x0) + f(x1)) / 2); s.ring(at(.02)); dense(1.15); col, more = C['body'], {}
    if id == 'plain':
        s.panels([at(0), at(.5), at(1)], 3); s.ring(at(.5), 20); s.band(at(.1), at(.1) + .03, OCHRE)
        for q in SIDES: s.hatch(at(.22), q, L * .14, .11); s.note(['LOAD 1'], at(.68), q, .035); s.cross(at(.84), q)
    elif id == 'hard':       # bare dark metal
        col, more = C['navy'], dict(metal=.4, rough=.45); s.band(at(.12), at(.12) + .03, OCHRE); s.ring(at(.6), 24); s.ring(at(.86))
        for q in SIDES: s.text('HARD', at(.34), q, .07, FAINT); s.cross(at(.74), q, .03, FAINT)
    elif id == 'scatter':    # rows of small doors
        s.ring(at(.1), 20); s.band(at(.13), at(.13) + .03, '#6b5140')
        for i in range(4):
            for j in range(12): y = (j + .5) * s.h / 12; s.H.rounded_rectangle([s.X(at(.2 + i * .18)), y - .034 * s.S, s.X(at(.345 + i * .18)), y + .034 * s.S], 6, outline=70, width=3); s.D.rounded_rectangle([s.X(at(.2 + i * .18)), y - .034 * s.S, s.X(at(.345 + i * .18)), y + .034 * s.S], 6, outline=(30, 27, 24, 105), width=2)
    else:                    # two stages, and the joint between them
        col, more = C['navy'], dict(metal=.4, rough=.45); s.band(at(.12), at(.12) + .03, OCHRE); s.band(at(.56), at(.56) + .03, OCHRE); s.ring(at(.5), 24); s.ring(at(.52))
        for q in SIDES: s.text('1', at(.3), q, .08, FAINT); s.text('2', at(.75), q, .08, FAINT)
    k = skin('skin-' + id, col, s, **more); lathe(f'head.{id}.skin', along(f, x0, x1, k, 10), h, n=n); dense(1); return h

def gadgets(root, R, belly, back, wire=False):
    dense(.8); g = node('gadget.keeper', root)   # two flat aerials under the belly, looking at the water
    block('keeper.tray', (1.45, R * .8, .05), 'body', g, (belly + .04, 0, -R), .018); q = None
    for i in (0, 1): at = (belly + i * .68 - .3, 0, -R - .028); q = twin(q, at) if q else block('keeper.pad', (.54, R * .62, .02), 'radome', g, at, .008)
    g = node('gadget.noise', root)               # a slim pod on each side with a row of short aerials
    for s in (-1, 1):
        q = spine(f'noise.pod{s}', back - .6, back + 1.15, .3, .13, 'body', g, (0, 0, 0), .45, .3); q.matrix_local = K.Matrix.Rotation(-s * math.pi / 2, 4, 'X') @ K.Matrix.Translation((0, 0, R - .025)); c = None
        for i in range(5): at = (back - .1 + i * .18, s * (R + .11), 0); c = twin(c, at) if c else block(f'noise.comb{s}', (.03, .09, .16), 'dark', g, at, .008)
    g = node('gadget.jink', root)                # a ring of little sideways jets, flush with the skin
    s = Sheet(f'{root.name}-jink', back + .4, back + 1.1, R + .015); s.ring(back + .56, 20); s.ring(back + .98, 20); k = skin('jink', 'navy', s)
    lathe('jink.ring', [(back + 1.06, R - .005, k), (back + 1.03, R + .016, k), (back + .5, R + .016, k), (back + .47, R - .005, k)], g, n=44); j = None
    for i in range(12):
        a = i * TAU / 12; d = K.Vector((0, math.cos(a), math.sin(a))); at = (back + .68 + (i % 2) * .18, (R + .008) * d.y, (R + .008) * d.z); j = twin(j, at) if j else lathe('jink.jet', [(0, .055, 'steel'), (.018, .055, 'steel'), (.02, .045, 'steel'), (.01, .035, 'void'), (.01, 0, 'void')], g, at, 12); j.rotation_euler = d.to_track_quat('X', 'Z').to_euler()
    if wire:
        g = node('gadget.wire', root, rear=1)    # a drum in a fairing on each side, and the pipe its wire pays out through
        for s in (-1, 1):
            q = spine(f'wire.pod{s}', -2.95, -1.75, .46, .13, 'body', g, nose=.45, tail=.4); q.matrix_local = K.Matrix.Rotation(-s * math.pi / 2, 4, 'X') @ K.Matrix.Translation((0, 0, R - .025))
            d = lathe(f'wire.drum{s}', [(.02, .19, 'dark'), (.05, .19, 'steel'), (.05, .15, 'steel'), (.035, .14, 'dark'), (.035, 0, 'dark')], g, (-2.32, s * (R + .07), 0), 24); d.rotation_euler.z = s * math.pi / 2
            pipe(f'wire.guide{s}', [(-2.8, s * (R + .03), 0), (-3.1, s * (R + .035), 0), (-3.45, s * (R + .06), 0)], .022, 'dark', g)
    dense(1)

def brains(root, R, x, ids):
    node('brain.stick', root)
    if 'pilot' in ids: b = node('brain.pilot', root); spine('pilot.lid', x - .5, x + .45, .26, .06, 'body', b, (0, 0, R - .02), .3, .25); fin('pilot.blade', [(-.12, 0), (.1, 0), (-.04, .16), (-.12, .16)], 'dark', b, (x - .75, 0, R - .01), .025)
    if 'maps' in ids: b = node('brain.maps', root); spine('maps.spine', x - 2.0, x + 1.0, .3, .1, 'body', b, (0, 0, R - .025)); block('maps.pad', (.5, .16, .02), 'radome', b, (x + .2, 0, R + .07), .008); block('maps.pad2', (.24, .14, .02), 'dark', b, (x - .55, 0, R + .07), .008)
    if 'net' in ids:
        b = node('brain.net', root); spine('net.spine', x - 2.0, x + 1.0, .3, .1, 'navy', b, (0, 0, R - .025)); f = None
        for i in range(3): at = (x + .4 - i * .8, 0, R + .05); f = twin(f, at) if f else fin('net.blade', [(-.13, 0), (.11, 0), (-.04, .2), (-.13, .2)], 'dark', b, at, .03)

def tabs(a, x, r):
    """Paddles that dip into the jet, each on an arm with a little jack, round a collar."""
    lathe('tabs.collar', [(x + .36, r + .03, 'steel'), (x + .32, r + .06, 'steel'), (x + .14, r + .06, 'steel'), (x + .1, r + .03, 'steel')], a, n=32); p = j = None
    for i in range(4):
        arm = node(f'tabs.arm{i}', a); arm.rotation_euler.x = TAU / 8 + i * TAU / 4; p = twin(p, parent=arm) if p else block('tabs.paddle', (.26, .2, .035), 'burnt', arm, (x - .03, 0, r + .04), .01); j = twin(j, parent=arm) if j else pipe('tabs.jack', [(x + .3, 0, r + .09), (x + .0, 0, r + .07)], .022, 'dark', arm)

def finplate(name, back, front, top, lead, col, soot=None, ribs=(.3, .66), text=None):
    """A moulded fin in the colour of the body: few screws and a strip along the back that moves."""
    p = Plate(name, back, front, top)
    for t in ribs: p.rib((back + .03, top * t), (front + (lead - front) * t - .04, top * t), .1)
    p.groove([p.X(back + (front - back) * .22), p.Y(top * .08), p.X(back + (front - back) * .2), p.Y(top * .9)], .01, 140)
    if text: p.note(text, (back + front) * .5, top * .42, .035)
    MATS[name] = material(name, C.get(col, col), .55, sheet=p, soot=soot, wear=.28, dirt=.6); return name

def scoop(name, parent, at, L, W, H, angle):
    """An intake on a hinge at its back, so its mouth drops into the wind."""
    i = node(name, parent, at, fold_z=angle, when='intake'); q = block(name + '.box', (L, W, H), 'body', i, (L / 2 + .02, 0, -H / 2 + .02), .08, (.98, .22)); q.rotation_euler.x = math.pi
    block(name + '.mouth', (.03, W * .78, H * .64), 'void', i, (L + .02, 0, -H * .46), .035); block(name + '.vane', (.25, .02, H * .66), 'steel', i, (L - .07, 0, -H * .46), .004); return i

def motor(root, id, end, aft, e, R, r, soot, sheet, col, front):
    """The back end: the body goes straight on to a dark bell. front: the x where it meets the body."""
    m = node('motor.' + id, root, aft=aft, tail=end, kind=id, jets=jets((end, 0, 0, r))); k = skin('skin-' + id, col, sheet, soot=soot); lathe(id + '.can', [(front, R, 'dark'), (front - .03, R, k), ((e + front) / 2, R, k), (e + .02, R, k), (e, R * .995, 'burnt'), (e - .2, R * .92, 'burnt'), (e - .26, r, 'burnt')], m, n=48)
    nozzle(id, end, r, m, neck=r, long=.42, throat=.72 if id == 'jet' else .45, rings=0)
    if id == 'jet': lathe('jet.cone', [(end, 0, 'burnt'), (end + .1, .06, 'burnt'), (end + .4, .17, 'burnt')], m, n=16)
    return m

def booster(root, name, R, x0, x1, r, col, soot, sheet, fins=None):
    """The same width as the missile, one bell, and nothing else to see."""
    for q in SIDES: sheet.note(['BOOSTER'], (x0 + x1) / 2, q, .045); sheet.note(['SEPARATES', 'STAND CLEAR'], (x0 + x1) / 2 - .02, q + (.07 if q < .5 else -.07), .028, RED); sheet.triangle(x1 - .4, q)
    o = node('booster', root, rear=1, tail=x0, jets=jets((x0, 0, 0, r))); k = skin('skin-boost', col, sheet, soot=soot); dense(.95); e = x0 + .42
    lathe('boost.can', [(x1 - .5, R * .84, 'soot'), (x1, R * .95, 'soot'), (x1, R * .997, k), ((x0 + x1) / 2, R, k), (e, R, k), (e - .08, R, 'burnt'), (e - .16, R * .93, 'burnt'), (e - .18, 0, 'burnt')], o, n=44); nozzle('boost', x0, r, o, neck=r * .6, long=.4, rings=1); bolts('boost.bolt', e - .17, R * .84, 14, o, .015, way=-1); return o


# ---------------------------------------------------------------- the three missiles
def drover():
    """The short one, off-white. A pointed nose, four clipped wings round its middle and small fins behind."""
    R, root = .5, node('drover'); paints(-4.0, C['white']); col = 'body'; f = ogive(2.05, 4.3, R, .8)
    s = Sheet('drover', -1.6, 2.1, R); s.panels([-1.5, -.2, 1.1, 2.0], 3); s.ring(-1.42, 20); s.ring(-.2); s.ring(1.1, 18); s.ring(1.9, 20)
    s.along(-1.4, 1.8, .42, .14); s.along(-1.4, 1.8, .58, .14); s.hatch(.3, .46, .34, .13); s.hatch(1.3, .6, .28, .12); s.hatch(-1.2, .6, .28, .11); s.hatch(-1.2, .4, .24, .1); s.hatch(1.2, .22, .3, .12); s.hatch(.9, .76, .24, .11)
    for q in SIDES: L = q < .5; s.text('S/N 0417', 1.45, q, .07); s.triangle(1.18, q); s.note(['LIFT HERE'], -1.1, .2 if L else .8); s.cross(-1.1, .15 if L else .85); s.note(['NO STEP'], .85, .36 if L else .64, .03, RED); s.note(['MSL SURFACE', 'P/N 7714-02', 'INSP 03'], 1.5, .17 if L else .83, .026, box=True); s.arrow(.85, q)
    skin('skin', col, s); dense(1.35); b = node('base', root); lathe('mid', [(-1.5, R, 'skin'), (-.2, R, 'skin'), (1.1, R, 'skin'), (2.0, R, 'skin')], b, n=48); dense(1)
    p = finplate('wing', -.8, .75, .95, -.25, col, text=['NO STEP']); cross('wing', b, [(-.8, 0), (.75, 0), (-.25, .95), (-.75, .95)], [p], -.25, R, fold=('x', 1.85), thick=.05, when='wings', root=(1.4, .08, .05, 'body'))
    for i, x in enumerate((-.9, 1.25)): block(f'lug{i}', (.18, .08, .04), 'steel', b, (x, 0, R), .012)
    raceway('race', -1.4, 1.75, R, b, (math.pi,), .12, .045); dense(1.1)
    for id, end, aft in (('rocket', -4.1, 0), ('jet', -5.6, -1.5)):
        e = -3.55 + aft; s = Sheet('drover-' + id, e - .2, -1.4, R); s.panels([e, e + .9, -1.5], 3); s.ring(e + .2, 20); s.ring(e + .95); s.hatch(-2.3, .62, .26, .11)
        if aft: s.ring(-3.2, 20); s.hatch(-4.1, .4, .34, .13)
        for q in SIDES: s.note(['DANGER', 'JET' if aft else 'ROCKET'], -2.0 if not aft else -3.7, q, .035, RED); s.triangle(-2.25 if not aft else -3.95, q)
        m = motor(root, id, end, aft, e, R, .4, e - .4, s, '#8a9192' if aft else col, -1.5)
        if aft: scoop('jet.scoop', m, (-2.78, 0, -R + .05), 1.2, .42, .3, .22)
    for id in ('plain', 'hard', 'scatter'): head(root, id, 2.0, 3.15, f)
    eyes(root, 3.15, f, 4.3)
    for id, k in (('trim', 1), ('broad', 1.5), ('tabs', 1.12)):
        a = node('fins.' + id, root, rear=1); p = finplate('tail-' + id, -.32 * k, .32 * k, .56 * k, -.06 * k, col, -3.9); cross(f'{id}.tail', a, [(-.32 * k, 0), (.32 * k, 0), (-.06 * k, .56 * k), (-.32 * k, .56 * k)], [p], -3.0, R, thick=.045)
        if id == 'tabs': tabs(a, -4.1, .4)
    gadgets(root, R, .2, -1.35, wire=True); brains(root, R, 1.3, ['pilot'])
    s = Sheet('drover-boost', -5.7, -3.65, R); s.panels([-5.6, -4.6, -3.76], 2); s.ring(-3.86, 20); s.ring(-5.0, 18); o = booster(root, 'drover', R, -5.6, -3.76, .32, '#9ea3a1', -5.3, s)
    p = finplate('boost-fin', -.32, .3, .5, -.16, '#9ea3a1', -5.2, ribs=()); cross('boost.fin', o, [(-.32, 0), (.3, 0), (-.16, .5), (-.36, .5)], [p], -4.75, R, thick=.04); dense(1); return root

def tollgate():
    """A slim grey tube with a round nose, two long straight wings, a scoop far back and a stubby tail."""
    R, root = .5, node('tollgate'); paints(-5.4, C['ghost']); col = 'body'; f = ogive(3.7, 5.75, R, .62)
    s = Sheet('tollgate', -3.1, 3.6, R); s.panels([-3.0, -1.7, -.3, 1.3, 2.5, 3.5], 3)
    for x, b in ((-2.92, 20), (-1.7, 0), (-.3, 18), (1.3, 0), (2.5, 0), (3.4, 20)): s.ring(x, b)
    s.along(-2.9, 3.3, .42, .14); s.along(-2.9, 3.3, .58, .14); s.hatch(1.5, .46, .44, .14); s.hatch(-1.4, .62, .4, .14); s.hatch(2.7, .6, .3, .12); s.hatch(-2.7, .38, .34, .12); s.hatch(-.1, .6, .26, .11); s.hatch(.4, .4, .3, .11); s.hatch(2.7, .24, .3, .13); s.hatch(-2.5, .7, .3, .12)
    for q in (.33, .67):
        L = q < .5; s.text('S/N 2208', 2.05, q, .07); s.triangle(2.62, q); s.note(['NO STEP'], 1.05, q, .03, RED); s.note(['WING', 'KEEP CLEAR'], -.9, q, .03, RED); s.arrow(-.6, q); s.note(['LIFT HERE'], -2.3, .17 if L else .83); s.cross(-2.3, .12 if L else .88); s.cross(1.9, .12 if L else .88); s.note(['MSL LAND/SEA', 'P/N 8802-11', 'FUEL SEALED', 'INSP 03'], 1.6, .18 if L else .82, .026, box=True)
    skin('skin', col, s); dense(1.35); b = node('base', root); lathe('mid', [(-3.0, R, 'skin'), (-1.7, R, 'skin'), (-.3, R, 'skin'), (1.3, R, 'skin'), (2.5, R, 'skin'), (3.5, R, 'skin')], b, n=48); dense(.95)
    scoop('scoop', b, (-2.85, 0, -R + .05), 1.15, .44, .36, .27); block('bay', (1.35, .5, .03), 'dark', b, (-2.2, 0, -R + .005), .012)
    for y in (-1, 1): block(f'slot{y}', (2.9, .04, .06), 'void', b, (-.78, y * (R - .012), 0), .01)
    dense(1.1); p = finplate('wing', -.36, .06, 3.2, .03, '#79848a', ribs=(.2, .5, .8), text=['NO STEP']); cross('wing', b, [(-.36, 0), (.06, 0), (.03, 3.2), (-.24, 3.2)], [p], .6, R - .08, fold=('z', 1.535), angles=[math.pi / 2, -math.pi / 2], thick=.05, when='wings')
    for id, end, aft in (('rocket', -5.6, 0), ('jet', -7.3, -1.7)):
        e = -5.0 + aft; s = Sheet('tollgate-' + id, e - .2, -2.9, R); s.panels([e, e + .9, -3.0], 3); s.ring(e + .2, 20); s.ring(-4.4); s.hatch(-3.7, .62, .3, .12)
        if aft: s.ring(-5.3, 20); s.hatch(-5.1, .4, .36, .13); s.hatch(-6.2, .6, .3, .13)
        for q in SIDES: s.note(['DANGER', 'JET'], -3.35, q, .035, RED); s.triangle(-3.6, q)
        motor(root, id, end, aft, e, R, .34 if aft else .38, e - .4, s, '#6f797e' if aft else col, -3.0)
    for id in ('plain', 'hard', 'scatter', 'double'): head(root, id, 3.5, 4.75, f)
    eyes(root, 4.75, f, 5.75)
    for id, k in (('trim', 1), ('broad', 1.4), ('tabs', 1.1)):
        a = node('fins.' + id, root, rear=1); p = finplate('tail-' + id, -.28 * k, .28 * k, .74 * k, .06 * k, col, -5.2); cross(f'{id}.tail', a, [(-.28 * k, 0), (.28 * k, 0), (.06 * k, .74 * k), (-.24 * k, .74 * k)], [p], -4.2, R, thick=.045)
        if id == 'tabs': tabs(a, -5.6, .38)
    gadgets(root, R, 2.1, -3.0); brains(root, R, 2.2, ['pilot', 'maps', 'net'])
    s = Sheet('tollgate-boost', -7.25, -5.1, R); s.panels([-7.15, -6.0, -5.2], 2); s.ring(-5.3, 20); s.ring(-6.45, 20); s.hatch(-6.2, .6, .26, .11); o = booster(root, 'tollgate', R, -7.15, -5.2, .36, '#78838a', -6.8, s); spine('boost.race', -6.5, -5.3, .12, .05, 'body', o, (0, 0, R - .01)); dense(1); return root

def kingbolt():
    """Dark grey, all flat faces and sharp edges, with a chisel for a nose, swept wings and one fin underneath. No intake to be seen."""
    root = node('kingbolt'); paints(-5.6, C['slate']); W, T, B, E = .88, .56, -.5, .02; R = T; col = 'body'
    ref = Wrap('kingbolt', -3.1, 2.8, W, T, B, E); s = ref; s.panels([-3.0, -1.2, .8, 2.7], 1, .04); UL, TOP, UR, LL, LR = 2, 3, 4, 1, 5
    for i in range(6): s.T.rectangle([0, s.h * (1 - s.at[i + 1]), s.w, s.h * (1 - s.at[i])], fill=(236, 231, 236, 233, 236, 231)[i])
    for x in (-1.25, .75): s.saw(x)
    for f, d in ((UL, 1), (UR, -1)):
        s.door(-.75, f, .6, .2); s.door(1.15, f, .45, .18, .04 * d); s.door(-2.5, f, .5, .2); s.text('S/N 0031', 2.15, s.mid[f], .075, '#1b1f22'); s.note(['NO STEP'], .45, s.mid[f], .035, '#1b1f22'); s.triangle(1.0, s.mid[f], .035, '#1b1f22'); s.note(['COATED SURFACE', 'NO PAINT  NO TAPE', 'P/N 9930-04'], -1.5, s.mid[f], .03, '#1b1f22', True)
    for f in (LL, LR): s.door(-2.3, f, .5, .18); s.door(.9, f, .5, .18); s.note(['LIFT HERE'], -.5, s.mid[f], .035, '#1b1f22')
    s.door(-.6, TOP, .7, .3); s.door(1.1, TOP, .5, .26); s.door(-2.6, TOP, .5, .28); s.door(-.5, 0, .8, .34); s.door(1.2, 0, .6, .3)
    for a in (s.at[2], s.at[5]):   # a darker, rubbery strip along the sharp edge
        y = s.h * (1 - a); k = .045 * s.S; n = 40; q = [(i * s.w / n, y - k * (1 + .35 * (i % 2))) for i in range(n + 1)] + [(i * s.w / n, y + k * (1 + .35 * (i % 2))) for i in range(n, -1, -1)]; K.ImageDraw.Draw(s.marks).polygon(q, fill=(*K.hexed('#465056'), 255))
    skin('skin', col, s, rough=.62, wear=.25, dirt=.45); dense(1.3); b = node('base', root)
    slab('mid', [(2.7, W, T, B, E, 'skin'), (.8, W, T, B, E, 'skin'), (-1.2, W, T, B, E, 'skin'), (-3.0, W, T, B, E, 'skin')], b, ref); dense(1)
    for y in (-1, 1): block(f'seam{y}', (2.3, .04, .04), 'void', b, (-.3, y * W * .985, E), .01); block(f'hinge{y}', (.3, .12, .06), 'dark', b, (.72, y * (W - .09), E), .03)
    dense(1.1); p = Plate('wing', -1.9, .75, 2.7); p.T.rectangle([0, 0, p.w, p.h], fill=230); p.groove([p.X(-.55), p.Y(.25), p.X(-1.55), p.Y(2.35)], .01, 140); p.groove([p.X(-.35), p.Y(.25), p.X(-.62), p.Y(.25), p.X(-1.45), p.Y(2.0)], .006, 90); p.note(['NO STEP'], -.5, 1.0, .035, '#1b1f22'); MATS['wing'] = material('wing', C[col], .6, sheet=p, wear=.3, dirt=.45)
    cross('wing', b, [(-.7, 0), (.75, 0), (-1.35, 2.7), (-1.85, 2.7)], ['wing'], .6, W - .43, fold=('z', .93), angles=[math.pi / 2, -math.pi / 2], thick=.07, when='wings')
    for id, x1, aft in (('rocket', -5.3, 0), ('jet', -6.9, -1.6)):
        m = node('motor.' + id, root, aft=aft, tail=x1, kind=id, jets=jets((x1, 0, 0, .4))); e = -4.5 + aft; q = Wrap('kingbolt-' + id, e - .1, -2.9, W, T, B, E); q.saw(-3.4 if not aft else -3.9); q.door(-4.2, 2, .4, .18); q.door(-4.2, 4, .4, .18)
        if aft: q.saw(-5.2); q.door(-5.95, 3, .45, .26)
        for f in (2, 4): q.note(['DANGER', 'JET' if aft else 'ROCKET'], -3.25, q.mid[f], .035, '#1b1f22')
        k = skin('skin-' + id, '#485157' if aft else col, q, rough=.6, soot=e - .6, wear=.25, dirt=.5)
        slab(id + '.back', [(-3.0, W, T, B, E, 'dark'), (-3.05, W, T, B, E, k), (e + .02, W, T, B, E, k), (e, W * .985, T * .985, B * .985, E, 'burnt'), (e - .3, W * .84, T * .86, B * .86, E, 'burnt'), (e - .34, W * .6, T * .8, B * .8, E, 'burnt')], m, q); nozzle(id, x1, .4, m, neck=.42, long=.42, throat=.7 if aft else .45, rings=1)
        for y in (-1, 1): block(f'{id}.fair{y}', (.5, .22, .3), 'burnt', m, (e - .3, y * .52, E), .06, (.8, .6))
    m = node('motor.cool', root, aft=-.4, tail=-5.9, kind='jet', jets=jets(*[(-5.95, y, .03, .1) for y in (-.45, -.15, .15, .45)])); q = Wrap('kingbolt-cool', -5.5, -2.9, W, T, B, E); q.saw(-3.5); q.saw(-4.4); q.door(-4.15, 3, .4, .26)   # a wide flat tail with a slit for the jet, so nothing hot shows
    for f in (2, 4): q.note(['COOL TAIL', 'NO STEP'], -3.9, q.mid[f], .035, '#1b1f22')
    k = skin('skin-cool', col, q, rough=.6, wear=.25, dirt=.45); slab('cool.back', [(-3.0, W, T, B, E, 'dark'), (-3.05, W, T, B, E, k), (-3.9, W, T * .95, B * .95, E, k), (-4.6, W * .96, T * .72, B * .72, E, k), (-5.3, W * .86, .22, -.18, E, 'dark'), (-5.42, W * .84, .19, -.15, E, 'burnt'), (-5.9, W * .78, .1, -.07, E, 'burnt')], m, q)
    block('cool.slit', (.06, 1.16, .1), 'void', m, (-5.88, 0, .015), .01)
    for i in range(7): block(f'cool.vane{i}', (.5, .02, .03), 'steel', m, (-5.66, (i - 3) * .16, .13), .004)
    X0, X1 = 2.7, 4.7; at = lambda t: (W - .34 * t ** 1.5, T - .26 * t ** 1.5, B + .16 * t ** 1.5); dense(1.15)
    for id, c, fat in (('plain', col, lambda t: 0), ('hard', 'navy', lambda t: .006 if .02 < t < .6 else 0), ('scatter', col, lambda t: 0), ('double', 'navy', lambda t: .006 if .02 < t < .5 else -.012 if .5 <= t <= .56 else .006 if .56 < t < .9 else 0)):
        q = Wrap('kingbolt-' + id, X0 - .05, X1 + .05, W, T, B, E); px = lambda t: X0 + 2 * t; q.saw(px(.1))
        if id == 'plain': q.band(px(.14), px(.14) + .03, OCHRE); q.door(px(.3), 2, .44, .17); q.door(px(.3), 4, .44, .17); q.saw(px(.85))
        if id == 'scatter': q.band(px(.12), px(.12) + .03, '#6b5140')
        if id == 'hard': q.band(px(.14), px(.14) + .03, OCHRE); q.saw(px(.6)); [q.text('HARD', px(.4), q.mid[f], .075, FAINT) for f in (2, 4)]
        if id == 'scatter':
            for i in range(4):
                for f in range(1, 6): y = q.h * (1 - q.mid[f]); k = q.tall[f] * q.S * .36; z = [q.X(px(.2 + i * .17)), y - k, q.X(px(.33 + i * .17)), y + k]; q.H.rounded_rectangle(z, 6, outline=70, width=3); q.D.rounded_rectangle(z, 6, outline=(30, 27, 24, 105), width=2); q.T.rounded_rectangle(z, 6, fill=242)
        if id == 'double': [(q.text('1', px(.3), q.mid[f], .08, FAINT), q.text('2', px(.77), q.mid[f], .08, FAINT)) for f in (2, 4)]; [q.band(px(t), px(t) + .03, OCHRE) for t in (.14, .62)]
        k = skin('skin-' + id, c, q, rough=.5 if c == 'navy' else .6, metal=.3 if c == 'navy' else 0, wear=.3, dirt=.45); slab(f'head.{id}.skin', [(px(t), at(t)[0] + fat(t), at(t)[1] + fat(t), at(t)[2] - fat(t), E, k) for t in (0, .03, .25, .49, .51, .555, .58, .75, 1)], node('head.' + id, root), q)
    w, t, d = at(1); tip = 6.0; q = Wrap('kingbolt-nose', X1 - .05, tip + .05, w, t, d, E); q.saw(X1 + .16); [q.note(['NO STEP'], X1 + .55, q.mid[f], .03, '#1b1f22') for f in (2, 4)]; dense(1.4)
    def nose(e, name, c=col, k=None): k = k or skin(name, c, q, rough=.55, wear=.25, dirt=.45); e['tip'] = tip; slab(name + '.shell', [(X1, w, t, d, E, k), (X1 + .5, w * .8, t * .74, d * .8, E, k), (tip - .12, w * .42, .07, -.04, E, 'dark'), (tip, w * .36, .035, 0, E, 'dark')], e, q)
    e = node('eye.tube', root); nose(e, 'chisel'); z = d - .05; block('tube.box', (.5, .46, .28), 'dark', e, (X1 + .2, 0, z), .05, None); camera('tube.eye', e, X1 + .5, .1, 'lens', (.09, z), 'steel', .12); camera('tube.finder', e, X1 + .48, .055, 'lens-red', (-.12, z), 'steel', .1)
    e = node('eye.zoom', root); nose(e, 'chisel2', k='chisel'); o = lathe('zoom.ring', [(-.05, .35, 'dark'), (.06, .35, 'steel'), (.08, .33, 'steel'), (.08, .28, 'dark'), (.0, .26, 'soot')], e, (X1 + .2, 0, d + .05), 28); o.rotation_euler.y = math.pi / 2; o = dome('zoom.ball', .26, 0, 'dark', e, 24, 1, -math.pi / 2 + .01, rows=9); o.location = (X1 + .2, 0, d); camera('zoom.eye', e, X1 + .2 + .28, .15, 'lens-coat', (0, d - .06), 'steel', .16)
    e = node('eye.ear', root); nose(e, 'pale', '#8b8d87')
    for y in (-1, 1): block(f'ear.strip{y}', (1.5, .05, .12), 'dark', e, (X1 - .9, y * (w + .2), E), .01); [fin(f'ear.comb{y}{i}', [(-.08, 0), (.08, 0), (-.02, .08), (-.08, .08)], 'dark', e, (X1 - .2 - i * .3, y * .25, t + .06 + i * .03), .03) for i in range(3)]
    e = node('eye.scene', root); nose(e, 'chisel3', k='chisel'); slab('scene.sill', [(X1 + .36, .32, d + .14, d - .13, d, 'dark'), (X1 - .02, .34, d + .12, d - .16, d, 'dark'), (X1 - .45, .16, d + .05, d - .02, d + .02, 'dark')], e); slab('scene.glass', [(X1 + .72, .1, d + .2, d + .12, d + .16, 'scene'), (X1 + .36, .29, d + .13, d - .12, d, 'scene'), (X1 + .34, .29, d + .13, d - .12, d, 'scene')], e)
    for y in (-1, 1): camera(f'scene.eye{y}', e, X1 + .46, .085 if y > 0 else .06, 'lens-scene', (y * .12, d + .0), 'steel', .14)
    dense(.6); c = node('cover', root, tip=tip + .1); q2 = Wrap('kingbolt-cap', X1, tip + .2, w, t, d, E); [q2.note(['BLOWS OFF', 'KEEP CLEAR'], X1 + .62, q2.mid[f], .04, FAINT) for f in (2, 4)]; k = skin('cap', '#3d464b', q2)
    slab('cap', [(X1 + .02, w * 1.0, t * .99, d - .3, E, k), (X1 + .5, w * .86, t * .86, d - .26, E, k), (tip - .1, w * .52, .16, -.16, E, k), (tip + .1, w * .44, .09, -.07, E, k)], c, q2); dense(1)
    for id, k in (('trim', 1), ('broad', 1.3), ('tabs', 1.08)):
        a = node('fins.' + id, root, rear=1); p = finplate('tail-' + id, -.85 * k, .5 * k, 1.0 * k, -.5 * k, col, -5.4, (.3,)); cross(f'{id}.tail', a, [(-.5 * k, 0), (.5 * k, 0), (-.5 * k, 1.0 * k), (-.85 * k, 1.0 * k)], [p], -3.75, .42, angles=[math.pi, math.pi * .36, -math.pi * .36], fold=('x', 1.5), thick=.055)
        if id == 'tabs': [block(f'tabs.p{y}', (.5, .3, .06), 'burnt', a, (-4.98, y * .3, .44), .02) for y in (-1, 1)]; [pipe(f'tabs.jack{y}', [(-4.5, y * .3, .5), (-4.9, y * .3, .5)], .035, 'steel', a) for y in (-1, 1)]
    dense(.8); g = node('gadget.keeper', root); block('keeper.tray', (1.45, .62, .05), 'dark', g, (.55, 0, B), .015); [block(f'keeper.pad{i}', (.58, .48, .05), 'radome', g, (.9 - i * .7, 0, B - .02), .018) for i in (0, 1)]
    g = node('gadget.noise', root)
    for y in (-1, 1): z = block(f'noise.pod{y}', (1.7, .24, .12), 'navy', g, (-2.0, y * .5, -.5), .05, (.8, .8)); z.rotation_euler.x = math.pi; [block(f'noise.comb{y}{i}', (.03, .14, .08), 'dark', g, (-2.55 + i * .28, y * .5, -.575), .01) for i in range(5)]
    g = node('gadget.jink', root); slab('jink.band', [(-2.3, W + .01, T + .01, B - .01, E, 'dark'), (-2.33, W + .018, T + .018, B - .018, E, 'dark'), (-2.42, W + .018, T + .018, B - .018, E, 'dark'), (-2.5, W + .018, T + .018, B - .018, E, 'dark'), (-2.78, W + .018, T + .018, B - .018, E, 'dark'), (-2.8, W + .01, T + .01, B - .01, E, 'dark')], g)
    for y in (-1, 0, 1):
        for z in (0, 1): o = lathe(f'jink.jet{y}{z}', [(0, .06, 'steel'), (.018, .06, 'steel'), (.02, .05, 'steel'), (.01, .035, 'void'), (.01, 0, 'void')], g, (-2.64, y * .26, (T + .01) if z else (B - .01)), 12); o.rotation_euler.y = -math.pi / 2 if z else math.pi / 2
    for id, c in (('maps', 'body'), ('net', 'navy')):
        b = node('brain.' + id, root); slab(id + '.hump', [(1.9, .1, T + .02, T - .1, T - .02, c), (1.5, .26, T + .07, T - .1, T - .02, c), (-.7, .26, T + .07, T - .1, T - .02, c), (-1.3, .1, T + .02, T - .1, T - .02, c)], b); block(id + '.pad', (.7, .17, .03), 'radome' if id == 'maps' else 'dark', b, (.9, 0, T + .075), .01)
        if id == 'net': [fin(f'net.blade{i}', [(-.13, 0), (.11, 0), (-.05, .2), (-.13, .2)], 'dark', b, (.3 - i * .45, 0, T + .05), .03) for i in range(2)]
    node('brain.stick', root)
    o = node('booster', root, rear=1, tail=-7.0, jets=jets((-7.0, .36, 0, .28), (-7.0, -.36, 0, .28))); q = Wrap('kingbolt-boost', -6.7, -4.3, W, T, B, E); q.saw(-4.75); q.saw(-6.1)
    for f in (2, 4): q.text('BOOSTER', -5.45, q.mid[f], .06, '#1b1f22'); q.door(-6.0, f, .26, .16); q.note(['SEPARATES', 'STAND CLEAR'], -5.45, q.mid[f - 1 if f == 2 else 5], .03, '#1b1f22')
    k = skin('skin-boost', '#5b656a', q, rough=.55, soot=-6.5, wear=.3); dense(.95)
    slab('boost.skirt', [(-4.42, W * .97, T * .97, B * .97, E, k), (-4.46, W * 1.005, T * 1.005, B * 1.005, E, k), (-5.5, W * 1.005, T * 1.005, B * 1.005, E, k), (-6.35, W * 1.005, T * 1.005, B * 1.005, E, k), (-6.45, W, T, B, E, 'burnt'), (-6.55, W * .88, T * .9, B * .9, E, 'burnt')], o, q)
    for y in (-1, 1): nozzle(f'boost{y}', -7.0, .28, o, neck=.2, long=.42, n=22, at=(.36 * y, 0), skin=None if y < 0 else 'hot-boost-1')
    dense(1); return root


THIN = dict(drover=.7, tollgate=.72, kingbolt=.78)   # how much of the width written above is left, see slim()
if __name__ == '__main__':
    args = sys.argv[1:]; size = int(next((a for a in args if a.isdigit()), 2048))
    for n in [a for a in args if not a.isdigit()] or list(THIN): K.make(n, globals()[n], size, THIN[n])
