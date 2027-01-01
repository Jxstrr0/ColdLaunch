"""Pictures of real scanned trees for the coast: each from the side and from above. python -I trees.py <folder of Poly Haven models> [name]
The models are CC0 from polyhaven.com (.blend, 1k): <folder>/<model>/<model>.blend. With a name it only renders that one, so several can
run at once. Without one it packs what is there into assets/models/trees-big.webp and trees.webp. src/world/plants.js knows the layout."""
import bpy, math, os, sys, numpy as np
from mathutils import Vector, Matrix
from PIL import Image
from scipy.ndimage import distance_transform_edt
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = HERE + '/../../assets/models/'; TMP = '/tmp/trees/'; os.makedirs(TMP, exist_ok=True)
import warnings; warnings.filterwarnings("ignore"); SRC = sys.argv[1]
# name: model, object, how many copies turned about the trunk (a fuller crown), how much bare trunk is under the ground,
# the cell it fills (x, y, wide, high in the big picture), how many tree heights the cell is wide, colour, brightness
TREES = {
    'fir0': ('fir_tree_01', 'fir_tree_01_a_LOD1', 2, .2, (0, 0, 256, 512), .5, (.98, 1.02, .86), .19),
    'fir1': ('fir_tree_01', 'fir_tree_01_b_LOD1', 2, .24, (256, 0, 256, 512), .5, (1., 1.02, .84), .20),
    'pine0': ('pine_tree_01', 'pine_tree_01_b_LOD1', 1, .12, (512, 0, 256, 512), .5, (.96, 1.0, .78), .225),
    'pine1': ('pine_tree_01', 'pine_tree_01_c_LOD1', 1, .12, (768, 0, 256, 512), .5, (1., 1.0, .76), .235),
    'oak0': ('island_tree_01', 'island_tree_01_LOD1', 3, .05, (0, 512, 512, 512), 1.14, (1.02, 1.0, .80), .25),
    'oak1': ('island_tree_02', 'island_tree_02_LOD1', 2, .04, (512, 512, 512, 512), 1.4, (1., 1.0, .78), .235),
    'bush0': ('searsia_burchellii', 'searsia_burchellii_large_LOD1', 2, .05, (1024, 512, 512, 512), 1.7, (.98, 1.03, .80), .24),
    'bush1': ('searsia_lucida', 'searsia_lucida_a_LOD1', 2, .05, (1536, 512, 512, 512), 1.14, (.96, 1.0, .78), .26),
}
ABOVE = {'fir0': (1024, 0, 256, 256), 'pine0': (1280, 0, 256, 256), 'oak0': (1536, 0, 256, 256), 'bush0': (1792, 0, 256, 256)}
def shoot(name):
    model, pick, copies, sunk, (x, y, w, h), wide, *_ = TREES[name]
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    with bpy.data.libraries.load(f'{SRC}/{model}/{model}.blend') as (_, b): b.objects = [pick]
    o = b.objects[0]; pts = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', pts); pts = pts.reshape(-1, 3); z0, z1 = pts[:, 2].min(), pts[:, 2].max(); low = pts[pts[:, 2] < z0 + (z1 - z0) * .1]; foot = low.mean(0); z0 += (z1 - z0) * sunk; k = 1 / (z1 - z0)
    if name[:3] == 'fir':  # drawn in towards the top, as firs on a windy coast are
        t = np.clip((pts[:, 2] - z0) * k, 0, 1); pts[:, :2] = (pts[:, :2] - foot[:2]) * (1.22 - .95 * t ** 1.5)[:, None] + foot[:2]; o.data.vertices.foreach_set('co', pts.ravel()); o.data.update()
    for i in range(copies):
        q = o if not i else o.copy(); sc.collection.objects.link(q); q.hide_render = False
        q.matrix_world = Matrix.Rotation(i * 2.3, 4, 'Z') @ Matrix.Scale(k * (1 - .06 * i), 4) @ Matrix.Translation((-foot[0], -foot[1], -z0))
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.cycles.use_denoising = False; sc.render.film_transparent = True; sc.render.threads_mode = 'FIXED'; sc.render.threads = 1; sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.color_mode = 'RGBA'; sc.cycles.transparent_max_bounces = 32
    # soft light with a little sun from above: the game's own light does the rest
    W = bpy.data.worlds.new('w'); W.use_nodes = True; n = W.node_tree.nodes['Background']; n.inputs[0].default_value = (1, 1, 1, 1); n.inputs[1].default_value = .9; sc.world = W
    s = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); s.data.energy = 1.4; s.rotation_euler = (.4, .25, 0); sc.collection.objects.link(s)
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; c.data.type = 'ORTHO'; c.data.clip_start = .01; c.data.clip_end = 20
    tall = wide * h / w; c.data.ortho_scale = max(wide, tall); c.location = (0, -5, tall / 2); c.rotation_euler = (math.pi / 2, 0, 0); c.data.clip_start = .01
    sc.render.resolution_x, sc.render.resolution_y = w * 2, h * 2; sc.render.filepath = TMP + name + '.png'; bpy.ops.render.render(write_still=True)
    if name in ABOVE: c.location = (0, 0, 5); c.rotation_euler = (0, 0, 0); c.data.ortho_scale = wide; sc.render.resolution_x = sc.render.resolution_y = 512; sc.render.filepath = TMP + name + '-above.png'; bpy.ops.render.render(write_still=True)
def paste(sheet, file, cell, tint, mean):
    x, y, w, h = cell; a = np.asarray(Image.open(file).convert('RGBA')).astype(float) / 255; rgb, al = a[..., :3], a[..., 3]
    l = rgb @ [.3, .59, .11]; m = al > .5; rgb = np.clip((l[..., None] + (rgb - l[..., None]) * .58) * tint * (mean / l[m].mean()), 0, 1)
    # leaves bleed into the see-through part, so no pale rim shows when it is drawn small
    idx = distance_transform_edt(~(al > .35), return_distances=False, return_indices=True); rgb = rgb[idx[0], idx[1]]
    pre = Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS); al = Image.fromarray((np.clip(al * 1.25, 0, 1) * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)
    al = np.asarray(al).copy(); al[:2] = 0; al[:, :2] = 0; al[:, -2:] = 0; pre.putalpha(Image.fromarray(al)); sheet.paste(pre, (x, y))
if len(sys.argv) > 2: [shoot(n) for n in sys.argv[2].split(',')]
else:
    sheet = Image.new('RGBA', (2048, 1024), (60, 66, 40, 0))
    for n, t in TREES.items():
        paste(sheet, TMP + n + '.png', t[4], t[6], t[7])
        if n in ABOVE: paste(sheet, TMP + n + '-above.png', ABOVE[n], t[6], t[7] * 1.15)
    for f, im in (('trees-big', sheet), ('trees', sheet.resize((1024, 512), Image.LANCZOS))): im.save(OUT + f + '.webp', quality=66, method=6, exact=True, alpha_quality=70); print(f, os.path.getsize(OUT + f + '.webp') // 1024, 'KB')
    b = Image.new('RGB', sheet.size, '#9a9a86'); b.paste(sheet, (0, 0), sheet); b.save('/tmp/trees/view.jpg')
