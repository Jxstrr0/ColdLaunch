// Two drawings: the captain's chart for the briefing, and the side view of a flight.
import { land, river, seenAbove, spot } from './sim/land.js';
import { paintLand, nameSpot, mark, LASTS } from './ui/glass.js';
import { WHY as MORE } from './sim/research.js';
import { known } from './sim/mission.js';
import { INK, called, inkOf } from './ui/ink.js';
// again: draws it once more, for when the phone is turned on its side.
function paper(c, again) {
  const w = c.clientWidth,
    h = c.clientHeight,
    k = Math.min((devicePixelRatio || 1) * (c.getBoundingClientRect().width / w || 1), 3), // a big screen enlarges the card
    g = c.getContext('2d', LASTS);
  c.width = w * k;
  c.height = h * k;
  g.scale(k, k);
  const ro = new ResizeObserver(() => c.clientWidth && (c.clientWidth !== w || c.clientHeight !== h) && (ro.disconnect(), again()));
  ro.observe(c);
  return [g, w, h];
}

// Looking down on the coast, with the shore at the top and the ship's route along the bottom.
export function map(c, run) {
  const [g, w, h] = paper(c, () => map(c, run)),
    R = run.mission.route,
    zs = [...R.map(p => p[1]), ...run.sites.map(m => m.z)],
    z0 = Math.min(...zs) - 250,
    z1 = Math.max(...zs) + 250,
    x0 = Math.min(-1900, ...R.map(p => p[0] - 200)),
    far = Math.max(...run.sites.map(m => m.L)),
    x1 = far + Math.max(420, (far - x0) * 0.06),
    X = z => ((z - z0) / (z1 - z0)) * w,
    Y = x => h - ((x - x0) / (x1 - x0)) * h,
    sea = document.createElement('canvas'),
    S = 1.5; // the land is painted a little coarse, then stretched
  sea.width = Math.ceil(w / S);
  sea.height = Math.ceil(h / S);
  paintLand(sea, run.sites, (i, j) => ({
    x: x0 + ((h - j * S) / h) * (x1 - x0),
    z: z0 + ((i * S) / w) * (z1 - z0),
  }));
  g.drawImage(sea, 0, 0, w, h);
  g.strokeStyle = INK.mine;
  g.lineWidth = 2;
  g.setLineDash([6, 5]);
  g.beginPath();
  R.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](X(z), Y(x)));
  g.stroke();
  g.setLineDash([]);
  const [ax, az] = R[0];
  g.fillStyle = INK.mine;
  g.beginPath();
  g.arc(X(az), Y(ax), 5, 0, 7);
  g.fill();
  g.font = '600 13px Oswald,Arial';
  const at = known(run).map(m => {
      const [x, , z] = spot(m);
      return [m, X(z), Y(x)];
    }),
    taken = at.map(([, x, y]) => mark(x, y, 7));
  for (const [m, px, py] of at) {
    g.strokeStyle = called(m) ? inkOf(m) : m.must ? INK.foe : INK.lit;
    g.lineWidth = 3;
    g.strokeRect(px - 6, py - 6, 12, 12);
    const n = nameSpot(taken, px, py, g.measureText(m.name).width, w, h, [22, 38, -12, 54, 70, 86]);
    if (!n) continue;
    g.fillStyle = called(m) ? inkOf(m) : m.must ? INK.orders : INK.words;
    g.strokeStyle = INK.glass;
    g.lineWidth = 4;
    g.strokeText(m.name, n.x, n.y);
    g.fillText(m.name, n.x, n.y);
  }
}

// From the side: the land, where radar could see, and the path. f.eyes are the radars that were live when it flew.
export function side(c, f) {
  const [g, w, h] = paper(c, () => side(c, f)),
    m = f.m,
    P = f.path,
    x0 = P[0].x,
    x1 = Math.max(m.L + 120, P.at(-1).x + 40),
    top = Math.max(170, f.peak + 40),
    X = x => ((x - x0) / (x1 - x0)) * w,
    Y = y => h - 18 - (y / top) * (h - 34),
    at = x => (P.find(p => p.x >= x) || { z: river(m, x) }).z,
    steps = fn => {
      for (let i = 0; i <= w; i += 3) fn(i, x0 + (i / w) * (x1 - x0));
    };
  g.fillStyle = INK.glass;
  g.fillRect(0, 0, w, h);
  const eyes = f.eyes || [];
  let shown = false;
  g.fillStyle = INK.seen;
  steps((i, x) => {
    const s = Math.min(...eyes.map(r => seenAbove(r, x, at(x))));
    if (s > 9999 || Y(s) < 0) return;
    g.fillRect(i, 0, 3, Y(s));
    shown = true;
  });
  g.fillStyle = INK.deep;
  g.fillRect(0, Y(0), w, h);
  g.fillStyle = INK.hill;
  g.beginPath();
  g.moveTo(0, h);
  steps((i, x) => g.lineTo(i, Y(Math.max(-9, land(m, x, at(x))))));
  g.lineTo(w, h);
  g.fill();
  g.fillStyle = INK.mine;
  g.fillRect(X(m.L) - 5, Y(20), 10, Y(6) - Y(20));
  const line = (colour, width, use) => {
    g.strokeStyle = colour;
    g.lineWidth = width;
    g.lineJoin = 'round';
    g.beginPath();
    let down = false;
    for (const p of P) {
      if (use(p)) g[down ? 'lineTo' : 'moveTo'](X(p.x), Y(p.y));
      down = use(p);
    }
    g.stroke();
  };
  line(INK.mine, 2.5, () => true);
  line(INK.foe, 4, p => p.y > p.s);
  const ex = Math.min(w - 9, X(P.at(-1).x)),
    ey = Math.max(9, Y(P.at(-1).y));
  g.strokeStyle = INK.foe;
  g.lineWidth = 3.5;
  g.beginPath();
  if (f.end === 'hit') g.arc(ex, ey, 7, 0, 7);
  else for (const s of [-1, 1]) (g.moveTo(ex - 6, ey - 6 * s), g.lineTo(ex + 6, ey + 6 * s));
  g.stroke();
  g.font = '13px "PT Sans",Arial';
  g.fillStyle = INK.caution;
  if (shown) g.fillText('Radar sees you up here', Math.max(6, X(m.L) - 150 - w * 0.1), 14);
}
// How each ending reads: [title, what to try].
export const WHY = {
  shot: [
    'Shot down',
    'Their radar saw you, and a missile followed. It cannot see you behind a hill, or low over the water.',
  ],
  guns: ['Cut up by the guns', 'Flat and slow is what guns like. Come down steeply, or go past much faster.'],
  light: ['It bounced off', 'That concrete is too thick for a light warhead.'],
  flat: [
    'The wall held',
    'The walls are thick, but the roof is not. Climb first, then dive at more than 45°.',
  ],
  ground: ['Flew too low', 'Low is good. Leave a little more room next time.'],
  slow: ['Ran out of speed', 'Climbing, hard turns and weight all cost speed. So does running out of fuel.'],
  missed: ['Flew past it', 'Press the dive button once you are lined up.'],
  hit: ['Target destroyed', ''],
  ...MORE,
};
// One line on how it went, for a flight that is over.
export const verdict = f =>
  f.end === 'hit'
    ? f.angle > 40
      ? `Straight through the top at ${Math.round(f.angle)}°.`
      : `In fast and flat, at ${Math.round((f.v * 3.6) / 10) * 10} km/h.`
    : f.stage > 2 && f.sent && f.m !== f.sent && !/shot|guns/.test(f.end)
      ? `It saw the ${f.m.name} first and went for that. On the chart, have it start looking closer in.`
      : f.stage > 2 && f.end === 'guns' && f.guns
        ? `The ${f.guns.name} was under your route. Draw the way around it, or send two together.`
        : WHY[f.end][1];
