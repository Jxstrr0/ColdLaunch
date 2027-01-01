"""Turns the baked maps into weathered paint: colour, roughness and a height map for dents and welds."""
import sys, os, importlib, numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import map_coordinates, distance_transform_edt, zoom
NAME = sys.argv[1] if len(sys.argv) > 1 else 'boat'; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); ship = importlib.import_module(NAME)
OUT = f'{HERE}/out/{NAME}'; os.makedirs(OUT, exist_ok=True)
import shapes as S
K = ship.LOOK; L = lambda n: np.load(f'{OUT}/{n}.npy')
pos, nor, idm, edge, ao = L('pos'), L('nor'), L('id')[..., 0], L('edge')[..., 0], L('ao')[..., 0]
SZ = pos.shape[0]; full = idm > .01
P = ((pos[full] - .5) * 2 * ship.LOOK.get('span', 50)).astype(np.float32); x, y, z = P[:, 0], P[:, 2], -P[:, 1]
Nn = nor[full] * 2 - 1; nx, ny, nz = Nn[:, 0], Nn[:, 2], -Nn[:, 1]
pid = np.round(idm[full] * 32 - 1).astype(int); wear = np.clip(1 - np.abs(edge[full]), 0, 1); shade = zoom(ao, SZ // ao.shape[0], order=1)[full]
is_ = lambda *n: np.isin(pid, [S.PAINTS.index(k) for k in n])
rng = np.random.default_rng(7); G = [rng.random((48, 48, 48), dtype=np.float32) for _ in range(5)]
def noise(a, b, c, k=0): return map_coordinates(G[k % 5], [a, b, c], order=1, mode='grid-wrap', prefilter=False)
def fbm(s, k=0, o=4, sy=1.):
    t, w, n = 0, .5, 0
    for i in range(o): f = s * 2.03 ** i; t = t + w * noise(x * f + 9 * i, y * f * sy + 5 * i, z * f + 3 * i, k + i); n += w; w *= .55
    return t / n
step = lambda a, b, v: np.clip((v - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((v - a) / (b - a), 0, 1))
hexc = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
COL = dict(hull='#87949a', upper='#a2aca9', deck='#84402f', black='#25282a', glass='#16242a', white='#d2d3c6', red='#8f3426', dark='#1c1f20', gunmetal='#4a5052', yellow='#c79a2b', tube='#84918f', hatch='#b3bab4',
           concrete='#b0ab99', olive='#626b48', sand='#b5a67f', wood='#77684e', canvas='#7b7952', earth='#73693f', char='#24221f', rubble='#8b8475', tin='#8f9792', brick='#7d4a38', blue='#3c5f80')
RGH = dict(hull=.62, upper=.62, deck=.86, black=.8, glass=.14, white=.55, red=.6, dark=.9, gunmetal=.5, yellow=.7, tube=.6, hatch=.62, concrete=.9, olive=.75, sand=.75, wood=.92, canvas=.95, earth=1, char=.95, rubble=.95, tin=.6, brick=.9, blue=.6)
c = np.stack([hexc(COL[k]) for k in S.PAINTS])[pid]; rough = np.array([RGH[k] for k in S.PAINTS], np.float32)[pid]; H = np.zeros(len(x), np.float32)
def mix(col, a): global c; a = np.clip(a, 0, 1)[:, None]; c = c * (1 - a) + (hexc(col) if isinstance(col, str) else col) * a
def tone(a): global c; c = c * (1 + a[:, None])
steel = is_('hull', 'upper', 'tube', 'hatch', 'white', 'red'); wall = np.abs(ny) < .55; side = wall & (np.abs(nz) > np.abs(nx)); along = np.where(side, x, z)
big, mid, fine = fbm(.11, 0), fbm(.7, 1), fbm(3.2, 2)
# saving fills the gaps between shapes, so edges don't bleed
idx = distance_transform_edt(~full, return_distances=False, return_indices=True)
def save(name, v, size=SZ):
    v = np.asarray(v, np.float32); a = np.zeros((SZ, SZ) + v.shape[1:], np.float32); a[full] = v; a = a[tuple(idx)]; im = Image.fromarray((np.clip(a[::-1], 0, 1) * 255 + .5).astype(np.uint8)); im = im if size == SZ else im.resize((size, size), Image.LANCZOS); im.save(f'{OUT}/{name}.png')
def finish(): save('colour', c); save('orm', np.stack([np.clip(shade, 0, 1), rough, np.zeros_like(rough)], 1), 1024); lo, hi = -2.5, 1.5; save('height', (H - lo) / (hi - lo))
def grid(u, v, su, sv, w, off=.5):
    r = np.floor(v / sv); uu = u / su + (r % 2) * off; du = np.abs(uu - np.round(uu)) * su; dv = np.abs(v / sv - np.round(v / sv)) * sv
    return np.maximum(np.exp(-(du / w) ** 2), np.exp(-(dv / w) ** 2)), np.floor(uu), r
def cell(a, b, k): return G[k][(a.astype(int) * 7) % 48, (b.astype(int) * 13) % 48, k * 5]
if hasattr(ship, 'weather'): ship.weather(sys.modules[__name__]); finish(); print('painted'); sys.exit()   # not a ship: it has its own weathering
# --- red underside, black waterline band
hull = is_("hull")
shell = hull & (y < 4.8) & (K['shell'](x, y, z))
wob = (mid - .5) * .12
mix('#7c2a1f', shell * step(.42, .36, y + wob)); mix('#1d2123', shell * (step(.36, .42, y + wob) * step(.92, .86, y + wob)))
# --- plates: welded seams, slightly different greys, touch-up squares
ws, a, b = grid(along, y - .3, 4.8, 1.55, .035); plate = steel & wall & ~is_('white', 'red')
tone(np.where(plate, (cell(a, b, 0) - .5) * .10, 0)); H += np.where(plate, ws * .5, 0); mix('#5e6869', plate * ws * .28)
ts, a2, b2 = grid(along + 1.3, y + .4, 1.9, .95, .03, .37); touch = plate & (cell(a2, b2, 1) > .87); tone(np.where(touch, np.where(cell(a2, b2, 2) > .5, .10, -.10), 0))
# thin plating sags between its frames, the 'hungry horse' look
H += np.where(shell, -1.5 * np.abs(np.sin(np.pi * x / 1.25)) ** .8 * np.abs(np.sin(np.pi * (y - .3) / 1.55)) ** .8 * (.35 + mid), 0)
up = is_('upper') & wall; H += np.where(up, -.6 * np.abs(np.sin(np.pi * along / 1.1)) * np.abs(np.sin(np.pi * y / 1.4)) * (.3 + mid), 0)
ds, a3, b3 = grid(x, z, 5.2, 1.9, .04); deck = is_('deck'); H += np.where(deck, ds * .5 + fine * .35, 0); tone(np.where(deck, (cell(a3, b3, 3) - .5) * .12, 0)); mix('#5b2c22', deck * ds * .5)
tone((big - .5) * .28 + (fine - .5) * .10)
# --- sun-bleached tops and salt
mix('#c4c6bb', (ny > .6) * steel * step(.45, .75, mid) * .28); mix('#a8755f', deck * step(.48, .72, mid) * .5); mix('#4c241c', deck * step(.52, .3, big) * .35)
mix('#c9cbc0', shell * step(.5, .8, fbm(1.1, 3, 3, .25)) * step(2.4, .9, y) * step(.8, 1.0, y) * .5)   # dried salt above the waterline
# --- painted marks
def stencil(text, px=220): f = ImageFont.truetype('/usr/share/fonts/truetype/freefont/FreeSansBold.ttf', px); b = f.getbbox(text, stroke_width=0); im = Image.new('L', (b[2] - b[0] + 24, b[3] - b[1] + 24)); ImageDraw.Draw(im).text((12 - b[0], 12 - b[1]), text, 255, font=f); return np.asarray(im, np.float32) / 255
def stamp(im, u, v, mask, col, a=1.):  # u, v run 0..1 across the picture, v from the bottom
    h, w = im.shape; q = mask & (u > 0) & (u < 1) & (v > 0) & (v < 1); t = np.zeros(len(x), np.float32); t[q] = map_coordinates(im, [(1 - v[q]) * (h - 1), u[q] * (w - 1)], order=1); mix(col, t * a)
num = stencil(K['number']); wear_paint = .92 - .55 * step(.55, .72, mid)
for s in (1, -1):
    x0, y0, h = K['number_at']; w = h * num.shape[1] / num.shape[0]; u = (x - x0) / w if s > 0 else (x0 + w - x) / w
    face = shell & (nz * s > .2)
    stamp(num, u - (.035 if s > 0 else .035), (y - y0) / h + .04, face, '#22282b', wear_paint * .8); stamp(num, u, (y - y0) / h, face, '#dcdccf', wear_paint)
    for i in range(5): m = stencil(str(2 + i), 60); xx = K['draught_x']; u2 = ((x - xx) / .32) if s > 0 else ((xx + .32 - x) / .32); stamp(m, u2, (y - (.95 + i * .5)) / .3, face, '#dcdccf', .85)
ship.marks(sys.modules[__name__])   # whatever is painted on this ship only
for gx in K['gun_rings']: r = np.hypot(x - gx, z); mix('#c9b98a', deck * step(.09, .05, np.abs(r - 4.1)) * wear_paint * .8)
for s in (1, -1):  # small dark portholes in the hull
    for px in K['portholes']: r = np.hypot(x - px, y - K['porthole_y']); f = shell & (nz * s > .2); mix('#5e6869', f * step(.30, .27, r)); mix('#12181b', f * step(.21, .18, r)); rough = np.where(f & (r < .19), .2, rough)
# --- rust
RUST = hexc('#6e3a20')[None] * (.65 + .8 * fine[:, None]) + np.array([.10, .03, 0], np.float32)[None] * mid[:, None]
patch = step(.575, .69, fbm(.42, 3, 5) * .62 + fine * .38 - .09 * (shell & (y < .4)) + (.03 * is_('tube')) + np.clip(.1 * (1.6 - y), -.06, .10) * shell)
chips = step(.32, .75, wear * 2.4 * (.35 + fine)) * step(.40, .56, mid)
hs = lambda k, f: noise(x * f, y * .05 + k, z * f, k)
runs = step(.63, .88, hs(1, 2.1) * .6 + hs(2, 5.3) * .4 + (mid - .5) * .35) * step(.42, .62, fbm(.16, 4, 3))   # streaks that follow gravity
scup = np.zeros(len(x), np.float32); hole = scup.copy()
for i, px in enumerate(np.arange(*K['scuppers'])):
    for s in (1, -1):
        j = rng.random(3); cx = px + j[0] * 1.2; ln = 1.0 + 3.0 * j[1] ** 1.3; top_y = 4.25 + max(0, (cx - 19.6) / 20.4) ** 1.7 * 2.3; f = shell & (nz * s > .1); dn = np.clip((top_y - y) / ln, 0, 1)
        lean = x - cx - (noise(y * .8 + i, y * 0 + s, y * 0, 2) - .5) * .25; scup += f * (y < top_y) * np.exp(-(lean / (.10 + .22 * dn)) ** 2) * (1 - dn) ** 1.1 * (.55 + .6 * j[2]); hole = np.maximum(hole, f * step(.13, .10, np.hypot(x - cx, y - top_y)))
for s in (1, -1): dn = np.clip((3.2 - y) / 3.2, 0, 1); scup += shell * (z * s > 0) * (y < 3.3) * (y > .3) * np.exp(-((x - K['anchor_x']) / (.35 + .5 * dn)) ** 2) * (1 - dn) * (.4 + 1.1 * hs(3, 4))
for s in (1, -1):
    for px in K['portholes']: dn = np.clip((K['porthole_y'] - .25 - y) / 1.4, 0, 1); scup += shell * (z * s > 0) * (y < K['porthole_y'] - .25) * np.exp(-((x - px) / (.09 + .08 * dn)) ** 2) * (1 - dn) * .7
walls = steel & wall & (y > .5); seam_rust = plate * ws * step(.5, .68, mid) * .8
rust = np.clip(patch * np.where(is_('white'), .15, np.where(deck, .7, np.where(is_('red'), .5, .95))) * (steel | deck | is_('gunmetal', 'yellow')) + chips * (steel | deck | is_('yellow')) * .9 + seam_rust, 0, 1)
stain = np.clip(walls * runs * np.where(shell, .8, .55) + scup * (.7 + fine * .6) * walls, 0, 1)
c = c * (1 - (stain * .8)[:, None]) + (RUST * .75 + c * .25) * (stain * .8)[:, None]; c = c * (1 - rust[:, None]) + RUST * rust[:, None]
mix('#101314', hole); halo = step(.52, .62, fbm(.42, 3, 5) * .62 + fine * .38) * steel * (1 - rust); mix('#8a6248', halo * .22)
# --- grime, soot, weed at the waterline
mix('#22261f', shell * step(1.5, .7, y + (mid - .5) * .9) * .45 * (y > .3)); mix('#3f4a2c', shell * step(.55, .1, y + (fine - .5) * .5) * .6)
ship.soot(sys.modules[__name__])
sh = np.clip(shade, 0, 1); c = c * 1.16 * (.68 + .32 * sh)[:, None]; mix('#2c2a25', steel * step(.55, .15, sh) * .35)
rough = np.clip(rough + rust * .3 + stain * .15 + (fine - .5) * .16 - shell * step(1.6, .8, y) * .22 - deck * step(.52, .3, big) * .25, .1, 1); H += rust * .5 * fine - hole * 2
finish()
print('painted; mean colour', c.mean(0), 'rust', rust.mean())
