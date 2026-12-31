"""Quick pictures of the ship. python look.py <file.blend|file.glb> <out-prefix> [views...]"""
import bpy, sys, math
from mathutils import Vector
src, out, *views = sys.argv[1:]
if src.endswith('blend'): bpy.ops.wm.open_mainfile(filepath=src)
else: bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.render.resolution_x, sc.render.resolution_y = 1500, 800
w = bpy.data.worlds.new('sky'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .65, .7, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .6; sc.world = w
l = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); l.data.energy = 3.2; l.data.angle = .02; l.data.color = (1, .88, .7); l.rotation_euler = Vector((-1, -1.3, -.95)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(l)
bpy.ops.mesh.primitive_plane_add(size=900); m = bpy.data.materials.new('sea'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.045, .08, .09, 1); b.inputs['Roughness'].default_value = .3; bpy.context.object.data.materials.append(m)
c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(c); sc.camera = c
V = {'bow': ((78, -42, 13), (2, 0, 7), 38), 'side': ((4, -115, 12), (4, 0, 8), 40), 'port': ((4, 115, 12), (4, 0, 8), 40), 'aft': ((-62, -38, 22), (-4, 0, 7), 38), 'deck': ((30, -14, 20), (13, 0, 5.5), 35), 'top': ((3, -30, 90), (3, 0, 0), 45), 'mast': ((26, -20, 20), (-2, 0, 13), 32), 'low': ((70, -60, 3), (8, 0, 5), 46), 'stern': ((-50, -12, 9), (-20, 0, 7), 32)}
for v in views or ['bow', 'aft']:
    p, t, f = V[v]; c.location = p; c.rotation_euler = (Vector(t) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); c.data.lens_unit = 'FOV'; c.data.angle = math.radians(f)
    sc.render.filepath = f'{out}-{v}.png'; bpy.ops.render.render(write_still=True)
