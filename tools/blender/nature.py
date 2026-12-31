"""Trees and boulders for the coast. python nature.py
Writes assets/models/trees.glb (four trees and two boulders, coloured point by point, no pictures) for what is close, and
trees.webp (a flat picture of each tree, side by side) for the thousands further off. Every tree is 1 m tall, foot at y = 0."""
import bpy, math, os, random, numpy as np
from mathutils import Vector, noise
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = HERE + '/../../assets/models/'; TMP = HERE + '/out/nature/'; os.makedirs(TMP, exist_ok=True)
R = random.Random(5); rr = R.uniform; hx = lambda h: [((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (1, 3, 5)]
mixc = lambda a, b, t: [p + (q - p) * max(0, min(1, t)) for p, q in zip(hx(a), hx(b))]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
class Mesh:
    def __init__(s): s.v, s.c, s.f = [], [], []
    def add(s, pts, cols, faces): b = len(s.v); s.v += pts; s.c += cols; s.f += [[b + i for i in f] for f in faces]
    def make(s, name):
        me = bpy.data.meshes.new(name); me.from_pydata([(x, -z, y) for x, y, z in s.v], [], s.f); me.update(); a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for i, c in enumerate(s.c): a.data[i].color = (*c, 1)
        o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(mat); me.shade_smooth(); return o
mat = bpy.data.materials.new('leaf'); mat.use_nodes = True; N = mat.node_tree.nodes; q = N.new('ShaderNodeVertexColor'); q.layer_name = 'Col'; mat.node_tree.links.new(q.outputs[0], N['Principled BSDF'].inputs['Base Color']); N['Principled BSDF'].inputs['Roughness'].default_value = 1
def trunk(m, r, top, lean=0., col=('#3b2f24', '#5d4c3a')):
    n = 5; pts = [(math.cos(i * 6.283 / n) * r * k + lean * y, y, math.sin(i * 6.283 / n) * r * k) for y, k in ((-.03, 1.25), (top, .45)) for i in range(n)]; m.add(pts, [hx(col[0])] * n + [hx(col[1])] * n, [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)])
def tier(m, y0, y1, r, n, dark, tip, cx=0., cz=0.):
    """One ring of drooping branches: long and short points in turn, dark inside, light at the tips."""
    a0 = rr(0, 6.283); pts, cols = [(cx, y1, cz)], [mixc(dark, tip, .45)]
    for i in range(n * 2):
        a = a0 + i * math.pi / n + rr(-.12, .12); k = rr(.86, 1.12) if i % 2 == 0 else rr(.52, .66); pts.append((cx + math.cos(a) * r * k, y0 + (rr(-.01, .012) if i % 2 == 0 else (y1 - y0) * .22), cz + math.sin(a) * r * k)); cols.append(mixc(dark, tip, 1.0 if i % 2 == 0 else .25))
    pts.append((cx, y0 + (y1 - y0) * .3, cz)); cols.append(mixc(dark, '#000000', .55)); k = n * 2; m.add(pts, cols, [(0, 1 + (i + 1) % k, 1 + i) for i in range(k)] + [(k + 1, 1 + i, 1 + (i + 1) % k) for i in range(k)])
def clump(m, c, r, dark, tip, squash=.8, sub=1):
    """A lump of leaves: a dented ball, light on top and dark below."""
    import bmesh; b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=sub, radius=1); pts, cols = [], []
    for v in b.verts:
        p = v.co; k = r * (1 + .5 * noise.noise(p * 1.7 + Vector(c) * 9)) * (rr(.8, 1.16) if sub > 1 else 1); pts.append((c[0] + p.x * k, c[1] + p.y * k * squash, c[2] + p.z * k)); cols.append(mixc(dark, tip, .42 + .5 * p.y + rr(-.22, .3)))
    m.add(pts, cols, [[v.index for v in f.verts][::1] for f in b.faces]); b.free()
def fir():
    m = Mesh(); trunk(m, .022, .5); n = 7
    for i in range(n): t = i / (n - 1); y = .1 + .74 * t ** .92; tier(m, y, min(1, y + .27 - .09 * t), .205 * (1 - t) ** .85 + .035, 7 if i < 4 else 5, '#16261b', mixs('#3f5a35', '#587045', t), rr(-.006, .006), rr(-.006, .006))
    return m
mixs = lambda a, b, t: '#' + ''.join('%02x' % int(int(a[i:i + 2], 16) * (1 - t) + int(b[i:i + 2], 16) * t) for i in (1, 3, 5))
def pine():  # a coast pine: bare leaning trunk, flat crown
    m = Mesh(); trunk(m, .026, .8, .07, ('#4a3325', '#8a5f42'))
    for x, y, z, r in ((.05, .86, 0, .19), (.19, .77, .07, .13), (-.12, .75, -.07, .13), (.03, .7, .15, .11), (.09, .72, -.16, .115)): clump(m, (x, y, z), r, '#1f3020', '#6d8648', .55, 2)
    return m
def oak():
    m = Mesh(); trunk(m, .035, .45, .02)
    for x, y, z, r in ((.02, .74, 0, .25), (.2, .57, .06, .19), (-.18, .6, -.08, .2), (0, .5, .17, .17)): clump(m, (x, y, z), r, '#2b331b', '#86833f', .9, 2)
    return m
def bush():
    m = Mesh()
    for x, y, z, r in ((0, .5, 0, .5), (.5, .32, .14, .38), (-.45, .34, .2, .4), (.05, .3, -.46, .36)): clump(m, (x, y, z), r, '#262b17', '#747440', .9, 2 if r > .45 else 1)
    return m
def boulder(seed, flat):
    import bmesh; b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=2, radius=1); m = Mesh(); pts, cols = [], []; s = Vector((seed * 7.1, seed * 3.3, 1)); cuts = [Vector((rr(-1, 1), rr(-.4, 1), rr(-1, 1))).normalized() for _ in range(9)]
    for v in b.verts:
        p = v.co.copy()
        for c in cuts:
            d = p.dot(c) - rr(.6, .62)
            if d > 0: p -= c * d
        p *= 1 + .16 * noise.noise(p * 2 + s); pts.append((p.x, p.y * flat, p.z)); cols.append([1, 1, 1])
    m.add(pts, cols, [[v.index for v in f.verts] for f in b.faces]); return m
trees = [f().make(n) for n, f in (('fir', fir), ('pine', pine), ('oak', oak), ('bush', bush))]; rocks = [boulder(i, f).make(f'boulder_{i}') for i, f in ((0, .75), (1, 1.1))]
# the clumps come out of Blender the other way up from ours, so make every face look outwards
for o in trees + rocks: bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
for o in rocks + trees[1:]:
    bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
print({o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in trees + rocks})
bpy.ops.export_scene.gltf(filepath=OUT + 'trees.glb', export_format='GLB', export_yup=True, export_animations=False, export_vertex_color='ACTIVE', export_materials='EXPORT'); print(os.path.getsize(OUT + 'trees.glb') // 1024, 'KB')
# the flat pictures: lit softly from above, so the game's own light can do the rest
P = 256; sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = P * 2; sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.color_mode = 'RGBA'
w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .8; sc.world = w; s = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); s.data.energy = 1.2; s.rotation_euler = (.5, .35, 0); sc.collection.objects.link(s)
c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; c.data.type = 'ORTHO'; sheet = Image.new('RGBA', (P * 4, P))
for o in rocks: o.hide_render = True
for i, o in enumerate(trees):
    for q in trees: q.hide_render = q is not o
    size = 1.04 if o.name != 'bush' else 2.0; c.data.ortho_scale = size; c.location = (0, -5, size / 2 - .02); c.rotation_euler = (math.pi / 2, 0, 0); sc.render.filepath = TMP + o.name + '.png'; bpy.ops.render.render(write_still=True); a = np.asarray(Image.open(TMP + o.name + '.png').convert('RGBA')).astype(float) / 255
    # fill the see-through part with the tree's own colour, so no pale rim shows when it is drawn small
    m = a[..., 3] > .5; fill = a[..., :3][m].mean(0); a[..., :3] = a[..., :3] * a[..., 3:] + fill * (1 - a[..., 3:]); sheet.paste(Image.fromarray((a * 255).astype(np.uint8)).resize((P, P), Image.LANCZOS), (i * P, 0))
sheet.save(OUT + 'trees.webp', quality=86, method=6, exact=True); print(os.path.getsize(OUT + 'trees.webp') // 1024, 'KB')
b = Image.new('RGB', sheet.size, '#8a8a6a'); b.paste(sheet, (0, 0), sheet); b.save('/tmp/trees.png')
