"""Shapes for the cruiser and the target ships. (The boat has its own set, shapes.py.)

Everything here is in the game's own terms: x ahead, y up, z to starboard, in metres, waterline at y = 0.
(Blender has z up, so points are turned as they go in, and the .glb export turns them back.)
"""
import math
import bpy, bmesh
from mathutils import Matrix, Vector


def V(x, y, z):
    return Vector((x, -z, y))


class Part:
    """One mesh in the finished file: the hull, or something that moves on its own (a gun, a hatch lid, a radar)."""

    def __init__(self, ship, name, at=(0, 0, 0), parent=None):
        self.ship, self.name, self.at, self.parent = ship, name, at, parent
        self.bm = bmesh.new()
        self.thin = self.bm.faces.layers.int.new('thin')  # rails and wires: one plain colour, no room in the paint sheet
        self.kept = []
        ship.parts.append(self)

    def _done(self, verts, paint, smooth=False):
        i = self.ship.paint(paint)
        for f in {f for v in verts for f in v.link_faces}:
            f.material_index = i
            if paint == 'glass': f[self.thin] = 1
            f.smooth = smooth
        return verts

    def _move(self, verts, x, y, z, turn=0, tip=0, roll=0):
        """turn is about the upright axis (degrees, bow towards port), tip lifts the front, roll leans to starboard."""
        m = (Matrix.Translation(V(x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, 'Z')
             @ Matrix.Rotation(math.radians(-tip), 4, 'Y') @ Matrix.Rotation(math.radians(roll), 4, 'X'))
        bmesh.ops.transform(self.bm, matrix=m, verts=verts)
        return verts

    def box(self, paint, x, y, z, long, high, wide, top=(1, 1), shift=0, **move):
        """A block standing on y. top shrinks the roof (along, across); shift slides the roof fore or aft."""
        h, w, l = high, wide / 2, long / 2
        pts = [(-l, 0, -w), (l, 0, -w), (l, 0, w), (-l, 0, w)]
        pts += [(px * top[0] + shift, h, pz * top[1]) for px, _, pz in pts]
        v = [self.bm.verts.new(V(*p)) for p in pts]
        for q in ((0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)):
            self.bm.faces.new([v[i] for i in q])
        return self._done(self._move(v, x, y, z, **move), paint)

    def prism(self, paint, outline, y0, y1, top=1, mid=(0, 0)):
        """An upright block with any floor plan: outline is a list of (x, z). top shrinks the roof towards mid."""
        lo = [self.bm.verts.new(V(x, y0, z)) for x, z in outline]
        hi = [self.bm.verts.new(V(mid[0] + (x - mid[0]) * top, y1, mid[1] + (z - mid[1]) * top)) for x, z in outline]
        n = len(lo)
        self.bm.faces.new(lo)
        self.bm.faces.new(hi[::-1])
        for i in range(n):
            self.bm.faces.new((lo[i], hi[i], hi[(i + 1) % n], lo[(i + 1) % n]))
        return self._done(lo + hi, paint)

    def tube(self, paint, a, b, r, r2=None, n=8, smooth=True, caps=True):
        """A round bar from point a to point b."""
        a, b = V(*a), V(*b)
        d = b - a
        out = bmesh.ops.create_cone(self.bm, cap_ends=caps, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=d.length)['verts']
        m = Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        bmesh.ops.transform(self.bm, matrix=m, verts=out)
        self._done(out, paint, smooth)
        for f in {f for v in out for f in v.link_faces}:
            if len(f.verts) > 4: f.smooth = False
            if max(r, r2 or 0) < .19: f[self.thin] = 1
        return out

    def ball(self, paint, x, y, z, r, squash=1, n=12, dome=False, long=1):
        out = bmesh.ops.create_uvsphere(self.bm, u_segments=n, v_segments=max(6, n // 2), radius=r)['verts']
        bmesh.ops.transform(self.bm, matrix=Matrix.Translation(V(x, y, z)) @ Matrix.Diagonal((long, 1, squash, 1)), verts=out)
        self._done(out, paint, True)
        if dome:
            cut = [v for v in out if v.co.z < y - r * 0.05]
            bmesh.ops.delete(self.bm, geom=cut, context='VERTS')
        return out

    def plate(self, paint, pts, thick=0.08):
        """A flat sheet through points, with a little thickness so it shows from both sides."""
        p = [V(*q) for q in pts]
        nrm = (p[1] - p[0]).cross(p[2] - p[0]).normalized() * thick / 2
        a = [self.bm.verts.new(q + nrm) for q in p]
        b = [self.bm.verts.new(q - nrm) for q in p]
        n = len(p)
        self.bm.faces.new(a)
        self.bm.faces.new(b[::-1])
        for i in range(n):
            self.bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
        return self._done(a + b, paint)

    def mast(self, paint, x, y, z, high, foot, head, thick=0.16, bays=4, n=4):
        """An open lattice mast: n legs and zigzag bracing."""
        def leg(i, k):
            a = 2 * math.pi * (i + 0.5) / n
            r = (foot + (head - foot) * k) * 0.707
            return (x + math.cos(a) * r, y + high * k, z + math.sin(a) * r)
        for i in range(n):
            self.tube(paint, leg(i, 0), leg(i, 1), thick, n=5)
            for b in range(bays):
                self.tube(paint, leg(i, b / bays), leg(i + 1, (b + 1) / bays), thick * 0.55, n=3)
                self.tube(paint, leg(i, (b + 1) / bays), leg(i + 1, (b + 1) / bays), thick * 0.55, n=3)

    def rail(self, paint, pts, high=1.0, gap=3.2):
        """Guard rail along a line of points. Posts and two wires, as thin as will still show."""
        for a, b in zip(pts, pts[1:]):
            d = math.dist(a, b)
            for h in (high, high * 0.5):
                self.tube(paint, (a[0], a[1] + h, a[2]), (b[0], b[1] + h, b[2]), 0.035, n=3)
            k = max(1, round(d / gap))
            for i in range(k):
                q = [a[j] + (b[j] - a[j]) * i / k for j in range(3)]
                self.tube(paint, q, (q[0], q[1] + high, q[2]), 0.045, n=3)

    def windows(self, paint, x, y, z, wide, n, high=0.9, turn=0, gap=0.35):
        """A row of n bridge windows centred on a spot, facing ahead unless turned."""
        w = wide / n
        a = math.radians(turn)
        for i in range(n):
            o = (i - (n - 1) / 2) * w
            self.box(paint, x - math.sin(a) * -0 + math.sin(-a) * -o, y, z + math.cos(a) * o, 0.08, high, w - gap, turn=turn)


class Ship:
    def __init__(self, name, paints):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.name, self.colours, self.parts, self.order = name, paints, [], []
        self.rusty = {}  # paint name: how rusty next to the rest of the ship (1 is the same)
        self.points = []  # named spots with nothing drawn there: muzzles, places smoke comes out of
        self.body = Part(self, 'hull')

    def paint(self, name):
        if name not in self.colours: raise KeyError(name)
        if name not in self.order: self.order.append(name)
        return self.order.index(name)

    def part(self, name, at, parent=None):
        return Part(self, name, at, parent)

    def point(self, name, at, parent=None):
        self.points.append((name, at, parent))

    def hull(self, *, bow, stern, keel, deck, beam, water, side='side', low='low', boot='boot', floor='floor', bulb=0, n=34, sq=2.6, flare=1.7):
        """The hull itself, stretched over frames from stern to bow.
        bow(y), stern(y): how far ahead or aft it reaches at height y.  keel(k): its depth, k from 0 at the stern to 1 at the bow.
        deck(k): deck height.  beam(k), water(k): half width at the deck and at the waterline."""
        b = self.body
        BOOT = 0.55  # the dark band at the waterline
        rows = [('low', q) for q in (0, .22, .45, .7, .88)] + [('boot', 0), ('boot', 1)] + [('side', q) for q in (.3, .62, 1)]
        grid = []
        for i in range(n + 1):
            k = i / n
            k = k if k < .5 else .5 + (1 - (1 - (k - .5) * 2) ** 1.35) / 2  # closer frames towards the bow
            ring = []
            for kind, q in rows:
                kk, dk = keel(k), deck(k)
                if kind == 'low': y = kk + (-BOOT - kk) * q
                elif kind == 'boot': y = -BOOT if q == 0 else BOOT
                else: y = BOOT + (dk - BOOT) * q
                if y <= 0:
                    d = min(1, y / kk) if kk < 0 else 0
                    w = water(k) * max(0, 1 - d ** sq) ** (1 / sq)
                    if bulb and k > .9: w += bulb * math.sin((k - .9) / .1 * math.pi) * math.exp(-((d - .8) / .25) ** 2)
                else:
                    u = min(1, y / dk)
                    w = water(k) + (beam(k) - water(k)) * u ** flare
                x = stern(y) + (bow(y) - stern(y)) * k
                ring.append((x, y, max(w, 0.02)))
            grid.append(ring)
        self.frames = grid
        P = {'low': self.paint(low), 'boot': self.paint(boot), 'side': self.paint(side), 'floor': self.paint(floor)}
        L = [[b.bm.verts.new(V(x, y, -w)) for x, y, w in r] for r in grid]
        R = [[b.bm.verts.new(V(x, y, w)) for x, y, w in r] for r in grid]
        def face(vs, m, smooth=True):
            f = b.bm.faces.new(vs); f.material_index = P[m]; f.smooth = smooth
        m = len(rows)
        band = lambda j: 'low' if j < 5 else 'boot' if j == 5 else 'side'
        for i in range(n):
            for j in range(m - 1):
                face((L[i][j], L[i][j + 1], L[i + 1][j + 1], L[i + 1][j]), band(j))
                face((R[i][j], R[i + 1][j], R[i + 1][j + 1], R[i][j + 1]), band(j))
            face((L[i][0], L[i + 1][0], R[i + 1][0], R[i][0]), 'low')
            face((L[i][-1], R[i][-1], R[i + 1][-1], L[i + 1][-1]), 'floor', False)
        for j in range(m - 1):
            face((L[0][j], R[0][j], R[0][j + 1], L[0][j + 1]), band(j), False)
            face((L[n][j], L[n][j + 1], R[n][j + 1], R[n][j]), band(j), False)

    def edge(self, x, inset=0):
        """(deck height, half width) of the hull at x."""
        for a, b in zip(self.frames, self.frames[1:]):
            if a[-1][0] <= x <= b[-1][0]:
                k = (x - a[-1][0]) / (b[-1][0] - a[-1][0])
                return a[-1][1] + (b[-1][1] - a[-1][1]) * k, a[-1][2] + (b[-1][2] - a[-1][2]) * k - inset
        e = self.frames[0 if x < 0 else -1][-1]
        return e[1], e[2] - inset

    def side(self, x, y):
        """Half width of the hull at x and height y."""
        def at(ring):
            for (_, y0, w0), (_, y1, w1) in zip(ring, ring[1:]):
                if y0 <= y <= y1: return w0 + (w1 - w0) * (y - y0) / max(.01, y1 - y0)
            return ring[-1][2]
        for a, b in zip(self.frames, self.frames[1:]):
            xa, xb = (r[-1][0] + (r[6][0] - r[-1][0]) * (r[-1][1] - y) / max(.01, r[-1][1] - r[6][1]) for r in (a, b))
            if xa <= x <= xb: return at(a) + (at(b) - at(a)) * (x - xa) / (xb - xa)
        return 0

    def ports(self, xs, drop=2.6, r=.24):
        """Portholes along both sides, a little below the deck edge."""
        for x in xs:
            y = self.edge(x)[0] - drop
            w = self.side(x, y)
            for s in (-1, 1): self.body.tube('glass', (x, y, s * (w - .1)), (x, y, s * (w + .03)), r, n=8)

    def number(self, text, x, y, high, paint='white'):
        """A painted number on both bows, laid onto the curve of the hull."""
        c = bpy.data.curves.new('number', 'FONT')
        c.body, c.size, c.resolution_u, c.align_x, c.space_character = text, high * 1.4, 2, 'CENTER', 1.1
        o = bpy.data.objects.new('number', c)
        bpy.context.collection.objects.link(o)
        flat = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        bpy.data.objects.remove(o)
        b, i = self.body, self.paint(paint)
        for s in (-1, 1):
            # Read left to right from outside: the starboard side runs towards the bow, the port side away from it
            v = [b.bm.verts.new(V(x + s * p.co.x, y + p.co.y, s * (self.side(x + s * p.co.x, y + p.co.y) + .04))) for p in flat.vertices]
            for f in flat.polygons:
                q = b.bm.faces.new([v[j] for j in f.vertices])
                q.material_index = i
                b.kept.append(q)

    def rails(self, paint, x0, x1, step=8, inset=.25):
        """Guard rails down both sides of the deck."""
        n = max(1, round((x1 - x0) / step))
        xs = [x0 + (x1 - x0) * i / n for i in range(n + 1)]
        for s in (-1, 1):
            pts = []
            for x in xs:
                y, w = self.edge(x, inset)
                pts.append((x, y, s * w))
            self.body.rail(paint, pts)

    def build(self):
        """Turn the shapes into Blender objects. Moving parts become children of the hull."""
        mats = []
        for name in self.order:
            m = bpy.data.materials.new(name)
            mats.append(m)
        obs = {}
        for p in self.parts:
            bmesh.ops.recalc_face_normals(p.bm, faces=[f for f in p.bm.faces if f not in set(p.kept)] if p.kept else p.bm.faces)
            for f in p.kept:  # painted numbers must face outwards
                f.normal_update()
                if f.normal.y * f.calc_center_median().y < 0: f.normal_flip()
            me = bpy.data.meshes.new(p.name)
            p.bm.to_mesh(me)
            for m in mats: me.materials.append(m)
            me.set_sharp_from_angle(angle=math.radians(38))
            o = bpy.data.objects.new(p.name, me)
            bpy.context.collection.objects.link(o)
            obs[p.name] = o
        for name, at, parent in self.points:
            o = bpy.data.objects.new(name, None)
            bpy.context.collection.objects.link(o)
            obs[name] = o
        for name, at, parent in [(p.name, p.at, p.parent) for p in self.parts[1:]] + self.points:
            o = obs[name]
            o.parent = obs[parent or 'hull']
            o.location = V(*at)
        bpy.context.view_layer.update()
        self.objects = obs
        return obs


def curve(points):
    """A smooth line through (k, value) points."""
    def at(k):
        if k <= points[0][0]: return points[0][1]
        for (a, u), (b, v) in zip(points, points[1:]):
            if k <= b:
                t = (k - a) / (b - a)
                return u + (v - u) * t
        return points[-1][1]
    def soft(k, h=.025):
        return (at(k - h) + 2 * at(k) + at(k + h)) / 4
    return soft
