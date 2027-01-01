"""What missiles.py and missiles_west.py build with: paint that looks used, sheets of panel lines and stencils, turned and
plated shapes, real-looking optics and nozzles, and the last step, which bakes it all into one set of pictures.

Outside shape and paint only. The nose points along +x, 1 unit is 1 metre, z is up (the exporter turns it to the game's y).
Radii, heights and spans are written at a handy size, and slim() draws every one of them in towards the centre line at the end, by
the number given to make(). Lengths stay. What is drawn on a Sheet (stencils, hatches, screws) is in finished metres.
Every part is a node named "slot.id" (head.heavy, fins.big ...), which src/world/missile-model.js shows or hides, plus
"base", "booster" (drops off behind) and "cover" (comes off the nose). Notes on a node, read by the game:
    rear   it sits on the motor, so a longer motor carries it further back
    aft    how far a motor pushes those back      tail   where a motor or a booster ends
    jets   its nozzles, as x, y, z, radius, x, y, z, radius ... in the game's axes      kind   rocket, jet or ram
    tip    how far forward an eye or a cover reaches
    tuck             how much of its length a folded fin loses, as if it broke in the middle (.45 if not said)
    fold_x, fold_z   how far a fin turns about that axis (radians) to lie flat, for the launch
    when   which move opens it: fins (if it says nothing), wings or intake
"""
import json, math, os, random, struct
import bpy, bmesh
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageFilter
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '../../assets/models')
TMP = f'/tmp/missile-bake/{os.getpid()}'   # so several can bake at once
os.makedirs(OUT, exist_ok=True); os.makedirs(TMP, exist_ok=True)
TAU = math.tau
MATS, SOCKETS, WEIGHT = {}, {}, {}   # paints by name; what each paint is made of; how much picture each chart gets
state = dict(dense=1, chart=0, slim=1)
def dense(k): state['dense'] = k     # the parts made from now on get this much more of the picture than others


# ---------------------------------------------------------------- paint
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
        elif isinstance(v, (int, float)): sock.default_value = (v, v, v, 1)
        elif isinstance(v, (list, tuple)): sock.default_value = v
        else: s.link(v, sock)
    def math(s, op, *a):
        n = s.new('ShaderNodeMath', operation=op)
        for i, v in enumerate(a): s.put(n.inputs[i], v)
        return n.outputs[0]
    def times(s, *a):
        v = a[0]
        for b in a[1:]: v = s.math('MULTIPLY', v, b)
        return v
    def mix(s, k, a, b, how='MIX'):
        n = s.new('ShaderNodeMix', data_type='RGBA', blend_type=how)
        s.put(n.inputs['Factor'], k); s.put(n.inputs[6], a); s.put(n.inputs[7], b); return n.outputs[2]
    def blend(s, k, a, b): return s.math('ADD', s.math('MULTIPLY', a, s.math('SUBTRACT', 1, k)), s.math('MULTIPLY', b, k))
    def step(s, v, a, b):
        n = s.new('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); s.put(n.inputs[0], v); s.put(n.inputs[1], a); s.put(n.inputs[2], b); return n.outputs[0]
    def noise(s, p, scale, stretch=(1, 1, 1), detail=4):
        m = s.new('ShaderNodeVectorMath', operation='MULTIPLY'); s.link(p, m.inputs[0]); m.inputs[1].default_value = stretch
        n = s.new('ShaderNodeTexNoise'); s.link(m.outputs[0], n.inputs['Vector']); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail
        return n.outputs[0]
    def xyz(s, p): n = s.new('ShaderNodeSeparateXYZ'); s.link(p, n.inputs[0]); return n.outputs
    def image(s, im, uv): n = s.new('ShaderNodeTexImage', image=im, extension='EXTEND'); s.link(uv, n.inputs[0]); return n.outputs

LOOK = dict(dust='#6f6a58', streak='#4b4438', corner='#1f1c18', primer='#7d4a38', bare='#a7aaa5')   # what paint picks up, and what is under it
def material(name, col, rough=.6, metal=0, wear=.6, dirt=1, sheet=None, soot=None, hot=None, grain=0):
    """Paint with grime in the corners and streaks along the airflow, worn to primer and then to bare metal where it rubs.
    sheet: a Sheet or a Plate to wear. soot: the x it is black behind. hot: (x of the rim, how far up the heat has coloured it)."""
    m = bpy.data.materials.new(name); m.use_nodes = True; N = Nodes(m.node_tree); b = m.node_tree.nodes['Principled BSDF']
    geo = N.new('ShaderNodeNewGeometry'); p = geo.outputs['Position']; X = N.xyz(p)[0]; colour = lin(col); height = None
    if sheet:
        at = sheet.place(N, p); im = sheet.images()
        tint = N.image(im['tint'], at)[0]; colour = N.mix(1, colour, tint, 'MULTIPLY')
        k = N.image(im['marks'], at); colour = N.mix(k[1], colour, k[0])
        k = N.image(im['dirt'], at); colour = N.mix(k[1], colour, k[0]); height = N.image(im['height'], at)[0]
    blot = N.noise(p, 1.6); streak = N.noise(p, 3, (.25, 3, 3), 5); fine = N.noise(p, 24); wisp = N.noise(p, 9, (.12, 2, 2), 3)
    ao = N.new('ShaderNodeAmbientOcclusion', samples=10, only_local=True); ao.inputs['Distance'].default_value = .3
    shut = N.math('SUBTRACT', 1, N.step(ao.outputs[1], .3, .95))
    colour = N.mix(N.times(N.step(blot, .35, .75), .16 * dirt), colour, lin(LOOK['dust']))
    colour = N.mix(N.times(N.step(streak, .5, .72), .34 * dirt), colour, lin(LOOK['streak']))
    colour = N.mix(N.times(N.step(wisp, .58, .74), .2 * dirt), colour, lin(LOOK['streak']))
    colour = N.mix(N.times(shut, .8), colour, lin(LOOK['corner']))
    bev = N.new('ShaderNodeBevel', samples=8); bev.inputs[0].default_value = .01
    dot = N.new('ShaderNodeVectorMath', operation='DOT_PRODUCT'); N.link(bev.outputs[0], dot.inputs[0]); N.link(geo.outputs['True Normal'], dot.inputs[1])
    edge = N.times(N.step(dot.outputs['Value'], .992, .92), N.step(N.noise(p, 7), .38, .58))
    chip = N.times(N.step(fine, .63, .68), N.step(blot, .5, .62), .7)
    worn = N.times(N.math('MAXIMUM', edge, chip), wear); deep = N.step(worn, .45, .6)
    shine = metal
    if metal < .5:
        colour = N.mix(N.step(worn, .12, .3), colour, lin(LOOK['primer'])); colour = N.mix(deep, colour, lin(LOOK['bare'])); shine = N.blend(deep, metal, .9)
    else: colour = N.mix(N.times(worn, .6), colour, lin('#c9cbc6'))
    r = N.math('ADD', N.blend(deep, rough, .38), N.math('ADD', N.times(N.math('SUBTRACT', blot, .5), .35), N.times(shut, .25)))
    if grain:   # rough cast or hand-brushed metal
        g = N.noise(p, 60, (1, .2, .2) if grain > 1 else (1, 1, 1), 2); colour = N.mix(.35, colour, N.mix(1, colour, g, 'OVERLAY'))
    if hot:     # the faint colours heat leaves: straw, brown, then dark grey scale at the lip
        x0, L = hot; t = N.math('ADD', N.math('DIVIDE', N.math('SUBTRACT', X, x0), L), N.times(N.math('SUBTRACT', N.noise(p, 4), .5), .5))
        for a, z, c, q in ((1.15, .8, '#8d8068', .5), (.85, .6, '#6f6460', .5), (.62, .36, '#565a60', .5), (.4, .02, '#35312e', .9)): colour = N.mix(N.times(N.step(t, a, z), q), colour, lin(c))
        r = N.math('ADD', r, N.times(N.step(t, .5, 0), .3)); shine = N.times(shine, N.math('SUBTRACT', 1, N.times(N.step(t, .45, 0), .6)))
    if soot is not None:
        k = N.times(N.step(N.math('ADD', X, N.times(streak, -.9)), soot + 1.1, soot - .5), .8); colour = N.mix(k, colour, lin('#17130f')); r = N.blend(k, r, .9); shine = N.times(shine, N.math('SUBTRACT', 1, k))
    SOCKETS[m.name] = dict(colour=colour, orm=(N.step(ao.outputs[1], .05, .9), r, shine))
    N.put(b.inputs['Base Color'], colour); N.put(b.inputs['Roughness'], r); N.put(b.inputs['Metallic'], shine)
    if height is not None:
        q = N.new('ShaderNodeBump'); q.inputs['Strength'].default_value = 1; q.inputs['Distance'].default_value = sheet.deep; N.link(height, q.inputs['Height']); N.link(bev.outputs[0], q.inputs['Normal']); N.link(q.outputs[0], b.inputs['Normal'])
    else: N.link(bev.outputs[0], b.inputs['Normal'])
    return m

def glass(name, col, clear=.45):
    """Something to see through. It keeps its own paint, so it costs one more thing to draw."""
    m = bpy.data.materials.new('glass-' + name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; m['glass'] = 1
    b.inputs['Base Color'].default_value = lin(col); b.inputs['Roughness'].default_value = .06; b.inputs['Alpha'].default_value = clear; m.surface_render_method = 'BLENDED'; m.use_backface_culling = True; return m

def lens(name, col):
    """A coated lens: dark glass with one deep colour in it."""
    m = bpy.data.materials.new(name); m.use_nodes = True; N = Nodes(m.node_tree); b = m.node_tree.nodes['Principled BSDF']
    f = N.new('ShaderNodeLayerWeight'); f.inputs[0].default_value = .5; c = lin(col); SOCKETS[m.name] = dict(colour=c, orm=(1, .05, .35)); N.put(b.inputs['Base Color'], c); b.inputs['Roughness'].default_value = .05; return m


# ---------------------------------------------------------------- panel lines, stencils and dirt, drawn flat
FONTS = {}
def font(name, px):
    if name not in FONTS:
        FONTS[name] = next((os.path.join(d, name) for d, _, fs in os.walk('/usr/share/fonts') if name in fs), None)
        if not FONTS[name]: raise SystemExit('missing font ' + name)
    return ImageFont.truetype(FONTS[name], px)

class Sheet:
    """Wrapped round a body, at S pixels a metre: x along it, y round it. The seam runs under the belly. Sides are given as
    'left', 'top', 'right', or a number from 0 to 1 going round from the seam."""
    S, deep, NEUTRAL = 360, .008, 150
    def __init__(s, name, x0, x1, R):
        s.x0, s.x1, s.R, s.name = x0, x1, R, name; s.w, s.h = int((x1 - x0) * s.S), int(TAU * R * state['slim'] * s.S); s.start()
    def start(s):
        size = (s.w, s.h); s.height = Image.new('L', size, s.NEUTRAL); s.tint = Image.new('L', size, 236); s.marks = Image.new('RGBA', size, (0, 0, 0, 0)); s.dirt = Image.new('RGBA', size, (40, 34, 28, 0))
        s.H, s.T, s.D = ImageDraw.Draw(s.height), ImageDraw.Draw(s.tint), ImageDraw.Draw(s.dirt); s.rnd = random.Random(s.name); s.done = None
    def place(s, N, p):
        x, y, z = N.xyz(p); u = N.math('DIVIDE', N.math('SUBTRACT', x, s.x0), s.x1 - s.x0); a = N.math('ARCTAN2', z, y)
        v = N.math('FRACT', N.math('DIVIDE', N.math('SUBTRACT', N.math('MULTIPLY', a, -1), math.pi / 2), TAU))
        o = N.new('ShaderNodeCombineXYZ'); N.link(u, o.inputs[0]); N.link(v, o.inputs[1]); return o.outputs[0]
    def X(s, x): return (x - s.x0) * s.S
    def Y(s, side): return s.h * (1 - {'left': .25, 'top': .5, 'right': .75}[side]) if isinstance(side, str) else s.h * (1 - side)
    def flip(s, at): return at == 'right' or not isinstance(at, str) and at > .5
    def down(s, y): return 1 if y > s.h / 2 else -1        # which way a drip runs
    def groove(s, pts, w=.008, dark=105):
        q = max(2, int(w * s.S)); s.H.line(pts, fill=30, width=q); s.D.line(pts, fill=(30, 27, 24, dark), width=max(1, q - 1))
    def bolt(s, x, y, r=.009, up=False):
        k = r * s.S; s.H.ellipse([x - k, y - k, x + k, y + k], fill=220 if up else 90); s.D.ellipse([x - k, y - k, x + k, y + k], outline=(30, 27, 24, 80), width=1)
    def panels(s, xs, rows, by=.035):
        """Every plate a slightly different shade, as they never quite match."""
        for a, b in zip(xs, xs[1:]):
            for i in range(rows): s.T.rectangle([s.X(a), i * s.h / rows, s.X(b), (i + 1) * s.h / rows], fill=int(236 * (1 - by * s.rnd.random())))
    def ring(s, x, bolts=0, weld=False):
        if weld:   # a raised, lumpy bead, hand made
            for i in range(0, s.h, 5): k = s.rnd.uniform(.007, .01) * s.S; s.H.ellipse([s.X(x) - k, i - 4, s.X(x) + k, i + 5], fill=s.rnd.randint(185, 215))
            s.D.line([s.X(x), 0, s.X(x), s.h], fill=(60, 48, 38, 45), width=int(.02 * s.S)); return
        s.groove([s.X(x), 0, s.X(x), s.h])
        for i in range(bolts):
            y = (i + .5) / bolts * s.h
            for d in (-.03, .03): s.bolt(s.X(x + d), y)
            if s.rnd.random() < .12: s.run(x + .03, y, s.rnd.uniform(.05, .2))
    def along(s, a, b, at, rivets=.11):
        y = s.Y(at); s.groove([s.X(a), y, s.X(b), y], .006, 85)
        if rivets:
            n = int((b - a) / rivets)
            for i in range(1, n): s.bolt(s.X(a + (b - a) * i / n), y + .022 * s.S, .006)
    def run(s, x, y, long, col=(70, 58, 46), wide=.01):
        """Something has leaked or rusted here, and the rain has drawn it down."""
        f, X = s.down(y), s.X(x); n = int(long * s.S)
        for i in range(0, n, 2): k = 1 - i / n; w = wide * s.S * (.5 + .5 * k); s.D.line([X - w, y + i * f, X + w, y + i * f], fill=(*col, int(55 * k)), width=2)
    def hatch(s, x, at, w=.4, h=.16):
        a, b, y, k = s.X(x), s.X(x + w), s.Y(at), h * s.S / 2; box = [a, y - k, b, y + k]
        s.T.rounded_rectangle(box, 9, fill=int(236 * s.rnd.uniform(.94, 1)))
        s.H.rounded_rectangle(box, 9, outline=30, width=int(.008 * s.S)); s.D.rounded_rectangle(box, 9, outline=(30, 27, 24, 105), width=2)
        g, nx, ny = .018 * s.S, max(2, round(w / .09)), max(2, round(h / .09))
        for i in range(nx):
            for yy in (y - k + g, y + k - g): s.bolt(a + g + (b - a - 2 * g) * i / (nx - 1), yy, .006)
        for j in range(1, ny - 1):
            for xx in (a + g, b - g): s.bolt(xx, y - k + g + (2 * k - 2 * g) * j / (ny - 1), .006)
        if s.rnd.random() < .5: s.run(s.rnd.uniform(x + .05, x + w - .05), y + k * s.down(y), s.rnd.uniform(.08, .25))
    def band(s, a, b, col, y0=0, y1=1): s.soft([s.X(a), s.h * (1 - y1), s.X(b), s.h * (1 - y0)], col)
    def soft(s, box, col): ImageDraw.Draw(s.marks).rectangle(box, fill=(*hexed(col), 245))
    def text(s, words, x, at, size=.08, col='#2b2e2e', face='LiberationSans-Bold.ttf', stencil=True, turn=0):
        f = font(face, int(size * s.S)); l, t, r, b = f.getbbox(words); im = Image.new('RGBA', (r - l + 8, b - t + 8), (*hexed(col), 0)); d = ImageDraw.Draw(im); d.text((4 - l, 4 - t), words, fill=col, font=f)
        if stencil and size > .07:   # the little bridges that hold a stencil together
            a = np.array(im); c = 4
            for ch in words:
                w = f.getlength(ch)
                if ch.strip(): i = int(c + w / 2); k = max(1, int(size * s.S * .035)); a[:, i - k:i + k, 3] = a[:, i - k:i + k, 3] // 6
                c += w
            im = Image.fromarray(a)
        a = np.array(im).astype(float); k = np.random.default_rng(len(words)).random((a.shape[0] // 3 + 1, a.shape[1] // 3 + 1)); k = np.kron(k, np.ones((3, 3)))[:a.shape[0], :a.shape[1]]; a[..., 3] *= np.where(k < .06, .3, .92); im = Image.fromarray(a.astype('uint8'))
        if turn: im = im.rotate(turn, expand=True)
        if s.flip(at): im = im.rotate(180)
        s.stamp(im, x, at)
    def stamp(s, im, x, at): s.marks.alpha_composite(im, (int(max(0, min(s.w - im.width, s.X(x) - im.width / 2))), int(max(0, min(s.h - im.height, s.Y(at) - im.height / 2)))))
    def note(s, lines, x, at, size=.03, col='#2a2d2e', box=False):
        """A block of small print: nobody reads it, but it is what makes a thing look made."""
        f = font('LiberationSans-Bold.ttf', max(8, int(size * s.S))); wide = int(max(f.getlength(l) for l in lines)) + 14; tall = int(len(lines) * size * s.S * 1.25) + 12; im = Image.new('RGBA', (wide, tall), (*hexed(col), 0)); d = ImageDraw.Draw(im)
        for i, l in enumerate(lines): d.text((7, 5 + i * size * s.S * 1.25), l, fill=col, font=f)
        if box: d.rectangle([1, 1, wide - 2, tall - 2], outline=col, width=2)
        s.stamp(im.rotate(180) if s.flip(at) else im, x, at)
    def triangle(s, x, at, k=.04, col='#8a3528'):
        d = ImageDraw.Draw(s.marks); X, Y, q = s.X(x), s.Y(at), k * s.S; f = -1 if s.flip(at) else 1; d.polygon([(X, Y - q * f), (X + q, Y + q * .8 * f), (X - q, Y + q * .8 * f)], outline=col, width=3); d.line([X, Y - q * .35 * f, X, Y + q * .25 * f], fill=col, width=2)
    def arrow(s, x, at, long=.14, col='#2b2e2e', way=1):
        d = ImageDraw.Draw(s.marks); X, Y, L, q = s.X(x), s.Y(at), long * s.S * way, .014 * s.S; d.line([X, Y, X + L, Y], fill=col, width=3); d.polygon([(X + L, Y - q * 1.5), (X + L + q * 2.2 * way, Y), (X + L, Y + q * 1.5)], fill=col)
    def cross(s, x, at, r=.03, col='#24282a'):
        """Where to lift it, or what it weighs about: a quartered circle."""
        d = ImageDraw.Draw(s.marks); X, Y, q = s.X(x), s.Y(at), r * s.S; d.ellipse([X - q, Y - q, X + q, Y + q], outline=col, width=2); d.pieslice([X - q, Y - q, X + q, Y + q], 0, 90, fill=col); d.pieslice([X - q, Y - q, X + q, Y + q], 180, 270, fill=col)
    def images(s):
        if s.done: return s.done
        s.done = {}
        for tag, im, cs in (('height', s.height.filter(ImageFilter.GaussianBlur(1)), 'Non-Color'), ('tint', s.tint, 'Non-Color'), ('marks', s.marks, 'sRGB'), ('dirt', s.dirt.filter(ImageFilter.GaussianBlur(1)), 'sRGB')):
            f = f'{TMP}/{s.name}-{tag}.png'; im.save(f); b = bpy.data.images.load(f); b.colorspace_settings.name = cs; s.done[tag] = b
        return s.done

class Plate(Sheet):
    """The same, laid flat on a fin or a wing: x along it, and up is towards its tip."""
    deep = .006
    def __init__(s, name, x0, x1, top):
        s.x0, s.x1, s.top, s.name = x0 - .05, x1 + .05, top + .05, name; s.w, s.h = int((s.x1 - s.x0) * s.S), int((s.top + .1) * state['slim'] * s.S); s.start()
    def place(s, N, p):
        uv = N.new('ShaderNodeUVMap', uv_map='flat'); x, y, _ = N.xyz(uv.outputs[0]); o = N.new('ShaderNodeCombineXYZ')
        N.link(N.math('DIVIDE', N.math('SUBTRACT', x, s.x0), s.x1 - s.x0), o.inputs[0]); N.link(N.math('DIVIDE', N.math('ADD', y, .1), s.top + .1), o.inputs[1]); return o.outputs[0]
    def Y(s, z): return s.h * (1 - (z + .1) / (s.top + .1))
    def flip(s, at): return False
    def down(s, y): return 1
    def rib(s, a, b, rivets=.08):
        """A line of rivets from a to b, each (x, z), with the plates' edge beside it."""
        (x0, z0), (x1, z1) = a, b; L = math.hypot(x1 - x0, z1 - z0); s.groove([s.X(x0), s.Y(z0), s.X(x1), s.Y(z1)], .006, 85); nx, nz = (z1 - z0) / L * .022, -(x1 - x0) / L * .022
        for i in range(1, int(L / rivets)):
            t = i * rivets / L
            for k in (1, -1): s.bolt(s.X(x0 + (x1 - x0) * t + nx * k), s.Y(z0 + (z1 - z0) * t + nz * k), .006)

class Wrap(Sheet):
    """Round a flat-sided body, like a label: each face gets its own stretch, so nothing on it is bent. Faces, from below and
    going up the left side: 0 bottom, 1 lower left, 2 upper left, 3 top, 4 upper right, 5 lower right."""
    deep = .006
    def __init__(s, name, x0, x1, W, T, B, E):
        c = corners(W, T, B, E); d = [math.dist(c[i], c[(i + 1) % 6]) for i in range(6)]; s.round = sum(d); s.at = [sum(d[:i]) / s.round for i in range(7)]; s.mid = [(a + b) / 2 for a, b in zip(s.at, s.at[1:])]; s.tall = [v * state['slim'] for v in d]
        s.x0, s.x1, s.name = x0, x1, name; s.w, s.h = int((x1 - x0) * s.S), int(s.round * state['slim'] * s.S); s.start()
    def place(s, N, p):
        uv = N.new('ShaderNodeUVMap', uv_map='flat'); x, y, _ = N.xyz(uv.outputs[0]); o = N.new('ShaderNodeCombineXYZ'); N.link(N.math('DIVIDE', N.math('SUBTRACT', x, s.x0), s.x1 - s.x0), o.inputs[0]); N.link(N.math('DIVIDE', y, s.round), o.inputs[1]); return o.outputs[0]
    def teeth(s, a, b, k=.09):
        """Points from a to b in saw teeth, each (x, y) in pixels."""
        L = math.dist(a, b); n = max(2, round(L / (k * 2 * s.S))); nx, ny = -(b[1] - a[1]) / L, (b[0] - a[0]) / L; q = [a]
        for i in range(n): t = (i + .5) / n; q += [(a[0] + (b[0] - a[0]) * t + nx * k * s.S, a[1] + (b[1] - a[1]) * t + ny * k * s.S), (a[0] + (b[0] - a[0]) * (i + 1) / n, a[1] + (b[1] - a[1]) * (i + 1) / n)]
        return q
    def saw(s, x):
        for a, b in zip(s.at, s.at[1:]): s.groove(s.teeth((s.X(x), s.h * (1 - a)), (s.X(x), s.h * (1 - b))), .008, 105)
    def door(s, x, face, w, h, off=0):
        """A hatch whose ends are saw teeth, so nothing flat looks back at a radar."""
        y = s.h * (1 - s.mid[face]) + off * s.S; k = h * s.S / 2; a, b = s.X(x), s.X(x + w); q = s.teeth((a, y - k), (a, y + k), .05) + s.teeth((b, y + k), (b, y - k), .05) + [(a, y - k)]; s.T.polygon(q, fill=int(236 * s.rnd.uniform(.94, 1))); s.groove(q, .007, 105)
        for i in range(1, int(w / .1)):
            for d in (-k + .02 * s.S, k - .02 * s.S): s.bolt(a + i * .1 * s.S, y + d, .006)

def corners(W, T, B, E):
    """The six corners of a flat-sided body, in the order Wrap counts its faces. Each is (y, z)."""
    f = W * .42; return [(f * 1.25, B), (-f * 1.25, B), (-W, E), (-f, T), (f, T), (W, E)]

def slab(name, rings, parent, ref=None, smooth=8):
    """A flat-sided body with a sharp edge along each side. rings: (x, half width, top, bottom, height of the edge, paint).
    ref: the Wrap its paint is drawn on."""
    bm = bmesh.new(); mats = list(dict.fromkeys(r[5] for r in rings)); loops = [[bm.verts.new((x, y, z)) for y, z in corners(w, t, b, e)] for x, w, t, b, e, _ in rings]; bm.verts.index_update(); side = []
    for a, c, r in zip(loops, loops[1:], rings):
        for i in range(6): j = (i + 1) % 6; f = bm.faces.new([a[i], c[i], c[j], a[j]]); f.material_index = mats.index(r[5]); side.append((i, {a[j].index, c[j].index}))
    for l, r in ((loops[0], rings[0]), (loops[-1], rings[-2])): bm.faces.new(l).material_index = mats.index(r[5])
    bm.normal_update(); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.normal_update(); flatten(bm); uv = bm.loops.layers.uv.new('flat')   # a new layer makes Blender forget its faces, so count them instead
    if ref:
        for f, (i, far) in zip(bm.faces, side):
            for l in f.loops: l[uv].uv = l.vert.co.x, ref.round * ref.at[i + (l.vert.index in far)]
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); return finish(name, bm, mats, parent, smooth=smooth)

def hexed(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


# ---------------------------------------------------------------- shapes
def flatten(bm):
    """Lay each side of a boxy shape flat, in metres. Every flat piece is a 'chart'; pack() fits them on the picture."""
    uv, chart = bm.loops.layers.uv.new('UVMap'), bm.faces.layers.int.new('chart'); ids = {}
    for f in bm.faces:
        n = f.normal; k = max(range(3), key=lambda i: abs(n[i])); q = ids.setdefault((k, n[k] > 0), len(ids)); f[chart] = q; a, b = [(1, 2), (0, 2), (0, 1)][k]
        for l in f.loops: l[uv].uv = l.vert.co[a], l.vert.co[b]

def finish(name, bm, mats, parent=None, at=(0, 0, 0), smooth=35):
    bm.normal_update()
    if not bm.loops.layers.uv: flatten(bm)
    chart = bm.faces.layers.int['chart']; base = state['chart']; ids = {f[chart] for f in bm.faces}
    for f in bm.faces: f[chart] += base
    for i in ids: WEIGHT[i + base] = state['dense']
    state['chart'] = base + max(ids) + 1
    if 'flat' not in bm.loops.layers.uv: bm.loops.layers.uv.new('flat')   # so joined pieces agree
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for m in mats: me.materials.append(MATS[m])
    o.location = at; o.parent = parent; bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(smooth)); o.select_set(False); return o

def twin(o, at=None, turn=None, parent=None):
    """The same piece again, somewhere else. It shares its paint, so it costs no more of the picture."""
    q = o.copy(); bpy.context.collection.objects.link(q); q.parent = parent or o.parent
    if at is not None: q.location = at
    if turn is not None: q.rotation_euler = turn
    return q

def lathe(name, rings, parent=None, at=(0, 0, 0), n=32, squash=1, smooth=35):
    """A turned shape. rings: (x, radius, material from here to the next ring)."""
    bm = bmesh.new(); mats = list(dict.fromkeys(r[2] for r in rings)); loops = []
    for x, r, _ in rings:
        loops.append([bm.verts.new((x, 0, 0))] if r < 1e-4 else [bm.verts.new((x, r * math.cos(i / n * TAU), r * squash * math.sin(i / n * TAU))) for i in range(n)])
    uv, chart = bm.loops.layers.uv.new('UVMap'), bm.faces.layers.int.new('chart'); id, group, along = 0, [], 0
    for a, b, ring, nxt in zip(loops, loops[1:], rings, rings[1:]):
        if len(a) == len(b) == 1: continue
        # Unroll it, starting a new chart where the width changes a lot. Flat ends are drawn face on.
        dx, r0, r1 = abs(nxt[0] - ring[0]), ring[1], nxt[1]; end = abs(r1 - r0) > 1.5 * dx and max(r0, r1) > .05; radii = group + [r0, r1]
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

def shell(name, rings, parent=None, n=40, smooth=35):
    """Like lathe, but open at both ends and never closed: rings go out along the outside and back along the inside."""
    return lathe(name, rings, parent, n=n, smooth=smooth)

def half(o):
    """Keep the left half of a turned piece. Turn a twin of it half way round for the other."""
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, -1, 0), clear_outer=True); bm.to_mesh(o.data); bm.free(); return o

def block(name, size, mat, parent=None, at=(0, 0, 0), bevel=.04, taper=None, tilt=0):
    """A box with softened edges. taper narrows its ends (front, back), for fairings."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        if taper and v.co.z > 0: v.co.x *= taper[0] if v.co.x > 0 else taper[1]
        v.co = Vector((v.co.x * size[0], v.co.y * size[1] * (.8 if taper and v.co.z > 0 else 1), v.co.z * size[2]))
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(size) * .45), segments=1 if min(size) < .12 else 2, affect='EDGES'); o = finish(name, bm, [mat], parent, at); o.rotation_euler.x = tilt; return o

def spine(name, x0, x1, w, h, mat, parent, at=(0, 0, 0), nose=.5, tail=.35, tilt=0):
    """A long fairing with a rounded back and ends that melt into the body, for cables and aerials. It stands on z = 0."""
    bm = bmesh.new(); xs = [(x0, .04), (x0 + tail * .5, .75), (x0 + tail, 1), ((x0 + x1) / 2, 1), (x1 - nose, 1), (x1 - nose * .45, .8), (x1, .04)]; rows = []
    for x, k in xs: rows.append([bm.verts.new((x, w / 2 * (.35 + .65 * k) * math.cos(a), max(-.05, h * k * math.sin(a) - (.05 if i in (0, 6) else 0)))) for i, a in enumerate([math.pi * j / 6 for j in range(7)])])
    for a, b in zip(rows, rows[1:]):
        for i in range(6): bm.faces.new([a[i], a[i + 1], b[i + 1], b[i]])
    uv, chart = bm.loops.layers.uv.new('UVMap'), bm.faces.layers.int.new('chart')
    for f in bm.faces:
        for l in f.loops: l[uv].uv = l.vert.co.x, l.vert.co.y * 1.2 + (l.vert.co.z * (1 if l.vert.co.y > 0 else -1))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if sum(f.normal.z for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    o = finish(name, bm, [mat], parent, at, 50); o.rotation_euler.x = tilt; return o

def pipe(name, pts, r, mat, parent, n=6):
    """A tube through some points, with rounded elbows left to the eye."""
    bm = bmesh.new(); P = [Vector(p) for p in pts]; rows = []; up = Vector((0, 0, 1)) if abs((P[1] - P[0]).normalized().z) < .9 else Vector((0, 1, 0))
    for i, p in enumerate(P):
        d = ((P[min(i + 1, len(P) - 1)] - p).normalized() + (p - P[max(i - 1, 0)]).normalized()).normalized(); u = d.cross(up).normalized(); v = d.cross(u)
        rows.append([bm.verts.new(p + (u * math.cos(k / n * TAU) + v * math.sin(k / n * TAU)) * r) for k in range(n)])
    uv, chart = bm.loops.layers.uv.new('UVMap'), bm.faces.layers.int.new('chart'); along = 0
    for a, b, p, q in zip(rows, rows[1:], P, P[1:]):
        L = (q - p).length
        for i in range(n):
            j = (i + 1) % n; f = bm.faces.new([a[i], b[i], b[j], a[j]])
            for l, t in zip(f.loops, ((along, i), (along + L, i), (along + L, i + 1), (along, i + 1))): l[uv].uv = t[0], t[1] / n * TAU * r
        along += L
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return finish(name, bm, [mat], parent, smooth=60)

def fin(name, outline, mat, parent, at=(0, 0, 0), thick=.07, sharp=.12, blunt=.3):
    """A fin with a real section: a sharp front edge, flat sides, and a back edge cut square. outline: root back, root front,
    then the tip front and tip back, as (x, height)."""
    bm = bmesh.new(); (b0, z0), (f0, _), (f1, z1), (b1, z2) = outline; rows = []; cut = ((0, blunt), (.22, .85), (.62, 1), (1 - sharp, .62), (1, .06))
    for t in (0, .5, 1):
        b, f, zb, zf = b0 + (b1 - b0) * t, f0 + (f1 - f0) * t, z0 + (z2 - z0) * t, z0 + (z1 - z0) * t; h = thick / 2 * (1 - .55 * t)
        rows.append([[bm.verts.new((b + (f - b) * u, s * h * k, zb + (zf - zb) * u)) for u, k in cut] for s in (1, -1)])
    for lo, hi in zip(rows, rows[1:]):
        for s in (0, 1):
            for i in range(len(cut) - 1): bm.faces.new([lo[s][i], lo[s][i + 1], hi[s][i + 1], hi[s][i]])
        for i in (0, len(cut) - 1): bm.faces.new([lo[0][i], hi[0][i], hi[1][i], lo[1][i]])
    for r in (rows[0], rows[-1]):
        for i in range(len(cut) - 1): bm.faces.new([r[0][i], r[0][i + 1], r[1][i + 1], r[1][i]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.normal_update(); flatten(bm); uv = bm.loops.layers.uv.new('flat')
    for f in bm.faces:
        for l in f.loops: l[uv].uv = l.vert.co.x, l.vert.co.z
    return finish(name, bm, [mat], parent, at, 12)

def node(name, parent=None, at=(0, 0, 0), **notes):
    o = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(o); o.parent = parent; o.location = at
    for k, v in notes.items(): o[k] = v
    return o

def cross(name, parent, outline, mats, x, r, n=4, turn=math.pi / 4, fold=('x', 1.85), thick=.07, angles=None, when=None, root=None, tuck=None, **more):
    """The same fin set round the body, on hinges. mats alternate. They share one mesh, so they cost one lot of paint.
    root: (length, width, height, material) of the housing each one turns on, which stays on the body."""
    meshes, house = {}, None
    for i, a in enumerate(angles or [turn + i * TAU / n for i in range(n)]):
        arm = node(f'{name}.arm{i}', parent); arm.rotation_euler.x = a; m = mats[i % len(mats)]
        if m in meshes: o = bpy.data.objects.new(f'{name}{i}', meshes[m]); bpy.context.collection.objects.link(o); o.parent = arm; o.location = (x, 0, r); o['copy'] = 1
        else: o = fin(f'{name}{i}', outline, m, arm, (x, 0, r), thick, **more); meshes[m] = o.data
        if fold: o['fold_' + fold[0]] = fold[1]
        else: o['still'] = 1
        if when: o['when'] = when
        if tuck: o['tuck'] = tuck
        if root:
            L, W, H, c = root; mid = x + (outline[0][0] + outline[1][0]) / 2
            house = twin(house, parent=arm) if house else block(f'{name}.house', (L, W, H), c, arm, (mid, 0, r - H * .1), .03, (.75, .75))

def ogive(x0, tip, R, full=.8):
    """The curve of a nose: how wide it is at each x, from a body of radius R at x0 to nothing at the tip. A lower full is blunter."""
    return lambda x: R * max(0, 1 - max(0, (x - x0) / (tip - x0)) ** 2) ** full

def along(f, a, b, mat, n=6):
    """Rings for lathe() that follow such a curve from a to b."""
    return [(x, f(x), mat) for x in (a + (b - a) * i / n for i in range(n + 1))]

def reach(f, r, lo, hi):
    """Where a nose has narrowed to r."""
    for _ in range(40): mid = (lo + hi) / 2; lo, hi = (mid, hi) if f(mid) > r else (lo, mid)
    return lo

def dome(name, r, x, mat, parent, n=24, long=1, start=0, rows=7):
    return lathe(name, [(x + r * long * math.sin(t), r * math.cos(t), mat) for t in [start + (math.pi / 2 - start) * i / rows for i in range(rows + 1)]], parent, n=n)

def nozzle(name, x, r, parent, neck=None, throat=.45, long=None, skin=None, n=32, at=(0, 0), inside='soot', rings=2, turn=None):
    """A rocket's bell. x is its rim and r its radius there. It curves in to a throat, outside and in, with hoops round it."""
    L = long or r * 1.35; t = r * throat; c = lambda u: t + (r - t) * (u ** .62); w = .035 * max(1, r / .45); hot = skin or f'hot-{name}'
    if hot not in MATS: MATS[hot] = material(hot, '#8b8780', .42, .85, .3, .6, hot=(x, L * 1.05), grain=2)
    out = [(x + L * (1 - u), c(u) + w, hot) for u in (0, .12, .3, .55, .8, 1)]
    if neck: out = [(x + L + .12, neck, hot), (x + L + .02, neck, hot)] + out
    for k in range(rings):   # hoops
        u = .5 + k * .3; i = next(i for i, q in enumerate(out) if q[0] < x + L * (1 - u)); R = c(u) + w; q = x + L * (1 - u); out[i:i] = [(q + .03, R, hot), (q + .025, R + .025, hot), (q - .025, R + .025, hot), (q - .03, R, hot)]
    out += [(x, r, inside)] + [(x + L * (1 - u), c(u), inside) for u in (.8, .55, .3, .12)] + [(x + L, t * .96, inside), (x + L + .15, t * 1.3, 'void'), (x + L + .16, 0, 'void')]
    o = lathe(name, out, parent, (0, at[0], at[1]), n); return o

def jets(*list):
    """Nozzles for the game, from (x, y, z, r) in Blender's axes: there, up is y and left is -z."""
    return [v for x, y, z, r in list for v in (float(x), float(z), float(-y), float(r))]

def grid(name, w, h, cells, parent, mat, thick=.02, deep=.16, frame=.035):
    """A lattice fin: a frame with crossed slats. It stands up from z = 0, flat to the airflow."""
    o = [block(name + '.foot', (deep, w * .5, .14), mat, parent, (0, 0, .02), .02)]
    for y in (-1, 1): o.append(block(f'{name}.side{y}', (deep, frame, h), mat, parent, (0, y * w / 2, h / 2 + .06), .008))
    for z in (0, 1): o.append(block(f'{name}.edge{z}', (deep, w, frame), mat, parent, (0, 0, .07 + z * h), .008))
    d = math.hypot(w / cells, w / cells); k = None
    for s in (-1, 1):
        rows = int(h / w * cells)
        for i in range(-cells + 1, rows):
            # a slat at 45 degrees, cut to the frame
            a, b = max(0, -i), min(cells, rows - i)
            if b <= a: continue
            y0, y1 = (a / cells - .5) * w, (b / cells - .5) * w; z0, z1 = (a + i) * h / rows, (b + i) * h / rows; L = math.hypot(y1 - y0, z1 - z0)
            q = block(f'{name}.s{s}{i}', (deep * .8, L, thick), mat, parent, (0, s * (y0 + y1) / 2, (z0 + z1) / 2 + .07), .004); q.rotation_euler.x = s * math.atan2(z1 - z0, y1 - y0); o.append(q)
    o = join(o, name); o.data.transform(o.matrix_basis); o.matrix_basis = Matrix(); return o

def lattice(name, parent, x, r, w, h, cells, mat, n=4, turn=0, fold=1.52):
    """Lattice fins round the body that lie back flat on it until they are wanted."""
    o = None
    for i in range(n):
        arm = node(f'{name}.arm{i}', parent); arm.rotation_euler.x = turn + i * TAU / n
        if o: q = bpy.data.objects.new(f'{name}{i}', o.data); bpy.context.collection.objects.link(q); q['copy'] = 1
        else: o = q = grid(name + '0', w, h, cells, None, mat)
        q.parent = arm; q.location = (x, 0, r); q['fold_z'] = fold

def join(objs, name):
    for o in bpy.context.scene.objects: o.select_set(False)
    for o in objs:
        if o.data.users > 1: o.data = o.data.copy()
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); objs[0].name = name; objs[0].select_set(False); return objs[0]


def slim(root, k):
    """Draw everything in towards the centre line: y and z by k, x not at all. Hinges stay hinges, so what folds still folds."""
    S = Matrix.Diagonal((1, k, k)); bpy.context.view_layer.update(); all_ = [root, *root.children_recursive]; was = {o: o.matrix_world.copy() for o in all_}; now, done = {}, {}
    for o in all_:   # parents come before their children
        turn = was[o].to_3x3(); now[o] = Matrix.Translation(S @ was[o].translation) @ turn.to_4x4(); o.matrix_basis = now[o.parent].inverted() @ now[o] if o.parent else now[o]
        if o.type == 'MESH':
            m = (turn.inverted() @ S @ turn).to_4x4(); key = (o.data, tuple(round(v, 3) for r in m for v in r)); old = o.data
            if key not in done: done[key] = old.copy() if any(d is old for d, _ in done) else old
            o.data = done[key]
        if 'jets' in o: o['jets'] = [v * (k if i % 4 else 1) for i, v in enumerate(o['jets'])]
    for (_, m), me in done.items(): me.transform(Matrix([m[i:i + 4] for i in (0, 4, 8, 12)])); me.update()


# ---------------------------------------------------------------- unwrap, bake, export
def pack(objs, size, gap=4):
    """Fit every chart onto one square picture, each at its own scale. Twins share a chart. Returns pixels a metre."""
    charts = {}
    for me in {o.data for o in objs}:
        uv = me.uv_layers['UVMap'].data; at = np.zeros(len(uv) * 2); uv.foreach_get('uv', at); at = at.reshape(-1, 2); ids = np.zeros(len(me.polygons), int); me.attributes['chart'].data.foreach_get('value', ids); mine = {}
        for p in me.polygons: mine.setdefault(ids[p.index], []).extend(p.loop_indices)
        for i, loops in mine.items(): charts.setdefault(i, []).append((me, loops, at[loops]))
    boxes = []
    for i, uses in charts.items():
        q = np.concatenate([u[2] for u in uses]); lo, hi = q.min(0), q.max(0); w, h = (hi - lo) * WEIGHT[i]; flip = h > w
        boxes.append([i, lo, max(w, h), min(w, h), flip])
    boxes.sort(key=lambda b: -(b[3] + b[2] * .2))
    def lay(k):
        """Skyline: put each box where it ends up lowest."""
        sky, out = [(0, 0, size)], {}
        for i, _, w, h, _ in boxes:
            best = None
            for turn in (0, 1):
                bw, bh = [math.ceil(v * k) + gap * 2 for v in ((w, h) if not turn else (h, w))]
                for s in range(len(sky)):
                    x = sky[s][0]
                    if x + bw > size: break
                    y, left, j = 0, bw, s
                    while left > 0: y = max(y, sky[j][1]); left -= sky[j][2]; j += 1
                    if y + bh <= size and (best is None or (y + bh, x) < best[0]): best = ((y + bh, x), x, y, bw, bh, turn)
            if not best: return None
            _, x, y, bw, bh, turn = best; out[i] = (x + gap, y + gap, turn); new = []
            for a, t, w0 in sky:
                if a + w0 <= x or a >= x + bw: new.append((a, t, w0)); continue
                if a < x: new.append((a, t, x - a))
                if a + w0 > x + bw: new.append((x + bw, t, a + w0 - x - bw))
            new.append((x, y + bh, bw)); new.sort(); sky = [new[0]]
            for q in new[1:]:
                if q[1] == sky[-1][1]: sky[-1] = (sky[-1][0], q[1], sky[-1][2] + q[2])
                else: sky.append(q)
        return out
    lo, hi = 5, 600
    for _ in range(11): mid = (lo + hi) / 2; lo, hi = (mid, hi) if lay(mid) else (lo, mid)
    spots = lay(lo)
    for i, low, w, h, flip in boxes:
        x, y, turn = spots[i]; k = lo * WEIGHT[i]
        for me, loops, at in charts[i]:
            q = (at - low) * k
            if flip: q = np.stack([q[:, 1], h * lo - q[:, 0]], 1)
            if turn: q = np.stack([q[:, 1], w * lo - q[:, 0]], 1)
            q = (q + [x, y]) / size; layer = me.uv_layers['UVMap'].data
            for l, u in zip(loops, q): layer[l].uv = u
    return lo

def is_glass(o): return any(m and m.get('glass') for m in o.data.materials)

def gather(root):
    """One mesh per part instead of dozens, so a missile is a handful of draws. Fins that fold stay loose, and so does glass."""
    for part in list(root.children):
        groups = {}
        for o in [o for o in part.children_recursive if o.type == 'MESH']:
            if any(k.startswith('fold') for k in o.keys()): continue
            keep = next((p for p in parents(o, part) if any(k.startswith('fold') or k == 'own' for k in p.keys())), None)   # a whole piece that moves
            rear = any(p.get('rear') and p is not part for p in parents(o, part)); groups.setdefault((keep.name if keep else '', rear, is_glass(o)), []).append(o)
        for (keep, rear, g), objs in groups.items():
            if len(objs) > 1: join(objs, f'{part.name}{"." + keep if keep else ""}{".rear" if rear else ""}{".glass" if g else ""}.mesh')

def parents(o, stop):
    while o.parent and o is not stop: o = o.parent; yield o

def bake(name, size):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 6; sc.cycles.use_denoising = False
    all_ = [o for o in sc.objects if o.type == 'MESH' and not is_glass(o)]; first = [o for o in all_ if 'copy' not in o]
    print(f'{name}: {pack(first, size):.0f} pixels a metre, {state["chart"]} charts', flush=True)
    for o in sc.objects: o.select_set(False); o.hide_render = o.type == 'MESH' and o not in first
    for o in first: o.select_set(True)
    for me in {o.data for o in first}: me.uv_layers.active = me.uv_layers['UVMap']; me.uv_layers['UVMap'].active_render = True
    bpy.context.view_layer.objects.active = first[0]; used = {m for o in first for m in o.data.materials}; maps = {}
    for kind, px, cs in (('normal', size, 'Non-Color'), ('colour', size, 'sRGB'), ('orm', size // 2, 'Non-Color')):
        im = bpy.data.images.new(f'{name}-{kind}', px, px); im.colorspace_settings.name = cs; maps[kind] = im
        for m in used:
            t = m.node_tree; N = Nodes(t); n = t.nodes.get('BAKE') or N.new('ShaderNodeTexImage'); n.name = 'BAKE'; n.image = im; t.nodes.active = n
            if kind == 'normal': continue
            e = N.new('ShaderNodeEmission'); k = SOCKETS[m.name][kind]
            if kind == 'orm':
                c = N.new('ShaderNodeCombineColor')
                for i, v in enumerate(k): N.put(c.inputs[i], v)
                k = c.outputs[0]
            N.put(e.inputs[0], k); N.link(e.outputs[0], next(q for q in t.nodes if q.type == 'OUTPUT_MATERIAL').inputs[0])
        bpy.ops.object.bake(type='NORMAL' if kind == 'normal' else 'EMIT', margin=6, use_clear=True); im.filepath_raw = f'{TMP}/{name}-{kind}.png'; im.file_format = 'PNG'; im.save(); print(' ', kind, flush=True)
    done = bpy.data.materials.new(name); done.use_nodes = True; N = Nodes(done.node_tree); b = done.node_tree.nodes['Principled BSDF']; image = lambda k: N.new('ShaderNodeTexImage', image=maps[k]).outputs[0]
    N.link(image('colour'), b.inputs['Base Color']); k = N.new('ShaderNodeSeparateColor'); N.link(image('orm'), k.inputs[0]); N.link(k.outputs[1], b.inputs['Roughness']); N.link(k.outputs[2], b.inputs['Metallic'])
    k = N.new('ShaderNodeNormalMap'); N.link(image('normal'), k.inputs[1]); N.link(k.outputs[0], b.inputs['Normal'])
    for me in {o.data for o in all_}:
        me.materials.clear(); me.materials.append(done); me.uv_layers.remove(me.uv_layers['flat'])
        for p in me.polygons: p.material_index = 0
    for o in sc.objects:
        o.hide_render = False
        if o.type == 'MESH' and is_glass(o) and 'flat' in o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers['flat'])

def shade(path):
    """The picture that holds roughness and metal holds the shade in the corners too. Tell the file so."""
    raw = open(path, 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]; doc = json.loads(raw[20:20 + n])
    for m in doc['materials']:
        t = m.get('pbrMetallicRoughness', {}).get('metallicRoughnessTexture')
        if t: m['occlusionTexture'] = {**t, 'strength': .8}
    text = json.dumps(doc, separators=(',', ':')).encode(); text += b' ' * (-len(text) % 4); rest = raw[20 + n:]
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 20 + len(text) + len(rest)) + struct.pack('<I4s', len(text), b'JSON') + text + rest)

def make(name, build, size, thin=1):
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); SOCKETS.clear(); WEIGHT.clear(); state.update(dense=1, chart=0, slim=thin); root = build(); slim(root, thin); bpy.context.view_layer.update(); gather(root); bpy.context.view_layer.update(); bake(name, size)
    f = os.path.join(OUT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', export_image_format='WEBP', export_image_quality=88, export_extras=True, export_yup=True, export_animations=False, export_tangents=False, export_attributes=False)
    shade(f); tris = {o.name: sum(len(p.vertices) - 2 for q in [o, *o.children_recursive] if q.type == 'MESH' for p in q.data.polygons) for o in root.children}
    print(f'{name}: {os.path.getsize(f) / 1024:.0f} KB, {sum(tris.values())} triangles for every part together', tris, flush=True)
