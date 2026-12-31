// The land, and what the shore's radars can see. No drawing here.
//
// A place is a stretch of coast with one inlet per target. The sea is on the low-x side and the coast runs along z.
// Each target ("site") sits L metres up its own inlet, and z says how far along the coast that inlet is.
import { commission } from './ships.js';
const smooth = (a, b, v) => {
  v = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return v * v * (3 - 2 * v);
};
// Anything here that takes a site also takes the whole place (the list of sites).
const sitesOf = m => (Array.isArray(m) ? m : m.place || [m]);

// Turn a mission's target list into live sites that share one coast. Sort order along the coast doesn't matter.
// open: true means no coast at all, only sea.
// isle: { x, z, r } makes it an island: past r metres from there the land ends in the sea.
export function makePlace(targets, open, isle) {
  const sites = targets.map(t => ({ z: 0, ...(t.kind === 'ship' ? commission(t) : t), dead: false })).sort((a, b) => a.z - b.z),
    ashore = sites.filter(s => s.kind !== 'ship' && !s.beside),
    still = sites.filter(s => !s.moves);
  // Ships don't make a coast. If there is nothing else, the coast behind them is drawn from copies of the ones at anchor.
  sites.shore = open ? [] : ashore.length ? ashore : (still.length ? still : sites.slice(0, 1)).map(s => ({ ...s, place: null }));
  sites.shore.isle = isle;
  // beside: the id of a site it shares an inlet with. It gets level ground of its own there, and no inlet.
  for (const s of sites.filter(s => s.beside)) {
    const host = sites.find(h => h.id === s.beside);
    s.seed = host.seed;
    (host.pads ||= []).push(s);
  }
  for (const s of sites) s.place = sites;
  return sites;
}
// The sites that shape the land.
const shoreOf = m => (Array.isArray(m) ? m.shore || m : m.place?.shore || [m]);
const afloat = m => m.kind === 'ship';

// The middle of a site's inlet at x, and the target itself.
export const river = (m, x) => (m.z || 0) + 75 * Math.sin(x / 430 + m.seed);
// Ships are where they are: see ships.js. Anything else that moves has slid along the coast by m.slid since the mission began.
export const spot = m => [m.L, 7, afloat(m) ? m.z : river(m, m.L) + (m.slid || 0)];

// The land one inlet would make on its own.
function inlet(m, x, z) {
  const d = Math.abs(z - river(m, x)),
    n = Math.sin(x * 0.011 + m.seed * 3) * Math.cos(z * 0.013) + 0.5 * Math.sin(x * 0.027 + z * 0.021);
  const shore = smooth(520, 1000, x + 130 * Math.sin(z * 0.009 + m.seed) + Math.min(d, 900) * 0.25); // open sea first, then an inlet
  let h =
    -9 +
    shore * (4 + smooth(34, 74, d) * 11 + smooth(120, 520, d) * (150 + 55 * n) + smooth(60, 200, d) * 6 * n);
  if (m.ridge) h += m.ridge.h * Math.exp(-((((x - m.ridge.x) / m.ridge.w) * 1.9) ** 2)) * (1 + 0.12 * n);
  if (afloat(m)) return h; // afloat: no level ground around it
  for (const p of m.pads ? [m, ...m.pads] : [m]) {
    const t = Math.hypot(x - p.L, z - river(p, p.L)),
      k = 1 - smooth(70, 170, t);
    h += (6 - h) * k;
  }
  return h;
}
// The height of the land here. Between two inlets it blends from one to the other.
export function land(m, x, z) {
  const S = shoreOf(m),
    I = S.isle;
  if (!S.length) return -40; // open sea
  if (!I) return coastAt(S, x, z);
  const k = smooth(I.r * 0.78, I.r, Math.hypot(x - I.x, z - I.z) + 60 * Math.sin(x * 0.006 + z * 0.005));
  return k >= 1 ? -20 : coastAt(S, x, z) * (1 - k) - 20 * k;
}
function coastAt(S, x, z) {
  let i = 0;
  while (i < S.length - 1 && z > S[i + 1].z) i++;
  const a = S[i],
    b = S[i + 1];
  if (!b || z <= a.z) return inlet(a, x, z);
  const k = smooth(0.32, 0.68, (z - a.z) / (b.z - a.z));
  return k <= 0 ? inlet(a, x, z) : k >= 1 ? inlet(b, x, z) : inlet(a, x, z) * (1 - k) + inlet(b, x, z) * k;
}
export const floorAt = (m, x, z) => Math.max(0, land(m, x, z));
// The height at which the radar can see you here. Hills in the way push it up.
export function seenAbove(m, x, z) {
  if (!m.radar) return Infinity;
  const [tx, , tz] = spot(m),
    d = Math.hypot(tx - x, tz - z);
  if (d > m.radar.r || (x > tx + 60 && !afloat(m))) return Infinity; // a radar ashore looks out to sea, a ship's looks all round
  let y = floorAt(m, x, z) + 16 + d * 0.034;
  const ry = 20;
  for (let i = 1; i < 16; i++) {
    const t = i / 16,
      h = floorAt(m, tx + (x - tx) * t, tz + (z - tz) * t);
    y = Math.max(y, ry + (h - ry) / t);
  }
  return y;
}
// The radar with the best view of this spot, and the height it can see down to. Dead radars see nothing.
export function watcher(m, x, z) {
  let floor = Infinity,
    by = null;
  for (const s of sitesOf(m)) {
    if (!s.radar || s.dead) continue;
    const y = seenAbove(s, x, z);
    if (y < floor) [floor, by] = [y, s];
  }
  return { floor, by };
}
// Every live site along this coast that has guns.
export const gunners = m => sitesOf(m).filter(s => s.guns && !s.dead);
// Is this spot inside someone's jamming? jams is how far it reaches in metres, or true for the usual kilometre.
export const jammed = (m, x, z) =>
  sitesOf(m).some(s => s.jams && !s.dead && Math.hypot(s.L - x, spot(s)[2] - z) < jamReach(s, Math.atan2(z - spot(s)[2], x - s.L)));
// How far it reaches in one direction (radians, 0 is inland). jamr is its reach in metres, for a site the story only calls a
// jammer. behind: how much of that is left on the landward side, when it points out to sea.
export function jamReach(s, way) {
  const r = s.jams === true ? s.jamr || 1000 : s.jams;
  if (s.behind === undefined) return r;
  return r * (s.behind + (1 - s.behind) * smooth(-0.2, 0.6, -Math.cos(way)));
}
