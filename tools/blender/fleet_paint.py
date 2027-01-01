"""Paint, rust and grime: works out one picture for the whole ship and saves the ship as a .glb the game can load.

    python fleet_paint.py cruiser      builds one ship into assets/models/
    python fleet_paint.py all          builds every ship

Needs Blender as a Python module: pip install bpy==5.3.1 (Python 3.13).
"""
import sys, os, math, importlib, time
import bpy
import numpy as np

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'models')
STRIP, SLOTS = .02, 32  # the bottom of the picture holds plain swatches for rails, wires and glass, 32 across
rgb = lambda h: [((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) > 10 else int(h[i:i + 2], 16) / 3294.6 for i in (1, 3, 5)]


def unwrap(ship, size):
    obs = [o for o in ship.objects.values() if o.type == 'MESH']
    for o in bpy.context.scene.objects: o.select_set(False)
    for o in obs:
        o.data.uv_layers.new(name='uv')
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='DESELECT')
    bpy.ops.object.mode_set(mode='OBJECT')
    thin = {}
    for o in obs:
        t = np.zeros(len(o.data.polygons), np.int32)
        o.data.attributes['thin'].data.foreach_get('value', t)
        thin[o] = t.astype(bool)
        o.data.polygons.foreach_set('select', ~thin[o])
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_mode(type='FACE')
    bpy.ops.uv.smart_project(angle_limit=math.radians(50), margin_method='FRACTION', island_margin=2.5 / size, area_weight=.2, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    assert len(ship.order) <= SLOTS
    for o in obs:
        uv = o.data.uv_layers['uv'].data
        a = np.zeros(len(uv) * 2, np.float32)
        uv.foreach_get('uv', a)
        a = a.reshape(-1, 2)
        a[:, 1] = STRIP + a[:, 1] * (1 - STRIP)
        for p in o.data.polygons:
            if thin[o][p.index]: a[p.loop_start:p.loop_start + p.loop_total] = ((p.material_index + .5) / SLOTS, STRIP * .4)
        uv.foreach_set('uv', a.ravel())
    return obs


def weathered(m, name, colour, rust, img):
    """One paint: base colour, uneven fading, plate seams, chipped edges, rust runs and shade in the corners."""
    t = m.node_tree
    t.nodes.clear()
    def N(kind, **settings):
        n = t.nodes.new('ShaderNode' + kind)
        for k, v in settings.items(): setattr(n, k, v)
        return n
    J = lambda a, b: t.links.new(a, b)
    def put(sock, v):
        if hasattr(v, 'links') or hasattr(v, 'is_output'): J(v, sock)
        else: sock.default_value = v
    def calc(op, a, b=0., c=0.):
        n = N('Math', operation=op, use_clamp=False)
        for i, v in enumerate((a, b, c)): put(n.inputs[i], v)
        return n.outputs[0]
    def ramp(v, lo, hi):
        n = N('MapRange', interpolation_type='SMOOTHSTEP')
        put(n.inputs[0], v)
        n.inputs[1].default_value, n.inputs[2].default_value = lo, hi
        return n.outputs[0]
    def mix(k, a, b, blend='MIX'):
        n = N('Mix', data_type='RGBA', blend_type=blend, clamp_factor=True)
        put(n.inputs[0], k)
        for i, v in ((6, a), (7, b)): put(n.inputs[i], v if hasattr(v, 'links') else (*v, 1))
        return n.outputs[2]
    pos = N('TexCoord').outputs['Object']
    def noise(scale, size=(1, 1, 1), detail=5, rough=.6):
        v = N('Mapping')
        J(pos, v.inputs[0])
        v.inputs['Scale'].default_value = size
        n = N('TexNoise')
        J(v.outputs[0], n.inputs['Vector'])
        n.inputs['Scale'].default_value, n.inputs['Detail'].default_value, n.inputs['Roughness'].default_value = scale, detail, rough
        return n.outputs[0]
    xyz = N('SeparateXYZ')
    J(pos, xyz.inputs[0])
    x, y, up = xyz.outputs
    nrm = N('SeparateXYZ')
    J(N('NewGeometry').outputs['True Normal'], nrm.inputs[0])
    wall = calc('SUBTRACT', 1, calc('ABSOLUTE', nrm.outputs[2]))
    def shade(dist, samples=12):
        n = N('AmbientOcclusion', samples=samples, only_local=False)
        n.inputs['Distance'].default_value = dist
        return n.outputs['AO']
    base = rgb(colour)
    c = mix(ramp(noise(.18), .35, .68), base, [q * .86 for q in base])                 # big faded patches
    c = mix(calc('MULTIPLY', ramp(noise(1.3, (1, 1, .22)), .5, .75), .3), c, [min(1, q * 1.18 + .01) for q in base])
    # (The seams between plates are drawn in the game, by src/world/paint.js, where they stay sharp.)
    if name == 'floor':
        c = mix(calc('MULTIPLY', ramp(noise(.5), .52, .72), .55), c, [.22, .2, .17])        # worn paths
    # Edges rubbed bare, then rust that starts there and runs down
    bev = N('Bevel', samples=6)
    bev.inputs[0].default_value = .16
    dot = N('VectorMath', operation='DOT_PRODUCT')
    J(bev.outputs[0], dot.inputs[0])
    J(N('NewGeometry').outputs['Normal'], dot.inputs[1])
    edge = calc('MULTIPLY', ramp(calc('SUBTRACT', 1, dot.outputs['Value']), .015, .12), ramp(noise(1.1), .42, .62))
    if name not in ('glass', 'lid', 'longlid', 'cap', 'low'):
        c = mix(calc('MULTIPLY', edge, .35), c, [min(1, q * 1.5 + .03) for q in base])
    if name not in ('glass', 'room') and rust:
        runs = calc('MULTIPLY', ramp(noise(1.5, (1, 1, .07), 4, .55), .57, .74), ramp(noise(.13), .4, .62))
        spots = ramp(noise(2.2, detail=9, rough=.72), .66, .76)
        scabs = calc('MULTIPLY', ramp(noise(.55, (1, 1, .6), 8, .68), .6, .68), ramp(noise(.11), .5, .62))
        spots = calc('MAXIMUM', spots, scabs)
        low = calc('MULTIPLY', ramp(calc('MULTIPLY', up, -1), -2.6, -.4), ramp(noise(.8, (1, 1, .3)), .42, .62)) if name in ('side', 'boot') else 0.
        r = calc('MAXIMUM', calc('MULTIPLY', runs, calc('MULTIPLY', wall, .8)), calc('MAXIMUM', calc('MULTIPLY', spots, .7), calc('MAXIMUM', calc('MULTIPLY', edge, .55), calc('MULTIPLY', low, .6))))
        r = calc('MULTIPLY', r, rust)
        brown = mix(noise(3), [.13, .045, .02], [.3, .12, .045])
        c = mix(r, c, brown)
    if name in ('side', 'low', 'boot'):
        weed = calc('MULTIPLY', calc('SUBTRACT', 1, ramp(calc('ABSOLUTE', calc('ADD', up, .3)), .1, 1.1)), ramp(noise(.9, (1, 1, .5)), .4, .65))
        c = mix(calc('MULTIPLY', weed, .35), c, [.09, .12, .06])
    over = N('AmbientOcclusion', samples=8, only_local=False)   # dirt and rust below anything that sticks out
    over.inputs['Distance'].default_value = 2.2
    lean = N('VectorMath', operation='ADD')
    J(N('NewGeometry').outputs['Normal'], lean.inputs[0])
    lean.inputs[1].default_value = (0, 0, 1.4)
    J(lean.outputs[0], over.inputs['Normal'])
    drip = calc('MULTIPLY', calc('MULTIPLY', ramp(over.outputs['AO'], .8, .3), wall), ramp(noise(1.7, (1, 1, .06), 4), .42, .62))
    c = mix(calc('MULTIPLY', drip, .2 + .3 * min(1., rust)), c, mix(min(1., rust * .8), [.1, .1, .095], [.17, .07, .035]))
    near, far = shade(1.1), shade(7, 16)
    c = mix(1., c, mix(ramp(near, .1, .95), [.42, .42, .44], [1, 1, 1]), 'MULTIPLY')
    c = mix(1., c, mix(ramp(far, .1, .9), [.5, .53, .57], [1, 1, 1]), 'MULTIPLY')
    e, o, tex = N('Emission'), N('OutputMaterial'), N('TexImage', image=img)
    J(c, e.inputs[0]); J(e.outputs[0], o.inputs[0])
    t.nodes.active = tex


def bake(ship, size, rust, samples=6):
    obs = unwrap(ship, size)
    img = bpy.data.images.new(ship.name, size, size)
    mats = obs[0].data.materials
    for m, name in zip(mats, ship.order):
        weathered(m, name, ship.colours[name], rust * ship.rusty.get(name, 1), img)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = samples
    sc.cycles.use_denoising = False
    sc.render.bake.margin = 2  # wider than this and one piece's paint spills onto the next
    sc.render.bake.margin_type = 'EXTEND'
    bpy.ops.object.bake(type='EMIT', use_clear=True)
    a = np.zeros(size * size * 4, np.float32)
    img.pixels.foreach_get(a)
    a = a.reshape(size, size, 4)
    n, rows = SLOTS, int(size * STRIP * .8)
    to = lambda q: 1.055 * q ** (1 / 2.4) - .055
    for i, name in enumerate(ship.order):
        a[:rows, i * size // n:(i + 1) * size // n, :3] = [to(max(q * .8, .001)) for q in rgb(ship.colours[name])]
    a[..., 3] = 1
    img.pixels.foreach_set(a.ravel())
    img.update()
    # One plain material for the finished file
    m = bpy.data.materials.new(ship.name)
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Roughness'].default_value, p.inputs['Metallic'].default_value = .78, 0
    tex = m.node_tree.nodes.new('ShaderNodeTexImage')
    tex.image = img
    m.node_tree.links.new(tex.outputs[0], p.inputs['Base Color'])
    for o in obs:
        o.data.materials.clear()
        o.data.materials.append(m)
        o.data.polygons.foreach_set('material_index', np.zeros(len(o.data.polygons), np.int32))
        o.data.attributes.remove(o.data.attributes['thin'])
    return img


def save(ship):
    os.makedirs(OUT, exist_ok=True)
    f = os.path.abspath(os.path.join(OUT, ship.name + '.glb'))
    bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', export_image_format='WEBP', export_image_quality=84, export_yup=True, export_apply=False,
                              export_animations=False, export_skins=False, export_morph=False, export_cameras=False, export_lights=False, export_extras=False)
    return f


# name: script, picture size in pixels, how rusty
SHIPS = {
    'cruiser': ('cruiser', 2048, 1.6), 'escort': ('escort', 2048, .2), 'thornhaven': ('thornhaven', 2048, .2),
    'destroyer': ('fleet', 1536, .3), 'frigate': ('fleet', 1536, .36), 'flagship': ('fleet', 1536, .22), 'hunter': ('fleet', 1024, .32),
    'barge': ('fleet', 1024, 1.4), 'salvage': ('fleet', 1024, 1.3), 'sweeper': ('fleet', 1024, 1.2),
    'patrol': ('redfleet', 1536, 1.3), 'raider': ('redfleet', 1024, 1.1), 'tender': ('redfleet', 1536, 1.5), 'launchbarge': ('redfleet', 1024, 1.6),
}

if __name__ == '__main__':
    names = list(SHIPS) if sys.argv[1] == 'all' else sys.argv[1:]
    for n in names:
        t0 = time.time()
        script, size, rust = SHIPS[n]
        mod = importlib.import_module(script)
        ship = mod.build() if script == n else mod.SHIPS[n]()
        bake(ship, size, rust, 1 if os.environ.get('QUICK') else 6)
        f = save(ship)
        tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in ship.objects.values() if o.type == 'MESH')
        print(f'{n}: {tris} triangles, {os.path.getsize(f) // 1024} KB, {time.time() - t0:.0f} s')
        ship.image = bpy.data.images[n]
        if os.environ.get('SHEET'): ship.image.save_render(os.environ['SHEET'] + n + '.png')
