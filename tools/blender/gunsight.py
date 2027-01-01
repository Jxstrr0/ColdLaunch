"""The gun barrels as you see them from behind the sight, a metre from your eye, far finer than the ones on the ship's own model.

    python tools/blender/gunsight.py [autogun | deckgun] [size]

autogun is the twin light cannon (the boat's guns), deckgun the two long barrels of the big mount (the cruiser's). The origin is where the
barrels tip, +x is the way they point, and the sizes are those of the ship's own barrels, so the flash still lands on the muzzle.
src/world/gunsight.js puts them on."""
import math, os, sys, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import missiles as M
from missiles import C, MATS, TAU, block, node, material

C.update(gun='#3a4145', worn='#6a7276', sleeve='#48525a', burnt='#3d3b3d', oil='#232627', house='#87938f', brass='#9a7c3e')
def paints():
    MATS.clear()
    for n, rough, wear, dirt in (('gun', .42, .9, .8), ('worn', .38, .8, .8), ('sleeve', .5, .9, 1), ('oil', .3, .4, .3), ('house', .62, .8, 1.1), ('brass', .35, .5, 1), ('red', .55, .8, 1), ('burnt', .6, .3, 1), ('rubber', .8, .1, 1)): MATS[n] = material(n, C[n], rough, wear, dirt)

lathe = lambda name, rings, root, z, y=0, n=28, smooth=35: M.lathe(name, rings, root, (0, z, y), n, 1, smooth)
def pipe(name, pts, r, mat, root, n=10):
    """A bent hose or tube through the points (x, sideways, up)."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 2; cu.resolution_u = 6; s = cu.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1)
    for b, p in zip(s.bezier_points, pts): b.co = p; b.handle_left_type = b.handle_right_type = 'AUTO'
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    bm = bmesh.new(); bm.from_mesh(me); [bm.loops.layers.uv.remove(l) for l in list(bm.loops.layers.uv)]; return M.finish(name, bm, [mat], root, (0, 0, 0), 60)
def bolts(root, name, x, z, y, r, n, size, mat='worn'):
    for i in range(n): a = (i + .5) / n * TAU; M.lathe(f'{name}{i}', [(x, size, mat), (x + size * .9, size, mat), (x + size * .9, 0, mat)], root, (0, z + math.cos(a) * r, y + math.sin(a) * r), 6)
def shroud(name, root, z, x0, x1, r, rows, holes, hole):
    """A cooling jacket with long slots cut right through."""
    bm = bmesh.new(); n = holes * 3; ring = []
    xs = [x0]
    for i in range(rows): a = x0 + (x1 - x0) * (i + .5) / rows; xs += [a - hole / 2, a + hole / 2]
    xs.append(x1)
    for R in (r, r * .9):
        ring.append([[bm.verts.new((x, R * math.cos(k / n * TAU), R * math.sin(k / n * TAU))) for k in range(n)] for x in xs])
    for i in range(len(xs) - 1):
        for k in range(n):
            j = (k + 1) % n; cut = i % 2 == 1 and (k + i // 2 % 2) % 3 == 0
            a, b = ring[0][i], ring[0][i + 1]; c, d = ring[1][i], ring[1][i + 1]
            if not cut: bm.faces.new((a[k], b[k], b[j], a[j])); bm.faces.new((c[j], d[j], d[k], c[k]))
            else:
                bm.faces.new((a[k], a[j], c[j], c[k])); bm.faces.new((b[j], b[k], d[k], d[j]))
                for q, f in ((k, 1), (j, -1)): vs = (a[q], c[q], d[q], b[q]); bm.faces.new(vs[::f])
    for i in (0, -1):
        for k in range(n): j = (k + 1) % n; vs = (ring[0][i][k], ring[0][i][j], ring[1][i][j], ring[1][i][k]); bm.faces.new(vs)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return M.finish(name, bm, ['sleeve'], root, (0, z, 0), 50)

def autogun():
    paints(); top = node('root'); root = node('sight', top)
    for s in (-1, 1):
        z = s * .42; g = f'g{s}'
        # barrel: breech ring, recoil spring in its guide, a slotted jacket, the bare tube and a flared flash hider
        lathe(g + 'breech', [(.1, .17, 'gun'), (.55, .17, 'gun'), (.58, .2, 'worn'), (.72, .2, 'worn'), (.75, .165, 'gun'), (1.0, .165, 'gun')], root, z)
        for i in range(17): x = 1.0 + i * .038; lathe(f'{g}coil{i}', [(x, .128, 'worn'), (x + .007, .15, 'worn'), (x + .018, .15, 'worn'), (x + .025, .128, 'worn')], root, z, n=20)
        lathe(g + 'rod', [(1.0, .118, 'oil'), (1.66, .118, 'oil')], root, z, n=20)
        lathe(g + 'collar', [(1.64, .12, 'worn'), (1.65, .18, 'worn'), (1.69, .19, 'gun'), (1.78, .19, 'gun'), (1.8, .17, 'worn'), (1.82, .12, 'worn')], root, z); bolts(root, g + 'cb', 1.8, z, 0, .15, 8, .012)
        shroud(g + 'jacket', root, z, 1.82, 2.72, .142, 5, 9, .125)
        lathe(g + 'nose', [(2.7, .1, 'gun'), (2.71, .155, 'worn'), (2.77, .155, 'worn'), (2.79, .12, 'gun'), (2.84, .095, 'gun')], root, z)
        lathe(g + 'tube', [(1.8, .082, 'gun'), (2.84, .08, 'gun'), (3.1, .074, 'gun'), (3.36, .07, 'burnt')], root, z, n=24)
        lathe(g + 'hider', [(3.3, .07, 'worn'), (3.32, .1, 'worn'), (3.38, .1, 'worn'), (3.4, .084, 'gun'), (3.46, .086, 'burnt'), (3.74, .128, 'burnt'), (3.75, .118, 'burnt'), (3.5, .06, 'rubber'), (3.44, .0, 'rubber')], root, z, n=24)
        for i in range(6): a = (i + .5) / 6 * TAU; b = block(f'{g}rib{i}', (.24, .018, .022), 'worn', root, (3.58, z + math.cos(a) * .108, math.sin(a) * .108), .004); b.rotation_euler = (a + math.pi / 2, 0, 0)
        # what feeds and cools it
        pipe(g + 'hose', [(.5, z + s * .16, .1), (.95, z + s * .24, .2), (1.45, z + s * .2, .2), (1.72, z + s * .12, .17)], .022, 'rubber', root); pipe(g + 'line', [(.4, z - s * .1, .19), (1.1, z - s * .1, .215), (1.62, z - s * .07, .2)], .012, 'brass', root, 8)
        block(g + 'rail', (1.5, .07, .05), 'house', root, (.95, z, -.2), .01); block(g + 'box', (.5, .3, .26), 'house', root, (.42, z + s * .22, -.02), .02)
        for i in range(4): M.lathe(f'{g}bb{i}', [(0, .014, 'worn'), (.014, .014, 'worn'), (.014, 0, 'worn')], root, (.24 + i * .12, z + s * .22, .12), 6).rotation_euler.y = -math.pi / 2
    # the cradle that carries the two: a cross plate with lightening holes, and a yoke further on
    block('plate', (.16, .62, .2), 'house', root, (1.72, 0, -.05), .02); block('plate2', (.5, .5, .1), 'house', root, (.7, 0, -.16), .015); block('yoke', (.07, .7, .09), 'gun', root, (2.74, 0, 0), .012)
    for y in (-.16, 0, .16): M.lathe(f'hole{y}', [(1.63, .055, 'oil'), (1.639, .055, 'oil'), (1.639, 0, 'oil')], root, (0, y, -.03), 16)
    M.lathe('ram', [(.7, .05, 'worn'), (1.2, .05, 'worn'), (1.2, .03, 'oil'), (1.66, .03, 'oil')], root, (0, 0, -.05), 16)
    block('mark', (.3, .04, .006), 'red', root, (.8, 0, -.108), .002)
    return top

def deckgun():
    paints(); top = node('root'); root = node('sight', top); random.seed(2)
    for s in (-1, 1):
        z = s * .79; g = f'g{s}'; t = .3
        lathe(g + 'sleeve', [(-.3, t * 1.5, 'house'), (1.5, t * 1.5, 'house'), (1.54, t * 1.66, 'sleeve'), (1.74, t * 1.66, 'sleeve'), (1.78, t * 1.46, 'house'), (3.1, t * 1.4, 'house'), (3.14, t * 1.52, 'sleeve'), (3.3, t * 1.52, 'sleeve'), (3.34, t * 1.3, 'house'), (4.0, t * 1.27, 'house'), (4.05, t * 1.12, 'worn'), (4.12, t * 1.0, 'gun')], root, z, n=40)
        bolts(root, g + 'b', 1.72, z, 0, t * 1.56, 14, .03); bolts(root, g + 'd', 3.28, z, 0, t * 1.42, 14, .026)
        lathe(g + 'tube', [(4.05, t, 'gun'), (5.2, t * .97, 'gun'), (5.24, t * 1.06, 'worn'), (5.4, t * 1.06, 'worn'), (5.44, t * .95, 'gun'), (7.6, t * .88, 'gun'), (9.0, t * .85, 'burnt'), (9.5, t * .85, 'burnt')], root, z, n=36)
        # muzzle brake: fat rings with gaps
        lathe(g + 'brake', [(9.42, t * .85, 'gun'), (9.46, t * 1.24, 'worn'), (9.64, t * 1.24, 'burnt'), (9.67, t * .9, 'burnt'), (9.78, t * .9, 'burnt'), (9.81, t * 1.28, 'worn'), (9.97, t * 1.28, 'burnt'), (10.0, t * .9, 'burnt'), (10.08, t * .9, 'burnt'), (10.1, t * 1.26, 'worn'), (10.22, t * 1.26, 'burnt'), (10.22, t * .62, 'rubber'), (9.9, t * .5, 'rubber'), (9.9, 0, 'rubber')], root, z, n=32)
        pipe(g + 'hose', [(.2, z + s * .3, .42), (1.0, z + s * .36, .5), (2.2, z + s * .3, .46), (3.1, z + s * .2, .4)], .045, 'rubber', root); pipe(g + 'line', [(.2, z - s * .22, .44), (2.0, z - s * .22, .46), (3.9, z - s * .16, .37), (4.5, z - s * .1, .3)], .024, 'brass', root)
        for x in (.5, 1.3, 2.3, 2.9): block(f'{g}clip{x}', (.07, .14, .07), 'worn', root, (x, z - s * .22, .45 - .02 * (x > 2)), .01)
        lathe(g + 'recoil', [(-.2, .12, 'sleeve'), (2.6, .12, 'sleeve'), (2.62, .14, 'worn'), (2.74, .14, 'worn'), (2.74, .07, 'oil'), (3.2, .07, 'oil')], root, s * .24, -.1, 20)
        for i in range(3): lathe(f'{g}band{i}', [(6.0 + i * .22, t * .945, 'red'), (6.1 + i * .22, t * .945, 'red')], root, z, n=36)
    block('tie', (.34, 1.5, .34), 'house', root, (1.64, 0, -.12), .03); block('tie2', (.2, 1.3, .22), 'sleeve', root, (3.22, 0, -.05), .02)
    for y in (-.22, .22): M.lathe(f'eye{y}', [(0, .03, 'worn'), (.06, .03, 'worn'), (.06, 0, 'worn')], root, (1.64, y, .05), 8).rotation_euler.y = -math.pi / 2
    return top

if __name__ == '__main__':
    args = sys.argv[1:]; size = int(next((a for a in args if a.isdigit()), 1024)); bake = M.bake
    def metal(name, size):
        bake(name, size); bpy.data.materials[name].node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = .72
    M.bake = metal
    for n in [a for a in args if not a.isdigit()] or ['autogun', 'deckgun']: setattr(M, n, globals()[n]); M.make(n, size)
