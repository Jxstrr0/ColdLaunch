"""Boulders for the coast. python nature.py
Writes assets/models/trees.glb: two boulders with no picture of their own (ground.js paints them). The trees are in trees.py."""
import bpy, math, os, random, numpy as np
from mathutils import Vector, noise
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = HERE + '/../../assets/models/'; TMP = HERE + '/out/nature/'; os.makedirs(TMP, exist_ok=True)
R = random.Random(5); rr = R.uniform; hx = lambda h: [((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (1, 3, 5)]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
class Mesh:
    def __init__(s): s.v, s.c, s.f = [], [], []
    def add(s, pts, cols, faces): b = len(s.v); s.v += pts; s.c += cols; s.f += [[b + i for i in f] for f in faces]
    def make(s, name):
        me = bpy.data.meshes.new(name); me.from_pydata([(x, -z, y) for x, y, z in s.v], [], s.f); me.update(); a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for i, c in enumerate(s.c): a.data[i].color = (*c, 1)
        o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(mat); me.shade_smooth(); return o
mat = bpy.data.materials.new('leaf'); mat.use_nodes = True; N = mat.node_tree.nodes; q = N.new('ShaderNodeVertexColor'); q.layer_name = 'Col'; mat.node_tree.links.new(q.outputs[0], N['Principled BSDF'].inputs['Base Color']); N['Principled BSDF'].inputs['Roughness'].default_value = 1
def boulder(seed, flat):
    import bmesh; b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=2, radius=1); m = Mesh(); pts, cols = [], []; s = Vector((seed * 7.1, seed * 3.3, 1)); cuts = [Vector((rr(-1, 1), rr(-.4, 1), rr(-1, 1))).normalized() for _ in range(9)]
    for v in b.verts:
        p = v.co.copy()
        for c in cuts:
            d = p.dot(c) - rr(.6, .62)
            if d > 0: p -= c * d
        p *= 1 + .16 * noise.noise(p * 2 + s); pts.append((p.x, p.y * flat, p.z)); cols.append([1, 1, 1])
    m.add(pts, cols, [[v.index for v in f.verts] for f in b.faces]); return m
rocks = [boulder(i, f).make(f'boulder_{i}') for i, f in ((0, .75), (1, 1.1))]
# they come out of Blender the other way up from ours, so make every face look outwards
for o in rocks: bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
for o in rocks:
    bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
print({o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in rocks})
bpy.ops.export_scene.gltf(filepath=OUT + 'trees.glb', export_format='GLB', export_yup=True, export_animations=False, export_materials='EXPORT'); print(os.path.getsize(OUT + 'trees.glb') // 1024, 'KB')
