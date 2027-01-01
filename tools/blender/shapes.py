"""Small shape kit for the ship builder.
Everything is in the game's own directions: x = towards the bow, y = up, z = starboard.
Shapes pile up in one list of points and faces; each face remembers its paint, which moving part
it belongs to, and whether it is 'thin' (railings, struts: painted from a swatch, not its own texture space)."""
import math
V, F, PAINT, PART, THIN = [], [], [], [], []
now = {'part': 'hull', 'thin': False, 'at': (0, 0, 0)}   # at: where the shape being built stands, so several things can be laid out side by side
PAINTS = ['hull', 'upper', 'deck', 'black', 'glass', 'white', 'red', 'dark', 'gunmetal', 'yellow', 'tube', 'hatch',
          'concrete', 'olive', 'sand', 'wood', 'canvas', 'earth', 'char', 'rubble', 'tin', 'brick', 'blue']   # new paints go at the end: a ship's bake remembers them by number

def add(pts, faces, paint, orient=True):
    """orient=True points every face away from the middle of the shape, -1 points them inwards, None leaves them."""
    b = len(V); V.extend(tuple(float(k + o) for k, o in zip(p, now['at'])) for p in pts)
    c = [sum(p[i] for p in pts) / len(pts) for i in range(3)]
    for f in faces:
        f = list(f)
        if orient is not None:
            n = [0, 0, 0]; m = [sum(pts[i][k] for i in f) / len(f) for k in range(3)]
            for i in range(len(f)):
                p, q = pts[f[i]], pts[f[(i + 1) % len(f)]]
                n[0] += (p[1] - q[1]) * (p[2] + q[2]); n[1] += (p[2] - q[2]) * (p[0] + q[0]); n[2] += (p[0] - q[0]) * (p[1] + q[1])
            d = sum(n[k] * (m[k] - c[k]) for k in range(3))
            if (d < 0) == (orient is True): f.reverse()
        F.append([b + i for i in f]); PAINT.append(PAINTS.index(paint)); PART.append(now['part']); THIN.append(now['thin'])

class part:
    def __init__(s, name): s.n = name
    def __enter__(s): s.o = now['part']; now['part'] = s.n
    def __exit__(s, *a): now['part'] = s.o
class thin:
    def __enter__(s): s.o = now['thin']; now['thin'] = True
    def __exit__(s, *a): now['thin'] = s.o

def turn(p, at, rx=0, ry=0, rz=0):
    x, y, z = p
    for a, k in ((rx, 0), (rz, 2), (ry, 1)):
        c, s = math.cos(a), math.sin(a)
        if k == 0: y, z = y * c - z * s, y * s + z * c
        elif k == 2: x, y = x * c - y * s, x * s + y * c
        else: x, z = x * c + z * s, -x * s + z * c
    return x + at[0], y + at[1], z + at[2]

def loft(a, b, paint, caps=(True, True), orient=True):
    """Joins two outlines with the same number of points."""
    n = len(a); f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    if caps[0]: f.append(tuple(range(n)))
    if caps[1]: f.append(tuple(range(n, 2 * n)))
    add(list(a) + list(b), f, paint, orient)

def box(paint, w, h, d, x, y, z, rx=0, ry=0, rz=0, taper=1.0):
    """y is the middle. taper shrinks the top."""
    q = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    a = [turn((i * w / 2, -h / 2, k * d / 2), (x, y, z), rx, ry, rz) for i, k in q]
    b = [turn((i * w / 2 * taper, h / 2, k * d / 2 * taper), (x, y, z), rx, ry, rz) for i, k in q]
    loft(a, b, paint)

def cyl(paint, r0, r1, a, b, n=10, caps=(True, True)):
    """A tube from point a (radius r0) to point b (radius r1)."""
    d = [b[i] - a[i] for i in range(3)]; L = math.sqrt(sum(k * k for k in d)); d = [k / L for k in d]
    up = (0, 1, 0) if abs(d[1]) < .9 else (1, 0, 0)
    u = cross(up, d); L = math.sqrt(sum(k * k for k in u)); u = [k / L for k in u]; w = cross(d, u)
    ring = lambda c, r: [tuple(c[k] + r * (math.cos(t) * u[k] + math.sin(t) * w[k]) for k in range(3)) for t in [(i + .5) * 2 * math.pi / n for i in range(n)]]
    loft(ring(a, r0), ring(b, r1), paint, caps)
cross = lambda a, b: (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])

def lathe(paint, prof, at, n=16, rx=0, ry=0, rz=0, squash=1):
    """Spins an outline [(radius, height), ...] around the upright axis, then tips it over."""
    pts, faces = [], []
    for r, y in prof:
        for i in range(n):
            t = (i + .5) * 2 * math.pi / n; pts.append(turn((r * math.cos(t), y, r * math.sin(t) * squash), at, rx, ry, rz))
    for j in range(len(prof) - 1):
        for i in range(n): faces.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    faces += [tuple(range(n)), tuple(range(len(pts) - n, len(pts)))]
    # every ring is convex-ish about the axis, so point faces away from the shape's middle
    add(pts, faces, paint)

def strut(paint, r, *pts):
    """A thin three-sided rod through the points."""
    with thin():
        for a, b in zip(pts, pts[1:]): cyl(paint, r, r, a, b, 3, (False, False))
