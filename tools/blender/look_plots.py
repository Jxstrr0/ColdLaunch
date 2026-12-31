"""Small pictures of every piece on its own plot. python look_plots.py <name> <out.jpg> [piece ...]   Faces seen from behind show red."""
import bpy, sys, os, math, importlib
from mathutils import Vector; from PIL import Image
NAME, out, *only = sys.argv[1:]; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); ship = importlib.import_module(NAME); ship.build()
bpy.ops.wm.open_mainfile(filepath=f'{HERE}/out/{NAME}/ship.blend'); sc = bpy.context.scene; ob = bpy.data.objects['Ship']; me = ob.data
sc.render.engine = 'CYCLES'; sc.cycles.samples = 10; sc.render.resolution_x, sc.render.resolution_y = 560, 400; sc.cycles.max_bounces = 2; sc.render.use_persistent_data = True
m = bpy.data.materials.new('m'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; g = N.new('ShaderNodeNewGeometry'); mx = N.new('ShaderNodeMixShader'); e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = (1, 0, 0, 1)
tex = f'{HERE}/out/{NAME}/colour.png'
if os.path.exists(tex): t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(tex); L.new(t.outputs[0], N['Principled BSDF'].inputs['Base Color'])
L.new(g.outputs['Backfacing'], mx.inputs[0]); L.new(N['Principled BSDF'].outputs[0], mx.inputs[1]); L.new(e.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], N['Material Output'].inputs[0]); me.materials.clear(); me.materials.append(m)
w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.6, .7, .75, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .7; sc.world = w
s = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); s.data.energy = 3; s.rotation_euler = Vector((1, -.7, -1)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(s); bpy.ops.mesh.primitive_plane_add(size=1800); q = bpy.data.materials.new('q'); q.use_nodes = True; q.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.24, .21, .1, 1); bpy.context.object.data.materials.append(q)
c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; c.data.lens_unit = 'FOV'; c.data.angle = math.radians(40); ims = []
P = only or [p for p in ship.PIVOT if p not in ship.PARENT]
for p in P:
    x, _, z = ship.PIVOT[p]; vs = [(ship.S.V[i][0] - x, ship.S.V[i][1], ship.S.V[i][2] - z) for f, q in zip(ship.S.F, ship.S.PART) if q == p for i in f]; r = max(6, max(math.hypot(a, b) for a, _, b in vs)); h = max(b for _, b, _ in vs); r = max(r, h * .8)
    t = Vector((x, -z, h * .4)); c.location = t + Vector((-1.5, 1.05 if '_w' not in p else 1.0, .85)) * r * 1.18; c.rotation_euler = (t - c.location).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = '/tmp/plot'+str(os.getpid())+'.png'; bpy.ops.render.render(write_still=True); ims.append(Image.open('/tmp/plot'+str(os.getpid())+'.png').convert('RGB').copy())
k = 4; S = Image.new('RGB', (560 * k, 400 * -(-len(ims) // k))); [S.paste(i, (560 * (j % k), 400 * (j // k))) for j, i in enumerate(ims)]; S.save(out, quality=88); print([f'{j}:{p}' for j, p in enumerate(P)])
