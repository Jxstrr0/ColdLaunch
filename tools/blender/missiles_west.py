"""Models, paints and exports the three Western missiles, one .glb each. Same way of working as missiles.py, and the same node
names and notes, with the Western part ids (src/data/weapons-west.js).

    python tools/blender/missiles_west.py                # all three at full size (a few minutes each)
    python tools/blender/missiles_west.py drover 512     # one, with a small picture, for trying things out

Outside shape and paint only. The West builds small and exact, by machine: flush screws, tight seams, pale greys, blue bands and
black stencils in plain English. No missile names, so a new name needs no new paint. Folded, drover and tollgate fit a 2 m hatch
and kingbolt a 2.6 m one.
"""
import math, sys
import missile_kit as K   # first: it loads Blender
from missile_kit import MATS, Sheet, Plate, Wrap, TAU, block, cross, dense, dome, fin, glass, jets, lathe, lens, material, node, nozzle, pipe, slab, spine, twin
from missiles import bolts, camera

C = dict(white='#d6d8d3', ghost='#8c9aa4', slate='#52606b', blue='#28497c', dark='#23282c', steel='#8b9193', burnt='#55483e', cream='#d8cba6', yellow='#cf9f2c', navy='#39434d', orange='#bf6a2c', rubber='#191a1c',
         grey='#78838a', brass='#a88a4a', gold='#c79a3c', soot='#1b1815', void='#050505', red='#a5301f')
INK = '#23282c'


def paints(soot):
    K.LOOK.update(primer='#6e7668', bare='#b4b8b6', streak='#5b5850', dust='#85857a')
    for k in ('white', 'blue', 'navy', 'yellow', 'orange', 'cream', 'grey', 'red'): MATS[k] = material(k, C[k], .5, wear=.3, dirt=.6, soot=soot)
    for k, r in (('dark', .5), ('rubber', .9)): MATS[k] = material(k, C[k], r, wear=.25, dirt=.5)
    MATS['steel'] = material('steel', C['steel'], .35, .9, .4, .7, grain=1); MATS['brass'] = material('brass', C['brass'], .35, .9, .3, .5); MATS['gold'] = material('gold', C['gold'], .22, .95, 0, 0)
    MATS['burnt'] = material('burnt', C['burnt'], .5, .7, .4, 1.2, soot=soot, grain=1); MATS['soot'] = material('soot', C['soot'], .95, wear=0, dirt=.3); MATS['void'] = material('void', C['void'], 1, wear=0, dirt=0)
    for k, c in (('lens', '#0c1420'), ('lens-red', '#35121a'), ('lens-coat', '#2c1d4a'), ('lens-scene', '#0d3038')): MATS[k] = lens(k, c)
    for k, c, a in (('window', '#3c5266', .38), ('coat', '#6a4f8f', .4), ('scene', '#3d8f9a', .42), ('lamp', '#cfe6ff', .8)): MATS[k] = glass(k, c, a)
def skin(name, col, sheet, **k): MATS[name] = material(name, C.get(col, col), **{**dict(rough=.5, sheet=sheet, wear=.3, dirt=.55), **k}); return name


# ---------------------------------------------------------------- round noses
def eyes(root, x, r, col):
    """Four noses. Tube: a flat window with a camera behind it. Zoom: a long hooded lens. Ear: a pointed radome. Scene: a smooth
    nose with a cut-glass chin and two lenses in it."""
    dense(1.5); own = skin('nose', col, None)
    e = node('eye.tube', root, tip=x + .06 + r * .4); lathe('tube.ring', [(x, r, own), (x + .1, r * .985, own), (x + .12, r * .975, 'dark'), (x + .2, r * .93, 'steel'), (x + .24, r * .87, 'dark'), (x + .18, r * .8, 'soot'), (x - .1, r * .78, 'soot'), (x - .1, 0, 'soot')], e, n=36)
    dome('tube.window', r * .82, x + .14, 'window', e, 28, .32, rows=4); camera('tube.eye', e, x + .14, r * .46, 'lens', deep=.22); bolts('tube.screw', x + .225, r * .895, 12, e, .016, 'dark')
    for a in (-.38, .38): block(f'tube.lamp{a}', (.05, .07, .07), 'gold', e, (x + .06, a * r * 1.5, 0), .015)
    pipe('tube.wiper', [(x + .24, -r * .5, -r * .8), (x + .2 + r * .24, -r * .2, -r * .3), (x + .2 + r * .26, 0, r * .1)], .014, 'dark', e, 4)
    e = node('eye.zoom', root, tip=x + .88); lathe('zoom.hood', [(x, r, 'grey'), (x + .16, r * .86, 'grey'), (x + .18, r * .83, 'dark')] + [s for i in range(5) for s in ((x + .28 + i * .06, r * .79, 'dark'), (x + .3 + i * .06, r * .76, 'dark'), (x + .32 + i * .06, r * .76, 'dark'), (x + .34 + i * .06, r * .79, 'dark'))] + [(x + .74, r * .79, 'steel'), (x + .78, r * .84, 'steel'), (x + .86, r * .84, 'dark'), (x + .88, r * .8, 'dark'), (x + .68, r * .7, 'soot'), (x + .4, r * .68, 'soot'), (x + .4, 0, 'soot')], e, n=36)
    dome('zoom.front', r * .7, x + .68, 'coat', e, 28, .28, rows=4); lathe('zoom.inner', [(x + .4, r * .5, 'dark'), (x + .6, r * .55, 'steel'), (x + .62, r * .55, 'dark'), (x + .62, r * .46, 'dark'), (x + .55, r * .42, 'soot')], e, n=24); dome('zoom.back', r * .44, x + .54, 'lens-coat', e, 24, .35, rows=4)
    for i in range(3): a = i * TAU / 3 + .5; block(f'zoom.focus{i}', (.16, .07, .05), 'steel', e, (x + .46, -(r * .8) * math.sin(a), r * .8 * math.cos(a)), .015, tilt=a)
    e = node('eye.ear', root, tip=x + .08 + r * 3.1); L = r * 3.1; s = Sheet(f'{root.name}-radome', x - .02, x + L + .1, r * .7); s.ring(x + .1, 16); s.band(x + L * .9, x + L + .2, C['dark']); s.note(['NO PAINT', 'NO STEP'], x + .55, .3, .05); s.note(['NO PAINT', 'NO STEP'], x + .55, .7, .05)
    for i in range(5): y = (i + .5) * s.h / 5; s.T.line([s.X(x + .12), y, s.X(x + L), y], fill=215, width=4)
    k = skin('radome', 'cream', s, wear=.15, rough=.42); lathe('ear.dome', [(x, r, 'dark'), (x + .05, r * 1.01, 'dark'), (x + .07, r, k)] + [(x + .07 + L * t, r * (1 - t ** 1.9) ** .72, k) for t in (.1, .2, .32, .44, .56, .68, .79, .88, .95)] + [(x + .07 + L * .985, r * .07, 'steel'), (x + .09 + L, .012, 'steel'), (x + .2 + L, .01, 'steel'), (x + .2 + L, 0, 'steel')], e, n=36)
    c = None
    for i in range(4): arm = node(f'ear.arm{i}', e); arm.rotation_euler.x = TAU / 8 + i * TAU / 4; c = twin(c, parent=arm) if c else fin('ear.comb', [(-.16, 0), (.16, 0), (.06, .15), (-.16, .15)], 'dark', arm, (x - .2, 0, r), .04)
    e = node('eye.scene', root, tip=x + .7); s = Sheet(f'{root.name}-chin', x - .1, x + .8, r * .8); s.ring(x + .06, 12); k = skin('chin', col, s)
    lathe('scene.nose', [(x, r, k), (x + .15, r * .96, k), (x + .3, r * .86, k), (x + .45, r * .72, k), (x + .58, r * .52, k), (x + .66, r * .34, 'dark'), (x + .695, r * .16, 'dark'), (x + .7, 0, 'dark')], e, n=36)
    h = -r * .44; lathe('scene.sill', [(x - .36, r * .2, 'dark'), (x - .3, r * .52, 'dark'), (x - .08, r * .76, 'dark'), (x + .36, r * .68, 'dark'), (x + .37, r * .6, 'dark'), (x + .3, r * .56, 'soot'), (x + .1, 0, 'soot')], e, (0, 0, h), n=6, smooth=5)
    lathe('scene.glass', [(x + .34, r * .63, 'scene'), (x + .52, r * .46, 'scene'), (x + .68, r * .22, 'scene'), (x + .7, 0, 'scene')], e, (0, 0, h), n=6, smooth=5)
    for y in (-1, 1): camera(f'scene.eye{y}', e, x + .46, r * (.24 if y > 0 else .17), 'lens-scene', (y * r * .27, h), 'steel', .2)
    dense(1)

def head(root, id, x0, x1, r0, r1, col, n=40):
    """From the body (x0, r0) to the eye (x1, r1), as one long curve. They differ in their bands and their bulk."""
    h, L = node('head.' + id, root), x1 - x0; r = lambda t: r0 + (r1 - r0) * t ** 2.4; at = lambda t: x0 + L * t; s = Sheet(f'{root.name}-{id}', x0 - .05, x1 + .1, (r0 + r1) / 2 + .04); s.ring(at(.02)); dense(1.15); more = {}; sides = ((.27, 1), (.73, -1))
    if id == 'plain':
        p = [(t, 0) for t in (0, .1, .25, .4, .55, .7, .8, .9, 1)]; s.panels([at(0), at(.5), at(1)], 3, .05); s.band(at(.09), at(.14), C['yellow']); s.ring(at(.5), 16)
        for q, _ in sides: s.hatch(at(.22), q, L * .18, .22); s.note(['LOAD 1'], at(.68), q, .07); s.cross(at(.82), q, .05)
    elif id == 'hard':
        col = 'navy'; more = dict(metal=.35, rough=.42); p = [(0, 0), (.03, .03), (.07, .07), (.2, .07), (.4, .065), (.55, .05), (.6, .01), (.7, 0), (.85, 0), (1, 0)]; s.band(at(.14), at(.19), C['yellow']); s.band(at(.62), at(1.1), '#8f9596'); s.ring(at(.6), 20); s.ring(at(.84))
        for q, _ in sides: s.text('HARD', at(.43), q, .11, '#c9ced0'); s.triangle(at(.25), q, .05, C['yellow'])
    elif id == 'scatter':
        p = [(0, 0), (.1, 0), (.17, 0)] + [q for i in range(5) for q in ((.2 + i * .135, .006), (.31 + i * .135, .006), (.314 + i * .135, -.024), (.331 + i * .135, -.024))] + [(.9, 0), (1, 0)]; s.band(at(.06), at(.13), C['orange'])
        for i in range(5):
            for j in range(12): y = (j + .5) * s.h / 12; s.H.rounded_rectangle([s.X(at(.215 + i * .135)), y - .07 * s.S, s.X(at(.298 + i * .135)), y + .07 * s.S], 8, outline=70, width=4); s.D.rounded_rectangle([s.X(at(.215 + i * .135)), y - .07 * s.S, s.X(at(.298 + i * .135)), y + .07 * s.S], 8, outline=(30, 27, 24, 130), width=3)
    else:
        col = 'navy'; more = dict(metal=.35, rough=.42); p = [(0, 0), (.03, .05), (.05, .09), (.25, .09), (.44, .09), (.47, .07), (.49, -.03), (.55, -.03), (.57, .03), (.62, .05), (.8, .02), (.9, 0), (1, 0)]
        for t in (.12, .38, .64): s.band(at(t), at(t + .035), C['yellow'])
        s.ring(at(.5), 18)
        for q, _ in sides: s.text('1', at(.25), q, .2, '#c9ced0'); s.text('2', at(.74), q, .16, '#c9ced0')
    k = skin('skin-' + id, col, s, **more); lathe(f'head.{id}.skin', [(at(t), r(t) + b, k) for t, b in p], h, n=n); dense(1); return h

def gadgets(root, R, belly, back, wire=False):
    dense(.8); g = node('gadget.keeper', root)   # two flat aerials under the belly, looking at the water
    block('keeper.tray', (1.5, R * 1.0, .09), 'grey', g, (belly + .04, 0, -R + .005), .025); q = None
    for i in (0, 1): at = (belly + i * .68 - .3, 0, -R - .05); q = twin(q, at) if q else block('keeper.pad', (.56, R * .84, .045), 'cream', g, at, .018)
    g = node('gadget.noise', root)               # a slab pod on each side with comb aerials and a cooling grille
    for s in (-1, 1):
        q = spine(f'noise.pod{s}', back - .6, back + 1.15, .46, .22, 'grey', g, (0, 0, 0), .45, .3); q.matrix_local = K.Matrix.Rotation(-s * math.pi / 2, 4, 'X') @ K.Matrix.Translation((0, 0, R - .03)); c = None
        for i in range(5): at = (back - .18 + i * .22, s * (R + .17), 0); c = twin(c, at) if c else block(f'noise.comb{s}', (.045, .2, .3), 'dark', g, at, .01)
        block(f'noise.vent{s}', (.2, .03, .2), 'void', g, (back - .32, s * (R + .165), 0), .008)
    g = node('gadget.jink', root)                # a ring of little sideways jets
    s = Sheet(f'{root.name}-jink', back + .4, back + 1.1, R + .07); s.band(back + .5, back + .56, C['yellow']); s.band(back + .98, back + 1.04, C['yellow']); k = skin('jink', 'dark', s)
    lathe('jink.ring', [(back + 1.08, R - .01, k), (back + 1.03, R + .06, k), (back + .5, R + .06, k), (back + .45, R - .01, k)], g, n=40); j = None
    for i in range(12):
        a = i * TAU / 12; d = K.Vector((0, math.cos(a), math.sin(a))); at = (back + .68 + (i % 2) * .18, (R + .045) * d.y, (R + .045) * d.z); j = twin(j, at) if j else lathe('jink.jet', [(0, .085, 'steel'), (.05, .085, 'steel'), (.055, .065, 'steel'), (.01, .04, 'void'), (.01, 0, 'void')], g, at, 12); j.rotation_euler = d.to_track_quat('X', 'Z').to_euler()
    if wire:
        g = node('gadget.wire', root, rear=1)    # a drum on each side, and the wire it pays out
        for s in (-1, 1):
            d = lathe(f'wire.drum{s}', [(-.1, 0, 'steel'), (-.1, .34, 'steel'), (-.06, .34, 'brass')] + [(-.06 + i * .02, .285 + .012 * (i % 2), 'brass') for i in range(8)] + [(.1, .285, 'steel'), (.1, .34, 'steel'), (.14, .34, 'dark'), (.14, .12, 'steel'), (.17, .1, 'steel'), (.17, 0, 'steel')], g, (-2.3, s * (R + .05), 0), 24); d.rotation_euler.z = s * math.pi / 2
            block(f'wire.bracket{s}', (.16, .12, .8), 'dark', g, (-2.3, s * (R + .0), 0), .03); pipe(f'wire.guide{s}', [(-2.35, s * (R + .12), .3), (-2.6, s * (R + .12), .32), (-3.35, s * (R + .12), .32), (-3.5, s * (R + .15), .32)], .03, 'dark', g)
    dense(1)

def brains(root, R, x, ids):
    node('brain.stick', root)
    if 'pilot' in ids: b = node('brain.pilot', root); block('pilot.lid', (.9, .42, .09), 'grey', b, (x, 0, R), .025); block('pilot.fins', (.5, .26, .03), 'dark', b, (x + .05, 0, R + .05), .008); fin('pilot.blade', [(-.14, 0), (.14, 0), (.02, .22), (-.14, .22)], 'dark', b, (x - .7, 0, R - .01), .04)
    if 'maps' in ids:
        b = node('brain.maps', root); spine('maps.spine', x - 2.0, x + 1.0, .4, .17, 'grey', b, (0, 0, R - .03)); block('maps.pad', (.7, .3, .035), 'cream', b, (x + .2, 0, R + .14), .015); block('maps.pad2', (.3, .24, .03), 'dark', b, (x - .55, 0, R + .14), .01)
        for i in range(2): block(f'maps.seam{i}', (.025, .42, .06), 'dark', b, (x - .3 - i * .8, 0, R + .02), .006)
    if 'net' in ids:
        b = node('brain.net', root); spine('net.spine', x - 2.0, x + 1.0, .42, .2, 'navy', b, (0, 0, R - .03)); f = None
        for i in range(3): at = (x + .4 - i * .8, 0, R + .15); f = twin(f, at) if f else fin('net.blade', [(-.17, 0), (.17, 0), (.0, .32), (-.17, .32)], 'dark', b, at, .05)
        for i in range(2): d = dome(f'net.lamp{i}', .05, 0, 'lamp', b, 10, rows=3); d.location = (x - .0 - i * .8, 0, R + .16); d.rotation_euler.y = -math.pi / 2

def tabs(a, x, r):
    """Paddles that dip into the jet, each on an arm with a little jack, round a collar."""
    lathe('tabs.collar', [(x + .36, r + .05, 'steel'), (x + .32, r + .09, 'steel'), (x + .14, r + .09, 'steel'), (x + .1, r + .05, 'steel')], a, n=32); p = j = None
    for i in range(4):
        arm = node(f'tabs.arm{i}', a); arm.rotation_euler.x = TAU / 8 + i * TAU / 4; p = twin(p, parent=arm) if p else block('tabs.paddle', (.36, .26, .045), 'burnt', arm, (x - .05, 0, r + .05), .012); j = twin(j, parent=arm) if j else pipe('tabs.jack', [(x + .34, 0, r + .13), (x - .02, 0, r + .1)], .03, 'dark', arm)

def finplate(name, back, front, top, lead, col, soot=None, tip='blue', ribs=(.25, .6), text=None):
    """A moulded fin: few screws, a blue tip, a dark strip where the rain wears the front edge."""
    p = Plate(name, back, front, top); p.band(-9, 9, C[tip], .87, 1)
    for t in ribs: p.rib((back + .03, top * t), (front + (lead - front) * t - .03, top * t), .2)
    p.groove([p.X(back + (front - back) * .22), p.Y(top * .08), p.X(back + (front - back) * .2), p.Y(top * .84)], .018, 190)
    if text: p.note(text, (back + front) * .5, top * .42, .05)
    MATS[name] = material(name, C.get(col, col), .5, sheet=p, soot=soot, wear=.35, dirt=.5); return name

def scoop(name, parent, at, L, W, H, col, angle):
    """An intake on a hinge at its back, so its mouth drops into the wind."""
    i = node(name, parent, at, fold_z=angle, when='intake'); q = block(name + '.box', (L, W, H), col, i, (L / 2 + .02, 0, -H / 2 + .02), .08, (.98, .22)); q.rotation_euler.x = math.pi
    block(name + '.mouth', (.05, W * .8, H * .64), 'void', i, (L + .025, 0, -H * .48), .035); block(name + '.lip', (.05, W * .92, .04), 'steel', i, (L + .03, 0, -H * .9), .012); block(name + '.vane', (.25, .02, H * .66), 'steel', i, (L - .06, 0, -H * .48), .004); return i


# ---------------------------------------------------------------- the three missiles
def drover():
    """Short and neat. Broad cropped wings round its middle, small fins behind, and a long smooth nose."""
    R, root = .5, node('drover'); paints(-4.0); col = 'white'
    s = Sheet('drover', -1.6, 2.1, R); s.panels([-1.5, -.2, 1.1, 2.0], 3, .05); s.ring(-1.43, 16); s.ring(-.2); s.ring(1.1, 14); s.ring(1.84, 16); s.band(1.88, 2.1, C['blue'])
    s.along(-1.4, 1.8, .38, .22); s.along(-1.4, 1.8, .62, .22); s.hatch(.3, .44, .6, .28); s.hatch(1.25, .58, .45, .24); s.hatch(-1.2, .6, .45, .22); s.hatch(-1.25, .42, .4, .2); s.hatch(.3, .25, .5, .22); s.hatch(-.05, .75, .35, .22)
    for q in (.27, .73):
        L = q < .5; s.text('S/N 0417', 1.43, q, .1, INK); s.triangle(1.06, q, .07); s.note(['LIFT HERE'], -.98, .2 if L else .8, .06); s.cross(-.98, .15 if L else .85, .06); s.note(['NO STEP'], .05, .33 if L else .67, .06, C['red']); s.note(['MSL SURFACE', 'P/N 7714-02', 'INSP 03'], 1.45, .17 if L else .83, .045, box=True); s.arrow(.72, .33 if L else .67, .25, INK)
    skin('skin', col, s); dense(1.35); b = node('base', root)
    lathe('mid', [(-1.5, R, 'skin'), (-1.48, R + .008, 'skin'), (-1.38, R + .008, 'skin'), (-1.36, R, 'skin'), (-.2, R, 'skin'), (.5, R, 'skin'), (1.1, R, 'skin'), (1.9, R, 'skin'), (2.0, R, 'skin')], b, n=44); dense(1)
    p = finplate('wing', -.95, 1.0, 1.02, -.1, col, tip='blue', ribs=(.1, .5), text=['NO STEP']); cross('wing', b, [(-.95, 0), (1.0, 0), (-.1, 1.02), (-.82, 1.02)], [p], -.35, R + .01, fold=('x', 1.85), thick=.08, when='wings', root=(1.6, .13, .1, 'grey'))
    for i, x in enumerate((-.8, 1.25)): block(f'lug{i}', (.26, .13, .05), 'steel', b, (x, 0, R + .01), .015); block(f'ear{i}', (.1, .05, .12), 'steel', b, (x, 0, R + .06), .02)
    block('plug', (.3, .05, .2), 'grey', b, (-1.15, .47, -.14), .015); block('plug.face', (.22, .05, .12), 'dark', b, (-1.15, .485, -.14), .01); dense(1.1)
    for id, tail, aft, w in (('rocket', -4.1, 0, R), ('jet', -5.6, -1.5, R + .05)):
        m = node('motor.' + id, root, aft=aft, tail=tail, kind=id, jets=jets((tail, 0, 0, .4 if aft else .42))); e = -3.42 + aft; s = Sheet('drover-' + id, e - .2, -1.4, w); s.panels([e, e + .9, -1.5], 3, .05); s.ring(e + .2, 16); s.ring(e + .95); s.hatch(-2.3, .6, .4, .2)
        if aft: s.band(e + .3, e + .38, C['yellow']); s.ring(-3.2, 16); s.hatch(-4.1, .42, .6, .26)
        for q in (.27, .73): s.note(['DANGER', 'JET' if aft else 'ROCKET'], -2.0 if not aft else -3.7, q, .07, C['red']); s.triangle(-2.35 if not aft else -4.0, q, .07)
        k = skin('skin-' + id, '#99a2a6' if aft else col, s, soot=e - .5); front = [(-1.5, R, 'dark'), (-1.56, R, k)] + ([(-2.8, R, 'steel'), (-2.95, w, 'steel'), (-3.05, w, k)] if aft else [])
        lathe(id + '.can', front + [((e - 2.2) / 2 if not aft else -4.0, w, k), (e + .02, w, k), (e, w, 'burnt'), (e - .1, w * .96, 'burnt'), (e - .14, .42, 'burnt')], m, n=44); nozzle(id, tail, .4 if aft else .42, m, neck=.42, long=.5, throat=.72 if aft else .45, rings=1); bolts(id + '.bolt', e - .1, w * .9, 14, m, .02, way=-1)
        if aft: lathe('jet.cone', [(tail, 0, 'burnt'), (tail + .1, .07, 'burnt'), (tail + .5, .2, 'burnt')], m, n=16); scoop('jet.scoop', m, (-2.78, 0, -R + .05), 1.3, .48, .36, 'grey', .25)
    for id in ('plain', 'hard', 'scatter'): head(root, id, 2.0, 3.35, R, .36, col)
    eyes(root, 3.35, .36, col)
    for id, k in (('trim', 1), ('broad', 1.5), ('tabs', 1.12)):
        a = node('fins.' + id, root, rear=1); p = finplate('tail-' + id, -.36 * k, .36 * k, .62 * k, -.02 * k, col, -3.9); cross(f'{id}.tail', a, [(-.36 * k, 0), (.36 * k, 0), (-.02 * k, .62 * k), (-.36 * k, .62 * k)], [p], -2.85, R + .01, thick=.065, root=(.5 * k, .12, .1, 'grey'))
        if id == 'tabs': tabs(a, -4.1, .42)
    gadgets(root, R, .2, -1.35, wire=True); brains(root, R, 1.3, ['pilot'])
    w, x0, x1 = .5, -5.6, -3.6; o = node('booster', root, rear=1, tail=x0, jets=jets((x0, 0, 0, .34))); s = Sheet('drover-boost', x0 - .1, x1 + .1, w); s.panels([x0, -4.6, x1], 3, .06); s.ring(-3.78, 18); s.ring(-5.05, 14); s.band(-4.02, -3.9, C['blue'])
    for q in (.27, .73): s.text('BOOSTER', -4.56, q, .1, INK); s.note(['SEPARATES', 'STAND CLEAR'], -4.45, q + (.07 if q < .5 else -.07), .05, C['red']); s.triangle(-4.14, q, .055)
    k = skin('skin-boost', '#b5bab8', s, soot=-5.3); dense(.95); lathe('boost.can', [(x1 - .6, .42, 'soot'), (x1, .47, 'soot'), (x1, .5, k), (-4.3, w, k), (-5.1, w, k), (-5.2, w, 'burnt'), (-5.26, w * .94, 'burnt'), (-5.28, 0, 'burnt')], o, n=40); nozzle('boost', x0, .34, o, neck=.2, long=.42); bolts('boost.bolt', -5.26, w * .84, 12, o, .02, way=-1)
    p = finplate('boost-fin', -.34, .34, .7, -.1, '#b5bab8', -5.3, ribs=(.2,)); cross('boost.fin', o, [(-.34, 0), (.34, 0), (-.12, .7), (-.42, .7)], [p], -4.75, w + .01, thick=.055, root=(.5, .12, .09, 'steel')); dense(1); return root

def tollgate():
    """A slim grey tube with a round nose, two long straight wings, a scoop far back and a stubby tail."""
    R, root = .5, node('tollgate'); paints(-5.4); col = 'ghost'
    s = Sheet('tollgate', -3.1, 3.6, R); s.panels([-3.0, -1.7, -.3, 1.3, 2.5, 3.5], 3, .05)
    for x, b in ((-2.93, 16), (-1.7, 0), (-.3, 14), (1.3, 0), (2.5, 0), (3.34, 16)): s.ring(x, b)
    s.band(3.38, 3.6, C['blue']); s.band(-3.2, 3.38, '#c9cec9', .86, 1); s.band(-3.2, 3.38, '#c9cec9', 0, .14)   # a paler belly
    s.along(-2.9, 3.3, .4, .22); s.along(-2.9, 3.3, .6, .22); s.hatch(1.5, .44, .8, .28); s.hatch(-1.4, .6, .7, .28); s.hatch(2.7, .58, .5, .24); s.hatch(-2.7, .4, .6, .24); s.hatch(-.1, .58, .4, .22); s.hatch(.3, .42, .5, .22); s.hatch(2.65, .28, .5, .26); s.hatch(-2.55, .68, .5, .24)
    for q in (.33, .67):
        L = q < .5; s.text('S/N 2208', 2.05, q - (.05 if L else -.05), .14, INK); s.triangle(2.62, q, .08); s.note(['NO STEP'], 1.05, q, .06, C['red']); s.note(['WING', 'KEEP CLEAR'], -.9, q, .055, C['red']); s.arrow(-.6, q, .3, INK); s.note(['LIFT HERE'], -2.3, .16 if L else .84, .06); s.cross(-2.3, .11 if L else .89, .06); s.cross(1.9, .11 if L else .89, .06); s.note(['MSL LAND/SEA', 'P/N 8802-11', 'FUEL SEALED', 'INSP 03'], 1.75, .18 if L else .8, .042, box=True)
    skin('skin', col, s); dense(1.35); b = node('base', root)
    lathe('mid', [(-3.0, R, 'skin'), (-2.98, R + .008, 'skin'), (-2.88, R + .008, 'skin'), (-2.86, R, 'skin'), (-1.7, R, 'skin'), (-.3, R, 'skin'), (1.3, R, 'skin'), (2.5, R, 'skin'), (3.5, R, 'skin')], b, n=44); dense(.95)
    scoop('scoop', b, (-2.85, 0, -R + .05), 1.25, .5, .44, 'grey', .32); block('bay', (1.42, .56, .04), 'dark', b, (-2.2, 0, -R + .005), .015)
    for y in (-1, 1): block(f'slot{y}', (3.0, .05, .11), 'void', b, (-.72, y * (R - .012), 0), .012); block(f'door{y}', (2.9, .03, .05), 'grey', b, (-.72, y * (R - .002), .085), .008); block(f'hinge{y}', (.26, .07, .18), 'steel', b, (.62, y * (R - .01), 0), .025)
    dense(1.1); p = finplate('wing', -.44, .08, 2.75, .05, '#84929b', ribs=(.12, .36, .6, .8), text=['NO STEP']); cross('wing', b, [(-.44, 0), (.08, 0), (.05, 2.75), (-.3, 2.75)], [p], .6, R - .08, fold=('z', 1.535), angles=[math.pi / 2, -math.pi / 2], thick=.075, when='wings')
    for id, tail, aft, w in (('rocket', -5.6, 0, R), ('jet', -7.3, -1.7, R + .05)):
        m = node('motor.' + id, root, aft=aft, tail=tail, kind=id, jets=jets((tail, 0, 0, .36 if aft else .4))); e = -4.85 + aft; s = Sheet('tollgate-' + id, e - .2, -2.9, w); s.panels([e, e + .9, -3.0], 3, .05); s.ring(e + .2, 16); s.ring(-4.4); s.hatch(-3.7, .62, .5, .24)
        if aft: s.ring(-5.3, 16); s.band(-5.62, -5.54, C['yellow']); s.hatch(-5.1, .4, .6, .26); s.hatch(-6.2, .6, .5, .26)
        for q in (.27, .73): s.note(['DANGER', 'JET'], -3.35, q, .07, C['red']); s.triangle(-3.65, q, .07)
        k = skin('skin-' + id, '#7b878e' if aft else '#a3adb0', s, soot=e - .5); front = [(-3.0, R, 'dark'), (-3.06, R, k)] + ([(-4.45, R, 'steel'), (-4.62, w, 'steel'), (-4.72, w, k)] if aft else [])
        lathe(id + '.can', front + [((e - 3.2) / 2 if not aft else -5.6, w, k), (e + .02, w, k), (e, w, 'burnt'), (e - .12, w * .96, 'burnt'), (e - .2, .42, 'burnt')], m, n=44); nozzle(id, tail, .36 if aft else .4, m, neck=.42, long=.52, throat=.74 if aft else .45, rings=1); bolts(id + '.bolt', e - .1, w * .92, 14, m, .02, way=-1)
        if aft: lathe('jet.cone', [(tail, 0, 'burnt'), (tail + .1, .07, 'burnt'), (tail + .5, .2, 'burnt')], m, n=16)
    for id in ('plain', 'hard', 'scatter', 'double'): head(root, id, 3.5, 4.85, R, .4, col)
    eyes(root, 4.85, .4, col)
    for id, k in (('trim', 1), ('broad', 1.4), ('tabs', 1.1)):
        a = node('fins.' + id, root, rear=1); p = finplate('tail-' + id, -.34 * k, .34 * k, .82 * k, .1 * k, '#a3adb0', -5.2); cross(f'{id}.tail', a, [(-.34 * k, 0), (.34 * k, 0), (.1 * k, .82 * k), (-.3 * k, .82 * k)], [p], -3.95, R + .01, thick=.065, root=(.5 * k, .12, .1, 'grey'))
        if id == 'tabs': tabs(a, -5.6, .4)
    gadgets(root, R, 2.1, -3.0); brains(root, R, 2.2, ['pilot', 'maps', 'net'])
    w, x0, x1 = .54, -7.15, -4.95; o = node('booster', root, rear=1, tail=x0, jets=jets((x0, 0, 0, .38))); s = Sheet('tollgate-boost', x0 - .1, x1 + .1, w); s.panels([x0, -6.0, x1], 3, .06); s.ring(-5.16, 18); s.ring(-6.4, 16); s.band(-5.42, -5.3, C['blue']); s.hatch(-6.1, .6, .4, .24)
    for q in (.27, .73): s.text('BOOSTER', -5.97, q, .11, INK); s.note(['SEPARATES', 'STAND CLEAR'], -5.85, q + (.07 if q < .5 else -.07), .05, C['red']); s.triangle(-5.53, q, .055)
    k = skin('skin-boost', '#c3c7c2', s, soot=-6.75); dense(.95); lathe('boost.can', [(x1 - .7, .46, 'soot'), (x1, .5, 'soot'), (x1, .525, k), (x1 - .06, w, k), (-5.8, w, k), (-6.5, w, k), (-6.62, w, 'burnt'), (-6.68, w * .94, 'burnt'), (-6.7, 0, 'burnt')], o, n=40); nozzle('boost', x0, .38, o, neck=.26, long=.5); bolts('boost.bolt', -6.68, w * .86, 14, o, .022, way=-1)
    for i in range(2): a = TAU / 8 + i * TAU / 4; pipe(f'boost.jack{i}', [(-6.68, .44 * math.cos(a), .44 * math.sin(a)), (-6.98, .36 * math.cos(a), .36 * math.sin(a))], .035, 'steel', o)
    spine('boost.race', -6.45, -5.05, .13, .07, 'grey', o, (0, 0, w - .01)); dense(1); return root

def kingbolt():
    """All flat faces and sharp edges, with a chisel for a nose, wings swept forward and one fin underneath. No intake to be seen."""
    root = node('kingbolt'); paints(-5.6); W, T, B, E = .88, .56, -.5, .02; R = T; col = 'slate'
    ref = Wrap('kingbolt', -3.1, 2.8, W, T, B, E); s = ref; s.panels([-3.0, -1.2, .8, 2.7], 1, .04); UL, TOP, UR, LL, LR = 2, 3, 4, 1, 5
    for i in range(6): s.T.rectangle([0, s.h * (1 - s.at[i + 1]), s.w, s.h * (1 - s.at[i])], fill=(236, 226, 236, 229, 236, 226)[i])
    for x in (-1.25, .75): s.saw(x)
    for f, d in ((UL, 1), (UR, -1)):
        s.door(-.75, f, .9, .36); s.door(1.15, f, .7, .3, .06 * d); s.door(-2.5, f, .8, .34); s.text('S/N 0031', 2.15, s.mid[f] - .012 * d, .15, '#1b1f22'); s.note(['NO STEP'], .45, s.mid[f], .09, '#1b1f22'); s.triangle(1.0, s.mid[f] - .02 * d, .07, '#1b1f22'); s.note(['COATED SURFACE', 'NO PAINT  NO TAPE', 'P/N 9930-04'], -1.5, s.mid[f], .05, '#1b1f22', True)
    for f in (LL, LR): s.door(-2.3, f, .8, .3); s.door(.9, f, .8, .3); s.note(['LIFT HERE'], -.5, s.mid[f], .07, '#1b1f22')
    s.door(-.6, TOP, 1.1, .5); s.door(1.1, TOP, .8, .44); s.door(-2.6, TOP, .8, .46); s.door(-.5, 0, 1.2, .56); s.door(1.2, 0, .9, .5)
    for a in (s.at[2], s.at[5]):   # a darker, rubbery strip along the sharp edge
        y = s.h * (1 - a); k = .09 * s.S; n = 30; q = [(i * s.w / n, y - k * (1 + .35 * (i % 2))) for i in range(n + 1)] + [(i * s.w / n, y + k * (1 + .35 * (i % 2))) for i in range(n, -1, -1)]; K.ImageDraw.Draw(s.marks).polygon(q, fill=(*K.hexed('#4b555c'), 255))
    skin('skin', col, s, rough=.62, wear=.25, dirt=.45); dense(1.3); b = node('base', root)
    slab('mid', [(2.7, W, T, B, E, 'skin'), (.8, W, T, B, E, 'skin'), (-1.2, W, T, B, E, 'skin'), (-3.0, W, T, B, E, 'skin')], b, ref); dense(1)
    for y in (-1, 1): block(f'seam{y}', (2.3, .05, .06), 'void', b, (-.3, y * W * .985, E), .01); block(f'hinge{y}', (.4, .16, .1), 'dark', b, (.72, y * (W - .09), E), .03)
    dense(1.1); p = Plate('wing', -1.9, .75, 2.7); p.T.rectangle([0, 0, p.w, p.h], fill=230); p.band(-9, 9, C['blue'], .91, 1); p.groove([p.X(-.55), p.Y(.25), p.X(-1.55), p.Y(2.35)], .016, 170); p.groove([p.X(-.35), p.Y(.25), p.X(-.62), p.Y(.25), p.X(-1.45), p.Y(2.0)], .016, 130); p.note(['NO STEP'], -.5, 1.0, .07, '#1b1f22'); MATS['wing'] = material('wing', C[col], .6, sheet=p, wear=.3, dirt=.45)
    cross('wing', b, [(-.7, 0), (.75, 0), (-1.35, 2.7), (-1.85, 2.7)], ['wing'], .6, W - .43, fold=('z', .93), angles=[math.pi / 2, -math.pi / 2], thick=.1, when='wings')
    for id, x1, aft in (('rocket', -5.3, 0), ('jet', -6.9, -1.6)):
        m = node('motor.' + id, root, aft=aft, tail=x1, kind=id, jets=jets((x1, 0, 0, .4))); e = -4.5 + aft; q = Wrap('kingbolt-' + id, e - .1, -2.9, W, T, B, E); q.saw(-3.4 if not aft else -3.9); q.door(-4.2, 2, .6, .32); q.door(-4.2, 4, .6, .32)
        if aft: q.saw(-5.2); q.band(-5.0, -4.88, C['yellow']); q.door(-5.95, 3, .7, .44)
        for f in (2, 4): q.note(['DANGER', 'JET' if aft else 'ROCKET'], -3.25, q.mid[f], .07, '#1b1f22')
        k = skin('skin-' + id, '#46525b' if aft else col, q, rough=.6, soot=e - .6, wear=.25, dirt=.5)
        slab(id + '.back', [(-3.0, W, T, B, E, 'dark'), (-3.05, W, T, B, E, k), (e + .02, W, T, B, E, k), (e, W * .985, T * .985, B * .985, E, 'burnt'), (e - .3, W * .84, T * .86, B * .86, E, 'burnt'), (e - .34, W * .6, T * .8, B * .8, E, 'burnt')], m, q); nozzle(id, x1, .4, m, neck=.42, long=.42, throat=.7 if aft else .45, rings=1)
        for y in (-1, 1): block(f'{id}.fair{y}', (.5, .22, .3), 'burnt', m, (e - .3, y * .52, E), .06, (.8, .6))
    m = node('motor.cool', root, aft=-.4, tail=-5.9, kind='jet', jets=jets(*[(-5.95, y, .03, .1) for y in (-.45, -.15, .15, .45)])); q = Wrap('kingbolt-cool', -5.5, -2.9, W, T, B, E); q.saw(-3.5); q.saw(-4.4); q.door(-4.15, 3, .6, .42)   # a wide flat tail with a slit for the jet, so nothing hot shows
    for f in (2, 4): q.note(['COOL TAIL', 'NO STEP'], -3.9, q.mid[f], .06, '#1b1f22')
    k = skin('skin-cool', col, q, rough=.6, wear=.25, dirt=.45); slab('cool.back', [(-3.0, W, T, B, E, 'dark'), (-3.05, W, T, B, E, k), (-3.9, W, T * .95, B * .95, E, k), (-4.6, W * .96, T * .72, B * .72, E, k), (-5.3, W * .86, .22, -.18, E, 'dark'), (-5.42, W * .84, .19, -.15, E, 'burnt'), (-5.9, W * .78, .1, -.07, E, 'burnt')], m, q)
    block('cool.slit', (.06, 1.16, .1), 'void', m, (-5.88, 0, .015), .01)
    for i in range(7): block(f'cool.vane{i}', (.5, .02, .03), 'steel', m, (-5.66, (i - 3) * .16, .13), .004)
    X0, X1 = 2.7, 4.7; at = lambda t: (W - .34 * t ** 1.5, T - .26 * t ** 1.5, B + .16 * t ** 1.5); dense(1.15)
    for id, c, fat in (('plain', col, lambda t: 0), ('hard', 'navy', lambda t: .03 if .02 < t < .6 else 0), ('scatter', col, lambda t: 0), ('double', 'navy', lambda t: .05 if .02 < t < .5 else -.04 if .5 <= t <= .56 else .03 if .56 < t < .9 else 0)):
        q = Wrap('kingbolt-' + id, X0 - .05, X1 + .05, W, T, B, E); px = lambda t: X0 + 2 * t; q.saw(px(.1))
        for a, z, k in {'plain': [(.05, .08, 'yellow')], 'hard': [(.14, .19, 'yellow')], 'scatter': [(.05, .1, 'orange')], 'double': [(.1, .14, 'yellow'), (.4, .44, 'yellow'), (.64, .67, 'yellow')]}[id]: q.band(px(a), px(z), C[k])
        if id == 'plain': q.door(px(.3), 2, .7, .3); q.door(px(.3), 4, .7, .3); q.saw(px(.85))
        if id == 'hard': q.band(px(.62), px(1.1), '#8f9596'); q.saw(px(.6)); [q.text('HARD', px(.4), q.mid[f], .15, '#c9ced0') for f in (2, 4)]
        if id == 'scatter':
            for i in range(4):
                for f in range(1, 6): y = q.h * (1 - q.mid[f]); k = q.tall[f] * q.S * .36; z = [q.X(px(.2 + i * .17)), y - k, q.X(px(.33 + i * .17)), y + k]; q.H.rounded_rectangle(z, 9, outline=60, width=5); q.D.rounded_rectangle(z, 9, outline=(30, 27, 24, 150), width=4); q.T.rounded_rectangle(z, 9, fill=252)
        if id == 'double': [(q.text('1', px(.27), q.mid[f], .22, '#c9ced0'), q.text('2', px(.77), q.mid[f], .18, '#c9ced0')) for f in (2, 4)]
        k = skin('skin-' + id, c, q, rough=.5 if c == 'navy' else .6, metal=.3 if c == 'navy' else 0, wear=.3, dirt=.45); slab(f'head.{id}.skin', [(px(t), at(t)[0] + fat(t), at(t)[1] + fat(t), at(t)[2] - fat(t), E, k) for t in (0, .03, .25, .49, .51, .555, .58, .75, 1)], node('head.' + id, root), q)
    w, t, d = at(1); tip = 6.0; q = Wrap('kingbolt-nose', X1 - .05, tip + .05, w, t, d, E); q.saw(X1 + .16); [q.note(['NO STEP'], X1 + .55, q.mid[f], .05, '#1b1f22') for f in (2, 4)]; dense(1.4)
    def nose(e, name, c=col, k=None): k = k or skin(name, c, q, rough=.55, wear=.25, dirt=.45); e['tip'] = tip; slab(name + '.shell', [(X1, w, t, d, E, k), (X1 + .5, w * .8, t * .74, d * .8, E, k), (tip - .12, w * .42, .07, -.04, E, 'dark'), (tip, w * .36, .035, 0, E, 'dark')], e, q)
    e = node('eye.tube', root); nose(e, 'chisel'); z = d - .05; block('tube.box', (.5, .46, .28), 'dark', e, (X1 + .2, 0, z), .05, None); camera('tube.eye', e, X1 + .5, .1, 'lens', (.09, z), 'steel', .12); camera('tube.finder', e, X1 + .48, .055, 'lens-red', (-.12, z), 'steel', .1)
    e = node('eye.zoom', root); nose(e, 'chisel2', k='chisel'); o = lathe('zoom.ring', [(-.05, .35, 'dark'), (.06, .35, 'steel'), (.08, .33, 'steel'), (.08, .28, 'dark'), (.0, .26, 'soot')], e, (X1 + .2, 0, d + .05), 28); o.rotation_euler.y = math.pi / 2; o = dome('zoom.ball', .26, 0, 'dark', e, 24, 1, -math.pi / 2 + .01, rows=9); o.location = (X1 + .2, 0, d); camera('zoom.eye', e, X1 + .2 + .28, .15, 'lens-coat', (0, d - .06), 'steel', .16)
    e = node('eye.ear', root); nose(e, 'pale', 'cream')
    for y in (-1, 1): block(f'ear.strip{y}', (1.5, .05, .12), 'dark', e, (X1 - .9, y * (w + .2), E), .01); [fin(f'ear.comb{y}{i}', [(-.1, 0), (.1, 0), (.02, .14), (-.1, .14)], 'dark', e, (X1 - .2 - i * .3, y * .25, t + .06 + i * .03), .03) for i in range(3)]
    e = node('eye.scene', root); nose(e, 'chisel3', k='chisel'); slab('scene.sill', [(X1 + .36, .32, d + .14, d - .13, d, 'dark'), (X1 - .02, .34, d + .12, d - .16, d, 'dark'), (X1 - .45, .16, d + .05, d - .02, d + .02, 'dark')], e); slab('scene.glass', [(X1 + .72, .1, d + .2, d + .12, d + .16, 'scene'), (X1 + .36, .29, d + .13, d - .12, d, 'scene'), (X1 + .34, .29, d + .13, d - .12, d, 'scene')], e)
    for y in (-1, 1): camera(f'scene.eye{y}', e, X1 + .46, .085 if y > 0 else .06, 'lens-scene', (y * .12, d + .0), 'steel', .14)
    dense(.6); c = node('cover', root, tip=tip + .1); q2 = Wrap('kingbolt-cap', X1, tip + .2, w, t, d, E); q2.band(X1 + .2, X1 + .3, C['yellow']); [q2.note(['BLOWS OFF', 'KEEP CLEAR'], X1 + .62, q2.mid[f], .07, '#e6e4da') for f in (2, 4)]; k = skin('cap', '#3a5b8c', q2)
    slab('cap', [(X1 + .02, w * 1.0, t * .99, d - .3, E, k), (X1 + .5, w * .86, t * .86, d - .26, E, k), (tip - .1, w * .52, .16, -.16, E, k), (tip + .1, w * .44, .09, -.07, E, k)], c, q2); dense(1)
    for id, k in (('trim', 1), ('broad', 1.3), ('tabs', 1.08)):
        a = node('fins.' + id, root, rear=1); p = finplate('tail-' + id, -.85 * k, .5 * k, 1.0 * k, -.5 * k, col, -5.4, 'navy', (.2,)); cross(f'{id}.tail', a, [(-.5 * k, 0), (.5 * k, 0), (-.5 * k, 1.0 * k), (-.85 * k, 1.0 * k)], [p], -3.75, .42, angles=[math.pi, math.pi * .36, -math.pi * .36], fold=('x', 1.5), thick=.085)
        if id == 'tabs': [block(f'tabs.p{y}', (.5, .3, .06), 'burnt', a, (-4.98, y * .3, .44), .02) for y in (-1, 1)]; [pipe(f'tabs.jack{y}', [(-4.5, y * .3, .5), (-4.9, y * .3, .5)], .035, 'steel', a) for y in (-1, 1)]
    dense(.8); g = node('gadget.keeper', root); block('keeper.tray', (1.45, .62, .05), 'dark', g, (.55, 0, B), .015); [block(f'keeper.pad{i}', (.58, .48, .05), 'cream', g, (.9 - i * .7, 0, B - .02), .018) for i in (0, 1)]
    g = node('gadget.noise', root)
    for y in (-1, 1): z = block(f'noise.pod{y}', (1.7, .3, .2), 'navy', g, (-2.0, y * .5, -.5), .05, (.8, .8)); z.rotation_euler.x = math.pi; [block(f'noise.comb{y}{i}', (.05, .22, .14), 'dark', g, (-2.55 + i * .28, y * .5, -.62), .01) for i in range(5)]
    g = node('gadget.jink', root); slab('jink.band', [(-2.3, W + .01, T + .01, B - .01, E, 'dark'), (-2.33, W + .04, T + .04, B - .04, E, 'dark'), (-2.42, W + .04, T + .04, B - .04, E, 'yellow'), (-2.5, W + .04, T + .04, B - .04, E, 'dark'), (-2.78, W + .04, T + .04, B - .04, E, 'dark'), (-2.8, W + .01, T + .01, B - .01, E, 'dark')], g)
    for y in (-1, 0, 1):
        for z in (0, 1): o = lathe(f'jink.jet{y}{z}', [(0, .085, 'steel'), (.04, .085, 'steel'), (.045, .062, 'steel'), (.01, .04, 'void'), (.01, 0, 'void')], g, (-2.64, y * .26, (T + .03) if z else (B - .03)), 12); o.rotation_euler.y = -math.pi / 2 if z else math.pi / 2
    for id, c in (('maps', 'grey'), ('net', 'navy')):
        b = node('brain.' + id, root); slab(id + '.hump', [(1.9, .1, T + .02, T - .1, T - .02, c), (1.5, .26, T + .13, T - .1, T - .02, c), (-.7, .26, T + .13, T - .1, T - .02, c), (-1.3, .1, T + .02, T - .1, T - .02, c)], b); block(id + '.pad', (.7, .17, .03), 'cream' if id == 'maps' else 'dark', b, (.9, 0, T + .135), .01)
        if id == 'net': [fin(f'net.blade{i}', [(-.18, 0), (.18, 0), (-.06, .26), (-.18, .26)], 'dark', b, (.3 - i * .45, 0, T + .1), .05) for i in range(2)]
    node('brain.stick', root)
    o = node('booster', root, rear=1, tail=-7.0, jets=jets((-7.0, .36, 0, .28), (-7.0, -.36, 0, .28))); q = Wrap('kingbolt-boost', -6.7, -4.3, W, T, B, E); q.saw(-4.75); q.saw(-6.1); q.band(-4.98, -4.86, C['blue'])
    for f in (2, 4): q.text('BOOSTER', -5.45, q.mid[f], .13, '#1b1f22'); q.door(-6.0, f, .0 + .3, .3); q.note(['SEPARATES', 'STAND CLEAR'], -5.45, q.mid[f - 1 if f == 2 else 5], .06, '#1b1f22')
    k = skin('skin-boost', '#66737c', q, rough=.55, soot=-6.5, wear=.3); dense(.95)
    slab('boost.skirt', [(-4.42, W * .97, T * .97, B * .97, E, k), (-4.46, W * 1.02, T * 1.02, B * 1.02, E, k), (-5.5, W * 1.02, T * 1.02, B * 1.02, E, k), (-6.35, W * 1.02, T * 1.02, B * 1.02, E, k), (-6.45, W, T, B, E, 'burnt'), (-6.55, W * .88, T * .9, B * .9, E, 'burnt')], o, q)
    for y in (-1, 1): nozzle(f'boost{y}', -7.0, .28, o, neck=.2, long=.42, n=22, at=(.36 * y, 0), skin=None if y < 0 else 'hot-boost-1')
    dense(1); return root

if __name__ == '__main__':
    args = sys.argv[1:]; size = int(next((a for a in args if a.isdigit()), 2048))
    for n in [a for a in args if not a.isdigit()] or ['drover', 'tollgate', 'kingbolt']: K.make(n, globals()[n], size)
