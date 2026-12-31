"""Bakes the dents into a normal map, cuts the ship into its moving parts and writes assets/models/<name>.glb."""
import sys, os, importlib, bpy, numpy as np
NAME = sys.argv[1] if len(sys.argv) > 1 else 'boat'; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); ship = importlib.import_module(NAME)
OUT = f'{HERE}/out/{NAME}'; os.makedirs(OUT, exist_ok=True)
GLB = f'{HERE}/../../assets/models/{NAME}.glb'; bpy.ops.wm.open_mainfile(filepath=OUT + '/ship.blend'); sc = bpy.context.scene; ob = bpy.data.objects['Ship']; me = ob.data; bpy.context.view_layer.objects.active = ob; ob.select_set(True)
load = lambda n, cs: (lambda im: (setattr(im.colorspace_settings, 'name', cs), im)[1])(bpy.data.images.load(f'{OUT}/{n}.png'))
mat = bpy.data.materials.new('ship'); mat.use_nodes = True; mat.use_backface_culling = True; me.materials.append(mat); N, L = mat.node_tree.nodes, mat.node_tree.links; bs = N['Principled BSDF']
if '--keep-normal' not in sys.argv:
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; h = N.new('ShaderNodeTexImage'); h.image = load('height', 'Non-Color'); b = N.new('ShaderNodeBump'); b.inputs['Distance'].default_value = .11; b.inputs['Strength'].default_value = 1; bv = N.new('ShaderNodeBevel'); bv.samples = 6; bv.inputs[0].default_value = .05
    L.new(h.outputs[0], b.inputs['Height']); L.new(bv.outputs[0], b.inputs['Normal']); L.new(b.outputs[0], bs.inputs['Normal']); t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.new('normal', 1024, 1024, alpha=False); t.image.colorspace_settings.name = 'Non-Color'; N.active = t; sc.render.bake.margin = 4
    bpy.ops.object.bake(type='NORMAL'); t.image.filepath_raw = OUT + '/normal.png'; t.image.file_format = 'PNG'; t.image.save(); [N.remove(q) for q in (h, b, bv, t)]
def tex(n, cs): q = N.new('ShaderNodeTexImage'); q.image = load(n, cs); return q
L.new(tex('colour', 'sRGB').outputs[0], bs.inputs['Base Color']); nm = N.new('ShaderNodeNormalMap'); L.new(tex('normal', 'Non-Color').outputs[0], nm.inputs['Color']); L.new(nm.outputs[0], bs.inputs['Normal'])
sp = N.new('ShaderNodeSeparateColor'); L.new(tex('orm', 'Non-Color').outputs[0], sp.inputs[0]); L.new(sp.outputs[1], bs.inputs['Roughness']); L.new(sp.outputs[2], bs.inputs['Metallic'])
g = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree'); g.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat'); gn = N.new('ShaderNodeGroup'); gn.node_tree = g; L.new(sp.outputs[0], gn.inputs[0])
if not ship.PIVOT: ship.build()   # a set of pieces only knows its parts once it's built
# cut into parts, each turning about its own hinge
parts = list(ship.PIVOT); tag = np.array([a.value for a in me.attributes['part'].data]); B = lambda p: (p[0], -p[2], p[1]); made = {}
for i, name in enumerate(parts):
    o = ob.copy(); o.data = me.copy(); sc.collection.objects.link(o); o.name = o.data.name = name; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    sel = tag != i; o.data.polygons.foreach_set('select', sel); bpy.context.tool_settings.mesh_select_mode = (False, False, True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.delete(type='FACE'); bpy.ops.object.mode_set(mode='OBJECT')
    piv = B(ship.PIVOT[name]); [setattr(v, 'co', [v.co[k] - piv[k] for k in range(3)]) for v in o.data.vertices]; o.location = piv; made[name] = o
    for a in ('paint', 'part', 'thin'): o.data.attributes.remove(o.data.attributes[a])
bpy.data.objects.remove(ob); at = lambda n: ship.PIVOT[n]
for n, p in ship.PARENT.items(): made[n].parent = made[p]; made[n].location = B([a - b for a, b in zip(at(n), at(p))])
for n, (q, p) in ship.EMPTY.items(): e = bpy.data.objects.new(n, None); sc.collection.objects.link(e); e.parent = made[p]; e.location = B([a - b for a, b in zip(q, at(p))])
bpy.ops.export_scene.gltf(filepath=GLB, export_format='GLB', export_image_format='WEBP', export_image_quality=84, export_yup=True, export_attributes=False, export_animations=False, export_normals=True, export_tangents=False)
print(NAME, os.path.getsize(GLB) // 1024, 'KB', {n: len(o.data.polygons) for n, o in made.items()})
