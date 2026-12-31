"""Builds the ship in headless Blender, unwraps it and bakes the maps that paint.py turns into rust and paint."""
import sys, os, math, importlib, numpy as np, bpy
NAME = sys.argv[1] if len(sys.argv) > 1 else 'boat'; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); ship = importlib.import_module(NAME)
OUT = f'{HERE}/out/{NAME}'; os.makedirs(OUT, exist_ok=True)
import shapes as S
SIZE = 2048; STRIP = .03
ship.build()
parts = list(ship.PIVOT); print('points', len(S.V), 'triangles', sum(len(f) - 2 for f in S.F))
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
me = bpy.data.meshes.new('Ship'); me.from_pydata([(x, -z, y) for x, y, z in S.V], [], S.F); ob = bpy.data.objects.new('Ship', me); sc.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
for n, v in (('paint', S.PAINT), ('part', [parts.index(p) for p in S.PART]), ('thin', [int(t) for t in S.THIN])): a = me.attributes.new(n, 'INT', 'FACE'); a.data.foreach_set('value', v)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.0005); bpy.ops.mesh.dissolve_degenerate(threshold=.0005); bpy.ops.object.mode_set(mode='OBJECT')
# Throw away faces nobody can ever see, such as the ends of parts buried inside others. Lids, guns and radar move, so they never hide anything.
import random; from mathutils import Vector; from mathutils.bvhtree import BVHTree
random.seed(3); me = ob.data; pt = [a.value for a in me.attributes['part'].data]; th = [a.value for a in me.attributes['thin'].data]; still = {parts.index(p) for p in getattr(ship, 'FIXED', parts[:1])}; fixed = [p for p in me.polygons if pt[p.index] in still and not th[p.index]]; land = ship.LOOK.get('ground')
nv = len(me.vertices); far = [Vector((a * 900, b * 900, -.02)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]   # the ground hides what is under it
tree = BVHTree.FromPolygons([v.co for v in me.vertices] + far, [p.vertices[:] for p in fixed] + ([[nv, nv + 1, nv + 2, nv + 3]] if land else [])); dirs = [Vector([random.gauss(0, 1) for _ in range(3)]).normalized() for _ in range(110)]
def seen(p):
    vs = [me.vertices[v].co for v in p.vertices]
    mid = p.center; off = .004 + 1.2 * max(abs((v - mid).dot(p.normal)) for v in vs)  # a bent face must not hide itself
    near = [v.lerp(mid, min(.4, r / max(.01, (mid - v).length))) for v in vs for r in (.06, .4)]  # corners first: a big roof may only show at its rim
    for k in range(len(near) + 3 + min(9, int(p.area * 2))):
        w = [random.random() ** 2 + .02 for _ in vs];  q = (near[k] if k < len(near) else sum((v * a for v, a in zip(vs, w)), Vector()) / sum(w)) + p.normal * off
        for d in dirs:
            if d.dot(p.normal) > .02 and tree.ray_cast(q, d, 80)[0] is None: return True
    return False
gone = [p.index for p in fixed if not seen(p)]
for p in me.polygons: p.select = False
for i in gone: me.polygons[i].select = True
bpy.context.tool_settings.mesh_select_mode = (False, False, True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.delete(type='FACE'); bpy.ops.object.mode_set(mode='OBJECT'); print('hidden faces removed', len(gone))
me = ob.data; bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38))
# Unwrap everything that gets its own texture space, then give thin things a strip of plain paint along the top.
me.uv_layers.new(name='uv'); face = lambda n: [a.value for a in me.attributes[n].data]  # copied, as Blender moves these around
th, pa, pt = face('thin'), face('paint'), face('part')
bpy.ops.object.mode_set(mode='OBJECT')
for p in me.polygons: p.select = not th[p.index]
bpy.context.tool_settings.mesh_select_mode = (False, False, True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.0012, area_weight=0, correct_aspect=True, scale_to_bounds=False)
bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
uv = me.uv_layers['uv'].data  # sharper paint where the camera looks (the launcher), softer under the water
for p in me.polygons:
    vs = [me.vertices[v].co for v in p.vertices]; k = 1.7 if parts[pt[p.index]].startswith('hatch') or ship.sharp(vs) else .5 if all(v.z < -.7 for v in vs) else 1
    if hasattr(ship, 'density'): k = ship.density(parts[pt[p.index]], S.PAINTS[pa[p.index]])
    if k != 1 and not th[p.index]:
        for i in p.loop_indices: uv[i].uv = uv[i].uv * k
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=.0012, rotate=True, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
uv = me.uv_layers['uv'].data; n = len(S.PAINTS)
u = np.array([uv[i].uv[:] for p in me.polygons if not th[p.index] for i in p.loop_indices]); lo, hi = u.min(0), u.max(0); k = min(1 / (hi[0] - lo[0]), (1 - STRIP) / (hi[1] - lo[1])); print('uv bounds', lo, hi)
for p in me.polygons:
    for j, i in enumerate(p.loop_indices):
        if th[p.index]: c = (pa[p.index] + .15 + .7 * ((p.index * .37 + j * .13) % 1)) / n; uv[i].uv = (c, 1 - STRIP * (.3 + .4 * ((p.index * .61 + j * .4) % 1)))
        else: uv[i].uv = ((uv[i].uv[0] - lo[0]) * k, (uv[i].uv[1] - lo[1]) * k)
area = sum(p.area for p in me.polygons if not th[p.index]); print('area', area)
bpy.ops.wm.save_as_mainfile(filepath=OUT + '/ship.blend')
if '--shape' in sys.argv: sys.exit()   # just the shape, to look at
# Bakes: where each pixel sits on the ship, which way it faces, which paint, how worn its edges are, how sheltered it is.
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; mat = bpy.data.materials.new('bake'); mat.use_nodes = True; me.materials.append(mat); nt = mat.node_tree; N = nt.nodes; N.clear(); L = nt.links
out = N.new('ShaderNodeOutputMaterial'); em = N.new('ShaderNodeEmission'); L.new(em.outputs[0], out.inputs[0]); tex = N.new('ShaderNodeTexImage'); N.active = tex
def bake(name, size=SIZE, kind='EMIT', spp=1, margin=6):
    im = bpy.data.images.new(name, size, size, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'; tex.image = im; sc.cycles.samples = spp; sc.render.bake.margin = margin; sc.render.bake.use_clear = True
    bpy.ops.object.bake(type=kind); a = np.empty(size * size * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(size, size, 4)[..., :3]; np.save(f'{OUT}/{name}.npy', a.astype(np.float32)); print('baked', name, a.min(), a.max(), flush=True)
geo = N.new('ShaderNodeNewGeometry'); vm = N.new('ShaderNodeVectorMath'); vm.operation = 'MULTIPLY_ADD'; L.new(vm.outputs[0], em.inputs[0])
vm.inputs[1].default_value = (.5 / ship.LOOK.get('span', 50),) * 3; vm.inputs[2].default_value = (.5,) * 3; L.new(geo.outputs['Position'], vm.inputs[0]); bake('pos')
vm.inputs[1].default_value = (.5,) * 3; L.new(geo.outputs['True Normal'], vm.inputs[0]); bake('nor')
at = N.new('ShaderNodeAttribute'); at.attribute_name = 'paint'; ad = N.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = 1 / 32; ad.inputs[2].default_value = 1 / 32; L.new(at.outputs['Fac'], ad.inputs[0]); L.new(ad.outputs[0], em.inputs[0]); bake('id')
bv = N.new('ShaderNodeBevel'); bv.samples = 8; bv.inputs[0].default_value = .16; dt = N.new('ShaderNodeVectorMath'); dt.operation = 'DOT_PRODUCT'; L.new(bv.outputs[0], dt.inputs[0]); L.new(geo.outputs['Normal'], dt.inputs[1]); L.new(dt.outputs['Value'], em.inputs[0]); bake('edge', spp=12)
# Lift the lids for the shade bake, or their undersides would come out black.
w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = 5
co = {}
for p in me.polygons:
    if parts[pt[p.index]].startswith('hatch'):
        for v in p.vertices: co[v] = me.vertices[v].co.copy()
for v, c in co.items(): me.vertices[v].co.z = c.z + 3
if land: bpy.ops.mesh.primitive_plane_add(size=1800); bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
bake('ao', 1024, 'AO', 40)
