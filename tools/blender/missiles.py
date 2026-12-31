"""Models, paints and exports the three missiles, one .glb each, with every part a player can pick.

    pip install bpy pillow numpy
    python tools/blender/missiles.py            # all three at full size (a few minutes)
    python tools/blender/missiles.py kolun 512  # one, with a small texture, for trying things out

Outside shape and paint only. Every part is a node named "slot.id" (head.heavy, fins.big ...) that src/world/missile.js
shows or hides. The nose points along +x, 1 unit is 1 metre. Notes on a node, read by the game:
    rear   it sits on the motor, so a longer motor carries it further back
    aft    how far a motor pushes those back      tail   where a motor's nozzle ends
    fold_x, fold_z   how far a fin turns about that axis (radians) to lie flat, for the launch
"""
import math, os, sys, random
import bpy, bmesh
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '../../assets/models')
TMP = '/tmp/missile-bake'
os.makedirs(OUT, exist_ok=True); os.makedirs(TMP, exist_ok=True)
TAU = math.tau
# Colours, as they look on screen.
C = dict(paint='#c9cabd', grey='#8d9893', red='#a5301f', dark='#24282a', steel='#7f8685', burnt='#5b4a3f', olive='#5c6146',
         yellow='#d09a2a', orange='#c5672a', rubber='#1a1b1c', old='#14191b', amber='#d08a1c', ember='#a32a16', teal='#3f9d93', lamp='#ffb44d')


# ---------------------------------------------------------------- materials
def lin(h):
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [c / 12.92 if c < .04045 else ((c + .055) / 1.055) ** 2.4 for c in v] + [1]

class Nodes:
    """Just enough sugar to write a shader as sums."""
    def __init__(s, tree): s.t = tree
    def new(s, kind, **k):
        n = s.t.nodes.new(kind)
        for a, v in k.items(): setattr(n, a, v)
        return n
    def link(s, a, b): s.t.links.new(a, b)
    def put(s, sock, v):
        if isinstance(v, (int, float)) and sock.type != 'RGBA': sock.default_value = v
        elif isinstance(v, (list, tuple)): sock.default_value = v
        else: s.link(v, sock)
    def math(s, op, *a):
        n = s.new('ShaderNodeMath', operation=op)
        for i, v in enumerate(a): s.put(n.inputs[i], v)
        return n.outputs[0]
    def mix(s, k, a, b, how='MIX'):
        n = s.new('ShaderNodeMix', data_type='RGBA', blend_type=how)
        s.put(n.inputs['Factor'], k); s.put(n.inputs[6], a); s.put(n.inputs[7], b); return n.outputs[2]
    def step(s, v, a, b):
        n = s.new('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); s.put(n.inputs[0], v); s.put(n.inputs[1], a); s.put(n.inputs[2], b); return n.outputs[0]
    def noise(s, p, scale, stretch=(1, 1, 1), detail=4):
        m = s.new('ShaderNodeVectorMath', operation='MULTIPLY'); s.link(p, m.inputs[0]); m.inputs[1].default_value = stretch
        n = s.new('ShaderNodeTexNoise'); s.link(m.outputs[0], n.inputs['Vector']); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail
        return n.outputs[0]

def material(name, col, rough=.6, wear=.6, dirt=1, sheet=None, soot=None, glass=False):
    """Paint with grime in the corners, streaks along the airflow, and bare metal where edges rub."""
    m = bpy.data.materials.new(name); m.use_nodes = True; N = Nodes(m.node_tree); b = m.node_tree.nodes['Principled BSDF']
    p = N.new('ShaderNodeNewGeometry').outputs['Position']; colour, r, height = lin(col), rough, None
    if sheet:   # panel lines and stencils, wrapped round the body
        x0, x1, lines, marks = sheet; xyz = N.new('ShaderNodeSeparateXYZ'); N.link(p, xyz.inputs[0])
        u = N.math('DIVIDE', N.math('SUBTRACT', xyz.outputs[0], x0), x1 - x0); a = N.math('ARCTAN2', xyz.outputs[2], xyz.outputs[1])
        v = N.math('FRACT', N.math('DIVIDE', N.math('SUBTRACT', N.math('MULTIPLY', a, -1), math.pi / 2), TAU))
        uv = N.new('ShaderNodeCombineXYZ'); N.link(u, uv.inputs[0]); N.link(v, uv.inputs[1])
        tm = N.new('ShaderNodeTexImage', image=marks, extension='EXTEND'); N.link(uv.outputs[0], tm.inputs[0]); colour = N.mix(tm.outputs[1], colour, tm.outputs[0])
        tl = N.new('ShaderNodeTexImage', image=lines, extension='EXTEND'); N.link(uv.outputs[0], tl.inputs[0]); height = tl.outputs[0]
        colour = N.mix(N.math('MULTIPLY', N.math('SUBTRACT', 1, height), .7), colour, lin('#2a2c2a'))
    if not glass:
        blot = N.noise(p, 1.6); streak = N.noise(p, 3, (.25, 3, 3), 5); fine = N.noise(p, 22)
        ao = N.new('ShaderNodeAmbientOcclusion', samples=8, only_local=True); ao.inputs['Distance'].default_value = .35
        colour = N.mix(N.math('MULTIPLY', N.step(blot, .35, .75), .16 * dirt), colour, lin('#6f6a58'))
        colour = N.mix(N.math('MULTIPLY', N.step(streak, .52, .72), .34 * dirt), colour, lin('#4b4438'))
        colour = N.mix(N.math('MULTIPLY', N.math('SUBTRACT', 1, N.step(ao.outputs[1], .35, .95)), .75), colour, lin('#1f1c18'))
        if soot is not None: colour = N.mix(N.math('MULTIPLY', N.step(N.math('ADD', xyz_x(N, p), N.math('MULTIPLY', streak, -.9)), soot + 1.1, soot - .5), .8), colour, lin('#17130f'))
        bev = N.new('ShaderNodeBevel', samples=6); bev.inputs[0].default_value = .022; g = N.new('ShaderNodeNewGeometry')
        dot = N.new('ShaderNodeVectorMath', operation='DOT_PRODUCT'); N.link(bev.outputs[0], dot.inputs[0]); N.link(g.outputs['Normal'], dot.inputs[1])
        edge = N.math('MULTIPLY', N.step(dot.outputs['Value'], .992, .93), N.step(N.noise(p, 7), .42, .6))
        chip = N.math('MULTIPLY', N.step(fine, .66, .7), N.step(blot, .5, .65)); worn = N.math('MULTIPLY', N.math('MAXIMUM', edge, N.math('MULTIPLY', chip, .55)), wear)
        colour = N.mix(worn, colour, lin('#8b5a43' if col in (C['paint'], C['grey']) else '#a7aaa5'))
        r = N.math('ADD', rough - .1, N.math('MULTIPLY', blot, .25))
    N.put(b.inputs['Base Color'], colour); N.put(b.inputs['Roughness'], r); b.inputs['Metallic'].default_value = 0
    if height is not None:
        bump = N.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .7; bump.inputs['Distance'].default_value = .02; N.link(height, bump.inputs['Height']); N.link(bump.outputs[0], b.inputs['Normal'])
    return m

def xyz_x(N, p):
    n = N.new('ShaderNodeSeparateXYZ'); N.link(p, n.inputs[0]); return n.outputs[0]


# ---------------------------------------------------------------- the sheet wrapped round a body: panel lines and stencils
class Sheet:
    """Drawn flat at S pixels a metre: x along the body, y round it. The seam runs under the belly."""
    S = 220
    def __init__(s, name, x0, x1, R):
        s.x0, s.x1, s.R, s.name = x0, x1, R, name; s.w, s.h = int((x1 - x0) * s.S), int(TAU * R * s.S)
        s.lines = Image.new('L', (s.w, s.h), 255); s.marks = Image.new('RGBA', (s.w, s.h), (0, 0, 0, 0)); s.L = ImageDraw.Draw(s.lines); s.rnd = random.Random(name)
    def X(s, x): return (x - s.x0) * s.S
    def Y(s, side): return s.h * (1 - {'left': .25, 'top': .5, 'right': .75}[side]) if isinstance(side, str) else s.h * (1 - side)
    def ring(s, x, bolts=0):
        s.L.line([s.X(x), 0, s.X(x), s.h], fill=20, width=3)
        for i in range(bolts):
            y = (i + .5) / bolts * s.h
            for d in (-13, 13): s.L.ellipse([s.X(x) + d - 3, y - 3, s.X(x) + d + 3, y + 3], fill=110)
    def along(s, a, b, at): s.L.line([s.X(a), s.Y(at), s.X(b), s.Y(at)], fill=60, width=2)
    def hatch(s, x, at, w=.5, h=.3, screws=True):
        a, b, y, k = s.X(x), s.X(x + w), s.Y(at), h * s.S / 2; s.L.rounded_rectangle([a, y - k, b, y + k], 9, outline=25, width=3)
        if screws:
            for px in (a + 9, (a + b) / 2, b - 9):
                for py in (y - k + 9, y + k - 9): s.L.ellipse([px - 3, py - 3, px + 3, py + 3], fill=90)
    def text(s, words, x, at, size=.2, col='#a5301f', font='LiberationSans-Bold.ttf'):
        f = ImageFont.truetype(find_font(font), int(size * s.S)); l, t, r, b = f.getbbox(words); im = Image.new('RGBA', (r - l + 8, b - t + 8), (0, 0, 0, 0)); ImageDraw.Draw(im).text((4 - l, 4 - t), words, fill=col, font=f)
        a = np.array(im); k = np.random.default_rng(len(words)).random((a.shape[0] // 3 + 1, a.shape[1] // 3 + 1)); k = np.kron(k, np.ones((3, 3)))[:a.shape[0], :a.shape[1]]; a[..., 3] = a[..., 3] * np.where(k < .07, .25, .93); im = Image.fromarray(a.astype('uint8'))
        if at == 'right' or not isinstance(at, str) and at > .5: im = im.rotate(180)
        s.marks.alpha_composite(im, (int(max(0, s.X(x) - im.width / 2)), int(max(0, s.Y(at) - im.height / 2))))
    def triangle(s, x, at, k=.13):
        d = ImageDraw.Draw(s.marks); X, Y, q = s.X(x), s.Y(at), k * s.S; f = -1 if at == 'right' or not isinstance(at, str) and at > .5 else 1; d.polygon([(X, Y - q * f), (X + q, Y + q * .8 * f), (X - q, Y + q * .8 * f)], outline='#a5301f', width=5)
    def images(s):
        out = []
        for im, tag, cs in ((s.lines.filter(ImageFilter.GaussianBlur(.8)), 'lines', 'Non-Color'), (s.marks, 'marks', 'sRGB')):
            f = f'{TMP}/{s.name}-{tag}.png'; im.save(f); b = bpy.data.images.load(f); b.colorspace_settings.name = cs; out.append(b)
        return s.x0, s.x1, *out

def find_font(n):
    for d, _, fs in os.walk('/usr/share/fonts'):
        if n in fs: return os.path.join(d, n)
    raise SystemExit('missing font ' + n)


# ---------------------------------------------------------------- shapes
MATS = {}
def flatten(bm):
    """Lay each side of a boxy shape flat, in metres. Every flat piece is a 'chart'; pack() fits them on the picture."""
    uv, chart = bm.loops.layers.uv.new('UVMap'), bm.faces.layers.int.new('chart')
    for f in bm.faces:
        n = f.normal; k = max(range(3), key=lambda i: abs(n[i])); f[chart] = k * 2 + (n[k] > 0); a, b = [(1, 2), (0, 2), (0, 1)][k]
        for l in f.loops: l[uv].uv = l.vert.co[a], l.vert.co[b]

def finish(name, bm, mats, parent=None, at=(0, 0, 0), smooth=35):
    bm.normal_update()
    if not bm.loops.layers.uv: flatten(bm)
    me = bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for m in mats: me.materials.append(MATS[m])
    o.location = at; o.parent = parent; bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(smooth)); o.select_set(False); return o

def lathe(name, rings, parent=None, at=(0, 0, 0), n=32, squash=1, smooth=35):
    """A turned shape. rings: (x, radius, material from here to the next ring)."""
    bm = bmesh.new(); mats = list(dict.fromkeys(r[2] for r in rings)); loops = []
    for x, r, _ in rings:
        loops.append([bm.verts.new((x, 0, 0))] if r < 1e-4 else [bm.verts.new((x, r * math.cos(i / n * TAU), r * squash * math.sin(i / n * TAU))) for i in range(n)])
    uv, chart = bm.loops.layers.uv.new('UVMap'), bm.faces.layers.int.new('chart'); id, group, along = 0, [], 0
    for a, b, ring, nxt in zip(loops, loops[1:], rings, rings[1:]):
        # Unroll it, starting a new chart where the width changes a lot. Flat ends are drawn face on.
        dx, r0, r1 = abs(nxt[0] - ring[0]), ring[1], nxt[1]; end = abs(r1 - r0) > 1.5 * dx; radii = group + [r0, r1]
        if end or not group or min(radii) < .8 * max(radii): id, group, along = id + 1, [] if end else [r0, r1], 0; wide = max(r0, r1)
        else: group = radii
        step = math.hypot(dx, r1 - r0)
        for i in range(n):
            j = (i + 1) % n; q = [a[i % len(a)], b[i % len(b)], b[j % len(b)], a[j % len(a)]]; f = bm.faces.new(list(dict.fromkeys(q))); f.material_index = mats.index(ring[2]); f[chart] = id
            for l in f.loops:
                if end: l[uv].uv = l.vert.co.y, l.vert.co.z
                else:
                    far = l.vert in (b[i % len(b)], b[j % len(b)]); own = b if far else a; k = i + .5 if len(own) == 1 else i + (l.vert is own[j])
                    l[uv].uv = along + step * far, k / n * TAU * wide
        along += step
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return finish(name, bm, mats, parent, at, smooth)

def block(name, size, mat, parent=None, at=(0, 0, 0), bevel=.04, taper=None, tilt=0):
    """A box with softened edges. taper narrows its ends (front, back), for fairings."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        k = 1
        if taper and v.co.z > 0: k = taper[0] if v.co.x > 0 else taper[1]; v.co.x *= k
        v.co = Vector((v.co.x * size[0], v.co.y * size[1] * (.8 if taper and v.co.z > 0 else 1), v.co.z * size[2]))
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(size) * .45), segments=2, affect='EDGES'); o = finish(name, bm, [mat], parent, at); o.rotation_euler.x = tilt; return o

def fin(name, outline, mat, parent, at, thick=.07, tip=None):
    """A bevelled plate standing up from its root. outline: (x, height) points, root first."""
    bm = bmesh.new(); mats = [mat] + ([tip] if tip else []); c = Vector((sum(p[0] for p in outline) / len(outline), 0, sum(p[1] for p in outline) / len(outline)))
    rim = [bm.verts.new((x, 0, z)) for x, z in outline]; top = max(z for _, z in outline); sides = []
    for s in (-1, 1):
        inner = [bm.verts.new((c.x + (x - c.x) * .84, s * thick / 2 * (1 - .55 * z / top), max(-.04, c.z + (z - c.z) * (.9 if z > .01 else 1.05)))) for x, z in outline]; sides.append(inner); bm.faces.new(inner)
        for i in range(len(rim)): j = (i + 1) % len(rim); bm.faces.new([rim[i], rim[j], inner[j], inner[i]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if tip:
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, top * .74), plane_no=(0, 0, 1))
        for f in bm.faces:
            if f.calc_center_median().z > top * .74: f.material_index = 1
    return finish(name, bm, mats, parent, at, 20)

def node(name, parent=None, at=(0, 0, 0), **notes):
    o = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(o); o.parent = parent; o.location = at
    for k, v in notes.items(): o[k] = v
    return o

def cross(name, parent, outline, mats, x, r, n=4, turn=math.pi / 4, fold=('x', 1.85), thick=.07, tip=True, angles=None):
    """The same fin set round the body, on hinges. mats alternate. They share one mesh, so they cost one lot of paint."""
    meshes = {}
    for i, a in enumerate(angles or [turn + i * TAU / n for i in range(n)]):
        arm = node(f'{name}.arm{i}', parent); arm.rotation_euler.x = a; m = mats[i % len(mats)]
        if m in meshes: o = bpy.data.objects.new(f'{name}{i}', meshes[m]); bpy.context.collection.objects.link(o); o.parent = arm; o.location = (x, 0, r); o['copy'] = 1
        else: o = fin(f'{name}{i}', outline, m, arm, (x, 0, r), thick, 'red' if tip and m != 'red' else None); meshes[m] = o.data
        if fold: o['fold_' + fold[0]] = fold[1]

def dome(name, r, x, mat, parent, n=24, long=1, start=0):
    return lathe(name, [(x + r * long * math.sin(t), r * math.cos(t), mat) for t in [start + (math.pi / 2 - start) * i / 7 for i in range(8)]], parent, n=n)

def bottle(name, r, x0, x1, parent, y, z):
    o = lathe(name, [(x1 + r * 1.5, 0, 'yellow'), (x1 + r * .7, r * .62, 'yellow'), (x1, r, 'yellow'), (x1 - .25, r, 'dark'), (x1 - .4, r, 'yellow'), (x0 + .2, r, 'steel'), (x0, r * .8, 'burnt'), (x0 - .25, r * .5, 'burnt'), (x0 - .3, r * .9, 'burnt'), (x0 - .1, r * .4, 'rubber'), (x0 - .05, 0, 'rubber')], parent, (0, y, z), 16); return o


# ---------------------------------------------------------------- pieces every missile has, sized to fit
def eyes(root, x, r, scale=1):
    """Four noses you can tell apart: a dark crude camera, a big amber one, a faceted heat eye, and a teal one with side windows."""
    e = node('eye.old', root); lathe('old.ring', [(x, r, 'steel'), (x + .1 * scale, r * 1.02, 'steel'), (x + .16 * scale, r * .92, 'dark'), (x + .16 * scale, r * .74, 'dark')], e, n=28); dome('old.glass', r * .74, x + .1 * scale, 'old', e, long=.75)
    for a in (0, math.pi / 2): b = block(f'old.bar{a:.0f}', (.05 * scale, r * 1.7, .045), 'steel', e, (x + .1 * scale + r * .56, 0, 0), .01); b.rotation_euler.x = a
    e = node('eye.sharp', root); lathe('sharp.ring', [(x, r, 'dark'), (x + .08 * scale, r, 'steel'), (x + .14 * scale, r * .93, 'dark'), (x + .14 * scale, r * .88, 'dark')], e, n=28); dome('sharp.glass', r * .88, x + .1 * scale, 'amber', e, long=1.05)
    e = node('eye.heat', root); lathe('heat.cone', [(x, r, 'dark'), (x + .3 * scale, r * .66, 'steel'), (x + .36 * scale, r * .62, 'steel'), (x + .36 * scale, r * .56, 'steel')], e, n=28); lathe('heat.glass', [(x + .33 * scale, r * .56, 'ember'), (x + .33 * scale + r * .42, r * .42, 'ember'), (x + .33 * scale + r * .66, r * .16, 'ember'), (x + .33 * scale + r * .7, 0, 'ember')], e, n=8, smooth=5)
    e = node('eye.match', root); lathe('match.ring', [(x, r, 'paint'), (x + .2 * scale, r * .97, 'dark'), (x + .28 * scale, r * .86, 'dark'), (x + .28 * scale, r * .7, 'dark')], e, n=28); dome('match.glass', r * .7, x + .22 * scale, 'teal', e, long=.8)
    for s in (-1, 1): block(f'match.side{s}', (.34 * scale, .1, .22 * scale), 'dark', e, (x - .22 * scale, s * (r + .06), 0), .03); block(f'match.pane{s}', (.24 * scale, .05, .13 * scale), 'teal', e, (x - .22 * scale, s * (r + .11), 0), .015)

def head(root, id, x0, x1, r0, r1, bulge, skin, n=36, extra=None):
    """The warhead section: from the body (x0, r0) to the eye (x1, r1). Heavier ones are fatter and darker."""
    h, L = node('head.' + id, root), x1 - x0; at = lambda t: x0 + L * t; r = lambda t: r0 + (r1 - r0) * t ** 2.2
    if id == 'light': s = [(0, 0, skin), (.12, 0, 'red'), (.24, 0, skin)] + [(t, 0, skin) for t in (.4, .6, .8, 1)]
    elif id == 'heavy': s = [(0, 0, 'olive'), (.08, 0, 'olive'), (.16, bulge, 'yellow'), (.3, bulge, 'olive'), (.62, bulge, 'olive'), (.72, bulge * .5, 'dark'), (.86, 0, 'olive'), (1, 0, 'olive')]
    elif id == 'burst': s = [(0, 0, skin), (.08, 0, 'orange'), (.2, 0, skin)] + [q for i in range(6) for q in ((.24 + i * .1, .015, 'grey'), (.31 + i * .1, .015, 'dark'), (.315 + i * .1, -.03, 'dark'), (.335 + i * .1, -.03, 'dark'))] + [(.86, 0, skin), (1, 0, skin)]
    else: s = [(0, 0, 'dark'), (.06, bulge * .8, 'dark'), (.12, bulge * .8, 'yellow'), (.17, bulge * .8, 'dark'), (.22, bulge * .8, 'yellow'), (.27, bulge * .8, 'dark'), (.7, bulge * .8, 'steel'), (.76, bulge * .2, 'steel'), (1, 0, 'steel')]
    lathe('head.' + id + '.skin', [(at(t), r(t) + b, m) for t, b, m in s] + (extra or []), h, n=n); return h

def gadgets(root, R, belly, back, skin):
    g = node('gadget.hug', root); block('hug.pod', (1.5, R * .8, .3), 'grey', g, (belly, 0, -R - .06), .06, (.8, .6)).rotation_euler.x = math.pi; block('hug.pane', (.55, R * .5, .05), 'rubber', g, (belly + .1, 0, -R - .21), .02)
    g = node('gadget.decoy', root)
    for s in (-1, 1):
        b = block(f'decoy.box{s}', (1.15, .3, .5), 'olive', g, (back + .3, s * (R + .08), .12), .04)
        for i in range(3):
            for j in range(2): lathe(f'decoy.t{s}{i}{j}', [(0, .075, 'steel'), (.09, .075, 'steel'), (.09, .055, 'rubber'), (.03, 0, 'rubber')], g, (back + .02 + i * .28, s * (R + .2), .02 + j * .2), 10).rotation_euler.z = s * math.pi / 2
    g = node('gadget.kick', root, rear=1); return g

def aerial(root, R, x):
    g = node('gadget.link', root); fin('link.blade', [(-.3, 0), (.3, 0), (.02, .55), (-.24, .55)], 'dark', g, (x, 0, R - .02), .06)
    lathe('link.whip', [(0, .03, 'steel'), (.12, .022, 'rubber'), (.95, .01, 'rubber'), (.96, 0, 'rubber')], g, (x - .75, 0, R), 6).rotation_euler.y = -math.pi / 2 - .35

def brains(root, R, x, ids):
    node('brain.hand', root)
    if 'auto' in ids: b = node('brain.auto', root); block('auto.hump', (1.1, .3, .22), 'grey', b, (x, 0, R + .04), .05, (.6, .8))
    if 'route' in ids:
        b = node('brain.route', root); block('route.spine', (2.6, .32, .24), 'grey', b, (x - .3, 0, R + .05), .05, (.75, .9))
        for i in range(3): block(f'route.patch{i}', (.4, .2, .04), 'dark', b, (x + .4 - i * .6, 0, R + .18), .015)
    if 'pack' in ids:
        b = node('brain.pack', root); block('pack.spine', (2.6, .36, .3), 'dark', b, (x - .3, 0, R + .07), .06, (.75, .9))
        for i in range(2): dome(f'pack.lamp{i}', .1, 0, 'lamp', b, 12).matrix_local = __import__('mathutils').Matrix.Translation((x + .25 - i * 1.1, 0, R + .2)) @ __import__('mathutils').Matrix.Rotation(-math.pi / 2, 4, 'Y')


# ---------------------------------------------------------------- the three missiles
def kolun():
    """Small, blunt and hand made. A fat little body, canards up front, welded pipes and mismatched red fins."""
    R, root = .6, node('kolun'); s = Sheet('kolun', -6, 4, R)
    for x, b in ((-1.6, 14), (-.5, 0), (.9, 10), (2.1, 14)): s.ring(x, b)
    for x in (-2.7, -3.6, -4.6): s.ring(x)
    s.along(-1.6, 2.1, .37); s.along(-1.6, .9, .63); s.hatch(-.2, .4, .7, .34); s.hatch(1.15, .6, .5, .3); s.hatch(-1.3, .68, .5, .25); s.hatch(-1.2, .3, .4, .22)
    for side in ('left', 'right'): s.text('КОЛУН', .3, side, .36); s.text('07', -1.05, side, .42, '#24282a'); s.triangle(1.5, side); s.text('НЕ БРАТЬСЯ', -2.15, side, .13, '#24282a')
    s.text('ВЕРХ', -.1, 'top', .16, '#24282a'); paints(s, -4.2)
    b = node('base', root)
    lathe('mid', [(-1.6, .6, 'paint'), (-1.5, .6, 'paint'), (-.5, .6, 'paint'), (.9, .6, 'paint'), (2.02, .6, 'dark'), (2.1, .6, 'dark')], b, n=36)
    for y in (-1, 1): block(f'pipe{y}', (3.4, .1, .13), 'grey', b, (.2, y * .52, -.36), .035); [block(f'strap{y}{i}', (.09, .17, .2), 'steel', b, (-1.2 + i * 1.35, y * .52, -.36), .02) for i in range(3)]
    for i, x in enumerate((-.9, 1.3)): block(f'lug{i}', (.3, .16, .16), 'steel', b, (x, 0, .64), .03)
    m = node('motor.std', root, aft=0, tail=-4.45); lathe('std.can', [(-1.6, .6, 'dark'), (-1.68, .6, 'paint'), (-3.4, .6, 'red'), (-3.6, .6, 'burnt'), (-3.95, .5, 'burnt'), (-4.05, .4, 'burnt'), (-4.4, .5, 'burnt'), (-4.45, .5, 'burnt'), (-4.4, .43, 'rubber'), (-4.05, .28, 'rubber'), (-4.0, 0, 'rubber')], m, n=36)
    m = node('motor.long', root, aft=-1.7, tail=-6.15); lathe('long.can', [(-1.6, .6, 'dark'), (-1.68, .6, 'paint'), (-1.9, .6, 'steel'), (-2.05, .7, 'steel'), (-2.2, .7, 'grey'), (-3.5, .7, 'red'), (-3.7, .7, 'grey'), (-5.1, .7, 'steel'), (-5.25, .66, 'burnt'), (-5.65, .52, 'burnt'), (-5.75, .42, 'burnt'), (-6.1, .56, 'burnt'), (-6.15, .56, 'burnt'), (-6.1, .48, 'rubber'), (-5.75, .3, 'rubber'), (-5.7, 0, 'rubber')], m, n=36)
    for y in (-1, 1): block(f'long.pipe{y}', (2.9, .09, .11), 'steel', m, (-3.65, y * .6, .4), .03)
    for id in ('light', 'heavy', 'burst'): head(root, id, 2.1, 3.55, .6, .42, .13, 'paint')
    eyes(root, 3.55, .42)
    for id, k in (('small', 1), ('big', 1.42), ('vane', 1.12)):
        f = node('fins.' + id, root); cross(f'{id}.canard', f, [(-.4 * k, 0), (.34 * k, 0), (.06 * k, .62 * k), (-.32 * k, .62 * k)], ['paint'], 1.55, .58)
        a = node(f'fins.{id}.rear', f, rear=1); cross(f'{id}.tail', a, [(-.75 * k, 0), (.8 * k, 0), (-.1 * k, 1.12 * k), (-.7 * k, 1.12 * k)], ['paint', 'red'], -3.0, .59, thick=.09)
        if id == 'vane': cross('vane.jet', a, [(-.2, -.24), (.2, -.24), (.2, .02), (-.2, .02)], ['steel'], -4.55, .5, fold=None, turn=0, tip=False, thick=.05); lathe('vane.collar', [(-4.3, .56, 'steel'), (-4.5, .58, 'steel'), (-4.5, .5, 'steel')], a, n=28)
    g = gadgets(root, R, .2, -1.2, 'paint')
    for y in (-1, 1): bottle(f'kick{y}', .23, -3.9, -1.9, g, y * .68, -.4); block(f'kick.clamp{y}', (.14, .3, .16), 'steel', g, (-2.5, y * .55, -.36), .02)
    aerial(root, R, .5); brains(root, R, .75, ['auto']); return root

def verstak():
    """Long and slim, factory made. Swing-out wings, a scoop under the belly, small square tail."""
    R, root = .54, node('verstak'); s = Sheet('verstak', -8, 6, R)
    for x, b in ((-2.6, 14), (-1.2, 0), (.1, 12), (1.6, 0), (3.2, 14)): s.ring(x, b)
    for x in (-3.8, -4.4, -5.6, -6.4): s.ring(x)
    s.along(-2.6, 3.2, .4); s.along(-2.6, 3.2, .6); s.hatch(1.8, .62, .8, .3); s.hatch(-.9, .38, .6, .28); s.hatch(2.3, .32, .5, .25); s.hatch(-2.2, .66, .6, .26)
    for side in ('left', 'right'): s.text('ВЕРСТАК', 1.75, side, .34); s.text('214', -1.95, side, .3, '#24282a'); s.triangle(2.7, side); s.text('НЕ НАСТУПАТЬ', -3.2, side, .12, '#24282a')
    paints(s, -5.2); b = node('base', root)
    lathe('mid', [(-2.6, R, 'paint'), (-1.2, R, 'paint'), (.1, R, 'paint'), (1.6, R, 'paint'), (3.12, R, 'dark'), (3.2, R, 'dark')], b, n=36)
    block('scoop', (1.5, .46, .34), 'paint', b, (-1.5, 0, -R - .1), .07, (.95, .35)).rotation_euler.x = math.pi; block('scoop.mouth', (.05, .36, .2), 'rubber', b, (-.77, 0, -R - .1), .03)
    for y in (-1, 1): block(f'slot{y}', (2.2, .06, .1), 'rubber', b, (-.35, y * (R - .01), 0), .015)
    cross('wing', b, [(-.42, 0), (.36, 0), (.14, 2.5), (-.3, 2.5)], ['paint'], .65, R - .1, fold=('z', 1.5), angles=[math.pi / 2, -math.pi / 2], thick=.08)
    m = node('motor.std', root, aft=0, tail=-5.45); lathe('std.can', [(-2.6, R, 'dark'), (-2.68, R, 'paint'), (-4.4, R, 'red'), (-4.55, R, 'grey'), (-4.9, .46, 'burnt'), (-5.05, .36, 'burnt'), (-5.4, .43, 'burnt'), (-5.45, .43, 'burnt'), (-5.4, .36, 'rubber'), (-5.0, 0, 'rubber')], m, n=36)
    m = node('motor.long', root, aft=-1.9, tail=-7.35); lathe('long.can', [(-2.6, R, 'dark'), (-2.68, R, 'paint'), (-3.0, R, 'steel'), (-3.15, .6, 'steel'), (-3.3, .6, 'olive'), (-4.6, .6, 'yellow'), (-4.75, .6, 'olive'), (-6.2, .6, 'steel'), (-6.4, .6, 'burnt'), (-6.8, .46, 'burnt'), (-6.9, .38, 'burnt'), (-7.3, .48, 'burnt'), (-7.35, .48, 'burnt'), (-7.3, .4, 'rubber'), (-6.85, 0, 'rubber')], m, n=36)
    for id in ('light', 'heavy', 'burst', 'deep'): head(root, id, 3.2, 4.9, R, .37, .12, 'paint')
    eyes(root, 4.9, .37)
    for id, k in (('small', 1), ('big', 1.4), ('vane', 1.12)):
        a = node('fins.' + id, root, rear=1); cross(f'{id}.tail', a, [(-.42 * k, 0), (.4 * k, 0), (.12 * k, .98 * k), (-.42 * k, .98 * k)], ['paint', 'red'], -4.05, R - .01, thick=.08)
        if id == 'vane': cross('vane.jet', a, [(-.18, -.22), (.18, -.22), (.18, .02), (-.18, .02)], ['steel'], -5.55, .43, fold=None, turn=0, tip=False, thick=.05); lathe('vane.collar', [(-5.3, .49, 'steel'), (-5.5, .5, 'steel'), (-5.5, .43, 'steel')], a, n=28)
    g = gadgets(root, R, 1.4, -2.3, 'paint')
    for y in (-1, 1): bottle(f'kick{y}', .23, -5.0, -2.9, g, y * .68, -.28); block(f'kick.clamp{y}', (.14, .3, .16), 'steel', g, (-3.4, y * .54, -.26), .02)
    aerial(root, R, -.6); brains(root, R, 1.9, ['auto', 'route', 'pack']); return root

def zhernov():
    """As big as a small aircraft. An open nose with a cone standing in it, swept wings, a tall tail. It looks like a threat."""
    R, root = 1.12, node('zhernov'); s = Sheet('zhernov', -9, 6.5, R)
    for x, b in ((-3.2, 24), (-1.6, 0), (.2, 20), (2.0, 0), (3.6, 24), (4.6, 0)): s.ring(x, b)
    for x in (-4.4, -5.3, -6.6): s.ring(x)
    for at in (.36, .44, .56, .64): s.along(-3.2, 3.6, at)
    for h in ((.5, .4, .9, .5), (2.3, .6, .8, .45), (-1.2, .6, .9, .5), (-2.8, .4, .7, .4), (2.5, .42, .6, .4), (-.9, .43, .5, .35), (-2.7, .58, .6, .35)): s.hatch(*h)
    for side in (.335, .665): s.text('ЖЕРНОВ', 1.7, side, .5); s.text('02', -2.3, side, .75, '#24282a'); s.triangle(3.15, side, .17); s.text('ОПАСНО  СТРУЯ', -4.15, side, .18, '#a5301f')   # above the wings
    paints(s, -6.4, 'grey'); b = node('base', root)
    lathe('mid', [(-3.2, R, 'skin'), (-1.6, R, 'skin'), (.2, R, 'skin'), (2.0, R, 'skin'), (3.5, R, 'dark'), (3.6, R, 'dark')], b, n=48)
    block('spine', (5.6, .5, .34), 'skin', b, (.1, 0, R + .04), .09, (.72, .9))
    cross('wing', b, [(-1.9, 0), (2.5, 0), (-.9, 2.3), (-1.8, 2.3)], ['skin'], -.6, R - .08, fold=('x', 1.5), angles=[math.pi / 2, -math.pi / 2], thick=.17)
    for id, tail, prof in (('std', -6.6, [(-3.2, R, 'dark'), (-3.3, R, 'skin'), (-5.1, 1.05, 'red'), (-5.35, 1.02, 'skin'), (-5.8, .92, 'burnt'), (-6.05, .78, 'burnt'), (-6.55, .9, 'burnt'), (-6.6, .9, 'burnt'), (-6.55, .78, 'rubber'), (-6.0, 0, 'rubber')]),
                           ('long', -8.3, [(-3.2, R, 'dark'), (-3.3, R, 'skin'), (-3.8, R, 'steel'), (-4.0, 1.2, 'steel'), (-4.2, 1.2, 'olive'), (-5.6, 1.2, 'yellow'), (-5.8, 1.2, 'olive'), (-7.1, 1.2, 'steel'), (-7.35, 1.12, 'burnt'), (-7.6, .86, 'burnt'), (-8.25, 1.02, 'burnt'), (-8.3, 1.02, 'burnt'), (-8.25, .9, 'rubber'), (-7.5, 0, 'rubber')]),
                           ('ram', -7.0, [(-3.2, R, 'dark'), (-3.3, R, 'skin'), (-4.0, R, 'steel'), (-4.2, 1.16, 'burnt'), (-5.5, 1.1, 'steel'), (-5.65, 1.1, 'burnt'), (-6.0, .86, 'burnt'), (-6.95, 1.14, 'burnt'), (-7.0, 1.14, 'burnt'), (-6.95, 1.03, 'rubber'), (-6.0, .7, 'rubber'), (-5.9, 0, 'rubber')])):
        m = node('motor.' + id, root, aft={'std': 0, 'long': -1.7, 'ram': -.3}[id], tail=tail); lathe(id + '.can', prof, m, n=48)
        if id == 'ram':
            for y in (-1, 1): block(f'ram.duct{y}', (3.4, .5, .8), 'steel', m, (-3.1, y * (R + .12), -.2), .1, (.7, .9)); block(f'ram.mouth{y}', (.06, .36, .56), 'rubber', m, (-1.42, y * (R + .1), -.24), .05)
    lip = [(5.72, 1.0, 'dark'), (5.74, .95, 'dark'), (5.6, .9, 'rubber'), (4.5, .84, 'rubber'), (4.45, 0, 'rubber')]
    for id in ('light', 'heavy', 'burst', 'deep'): head(root, id, 3.6, 5.62, R, 1.02, .12, 'skin', 48, lip)
    for i in range(4): f = fin(f'strut{i}', [(-.5, 0), (.5, 0), (.4, .4), (-.5, .4)], 'dark', b, (4.95, 0, 0), .08); f.rotation_euler.x = i * TAU / 4; f.location = (4.95, -.5 * math.sin(i * TAU / 4), .5 * math.cos(i * TAU / 4))
    lathe('cone', [(4.46, .6, 'dark'), (5.0, .62, 'steel'), (5.5, .56, 'steel'), (6.5, .3, 'dark'), (6.56, .28, 'dark')], b, n=36); eyes(root, 6.55, .28, .8)
    for id, k in (('small', 1), ('big', 1.35), ('vane', 1.1)):
        a = node('fins.' + id, root, rear=1); cross(f'{id}.tail', a, [(-.95 * k, 0), (1.05 * k, 0), (-.25 * k, 1.65 * k), (-.95 * k, 1.65 * k)], ['skin', 'red'], -4.7, 1.02, thick=.14)
        if id == 'vane': cross('vane.jet', a, [(-.3, -.42), (.3, -.42), (.3, .02), (-.3, .02)], ['steel'], -6.75, .9, fold=None, turn=0, tip=False, thick=.08); lathe('vane.collar', [(-6.35, .97, 'steel'), (-6.7, 1.0, 'steel'), (-6.7, .9, 'steel')], a, n=36)
    g = gadgets(root, R, 1.2, -2.6, 'skin')
    for y in (-1, 1): bottle(f'kick{y}', .36, -6.1, -3.4, g, y * 1.3, -.55); block(f'kick.clamp{y}', (.2, .5, .26), 'steel', g, (-4.0, y * 1.08, -.5), .03)
    aerial(root, R + .18, -1.6); brains(root, R + .16, 1.9, ['route', 'pack']); return root

def paints(sheet, soot, skin='paint'):
    sh = sheet.images(); MATS.clear()
    MATS['paint'] = material('paint', C['paint'], sheet=sh, soot=soot); MATS['skin'] = material('skin', C[skin], sheet=sh, soot=soot, wear=.75)
    for k in ('grey', 'red', 'olive', 'yellow', 'orange'): MATS[k] = material(k, C[k], sheet=None, soot=soot)
    for k, r in (('dark', .7), ('rubber', .9)): MATS[k] = material(k, C[k], r, .35, .7)
    MATS['steel'] = material('steel', C['steel'], .42, .5, 1.1, soot=soot); MATS['burnt'] = material('burnt', C['burnt'], .5, .5, 1.5, soot=soot)
    for k in ('old', 'amber', 'ember', 'teal', 'lamp'): MATS[k] = material(k, C[k], .08, glass=True)


# ---------------------------------------------------------------- unwrap, bake, export
def pack(objs, size, gap=5):
    """Fit every chart onto one square picture, in rows, all at the same scale. Returns pixels a metre."""
    charts = []
    for o in objs:
        me = o.data; at = np.empty(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', at); at = at.reshape(-1, 2); ids = me.attributes['chart'].data; mine = {}
        for p in me.polygons: mine.setdefault(ids[p.index].value, []).extend(p.loop_indices)
        for loops in mine.values():
            q = at[loops]; q = q - q.min(0)
            if q[:, 1].max() > q[:, 0].max(): q = q[:, ::-1] * [1, -1] + [0, q[:, 0].max()]
            charts.append((q, loops, me, q.max(0)))
    charts.sort(key=lambda c: -c[3][1])
    def rows(k):
        x = y = tall = 0; out = []
        for *_, (w, h) in charts:
            w, h = w * k + gap * 2, h * k + gap * 2
            if x + w > size: x, y, tall = 0, y + tall, 0
            if not x: tall = h
            if w > size or y + h > size: return None
            out.append((x + gap, y + gap)); x += w
        return out
    lo, hi = 1, 2000
    for _ in range(24): mid = (lo + hi) / 2; lo, hi = (mid, hi) if rows(mid) else (lo, mid)
    for (q, loops, me, _), at in zip(charts, rows(lo)):
        for i, u in zip(loops, (q * lo + at) / size): me.uv_layers[0].data[i].uv = u
    return lo

def bake(name, size):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 6
    all_ = [o for o in sc.objects if o.type == 'MESH']; first = [o for o in all_ if 'copy' not in o]
    print(f'{name}: {pack(first, size):.0f} pixels a metre')
    for o in sc.objects: o.select_set(False)
    for o in first: o.select_set(True)
    bpy.context.view_layer.objects.active = first[0]
    for o in all_:
        if 'copy' in o: o.hide_render = True
    maps = {}
    for kind, px, cs in (('DIFFUSE', size, 'sRGB'), ('ROUGHNESS', size // 2, 'Non-Color'), ('NORMAL', size // 2, 'Non-Color')):
        im = bpy.data.images.new(f'{name}-{kind.lower()}', px, px); im.colorspace_settings.name = cs; maps[kind] = im
        for m in {m for o in first for m in o.data.materials}:
            n = m.node_tree.nodes.get('BAKE') or m.node_tree.nodes.new('ShaderNodeTexImage'); n.name = 'BAKE'; n.image = im; m.node_tree.nodes.active = n
        bpy.ops.object.bake(type=kind, pass_filter={'COLOR'} if kind == 'DIFFUSE' else set(), margin=4, use_clear=True)
        im.filepath_raw = f'{TMP}/{name}-{kind.lower()}.png'; im.file_format = 'PNG'; im.save()
    done = bpy.data.materials.new(name); done.use_nodes = True; N = Nodes(done.node_tree); b = done.node_tree.nodes['Principled BSDF']; b.inputs['Metallic'].default_value = 0
    t = N.new('ShaderNodeTexImage', image=maps['DIFFUSE']); N.link(t.outputs[0], b.inputs['Base Color'])
    t = N.new('ShaderNodeTexImage', image=maps['ROUGHNESS']); N.link(t.outputs[0], b.inputs['Roughness'])
    t = N.new('ShaderNodeTexImage', image=maps['NORMAL']); k = N.new('ShaderNodeNormalMap'); N.link(t.outputs[0], k.inputs[1]); N.link(k.outputs[0], b.inputs['Normal'])
    for me in {o.data for o in all_}:
        me.materials.clear(); me.materials.append(done)
        for p in me.polygons: p.material_index = 0
    for o in all_: o.hide_render = False

def gather(root):
    """One mesh per part instead of dozens, so a missile is a handful of draws. Fins stay loose because they fold."""
    for part in [o for o in root.children]:
        loose = [o for o in part.children_recursive if o.type == 'MESH' and not any(k.startswith('fold') for k in o.keys())]
        if len(loose) < 2: continue
        for o in bpy.context.scene.objects: o.select_set(False)
        rear = [o for o in loose if any(p.get('rear') and p is not part for p in parents(o, part))]
        for group in (rear, [o for o in loose if o not in rear]):
            if len(group) < 2: continue
            for o in bpy.context.scene.objects: o.select_set(False)
            for o in group:
                if o.data.users > 1: o.data = o.data.copy()
                o.select_set(True)
            bpy.context.view_layer.objects.active = group[0]; bpy.ops.object.join()

def parents(o, stop):
    while o.parent and o is not stop: o = o.parent; yield o

def make(name, size):
    bpy.ops.wm.read_factory_settings(use_empty=True); root = globals()[name](); bpy.context.view_layer.update(); bake(name, size); gather(root)
    f = os.path.join(OUT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', export_image_format='JPEG', export_image_quality=86, export_extras=True, export_yup=True, export_animations=False, export_tangents=False)
    tris = sum(len(p.vertices) - 2 for o in bpy.context.scene.objects if o.type == 'MESH' for p in o.data.polygons)
    print(f'{name}: {os.path.getsize(f) / 1024:.0f} KB, {tris} triangles for every part together')

if __name__ == '__main__':
    args = sys.argv[1:]; size = int(next((a for a in args if a.isdigit()), 2048))
    for n in [a for a in args if not a.isdigit()] or ['kolun', 'verstak', 'zhernov']: make(n, size)
