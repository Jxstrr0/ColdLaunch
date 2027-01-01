"""Shapes for the cruiser and the target ships. (The boat has its own set, shapes.py.)

Everything here is in the game's own terms: x ahead, y up, z to starboard, in metres, waterline at y = 0.
(Blender has z up, so points are turned as they go in, and the .glb export turns them back.)
"""
import math, random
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
        self.kept, self.facing = [], []
        ship.parts.append(self)

    def _done(self, verts, paint, smooth=False):
        i = self.ship.paint(paint)
        for f in {f for v in verts for f in v.link_faces}:
            f.material_index = i
            if paint in ('glass', 'room'): f[self.thin] = 1
            f.smooth = smooth
        return verts

    def _move(self, verts, x, y, z, turn=0, tip=0, roll=0):
        """turn is about the upright axis (degrees, bow towards port), tip lifts the front, roll leans to starboard."""
        m = (Matrix.Translation(V(x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, 'Z')
             @ Matrix.Rotation(math.radians(-tip), 4, 'Y') @ Matrix.Rotation(math.radians(roll), 4, 'X'))
        bmesh.ops.transform(self.bm, matrix=m, verts=verts)
        return verts

    def box(self, paint, x, y, z, long, high, wide, top=(1, 1), shift=0, cut='', **move):
        """A block standing on y. top shrinks the roof (along, across); shift slides the roof fore or aft.
        cut: faces nobody will see, to leave out: b bottom, t top, p port, f front, s starboard, a aft."""
        h, w, l = high, wide / 2, long / 2
        pts = [(-l, 0, -w), (l, 0, -w), (l, 0, w), (-l, 0, w)]
        pts += [(px * top[0] + shift, h, pz * top[1]) for px, _, pz in pts]
        v = [self.bm.verts.new(V(*p)) for p in pts]
        for k, q in zip('btpfsa', ((0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0))):
            if k not in cut: self._keep(self.bm.faces.new([v[i] for i in q]), cut)
        return self._done(self._move(v, x, y, z, **move), paint)

    def _keep(self, f, odd=True):
        """A shape with a side missing can't be told inside from out afterwards, so its faces are left as they are."""
        if odd: self.facing.append(f)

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
        """A round bar from point a to point b. caps: True, False, or 'a' or 'b' for one end."""
        if r < .1 and n < 5: caps = False  # too thin to see its ends
        a, b = V(*a), V(*b)
        r2 = r if r2 is None else r2
        m = (b - a).to_track_quat('Z', 'Y').to_matrix()
        lo, hi = ([self.bm.verts.new(c + m @ Vector((math.cos(t) * q, math.sin(t) * q, 0))) for t in [2 * math.pi * i / n for i in range(n)]] for c, q in ((a, r), (b, r2)))
        i = self.ship.paint(paint)
        def face(vs, soft):
            f = self.bm.faces.new(vs)
            f.material_index, f.smooth = i, soft
            if paint in ('glass', 'room') or max(r, r2) < .19: f[self.thin] = 1
            self.facing.append(f)
        for k in range(n): face((lo[k], lo[(k + 1) % n], hi[(k + 1) % n], hi[k]), smooth)
        if caps in (True, 'a'): face(lo[::-1], False)
        if caps in (True, 'b'): face(hi, False)
        return lo + hi

    def disc(self, paint, at, way, r, n=8):
        """A flat round patch facing along way."""
        c, w = V(*at), V(*way).normalized()
        m = w.to_track_quat('Z', 'Y').to_matrix()
        f = self.bm.faces.new([self.bm.verts.new(c + m @ Vector((math.cos(2 * math.pi * (i + .5) / n) * r, math.sin(2 * math.pi * (i + .5) / n) * r, 0))) for i in range(n)])
        f.material_index = self.ship.paint(paint)
        if paint in ('glass', 'room'): f[self.thin] = 1
        self.facing.append(f)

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

    # --- the small things that make a ship look lived in. Every block() scatters its own; the rest are placed by hand.

    def ring(self, paint, x, y, z, r, thick, n=10):
        """A flat ring lying on a deck: a coaming, a hatch rim."""
        self.tube(paint, (x, y, z), (x, y + thick, z), r, n=n)

    def door(self, x, y, z, nx, nz, paint='house', wide=.86):
        """A steel door with its frame, sill and handle. (nx, nz) is the way it faces."""
        turn = -math.degrees(math.atan2(nz, nx))
        put = lambda c, out, up, side, l, h, w: self.box(c, x + nx * out - nz * side, y + up, z + nz * out + nx * side, l, h, w, turn=turn, cut='ab')
        put('steel', .02, .12, 0, .1, 2.02, wide + .2)
        put(paint, .07, .24, 0, .1, 1.78, wide)
        put('dark', .13, 1.0, wide * .32, .1, .08, .22)

    def scuttle(self, x, y, z, nx, nz, r=.21):
        """A round window with a rim and a rain lip."""
        for o, paint, k in ((.03, 'steel', 1.35), (.05, 'room', .92)): self.disc(paint, (x + nx * o, y, z + nz * o), (nx, 0, nz), r * k)

    def louvre(self, x, y, z, nx, nz, wide=1.5, high=1.0):
        turn = -math.degrees(math.atan2(nz, nx))
        put = lambda c, out, up, l, h, w, cut: self.box(c, x + nx * out, y + up, z + nz * out, l, h, w, turn=turn, cut=cut)
        put('dark', .02, 0, .06, high, wide, 'abtps')
        for i in range(3): put('steel', .08, .06 + i * (high - .1) / 3, .12, .1, wide, 'abps')
        for d in (-1, 1): self.box('steel', x + nx * .08 - nz * d * wide / 2, y - .05, z + nz * .08 + nx * d * wide / 2, .16, high + .1, .1, turn=turn, cut='ab')

    def ladder(self, x, y, z, nx, nz, high):
        """Rungs up a wall."""
        for d in (-.24, .24): self.tube('steel', (x + nx * .2 - nz * d, y, z + nz * .2 + nx * d), (x + nx * .2 - nz * d, y + high + .8, z + nz * .2 + nx * d), .035, n=3)
        for i in range(int(high / .62)):
            h = y + .3 + i * .62
            self.tube('steel', (x + nx * .2 + nz * .24, h, z + nz * .2 - nx * .24), (x + nx * .2 - nz * .24, h, z + nz * .2 + nx * .24), .035, n=3)

    def vent(self, x, y, z, h=1.0, r=.3, paint='house'):
        """A mushroom vent."""
        self.tube(paint, (x, y, z), (x, y + h, z), r * .7, n=6, caps=False)
        self.tube(paint, (x, y + h, z), (x, y + h + .1, z), r * 1.35, n=8, caps='a')
        self.tube(paint, (x, y + h + .1, z), (x, y + h + .3, z), r * 1.35, r * .4, n=8, caps='b')

    def locker(self, x, y, z, long=1.5, high=.9, wide=.8, paint='house', turn=0):
        self.box(paint, x, y, z, long, high, wide, turn=turn, cut='bt')
        self.box('steel', x, y + high, z, long + .1, .07, wide + .1, turn=turn, cut='b')

    def reel(self, x, y, z, paint='rope', wide=1.1, r=.5):
        """A mooring rope on its drum, lying across the ship."""
        self.tube(paint, (x, y + r + .15, z - wide / 2), (x, y + r + .15, z + wide / 2), r * .82, n=9)
        for d in (-1, 1):
            self.tube('steel', (x, y + r + .15, z + d * wide / 2 - .05), (x, y + r + .15, z + d * wide / 2 + .05), r * 1.15, n=10)
            self.box('steel', x, y, z + d * wide / 2, .8, r + .1, .1, top=(.3, 1))

    def bitts(self, x, y, z, paint='dark'):
        """A pair of mooring posts on a plate."""
        self.box(paint, x, y, z, 1.5, .08, .55, cut='b')
        for d in (-.42, .42):
            self.tube(paint, (x + d, y, z), (x + d, y + .6, z), .19, n=6, caps=False)
            self.tube(paint, (x + d, y + .55, z), (x + d, y + .66, z), .25, n=6)

    def raft(self, x, y, z):
        """A life raft in its white drum, on a cradle."""
        self.tube('white', (x - .68, y + .62, z), (x + .68, y + .62, z), .38, n=8)
        for d in (-.4, .4): self.box('steel', x + d, y, z, .1, 1.05, .82, cut='b', top=(1, .7))

    def lamp(self, x, y, z, nx=0, nz=0):
        """The fitting only; the light itself is a named point."""
        self.box('steel', x, y, z, .3, .12, .3)
        self.box('white', x + nx * .1, y - .16, z + nz * .1, .22, .17, .22)

    def whip(self, x, y, z, high, lean=(0, 0)):
        self.tube('steel', (x, y, z), (x, y + .7, z), .12, .09, n=5)
        self.tube('dark', (x, y + .7, z), (x + lean[0], y + high, z + lean[1]), .05, .025, n=3)

    def wire(self, a, b, sag=0, r=.03, steps=1):
        """Rigging. With sag it hangs a little."""
        p = [tuple(a[k] + (b[k] - a[k]) * i / steps - (sag * 4 * (i / steps) * (1 - i / steps) if k == 1 else 0) for k in range(3)) for i in range(steps + 1)]
        for u, v in zip(p, p[1:]): self.tube('wire', u, v, r, n=3)

    def searchlight(self, x, y, z, way=1):
        self.tube('steel', (x, y, z), (x, y + .8, z), .1, n=5)
        self.tube('steel', (x - way * .32, y + 1.05, z), (x + way * .3, y + 1.05, z), .3, .36, n=10)
        self.tube('white', (x + way * .3, y + 1.05, z), (x + way * .33, y + 1.05, z), .32, n=10)

    def boat(self, x, y, z, side, long=7, paint='white', cover='cover', davit='steel'):
        """A ship's boat under its cover, hung from two curved davits. side: 1 to starboard, -1 to port."""
        l, w = long / 2, long * .155
        shape = lambda k, m: [(x + px * l * m, z + pz * w * k) for px, pz in ((-1, -.75), (-.6, -1), (.4, -1), (.8, -.6), (1, 0), (.8, .6), (.4, 1), (-.6, 1), (-1, .75))]
        self.prism(paint, shape(.45, .86), y, y + .45, top=1.32, mid=(x, z))
        self.prism(paint, shape(.62, 1.1), y + .45, y + 1.0, top=1.1, mid=(x, z))
        self.prism('steel', shape(.74, 1.2), y + .95, y + 1.07, top=1, mid=(x, z))
        self.prism(cover, shape(.68, 1.13), y + 1.07, y + 1.6, top=.55, mid=(x, z))
        for d in (-long * .3, long * .3):
            foot = (x + d, y - 1.1, z - side * w * 1.35)
            knee, head = (x + d, y + 2.2, z - side * w * 1.2), (x + d, y + 3, z - side * w * .1)
            for a, b in ((foot, knee), (knee, head)): self.tube(davit, a, b, .15, n=5)
            self.tube('wire', head, (x + d, y + 1.2, z), .035, n=3)
            self.box('steel', foot[0], foot[1], foot[2], .5, .3, .5)

    def dinghy(self, x, y, z, long=6.4, tube='orange', turn=0):
        """A rubber boat with a small console, in chocks."""
        a = math.radians(turn)
        at = lambda u, h, v: (x + u * math.cos(a) + v * math.sin(a), y + h, z - u * math.sin(a) + v * math.cos(a))
        l = long / 2
        for v in (-.78, .78):
            self.tube(tube, at(-l, .75, v), at(l * .45, .8, v), .3, n=7)
            self.tube(tube, at(l * .45, .8, v), at(l, 1, 0), .3, .24, n=7)
            self.box('steel', *at(0, 0, v * .6), .3, .5, .3, turn=turn)
        self.box('cover', *at(-.4, .45, 0), long * .7, .3, 1.3, turn=turn)
        self.box('dark', *at(-.2, .7, 0), .8, .85, .7, turn=turn)
        self.box('dark', *at(-l - .1, .5, 0), .4, 1, .5, turn=turn)

    def grating(self, paint, x, y, z, long, wide, rail=True, high=1.0):
        """A platform standing out from a mast or a wall, with brackets below and a rail round it."""
        self.box(paint, x, y, z, long, .1, wide)
        for d in (-1, 1): self.box('steel', x, y - .22, z + d * wide * .36, long * .9, .24, .1, top=(1, 1))
        if rail:
            l, w = long / 2 - .06, wide / 2 - .06
            self.rail('steel', [(x - l, y + .1, z - w), (x + l, y + .1, z - w), (x + l, y + .1, z + w), (x - l, y + .1, z + w), (x - l, y + .1, z - w)], high=high, gap=1.8)

    def yard(self, x, y, z, half, aerials=2, r=.1):
        """A crossarm on a mast: stays, stub aerials, blocks for the flag lines."""
        self.tube('steel', (x, y, z - half), (x, y, z + half), r, n=5)
        for s in (-1, 1):
            self.tube('steel', (x, y - half * .4, z), (x, y, z + s * half * .62), r * .55, n=4)
            for i in range(aerials):
                w = half * (1 - i * .3)
                self.tube('dark', (x, y, z + s * w), (x, y + 1.5 - i * .4, z + s * w), .06, .03, n=3)
            self.box('white', x + .1, y - .3, z + s * half * .5, .24, .24, .24)

    def drum(self, x, y, z, r=.4, h=.7, paint='white'):
        """A small aerial under a round cover."""
        self.tube('steel', (x, y, z), (x, y + .2, z), r * .6, n=7)
        self.tube(paint, (x, y + .2, z), (x, y + .2 + h * .7, z), r, r, n=9)
        self.tube(paint, (x, y + .2 + h * .7, z), (x, y + .2 + h, z), r, r * .35, n=9)

    def block(self, x, y, z, long, high, wide, top=(1, 1), shift=0, paint='house', roof='roof', lip=.22, rail='pale', doors=1, ports=1, clutter=1, busy=1, skip='', open=()):
        """A deckhouse: walls, an overhanging roof with a rail, and doors, scuttles, vents, pipes and lockers along its sides.
        skip: walls to leave bare, from 'f' ahead, 'a' astern, 's' starboard, 'p' port. busy: how much is hung on them. rail: '' for none.
        clutter: how much stands on the roof. open: gaps in the roof clutter, as (x, reach)."""
        any = self.ship.any
        self.box(paint, x, y, z, long, high, wide, top=top, shift=shift)
        rl, rw, rx, ry = long * top[0], wide * top[1], x + shift, y + high
        if lip: self.box(roof if roof in self.ship.colours else paint, rx, ry - .02, z, rl + lip * 2, .13, rw + lip * 2)
        if rail:
            l, w = rl / 2 + lip - .12, rw / 2 + lip - .12
            self.rail(rail, [(rx - l, ry + .1, z - w), (rx + l, ry + .1, z - w), (rx + l, ry + .1, z + w), (rx - l, ry + .1, z + w), (rx - l, ry + .1, z - w)], gap=2.6)
        for way, nx, nz, run in (('s', 0, 1, long), ('p', 0, -1, long), ('f', 1, 0, wide), ('a', -1, 0, wide)):
            if way in skip: continue
            def at(u, h):
                """A spot u along this wall and h up it, on its (sloping) face."""
                k = h / high
                l, w, c = long / 2 * (1 + (top[0] - 1) * k), wide / 2 * (1 + (top[1] - 1) * k), x + shift * k
                return (c + u * (l / (long / 2)), y + h, z + nz * w) if nz else (c + nx * l, y + h, z + u * (w / (wide / 2)))
            used, slots = [], max(1, int(run / 1.7))
            order = list(range(slots))
            any.shuffle(order)
            todo = (['door'] * max(0, round(doors * run / 13 + .2)) + ['louvre'] * round(busy * run / 13) + ['hose'] * round(busy * run / 26) + ['locker'] * round(busy * run / 9)
                    + ['pipe'] * round(busy * run / 8 + .3) + ['ladder'] * (1 if high < 9 and busy and run > 5 else 0) + ['ring'] * round(busy * run / 20) + ['box'] * round(busy * run / 5))
            for what, i in zip(todo, order):
                u = (i + .5) / slots * run - run / 2 + any.uniform(-.2, .2)
                if abs(u) > run / 2 - .7: u = math.copysign(max(0, run / 2 - .8), u)
                px, py, pz = at(u, 0)
                if what == 'door' and high > 2.3: self.door(px, py + .3, pz, nx, nz, paint)
                elif what == 'louvre' and high > 2: self.louvre(*at(u, high * .52), nx, nz, any.uniform(1, 1.7), any.uniform(.7, 1.1))
                elif what == 'locker': self.locker(px + nx * .42, py, pz + nz * .42, *((1.4, .95, .7) if nz else (.7, .95, 1.4)), paint=paint)
                elif what == 'pipe':
                    a, b = at(u, .1), at(u, high * .97)
                    self.tube('steel', (a[0] + nx * .12, a[1], a[2] + nz * .12), (b[0] + nx * .12, b[1], b[2] + nz * .12), .07, n=4)
                elif what == 'ladder': self.ladder(px, py + .2, pz, nx, nz, high - .2) if top == (1, 1) else None
                elif what == 'hose' and high > 1.8:
                    a = at(u, 1)
                    self.box('band' if 'band' in self.ship.colours else 'cap' if 'cap' in self.ship.colours else 'orange', a[0] + nx * .12, a[1], a[2] + nz * .12, *((.6, .7, .3) if nz else (.3, .7, .6)), cut='b')
                elif what == 'ring' and high > 2:
                    a = at(u, 1.5)
                    for o, c, r in ((.08, 'orange', .38), (.1, paint, .2)): self.disc(c, (a[0] + nx * o, a[1], a[2] + nz * o), (nx, 0, nz), r, 10)
                elif what == 'box':
                    a = at(u, any.uniform(.3, .8) * high)
                    s1, s2 = any.uniform(.35, .8), any.uniform(.35, .7)
                    self.box(any.choice(('steel', paint, paint)), a[0] + nx * .12, a[1], a[2] + nz * .12, *((s1, s2, .3) if nz else (.3, s2, s1)), cut={'s': 'p', 'p': 's', 'f': 'a', 'a': 'f'}[way])
            if ports and high > 2.2:
                n = int(run / 2.6 * ports)
                for i in range(n):
                    if any.random() < .75: self.scuttle(*at((i + .5) / n * run - run / 2, min(high - .55, 1.95)), nx, nz)
            # a cable tray under the eaves
            if run > 5 and busy:
                a, b = at(-run / 2 + .4, high - .38), at(run / 2 - .4, high - .38)
                self.box('steel', (a[0] + b[0]) / 2 + nx * .06, a[1], (a[2] + b[2]) / 2 + nz * .06, *((run - .8, .09, .12) if nz else (.12, .09, run - .8)), cut={'s': 'p', 'p': 's', 'f': 'a', 'a': 'f'}[way])
        for i in range(round(clutter * rl * rw / 16)):
            cx, cz = rx + any.uniform(-.44, .44) * rl, z + any.uniform(-.4, .4) * rw
            if any.random() < .1 or not all(abs(cx - a) > r for a, r in open): continue
            pick = any.random()
            if pick < .35: self.vent(cx, ry, cz, any.uniform(.5, 1.1), any.uniform(.2, .36), paint)
            elif pick < .75: self.box(any.choice((paint, 'steel', 'pale')), cx, ry, cz, any.uniform(.6, 1.7), any.uniform(.4, 1), any.uniform(.6, 1.3))
            else: self.ring('steel', cx, ry, cz, .5, .3)

    def bridge(self, x, y, wide, high=2.8, n=9, glass=1.0, wings=0, deep=4, lean=.28):
        """The front of a bridge: a row of windows that lean out at the top, in frames, under a visor. x is where the front wall stands."""
        w = wide / n
        self.box('dark', x - .06, y + high - glass - .55, 0, .16, glass + .1, wide)
        for i in range(n):
            z = (i - (n - 1) / 2) * w
            self.box('glass', x + .06, y + high - glass - .5, z, .1, glass, w - .22, shift=lean * .5)
        for i in range(n + 1): self.box('pale', x + .1, y + high - glass - .55, (i - n / 2) * w, .14, glass + .1, .11, shift=lean * .5)
        self.box('pale', x + .3, y + high - .48, 0, .95, .12, wide + .5)
        self.box('pale', x + .12, y + high - glass - .68, 0, .2, .13, wide + .1)
        for i in range(0, n, 2):  # wipers' housings
            self.box('dark', x + .26, y + high - .6, (i - (n - 1) / 2) * w, .14, .12, .3)


class Ship:
    def __init__(self, name, paints):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.name, self.colours, self.parts = name, {'room': '#20272a', 'orange': '#b8542a', 'cover': '#6d7466', 'rope': '#9a8f74', 'wire': '#3a3f40', **paints}, []
        self.order = ['glass', 'room']  # src/world/paint.js knows window glass by these first two places in the paint list
        self.any = random.Random(name)  # the same ship every time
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

    def ports(self, xs, drop=2.6, r=.2):
        """Portholes along both sides, a little below the deck edge."""
        for x in xs:
            y = self.edge(x)[0] - drop
            w = self.side(x, y)
            for s in (-1, 1): self.body.scuttle(x, y, s * w, 0, s, r)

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

    def trim(self, x0=None, x1=None, drops=(1.2,), paint='side', lip=True):
        """Rubbing strakes along the hull, a low lip at the deck edge, and freeing slots where water runs off."""
        b = self.body
        f = [r for r in self.frames if (x0 is None or r[-1][0] >= x0) and (x1 is None or r[-1][0] <= x1)]
        for s in (-1, 1):
            for a, c in zip(f, f[1:]):
                if lip: b.tube(paint, (a[-1][0], a[-1][1] + .06, s * (a[-1][2] - .06)), (c[-1][0], c[-1][1] + .06, s * (c[-1][2] - .06)), .13, n=4, caps=False)
                for d in drops:
                    p, q = [(r[-1][0], r[-1][1] - d, s * (self.side(r[-1][0], r[-1][1] - d) + .02)) for r in (a, c)]
                    if p[2] * s > .3 and q[2] * s > .3: b.tube(paint, p, q, .1, n=4, caps=False)

    def spurs(self, xs, drop=.55):
        """Little drain pipes sticking out of the hull."""
        for x in xs:
            y = self.edge(x)[0] - drop
            for s in (-1, 1):
                w = self.side(x, y)
                self.body.tube('dark', (x, y, s * (w - .1)), (x, y - .06, s * (w + .16)), .13, n=5, caps='b')

    def anchor(self, x, drop=2.4, size=1):
        """An anchor housed against each bow, in its round pipe."""
        y = self.edge(x)[0] - drop
        for s in (-1, 1):
            w = self.side(x, y)
            self.body.tube('dark', (x, y + .5 * size, s * (w - .4)), (x, y + .5 * size, s * (w + .12)), .62 * size, n=10)
            v = lambda dy: s * (self.side(x, y + dy) + .18)
            self.body.tube('dark', (x, y + .5 * size, v(.5 * size)), (x, y - 1.1 * size, v(-1.1 * size)), .14 * size, n=6)
            for d in (-1, 1): self.body.tube('dark', (x, y - 1.1 * size, v(-1.1 * size)), (x + d * .85 * size, y - .45 * size, v(-.45 * size)), .2 * size, .08 * size, n=5)

    def foredeck(self, x, reach=8, chain=True):
        """Capstans, chains and their stoppers, and bitts. x is where the capstans stand."""
        b = self.body
        at = lambda q: self.edge(q)[0]
        for z in (-1, 1):
            b.tube('steel', (x, at(x) - .1, z), (x, at(x) + .25, z), .75, n=10)
            b.tube('dark', (x, at(x) + .2, z), (x, at(x) + .95, z), .42, .34, n=9)
            b.tube('dark', (x, at(x) + .9, z), (x, at(x) + 1.05, z), .55, n=9)
            for i in range(int(reach / .55)):  # links, every second one on edge
                q = x + .6 + i * .55
                if self.edge(q)[1] > abs(z): b.box('dark', q, at(q) + .04, z * (1 - .25 * i * .55 / reach), .5, .16 if i % 2 else .26, .3 if i % 2 else .12, tip=math.degrees(math.atan2(at(q + .5) - at(q), .5)))
            for d in (-3, 3.4):
                w = self.edge(x + d)[1] - .8
                if w > .8: b.bitts(x + d, at(x + d), z * w)
        b.vent(x - 2.4, at(x - 2.4), .9, .7)
        b.locker(x - 2.2, at(x - 2.2), -1.2)

    def cells(self, top, spots, paint='lid'):
        """Launch cells: a hole through the decks for each, a mark the game hangs the real lid and shaft on (silos.py), and a plain
        shut lid, all of them one piece called lids, for when she is only seen from afar. spots: (x, z, half the hole, paint)."""
        b, plain = self.body.bm, self.part('lids', (0, 0, 0))
        for i, (x, z, half, paint) in enumerate(spots):
            self.point(f'hatch_{i}', (x, top, z))
            plain.box(paint, x, top, z, half * 2.1, .3, half * 2.1, top=(.95, .95), cut='b')
            lo, hi = V(x - half, .5, z + half), V(x + half, top + .2, z - half)
            inside = lambda q, e=0: all(lo[k] - e < q[k] < hi[k] + e for k in range(3))
            for k in (0, 1):
                for edge in (lo[k], hi[k]):
                    near = [f for f in b.faces if all(min(v.co[j] for v in f.verts) < hi[j] and max(v.co[j] for v in f.verts) > lo[j] for j in range(3))]
                    way = Vector((k == 0, k == 1, 0))
                    bmesh.ops.bisect_plane(b, geom=near + list({e for f in near for e in f.edges}) + list({v for f in near for v in f.verts}), plane_co=way * edge, plane_no=way)
            gone = [f for f in b.faces if inside(f.calc_center_median())]
            self.body.facing = [f for f in self.body.facing if f.is_valid and f not in set(gone)]
            self.body.kept = [f for f in self.body.kept if f.is_valid]
            bmesh.ops.delete(b, geom=gone, context='FACES')

    def build(self):
        """Turn the shapes into Blender objects. Moving parts become children of the hull."""
        mats = []
        for name in self.order:
            m = bpy.data.materials.new(name)
            mats.append(m)
        obs = {}
        for p in self.parts:
            p.bm.normal_update()
            loose = set(p.kept) | set(p.facing)
            bmesh.ops.recalc_face_normals(p.bm, faces=[f for f in p.bm.faces if f not in loose])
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


def sail(p, x, y, wide, high, way):
    """A curved lattice radar, wide across the ship, facing ahead (way 1) or astern (-1)."""
    n = 6
    at = lambda i, h: (x + way * (.9 * (2 * i / n - 1) ** 2), y + (h - .5) * high, (i / n - .5) * wide)
    for i in range(n):
        p.plate('white', [at(i, .06), at(i + 1, .06), at(i + 1, .94), at(i, .94)], .07)
        for h in (0, 1): p.tube('steel', at(i, h), at(i + 1, h), .1, n=4)
    for i in range(0, n + 1, 2): p.tube('steel', at(i, 0), at(i, 1), .1, n=4)
    p.tube('steel', (0, .6, 0), at(n // 2, .5), .18, n=5)
    p.tube('steel', (x + way * 3, y - high * .3, 0), at(n // 2, 0), .09, n=4)
    p.box('steel', x + way * 3, y - high * .35, 0, .5, .5, wide * .4)


def signs(s, *, sides=None, masthead=None, top=None, pennant=None, ensign=None, stern=None, deck=()):
    """Marks where flags and lamps go; src/world/rig.js draws them. sides: (x, y, half width) for the red and green side lights.
    deck: up to six (x, y) or (x, y, z) lamps that also light the paint below them."""
    if sides:
        x, y, w = sides
        for z, k in ((-1, 'p'), (1, 'g')):
            s.body.box('dark', x, y - .3, z * (w - .1), 1.1, .7, .12)
            s.point('lamp_' + k, (x + .2, y, z * (w + .12)))
    for k, at in (('lamp_m', masthead), ('lamp_r', top), ('lamp_s', stern)):
        if at: s.point(k, (at[0], at[1], 0))
    for k, at in (('flag_p', pennant), ('flag_e', ensign)):
        if at: s.point(k, (*at, 0)[:3])
    for i, at in enumerate(deck):
        x, y, z = (*at, 0)[:3]
        s.body.lamp(x, y + .15, z)
        s.point(f'lamp_d{i}', (x, y - .1, z))
