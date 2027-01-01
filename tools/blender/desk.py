"""The steel, glass and plastic of the consoles. python -I desk.py [piece,piece]     needs bpy, numpy, pillow, scipy
Writes assets/desk/*.webp. Each piece is modelled and lit here, seen from straight above, 1 unit to a CSS pixel, drawn twice as sharp.
Most are saved as shade only: black and white, see-through where the piece is neither darker nor lighter than flat. So one key cap
does for any colour of key, and css/desk.css lays it over whatever colour the key has. The rest (rings, rims, chips) keep their own colour."""
import bpy, math, os, sys, warnings, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom
warnings.filterwarnings('ignore')
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = HERE + '/../../assets/desk/'; TMP = '/tmp/desk/'; os.makedirs(OUT, exist_ok=True); os.makedirs(TMP, exist_ok=True)
rng = np.random.default_rng(7); cos, sin, pi = math.cos, math.sin, math.pi

def fresh(w, h, samples=96):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.resolution_x, sc.render.resolution_y = int(w * 2), int(h * 2)
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; c.data.type = 'ORTHO'; c.data.ortho_scale = max(w, h); c.location = (0, 0, 500); c.data.clip_end = 1000
    W = bpy.data.worlds.new('w'); W.use_nodes = True; n = W.node_tree.nodes['Background']; n.inputs[0].default_value = (.75, .85, 1, 1); n.inputs[1].default_value = .28; sc.world = W
    def lamp(x, y, z, sx, sy, e, col=(1, .93, .82)):
        l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y, l.energy, l.color = sx, sy, e, col; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = (x, y, z)
        from mathutils import Vector; o.rotation_euler = (-Vector((x, y, z))).to_track_quat('-Z', 'Y').to_euler()
    # a lamp above the desk, a little to the left, and the grey light of the window
    lamp(-170, 420, 420, 260, 120, 3.1e6); lamp(300, -200, 600, 300, 300, 4e5, (.7, .84, 1)); return sc
def mat(col, rough=.4, metal=0., bump=0., scale=1., coat=0., grain='noise'):
    m = bpy.data.materials.new('m'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; p = N['Principled BSDF']; p.inputs['Base Color'].default_value = (*(col if isinstance(col, tuple) else (col,) * 3), 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal; p.inputs['Coat Weight'].default_value = coat
    if bump:
        g = N.new('ShaderNodeNewGeometry'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale, scale * (.06 if grain == 'brushed' else 1), scale); t = N.new('ShaderNodeTexNoise'); t.inputs['Detail'].default_value = 6; t.inputs['Scale'].default_value = 1; b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = 1
        L.new(g.outputs['Position'], mp.inputs[0]); L.new(mp.outputs[0], t.inputs['Vector']); L.new(t.outputs['Fac'], b.inputs['Height']); L.new(b.outputs[0], p.inputs['Normal'])
        # handled parts go shiny in patches
        r = N.new('ShaderNodeTexNoise'); r.inputs['Scale'].default_value = .035; r.inputs['Detail'].default_value = 5; k = N.new('ShaderNodeMapRange'); k.inputs[1].default_value, k.inputs[2].default_value = .35, .65; k.inputs[3].default_value, k.inputs[4].default_value = rough * .7, min(1, rough * 1.35); L.new(g.outputs['Position'], r.inputs['Vector']); L.new(r.outputs['Fac'], k.inputs[0]); L.new(k.outputs[0], p.inputs['Roughness'])
    return m
def rings(w, h, r, prof, m, at=(0, 0), close=True, n=14, angle=40):
    """Anything with a rounded rectangle for an outline. prof: (how far in from the outline, how high), from the outside inwards."""
    v, f = [], []
    for inset, z in prof:
        a, b = w / 2 - inset, h / 2 - inset; q = max(.01, min(r - inset, a, b) if r - inset > 0 else .01)
        for cx, cy, s in ((a - q, b - q, 0), (-a + q, b - q, 1), (-a + q, -b + q, 2), (a - q, -b + q, 3)):
            for i in range(n): t = (s + i / (n - 1)) * pi / 2; v.append((at[0] + cx + cos(t) * q, at[1] + cy + sin(t) * q, z))
    k = 4 * n
    for j in range(len(prof) - 1):
        for i in range(k): f.append((j * k + i, j * k + (i + 1) % k, (j + 1) * k + (i + 1) % k, (j + 1) * k + i))
    if close: f.append([(len(prof) - 1) * k + i for i in range(k)])
    me = bpy.data.meshes.new('r'); me.from_pydata(v, [], f); me.materials.append(m)
    import bmesh; q = bmesh.new(); q.from_mesh(me); bmesh.ops.remove_doubles(q, verts=q.verts, dist=1e-3); q.to_mesh(me); q.free(); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(angle)); me.validate(); o = bpy.data.objects.new('r', me); bpy.context.scene.collection.objects.link(o); return o
def slab(w, h, r, prof, dish, m, step=.5):
    """The same seen as one smooth sheet, a little hollow in the middle. prof: (how far in, how high)."""
    nx, ny = int(w / step) + 1, int(h / step) + 1; x, y = np.meshgrid(np.linspace(-w / 2, w / 2, nx), np.linspace(-h / 2, h / 2, ny)); qx, qy = np.abs(x) - w / 2 + r, np.abs(y) - h / 2 + r
    d = r - np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) - np.minimum(np.maximum(qx, qy), 0); a, b = zip(*prof); z = np.interp(d, a, b); k = np.clip(1 - (x / (w / 2)) ** 2, 0, 1) * np.clip(1 - (y / (h / 2)) ** 2, 0, 1); z = z - dish * k
    i = np.arange(nx * ny).reshape(ny, nx); f = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); f = f[(d.ravel()[f] > -.35).all(1)]
    me = bpy.data.meshes.new('s'); me.from_pydata(np.stack([x, y, z], -1).reshape(-1, 3).tolist(), [], f.tolist()); me.materials.append(m); me.shade_smooth(); o = bpy.data.objects.new('s', me); bpy.context.scene.collection.objects.link(o); return o
disc = lambda rad, prof, m, at=(0, 0), close=True, n=40, **k: rings(rad * 2, rad * 2, rad, prof, m, at, close, n, **k)
def screw(x, y, r, m, slot=.5):
    disc(r, [(0, 0), (0, 1), (r * .35, 1.9), (r * .8, 2.2)], m, (x, y), n=10); s = bpy.data.objects.new('s', bpy.data.meshes.new('s')); a, b = r * .8, r * .16; c, d = cos(slot), sin(slot)
    s.data.from_pydata([(x + p * c - q * d, y + p * d + q * c, 2.35) for p, q in ((-a, -b), (a, -b), (a, b), (-a, b))], [], [(0, 1, 2, 3)]); s.data.materials.append(mat(.01, 1)); bpy.context.scene.collection.objects.link(s)
def shot(name):
    sc = bpy.context.scene; sc.render.filepath = TMP + name + '.png'; bpy.ops.render.render(write_still=True); return np.asarray(Image.open(TMP + name + '.png').convert('RGBA')).astype(float) / 255
def save(name, a, q=80, aq=85): im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); im.save(OUT + name + '.webp', quality=q, method=6, exact=True, alpha_quality=aq); print(name, im.size, round(os.path.getsize(OUT + name + '.webp') / 1024, 1), 'KB')
def shade(a, flat=None, gain=1.):
    """Turn a picture of a grey thing into light and dark to lay over any colour."""
    l = a[..., :3] @ [.3, .59, .11]; al = a[..., 3]; l = np.where(al > .01, l / np.maximum(al, .01), 0) if False else l; h, w = l.shape
    if flat is None: flat = np.median(l[h // 3:2 * h // 3, w // 3:2 * w // 3])
    up = np.clip((l - flat) / (1 - flat), 0, 1) * gain; dn = np.clip(1 - l / flat, 0, 1) * gain; return np.dstack([np.where(l > flat, 1., 0.)] * 3 + [np.clip(np.where(l > flat, up, dn), 0, 1) * al])

P = {}
piece = lambda f: P.setdefault(f.__name__, f)
@piece
def key():  # a push key: thick plastic, rounded at the rim, a little hollow where the finger goes
    fresh(120, 80); slab(120, 80, 6, [(-1, 0), (.2, 6), (1, 8.6), (2.2, 9.9), (3.6, 10.4), (5.5, 10.4), (9, 9.9), (14, 9.7), (60, 9.7)], 2.6, mat(.42, .33, bump=.1, scale=.9, coat=.15)); save('key', shade(shot('key'), gain=1.2))
@piece
def flat():  # a flat square key, for newer desks
    fresh(120, 80); slab(120, 80, 3, [(-1, 0), (.2, 4.6), (1, 6), (1.8, 6.3), (60, 6.3)], .7, mat(.42, .5, bump=.12, scale=1.6)); save('flat', shade(shot('flat'), gain=1.2))
@piece
def lid():  # a hatch lid: pressed steel with a raised rim and a stiffened middle
    fresh(120, 110); m = mat(.42, .5, bump=.45, scale=.5); rings(120, 110, 5, [(0, 0), (.5, 5), (1.5, 6), (5, 6), (6.5, 4), (13, 3.6), (15, 5.4), (16.5, 5.8), (40, 6)], m, angle=50)
    for x in (-49.5, 49.5):
        for y in (-44.5, 44.5): disc(2.3, [(0, 3), (0, 5), (1, 5.7)], m, (x, y), n=8)
    save('lid', shade(shot('lid'), gain=1.1))
@piece
def guard():  # round the fire key: a thick plate with an opening cut in it
    fresh(140, 90); m = mat(.42, .45, bump=.5, scale=.35); rings(140, 90, 6, [(0, 0), (.5, 5), (2, 6.6), (4, 7), (8.5, 7), (10, 6.4), (11, 2), (11.3, -4)], m, close=False, angle=50); save('guard', shade(shot('guard'), flat=.5))
@piece
def screen():  # a picture tube in its rubber rim. The middle is glass, with the lamp above the desk in it
    fresh(160, 120); rings(160, 120, 14, [(0, 0), (.8, 4), (2.5, 6), (5, 6.6), (7, 6), (9, 3), (10.5, -2)], mat((.022, .021, .019), .42, bump=.5, scale=1.2), close=False, angle=70); a = shot('screen'); h, w = a.shape[:2]; y, x = np.mgrid[:h, :w] / 2.; inx, iny = np.minimum(x, 160 - x), np.minimum(y, 120 - y); qx, qy = 14 - inx, 14 - iny; d = 5 - np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) - np.minimum(np.maximum(qx, qy), 0) + 0.
    dark = np.exp(-np.clip(d, 0, 99) / 5) * .8 * (.45 + .55 * np.clip(1.6 - y / 50, 0, 1)); glow = np.clip((1 - (y - 9) / 34), 0, 1) ** 1.3 * .13 * np.clip(d / 3, 0, 1); g = np.dstack([np.where(glow > dark, .95, 0.)] * 3 + [np.abs(glow - dark) * (d > -3)]); save('screen', a + g * (1 - a[..., 3:]))
@piece
def gauge():  # a bolted ring with a black face sunk in it, and the glass on its own, to go over the needle
    sc = fresh(240, 240, 128); steel = mat((.30, .33, .32), .34, .85, bump=.15, scale=.5); disc(119, [(0, 0), (.5, 6), (2, 8.6), (5, 9.6), (8, 9.2), (10, 7), (11, 3)], steel, close=False, angle=60, n=48); disc(108.5, [(0, 3), (.5, 5.4), (2, 5.8), (3, 4.5), (4, -6)], mat(.014, .5), close=False, n=48); disc(106, [(0, -6), (40, -6)], mat((.012, .0115, .0105), .62, bump=.25, scale=2.), n=48); save('gauge', shot('gauge'), 84)
    h = 480; y, x = (np.mgrid[:h, :h] - 240) / 2.; r = np.hypot(x, y); ring = np.clip((104.5 - r) / 1.2, 0, 1); r2 = np.hypot(x + 6, y - 52); lamp = np.clip((r - 0) / 1, 0, 1) * np.clip((-y - 22 - .0035 * x * x + .12 * x) / 14, 0, 1) * np.clip((101 - r) / 2.5, 0, 1) * np.clip((r2 - 112) / 2.2, 0, 1) * .17
    rim = np.exp(-((r - 102) / 1.1) ** 2) * (.10 + .42 * np.clip(-(x * .4 + y * .9) / 104, 0, 1) ** 2 + .2 * np.clip((x * .5 + y * .85) / 104, 0, 1) ** 3); dust = gaussian_filter(rng.random((h, h)), 1); dust = np.clip((dust - .62) * 3, 0, .05); a = (lamp + rim + dust * .5) * ring; save('glass', np.dstack([np.ones((h, h))] * 3 + [np.clip(a, 0, 1)]), 60)
@piece
def ring():  # the rim of a round screen, and nothing inside it
    fresh(240, 240, 128); steel = mat((.30, .33, .32), .34, .85, bump=.15, scale=.5); disc(119, [(0, 0), (.5, 6), (2, 8.6), (5, 9.6), (8, 9.2), (10, 7), (11, 3)], steel, close=False, angle=60, n=48); disc(108.5, [(0, 3), (.5, 5.4), (3, 5.8), (6, 3), (7.5, -4)], mat(.014, .5), close=False, n=48)
    a = shot('ring'); h = 480; y, x = (np.mgrid[:h, :h] - 240) / 2.; r = np.hypot(x, y); g = np.clip((101 - r) / 2, 0, 1); lamp = np.clip((-y - 30 + .12 * x) / 40, 0, 1) * g * np.clip((np.hypot(x + 6, y - 46) - 105) / 8, 0, 1) * .16; dark = np.exp(-np.clip(101 - r, 0, 200) / 7) * .7 * (r < 102); o = np.dstack([np.where(lamp > dark, 1., 0.)] * 3 + [np.abs(lamp - dark)]); save('ring', a + o * (1 - a[..., 3:]))
@piece
def lamp():  # a jewelled lamp: a collar and a dome
    fresh(40, 40); disc(19.5, [(0, 0), (.3, 4), (1.5, 5.5), (3.5, 5.6), (5, 3), (5.4, 0)], mat((.12, .125, .12), .3, .8), close=False, n=30); a = shot('lamp'); bpy.ops.wm.read_factory_settings(use_empty=True); fresh(40, 40); disc(14.5, [(0, 0)] + [(14.5 - 14.5 * cos(t), 9 * sin(t)) for t in np.linspace(.1, 1.5, 14)], mat(.35, .12, coat=1.), n=30, angle=180); b = shade(shot('lamp2'), .42); save('lamp', a + b * (1 - a[..., 3:]))
@piece
def ball():  # the head of the gun's stick
    fresh(140, 140); disc(69, [(0, 0), (.4, 12), (3, 19), (8, 24), (16, 27), (26, 27.5), (40, 26.4), (55, 25.5), (68, 25.2)], mat(.42, .3, bump=.1, scale=.6, coat=.3), n=40, angle=180); save('ball', shade(shot('ball'), flat=.6))
@piece
def boot():  # the rubber bellows it stands in
    fresh(300, 300); pr = [(0, 0), (.5, 7), (3, 9), (9, 9), (11, 7), (12, 2)]; steel = mat((.30, .33, .32), .36, .8, bump=.15, scale=.4); disc(149, pr, steel, close=False, n=60, angle=60)
    for i in range(8): t = i * pi / 4 + .39; screw(cos(t) * 143.5, sin(t) * 143.5, 2.6, steel, i * 1.3)
    R = [(12, 2)]
    for i in range(6): b = 15 + i * 14; z = 2 + i * 5; R += [(b, z), (b + 3, z + 8), (b + 6.5, z + 9.5), (b + 10, z + 7), (b + 12.5, z + 3)]
    disc(149, R + [(110, 30)], mat((.028, .027, .025), .55, bump=.6, scale=.8), n=60, angle=180); save('boot', shot('boot'))
@piece
def plate():  # a cast name plate with a screw at each end, as shade
    fresh(160, 50); m = mat(.42, .42, .3, bump=.35, scale=.8, grain='brushed'); rings(160, 50, 3, [(0, 0), (.4, 2.6), (1.4, 3.6), (4, 3.6), (4.8, 2.6), (20, 2.6)], m, angle=40); [screw(x, 0, 4, m, .6 + x) for x in (-69, 69)]; save('plate', shade(shot('plate'), gain=1.1))
def heights(kind, N):
    c = lambda s: (lambda a: (a - a.mean()) / a.std())(gaussian_filter(rng.standard_normal((N, N)), s, mode='wrap'))
    if kind == 'hammered': h = np.abs(c(5.5)) ** .8 * 2.1 + c(13) * .35 + c(1) * .03
    if kind == 'enamel': h = c(4) * .16 + c(16) * .5 + c(60) * 1.2 + c(.8) * .02
    if kind == 'wrinkle': h = np.abs(c(1.3)) * .8 + np.abs(c(2.4)) * .7
    return h
def finish(kind, strength):
    """Paint seen close, as a square that repeats: made by lighting one with copies of itself all round."""
    N = 640; h = heights(kind, N); a, b = h.min(), h.max()
    fresh(320, 320, 48); i = bpy.data.images.new('h', N, N, float_buffer=True, is_data=True); v = np.ones((N, N, 4), np.float32); v[..., :3] = ((h - a) / (b - a))[..., None]; i.pixels.foreach_set(v.ravel()); i.pack()
    m = mat(.35, .38 if kind != 'wrinkle' else .6); N_, L = m.node_tree.nodes, m.node_tree.links; t = N_.new('ShaderNodeTexImage'); t.image = i; t.extension = 'REPEAT'; t.interpolation = 'Cubic'; g = N_.new('ShaderNodeNewGeometry'); mp = N_.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / 320,) * 3; b2 = N_.new('ShaderNodeBump'); b2.inputs['Distance'].default_value = (b - a) * strength; L.new(g.outputs['Position'], mp.inputs[0]); L.new(mp.outputs[0], t.inputs[0]); L.new(t.outputs[0], b2.inputs['Height']); L.new(b2.outputs[0], N_['Principled BSDF'].inputs['Normal'])
    rings(900, 900, 1, [(0, 0), (100, 0)], m); q = shot(kind)[..., :3] @ [.3, .59, .11]; q -= gaussian_filter(q, 60); w = np.abs(np.linspace(-1, 1, N)); q = q - q.mean(); k = .5 + q * (.16 / max(q.std(), .01)) * {'hammered': .17, 'enamel': .1, 'wrinkle': .24}[kind]
    save(kind, np.dstack([k] * 3), 72)
@piece
def hammered(): finish('hammered', 1.)
@piece
def enamel(): finish('enamel', 1.)
@piece
def wrinkle(): finish('wrinkle', .8)
def wear(name, under, metal, edge):
    """Where the paint has gone: chips down to the primer, a few through to the steel, and long scratches. Repeats every 800 pixels."""
    N = 1200; f = lambda s: (lambda a: (a - a.mean()) / a.std())(gaussian_filter(rng.standard_normal((N, N)), s, mode='wrap'))
    rough = f(2) * .35 + f(5) * .6 + f(12) * .8; where = f(70); chip = rough + where * 1.0 - 2.95; lines = np.zeros((N, N)); y, x = np.mgrid[:N, :N]
    for _ in range(26):
        a = rng.normal(.2, .5); l = rng.random() ** 2 * 190 + 20; px, py = rng.random(2) * N; dx, dy = (x - px + N / 2) % N - N / 2, (y - py + N / 2) % N - N / 2; u, v = dx * cos(a) + dy * sin(a), -dx * sin(a) + dy * cos(a); v = v + .0008 * u * u; lines = np.maximum(lines, np.exp(-(v / .8) ** 2) * (np.abs(u) < l / 2) * np.clip(1 - np.abs(u) / l * 2, 0, 1) ** .4 * rng.uniform(.15, .55))
    m = np.clip(chip * 6, 0, 1); deep = np.clip((chip - .42) * 5, 0, 1); gx, gy = np.gradient(gaussian_filter(m, .9)); lip = np.clip((gy * .5 + gx) * 2.6, -1, 1); col = np.array(under)[None, None] * (1 + f(3) * .09 + f(1) * .05)[..., None]; col = col * (1 - deep[..., None]) + np.array(metal) * (1 + f(1.2) * .12)[..., None] * deep[..., None]
    # the top edge of a chip is in shadow, the bottom edge catches the light
    col = col * (1 - np.clip(lip, 0, 1)[..., None] * .7) ; hi = np.clip(-lip, 0, 1) * .5; al = np.maximum(m, hi); col = col * m[..., None] + (1 - m[..., None]) * np.array([.88, .93, .9]); s = lines * (1 - al); col = np.where((lines > al)[..., None], .93, col); al = np.maximum(al, lines * .42); stain = np.clip(f(22) * .5 + f(6) * .2 - .55, 0, 1) * .16; dark = stain > al; col = np.where(dark[..., None], .06, col); al = np.maximum(al, stain); save(name, np.dstack([col, al]), 76, 80)
@piece
def wear_red(): wear('wear-red', (.40, .17, .11), (.33, .32, .30), 1)
@piece
def wear_blue(): wear('wear-blue', (.33, .36, .38), (.62, .64, .65), 1)
@piece
def edge():  # the rim of a steel panel: a folded edge that catches the light, worn bright, and a screw in each corner
    fresh(200, 200); m = mat(.42, .42, bump=.2, scale=.5); rings(200, 200, 5, [(0, -6), (.3, -1), (1.3, .5), (3, .8), (60, .8)], m, angle=60); st = mat((.34, .35, .34), .35, .85, bump=.5, scale=1.)
    a = shade(shot('edge'), gain=1.2); q = np.minimum(*[np.minimum(t, 399 - t) for t in np.mgrid[:400, :400]]); a[..., 3] *= np.clip((22 - q) / 8, 0, 1)
    fresh(200, 200)
    for i, (x, y) in enumerate(((-1, 1), (1, 1), (-1, -1), (1, -1))): disc(5.6, [(0, 0), (1, .05)], mat(.02, 1), (x * 91.5, y * 91.5), n=10); screw(x * 91.5, y * 91.5, 4.4, mat((.34, .35, .34), .35, .85, bump=.5, scale=1.), i * .9 + .4)
    b = shot('screws'); save('edge', b + a * (1 - b[..., 3:]) * 1.)
for n in (sys.argv[1].split(',') if len(sys.argv) > 1 else P): P[n]()
