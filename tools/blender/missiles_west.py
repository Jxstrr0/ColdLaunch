"""Models, paints and exports the three Western missiles, one .glb each. Same way of working as missiles.py, whose tools it
borrows, and the same node names and notes, with the Western part ids (src/data/weapons-west.js).

    python tools/blender/missiles_west.py                # all three at full size (a few minutes)
    python tools/blender/missiles_west.py drover 512     # one, with a small texture, for trying things out

Outside shape and paint only. Pale greys, blue bands, black stencils in plain English and no missile names, so a new name
needs no new paint. Folded, drover and tollgate fit a 2 m hatch and kingbolt a 2.6 m one.
"""
import math, sys
import missiles as M   # first: it loads Blender
import bmesh
from missiles import Sheet, MATS, material, node, lathe, block, fin, cross, dome, bottle, finish

C = dict(white='#d9dad3', ghost='#a3acb1', slate='#7b868d', blue='#28497c', dark='#23282c', steel='#858b8c', burnt='#55483e', cream='#d8cba6',
         yellow='#cf9f2c', navy='#39434d', orange='#bf6a2c', rubber='#191a1c', lens='#16202c', coat='#6a4f8f', scene='#3d8f9a', lamp='#cfe6ff', grey='#8d9599')

def paints(sheet, soot, skin):
    """'skin' is the body's colour and carries its panel lines and stencils. 'red' is what missiles.py tips fins with: here, blue."""
    sh = sheet.images(); MATS.clear()
    for k, c in (('skin', skin), ('belly', 'white')): MATS[k] = material(k, C[c], .55, .3, .6, sheet=sh, soot=soot)
    for k, c in (('red', 'blue'), ('white', 'white'), ('grey', 'grey'), ('slate', 'slate'), ('navy', 'navy'), ('yellow', 'yellow'), ('orange', 'orange'), ('cream', 'cream')): MATS[k] = material(k, C[c], .55, .3, .6, soot=soot)
    for k, r in (('dark', .65), ('rubber', .9)): MATS[k] = material(k, C[k], r, .3, .6)
    MATS['steel'] = material('steel', C['steel'], .4, .4, .9, soot=soot); MATS['burnt'] = material('burnt', C['burnt'], .5, .4, 1.3, soot=soot)
    for k in ('lens', 'coat', 'scene', 'lamp'): MATS[k] = material(k, C[k], .07, glass=True)

def stencils(s, x, lift, tail, side=('left', 'right')):
    for q in side:
        s.text('NO STEP', x, q, .12, '#23282c'); s.text('LIFT HERE', lift, q, .12, '#23282c'); s.text('DANGER  JET', tail, q, .12, '#a5301f')

def nozzle(name, x, r, m, skin_r=None):
    """Where a motor ends: a burnt bell with a dark hole in it. x is its rim."""
    lathe(name, [(x + .62, (skin_r or r), 'burnt'), (x + .45, r * .8, 'burnt'), (x + .05, r, 'burnt'), (x, r, 'burnt'), (x + .05, r * .86, 'rubber'), (x + .5, 0, 'rubber')], m, n=32)

# ---------------------------------------------------------------- round noses
def eyes(root, x, r):
    """Four noses: a flat dark TV window, a long hooded lens, a pointed radome, and a cut-glass chin."""
    e = node('eye.tube', root); lathe('tube.ring', [(x, r, 'skin'), (x + .12, r * .98, 'dark'), (x + .2, r * .93, 'steel'), (x + .24, r * .86, 'dark'), (x + .2, r * .8, 'dark')], e, n=32); dome('tube.glass', r * .82, x + .06, 'lens', e, long=.5)
    for a in (-.35, .35): block(f'tube.wiper{a}', (.03, .04, r * 1.1), 'dark', e, (x + .06 + r * .42, a * r, 0), .01)
    e = node('eye.zoom', root); lathe('zoom.hood', [(x, r, 'skin'), (x + .18, r * .82, 'dark'), (x + .3, r * .78, 'dark'), (x + .78, r * .78, 'dark'), (x + .84, r * .82, 'steel'), (x + .88, r * .76, 'steel'), (x + .66, r * .68, 'rubber')], e, n=32); dome('zoom.glass', r * .69, x + .5, 'coat', e, long=.35)
    e = node('eye.ear', root); L = r * 3.1; lathe('ear.dome', [(x, r, 'dark'), (x + .06, r, 'cream')] + [(x + .06 + L * t, r * (1 - t ** 1.9) ** .72, 'cream') for t in (.2, .4, .58, .74, .86)] + [(x + .06 + L * .94, r * .18, 'dark'), (x + .06 + L, 0, 'dark')], e, n=32)
    for i in range(4): f = fin(f'ear.comb{i}', [(-.16, 0), (.16, 0), (.06, .16), (-.16, .16)], 'dark', e, (x - .2, 0, 0), .04); a = math.pi / 4 + i * math.pi / 2; f.rotation_euler.x = a; f.location = (x - .2, -(r + .02) * math.sin(a), (r + .02) * math.cos(a))
    e = node('eye.scene', root); lathe('scene.nose', [(x, r, 'skin'), (x + .2, r * .93, 'skin'), (x + .5, r * .66, 'skin'), (x + .66, r * .36, 'dark'), (x + .7, 0, 'dark')], e, n=32)
    lathe('scene.cut', [(x + .66, r * .3, 'scene'), (x + .44, r * .62, 'dark'), (x - .1, r * .78, 'dark'), (x - .3, r * .5, 'dark'), (x - .32, 0, 'dark')], e, (0, 0, -r * .42), n=6, smooth=5)

def head(root, id, x0, x1, r0, r1, n=36):
    """From the body (x0, r0) to the eye (x1, r1), as one long curve. They differ in their bands and their bulk."""
    h, L = node('head.' + id, root), x1 - x0; r = lambda t: r0 + (r1 - r0) * t ** 2.4
    s = {'plain': [(0, 0, 'skin'), (.1, 0, 'yellow'), (.15, 0, 'skin'), (.4, 0, 'skin'), (.65, 0, 'skin'), (.85, 0, 'skin'), (1, 0, 'skin')],
         'hard': [(0, 0, 'navy'), (.06, .07, 'navy'), (.2, .07, 'yellow'), (.25, .07, 'navy'), (.55, .05, 'steel'), (.62, 0, 'steel'), (.82, 0, 'steel'), (1, 0, 'steel')],
         'scatter': [(0, 0, 'skin'), (.08, 0, 'orange'), (.14, 0, 'skin')] + [q for i in range(5) for q in ((.2 + i * .13, 0, 'white'), (.3 + i * .13, 0, 'dark'), (.302 + i * .13, -.03, 'dark'), (.325 + i * .13, -.03, 'dark'))] + [(.88, 0, 'skin'), (1, 0, 'skin')],
         'double': [(0, 0, 'navy'), (.04, .09, 'navy'), (.14, .09, 'yellow'), (.18, .09, 'navy'), (.44, .09, 'yellow'), (.48, .09, 'dark'), (.52, -.03, 'dark'), (.56, -.03, 'dark'), (.6, .05, 'navy'), (.86, 0, 'navy'), (1, 0, 'navy')]}[id]
    lathe('head.' + id + '.skin', [(x0 + L * t, r(t) + b, m) for t, b, m in s], h, n=n); return h

def gadgets(root, R, belly, back, wire=False):
    g = node('gadget.keeper', root)   # two flat aerials under the belly, looking at the water
    for i in (0, 1): block(f'keeper.pad{i}', (.5, R * .9, .09), 'cream', g, (belly + i * .68 - .3, 0, -R - .03), .03); block(f'keeper.rim{i}', (.6, R * 1.05, .05), 'dark', g, (belly + i * .68 - .3, 0, -R + .0), .02)
    g = node('gadget.noise', root)    # a slab pod on each side with comb aerials
    for s in (-1, 1):
        block(f'noise.pod{s}', (1.5, .2, .42), 'slate', g, (back + .3, s * (R + .07), 0), .05)
        for i in range(4): block(f'noise.comb{s}{i}', (.05, .2, .3), 'dark', g, (back - .15 + i * .3, s * (R + .24), 0), .01)
    g = node('gadget.jink', root)     # a ring of little sideways jets
    lathe('jink.ring', [(back + 1.0, R, 'dark'), (back + .96, R + .07, 'dark'), (back + .6, R + .07, 'yellow'), (back + .5, R + .07, 'dark'), (back + .46, R, 'dark')], g, n=32)
    for i in range(10): a = i * math.tau / 10; lathe(f'jink.jet{i}', [(0, .09, 'steel'), (.06, .09, 'steel'), (.06, .065, 'rubber'), (0, 0, 'rubber')], g, (back + .78, (R + .05) * math.cos(a), (R + .05) * math.sin(a)), 10).rotation_euler = M.Vector((0, math.cos(a), math.sin(a))).to_track_quat('X', 'Z').to_euler()
    if wire:
        g = node('gadget.wire', root, rear=1)   # a drum on each side, and the wire it pays out
        for s in (-1, 1):
            d = lathe(f'wire.drum{s}', [(-.14, 0, 'steel'), (-.14, .34, 'steel'), (-.1, .34, 'orange'), (.1, .34, 'steel'), (.14, .34, 'steel'), (.14, 0, 'steel')], g, (-2.3, s * (R + .1), 0), 20); d.rotation_euler.z = math.pi / 2
            lathe(f'wire.guide{s}', [(-3.5, .035, 'dark'), (-2.3, .05, 'dark'), (-2.2, 0, 'dark')], g, (0, s * (R + .16), .3), 8)

def brains(root, R, x, ids):
    node('brain.stick', root)
    if 'pilot' in ids: b = node('brain.pilot', root); block('pilot.lid', (.9, .42, .1), 'slate', b, (x, 0, R + .01), .03); fin('pilot.blade', [(-.14, 0), (.14, 0), (.02, .22), (-.14, .22)], 'dark', b, (x - .7, 0, R - .01), .04)
    if 'maps' in ids: b = node('brain.maps', root); block('maps.spine', (2.9, .3, .16), 'slate', b, (x - .5, 0, R + .03), .05, (.8, .9)); block('maps.pad', (.8, .36, .05), 'cream', b, (x + .2, 0, R + .11), .02)
    if 'net' in ids:
        b = node('brain.net', root); block('net.spine', (2.9, .34, .2), 'navy', b, (x - .5, 0, R + .05), .05, (.8, .9))
        for i in range(3): fin(f'net.blade{i}', [(-.16, 0), (.16, 0), (.0, .3), (-.16, .3)], 'dark', b, (x + .4 - i * .8, 0, R + .13), .05)

# ---------------------------------------------------------------- the three missiles
def drover():
    """Short and neat. Broad cropped wings round its middle, small fins behind, and a long smooth nose."""
    R, root = .5, node('drover'); s = Sheet('drover', -7, 4, R)
    for x, b in ((-1.5, 12), (-.2, 0), (1.1, 12), (2.0, 10)): s.ring(x, b)
    for x in (-2.6, -3.5, -4.3): s.ring(x)
    s.along(-1.5, 2, .38); s.along(-1.5, 2, .62); s.hatch(.2, .44, .6, .28); s.hatch(1.25, .58, .5, .24); s.hatch(-1.2, .6, .45, .22); s.hatch(-1.25, .4, .4, .2)
    for q in ('left', 'right'): s.text('S/N 0417', .38, q, .15, '#23282c'); s.triangle(1.55, q, .1)
    stencils(s, 1.12, -1.05, -2.05); paints(s, -4.0, 'white'); b = node('base', root)
    lathe('mid', [(-1.5, R, 'skin'), (-.2, R, 'skin'), (1.1, R, 'skin'), (1.9, R, 'red'), (2.0, R, 'red')], b, n=36)
    cross('wing', b, [(-.95, 0), (1.0, 0), (-.1, 1.02), (-.82, 1.02)], ['skin'], -.35, R - .02, fold=('x', 1.85), thick=.07)
    for i, x in enumerate((-.8, 1.2)): block(f'lug{i}', (.22, .12, .1), 'steel', b, (x, 0, R + .03), .02)
    m = node('motor.rocket', root, aft=0, tail=-4.1); lathe('rocket.can', [(-1.5, R, 'dark'), (-1.56, R, 'skin'), (-3.2, R, 'dark'), (-3.34, R, 'skin'), (-3.5, R, 'burnt')], m, n=36); nozzle('rocket.bell', -4.1, .42, m, R)
    m = node('motor.jet', root, aft=-1.5, tail=-5.6); lathe('jet.can', [(-1.5, R, 'dark'), (-1.56, R, 'skin'), (-2.9, R, 'dark'), (-2.98, R + .05, 'dark'), (-3.1, R + .05, 'slate'), (-4.8, R + .05, 'yellow'), (-4.9, R + .05, 'slate'), (-5.0, R, 'burnt')], m, n=36); nozzle('jet.bell', -5.6, .44, m, R)
    sc = block('jet.scoop', (1.3, .5, .3), 'skin', m, (-2.15, 0, -R - .08), .07, (.95, .3)); sc.rotation_euler.x = math.pi; block('jet.mouth', (.05, .38, .17), 'rubber', m, (-1.51, 0, -R - .08), .03)
    for id in ('plain', 'hard', 'scatter'): head(root, id, 2.0, 3.35, R, .36)
    eyes(root, 3.35, .36)
    for id, k in (('trim', 1), ('broad', 1.5), ('tabs', 1.12)):
        a = node('fins.' + id, root, rear=1); cross(f'{id}.tail', a, [(-.36 * k, 0), (.36 * k, 0), (-.02 * k, .62 * k), (-.36 * k, .62 * k)], ['skin'], -3.0, R - .01, thick=.06)
        if id == 'tabs': tabs(a, -4.1, .42)
    gadgets(root, R, .2, -1.35, wire=True); brains(root, R, 1.3, ['pilot']); return root

def tabs(a, x, r):
    """Paddles that dip into the jet, on a collar round the bell."""
    lathe('tabs.collar', [(x + .34, r + .06, 'steel'), (x + .1, r + .09, 'steel'), (x + .1, r, 'steel')], a, n=32)
    for i in range(4): t = i * math.pi / 2 + math.pi / 4; b = block(f'tabs.t{i}', (.34, .22, .05), 'steel', a, (x - .02, -(r + .03) * math.sin(t), (r + .03) * math.cos(t)), .01); b.rotation_euler.x = t

def tollgate():
    """A slim grey tube with a round nose, two long straight wings, a scoop far back and a stubby tail."""
    R, root = .5, node('tollgate'); s = Sheet('tollgate', -9, 6, R)
    for x, b in ((-3.0, 12), (-1.7, 0), (-.3, 12), (1.3, 0), (2.5, 0), (3.5, 12)): s.ring(x, b)
    for x in (-4.1, -4.7, -5.9, -6.7): s.ring(x)
    s.along(-3, 3.5, .4); s.along(-3, 3.5, .6); s.hatch(1.5, .44, .8, .28); s.hatch(-1.4, .6, .7, .28); s.hatch(2.7, .58, .5, .24); s.hatch(-2.7, .4, .6, .24); s.hatch(-.1, .58, .4, .22)
    for q in ('left', 'right'): s.text('S/N 2208', 2.0, q, .2, '#23282c'); s.triangle(3.05, q, .1)
    stencils(s, 1.27, -2.75, -3.6); paints(s, -5.4, 'ghost'); b = node('base', root)
    lathe('mid', [(-3.0, R, 'skin'), (-1.7, R, 'skin'), (-.3, R, 'skin'), (1.3, R, 'skin'), (2.5, R, 'skin'), (3.38, R, 'red'), (3.5, R, 'red')], b, n=36)
    sc = block('scoop', (1.1, .52, .44), 'skin', b, (-2.2, 0, -R - .14), .09, (.98, .3)); sc.rotation_euler.x = math.pi; block('scoop.mouth', (.05, .42, .3), 'rubber', b, (-1.64, 0, -R - .15), .04)
    for y in (-1, 1): block(f'slot{y}', (2.7, .05, .09), 'rubber', b, (-.55, y * (R - .005), .0), .015)
    cross('wing', b, [(-.24, 0), (.24, 0), (.2, 2.75), (-.2, 2.75)], ['skin'], .55, R - .1, fold=('z', 1.52), angles=[math.pi / 2, -math.pi / 2], thick=.07)
    m = node('motor.rocket', root, aft=0, tail=-5.6); lathe('rocket.can', [(-3.0, R, 'dark'), (-3.06, R, 'skin'), (-4.5, R, 'dark'), (-4.6, R, 'white'), (-4.95, R, 'burnt')], m, n=36); nozzle('rocket.bell', -5.6, .4, m, R)
    m = node('motor.jet', root, aft=-1.7, tail=-7.3); lathe('jet.can', [(-3.0, R, 'dark'), (-3.06, R, 'skin'), (-4.5, R, 'dark'), (-4.58, R, 'steel'), (-4.7, R + .05, 'steel'), (-4.82, R + .05, 'white'), (-5.6, R + .05, 'dark'), (-5.75, R + .05, 'white'), (-6.55, R + .05, 'steel'), (-6.68, R, 'burnt')], m, n=36); nozzle('jet.bell', -7.3, .42, m, R)
    for id in ('plain', 'hard', 'scatter', 'double'): head(root, id, 3.5, 4.85, R, .4)
    eyes(root, 4.85, .4)
    for id, k in (('trim', 1), ('broad', 1.4), ('tabs', 1.1)):
        a = node('fins.' + id, root, rear=1); cross(f'{id}.tail', a, [(-.34 * k, 0), (.34 * k, 0), (.1 * k, .82 * k), (-.3 * k, .82 * k)], ['skin'], -4.0, R - .01, turn=math.pi / 4, thick=.06)
        if id == 'tabs': tabs(a, -5.6, .4)
    gadgets(root, R, 2.1, -3.0); brains(root, R, 2.2, ['pilot', 'maps', 'net']); return root

def slab(name, rings, parent):
    """A flat-sided body with a sharp edge along each side. rings: (x, half width, top, bottom, height of the edge, material)."""
    bm = bmesh.new(); mats = list(dict.fromkeys(r[5] for r in rings)); loops = []
    for x, w, t, b, e, _ in rings:
        f = w * .42; loops.append([bm.verts.new(p) for p in ((x, w, e), (x, f, t), (x, -f, t), (x, -w, e), (x, -f * 1.25, b), (x, f * 1.25, b))])
    for a, c, r in zip(loops, loops[1:], rings):
        for i in range(6): j = (i + 1) % 6; bm.faces.new([a[i], c[i], c[j], a[j]]).material_index = mats.index(r[5])
    for l, r in ((loops[0], rings[0]), (loops[-1], rings[-2])): bm.faces.new(l).material_index = mats.index(r[5])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    return finish(name, bm, mats, parent, smooth=8)

def kingbolt():
    """All flat faces and sharp edges, with a chisel for a nose, wings swept forward and one fin underneath. No intake to be seen."""
    root = node('kingbolt'); s = Sheet('kingbolt', -9, 7, .85); R = .56   # R: how high the flat top is
    for x in (-3.0, -1.2, .8, 2.6, -4.5, -5.6): s.ring(x)
    for q in (.335, .665): s.text('S/N 0031', 1.6, q, .26, '#1b1f22'); s.text('NO STEP', -.4, q, .2, '#1b1f22'); s.triangle(2.3, q, .12)
    s.hatch(-.9, .5, .9, .5, False); s.hatch(1.1, .5, 1.0, .5, False); paints(s, -5.6, 'slate'); MATS['belly'] = MATS['skin']; b = node('base', root)
    W, T, B, E = .88, R, -.5, .02
    slab('mid', [(2.7, W, T, B, E, 'skin'), (.8, W, T, B, E, 'skin'), (-1.2, W, T, B, E, 'skin'), (-3.0, W, T, B, E, 'skin')], b)
    for y in (-1, 1): block(f'seam{y}', (1.9, .05, .05), 'dark', b, (-.3, y * W * .99, E), .01)
    cross('wing', b, [(-.7, 0), (.75, 0), (-1.35, 2.7), (-1.85, 2.7)], ['skin'], .6, W - .43, fold=('z', .93), angles=[math.pi / 2, -math.pi / 2], thick=.1)
    for id, x1, aft in (('rocket', -5.3, 0), ('jet', -6.9, -1.6)):
        m = node('motor.' + id, root, aft=aft, tail=x1); d = x1 + 5.3
        slab(id + '.back', [(-3.0, W, T, B, E, 'dark'), (-3.06, W, T, B, E, 'skin'), (-4.4 + d * .5, W, T, B, E, 'slate' if aft else 'dark'), (-4.5 + d, W * .96, T * .96, B * .96, E, 'burnt'), (x1 + .4, W * .8, T * .8, B * .8, E, 'burnt')], m); nozzle(id + '.bell', x1, .42, m, .46)
        if aft: slab('jet.band', [(-4.7, W + .03, T + .03, B - .03, E, 'yellow'), (-4.86, W + .03, T + .03, B - .03, E, 'yellow')], m)
    m = node('motor.cool', root, aft=-.4, tail=-5.9)   # a wide flat tail with a slit for the jet, so nothing hot shows
    slab('cool.back', [(-3.0, W, T, B, E, 'dark'), (-3.06, W, T, B, E, 'skin'), (-4.3, W * .98, T * .8, B * .8, E, 'skin'), (-5.3, W * .86, .2, -.16, E, 'dark'), (-5.45, W * .84, .17, -.13, E, 'burnt'), (-5.9, W * .78, .08, -.05, E, 'burnt')], m)
    block('cool.slit', (.5, 1.0, .09), 'rubber', m, (-5.72, 0, .12), .02)
    X0, X1 = 2.7, 4.7; at = lambda t: (W - .34 * t ** 1.5, T - .26 * t ** 1.5, B + .16 * t ** 1.5)
    for id, bands in (('plain', [(0, 0, 'skin'), (.06, 0, 'yellow'), (.1, 0, 'skin'), (.5, 0, 'skin'), (1, 0, 'skin')]), ('hard', [(0, .03, 'navy'), (.1, .03, 'yellow'), (.15, .03, 'navy'), (.6, .03, 'steel'), (1, 0, 'steel')]),
                      ('scatter', [(0, 0, 'skin'), (.06, 0, 'orange'), (.12, 0, 'skin'), (.25, 0, 'dark'), (.28, 0, 'white'), (.45, 0, 'dark'), (.48, 0, 'white'), (.65, 0, 'dark'), (.68, 0, 'skin'), (1, 0, 'skin')]), ('double', [(0, .05, 'navy'), (.08, .05, 'yellow'), (.13, .05, 'navy'), (.42, .05, 'yellow'), (.47, .05, 'dark'), (.52, -.04, 'dark'), (.56, -.04, 'dark'), (.6, .03, 'navy'), (1, 0, 'navy')])):
        slab('head.' + id + '.skin', [(X0 + (X1 - X0) * t, at(t)[0] + k, at(t)[1] + k, at(t)[2] - k, E, c) for t, k, c in bands], node('head.' + id, root))
    w, t, d = at(1); tip = 6.0
    def nose(e, name, c='skin'): slab(name, [(X1, w, t, d, E, c), (X1 + .5, w * .8, t * .74, d * .8, E, c), (tip - .12, w * .42, .07, -.04, E, 'dark'), (tip, w * .36, .035, 0, E, 'dark')], e)
    e = node('eye.tube', root); nose(e, 'tube.nose'); block('tube.box', (.5, .44, .26), 'dark', e, (X1 + .2, 0, d - .04), .04); dome('tube.glass', .15, X1 + .42, 'lens', e, 16, .6); [setattr(o, 'location', (0, 0, d - .05)) for o in e.children if o.name.startswith('tube.glass')]
    e = node('eye.zoom', root); nose(e, 'zoom.nose'); q = dome('zoom.ball', .27, 0, 'coat', e, 20, 1, -math.pi / 2); q.location = (X1 + .2, 0, d + .0); lathe('zoom.ring', [(-.05, .33, 'dark'), (.05, .33, 'dark'), (.05, .25, 'dark')], e, (X1 + .2, 0, d + .03), 24).rotation_euler.y = math.pi / 2
    e = node('eye.ear', root); nose(e, 'ear.nose', 'cream')
    for y in (-1, 1): block(f'ear.strip{y}', (1.5, .05, .12), 'dark', e, (X1 - .9, y * (w + .2), E), .01); [fin(f'ear.comb{y}{i}', [(-.1, 0), (.1, 0), (.02, .14), (-.1, .14)], 'dark', e, (X1 - .2 - i * .3, y * .25, t + .06 + i * .03), .03) for i in range(3)]
    e = node('eye.scene', root); nose(e, 'scene.nose'); slab('scene.glass', [(X1 + .62, .12, d + .2, d + .12, d + .16, 'scene'), (X1 + .3, .3, d + .12, d - .13, d, 'scene'), (X1 - .05, .32, d + .1, d - .15, d, 'dark'), (X1 - .4, .16, d + .05, d - .02, d + .02, 'dark')], e)
    for id, k in (('trim', 1), ('broad', 1.3), ('tabs', 1.08)):
        a = node('fins.' + id, root, rear=1); cross(f'{id}.tail', a, [(-.5 * k, 0), (.5 * k, 0), (-.5 * k, 1.0 * k), (-.85 * k, 1.0 * k)], ['skin'], -3.85, .4, angles=[math.pi, math.pi * .36, -math.pi * .36], fold=('x', 1.5), thick=.08, tip=False)
        if id == 'tabs': [block(f'tabs.p{y}', (.5, .3, .06), 'steel', a, (-4.95, y * .3, .46), .02) for y in (-1, 1)]
    g = node('gadget.keeper', root); [block(f'keeper.pad{i}', (.55, .5, .06), 'cream', g, (.9 - i * .7, 0, B - .01), .02) for i in (0, 1)]
    g = node('gadget.noise', root)
    for y in (-1, 1): block(f'noise.pod{y}', (1.7, .3, .2), 'navy', g, (-2.0, y * .52, -.46), .05); [block(f'noise.comb{y}{i}', (.05, .22, .14), 'dark', g, (-2.55 + i * .34, y * .52, -.6), .01) for i in range(4)]
    g = node('gadget.jink', root); slab('jink.band', [(-2.3, W + .04, T + .04, B - .04, E, 'dark'), (-2.42, W + .04, T + .04, B - .04, E, 'yellow'), (-2.52, W + .04, T + .04, B - .04, E, 'dark'), (-2.8, W + .04, T + .04, B - .04, E, 'dark')], g)
    for y in (-1, 0, 1): [block(f'jink.jet{y}{z}', (.16, .16, .05), 'rubber', g, (-2.66, y * .26, (T + .05) if z else (B - .05)), .02) for z in (0, 1)]
    for id, c in (('maps', 'slate'), ('net', 'navy')):
        b = node('brain.' + id, root); slab(id + '.hump', [(1.9, .1, T + .02, T - .1, T - .02, c), (1.5, .26, T + .13, T - .1, T - .02, c), (-.7, .26, T + .13, T - .1, T - .02, c), (-1.3, .1, T + .02, T - .1, T - .02, c)], b)
        if id == 'net': [fin(f'net.blade{i}', [(-.18, 0), (.18, 0), (-.06, .26), (-.18, .26)], 'dark', b, (1.2 - i * .8, 0, T + .1), .05) for i in range(3)]
    node('brain.stick', root); return root

if __name__ == '__main__':
    args = sys.argv[1:]; size = int(next((a for a in args if a.isdigit()), 2048))
    for n in [a for a in args if not a.isdigit()] or ['drover', 'tollgate', 'kingbolt']: setattr(M, n, globals()[n]); M.make(n, size)
