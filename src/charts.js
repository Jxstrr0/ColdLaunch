// Two drawings: the captain's chart for the briefing, and the side view of a flight.
import { land, seenAbove, spot } from './sim/land.js';
import { paintLand, nameSpot, mark, LASTS } from './ui/glass.js';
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

const WINDOW = 3200, // metres of a long flight worth showing: the part where it went wrong
  GUNS = 440; // how far guns reach. They can hardly aim at anything steeper than STEEP radians
const STEEP = 0.85;
// The flight unrolled: every step as how far it had gone by then, whichever way it turned, and on to the target from where it
// ended. u is metres from the start of the picture, and home is where the target is.
function unroll(f) {
  const [tx, , tz] = spot(f.m),
    flown = [];
  let u = 0,
    near = 0;
  f.path.forEach((p, i) => {
    const q = f.path[i - 1] || p;
    u += Math.hypot(p.x - q.x, p.z - q.z);
    flown.push({ ...p, u, d: Math.hypot(p.x - tx, p.z - tz) });
    if (flown[i].d < flown[near].d) near = i;
  });
  // went by it: the target is where it was closest. Fell short: some way further on
  const end = flown.at(-1),
    passed = end.u - flown[near].u > 60,
    home = passed ? flown[near].u : end.u + end.d,
    last = Math.max(home + 120, end.u + 40),
    x0 = Math.max(0, Math.min(home, end.u) - WINDOW),
    rest = [];
  for (let v = end.u + 25; !passed && v <= last; v += 25) {
    const k = end.d ? (v - end.u) / end.d : 0;
    rest.push({ u: v, x: end.x + (tx - end.x) * k, z: end.z + (tz - end.z) * k });
  }
  const cut = Math.max(0, flown.findIndex(p => p.u >= x0));
  return { flown: flown.slice(cut), rest, home, x0, last, all: end.u };
}
// From the side: the land, where radar could see, where guns could reach, the path, and in dashes the line that would have
// worked. f.eyes and f.teeth are the radars and the guns that were live when it flew.
export function side(c, f) {
  const [g, w, h] = paper(c, () => side(c, f)),
    m = f.m,
    { flown: P, rest, home, x0, last, all } = unroll(f),
    ghost = f.why?.ghost,
    top = Math.max(170, Math.max(...P.map(p => p.y)) + 40, ghost === 'top' ? 340 : 0),
    X = u => ((u - x0) / (last - x0)) * w,
    Y = y => h - 18 - (y / top) * (h - 34),
    ground = [...P, ...rest].map(p => ({ ...p, h: Math.max(-9, land(m, p.x, p.z)) })),
    strips = fn => ground.forEach((p, i) => fn(p, Math.round(X(p.u)), Math.round(ground[i + 1] ? X(ground[i + 1].u) : w)));
  g.fillStyle = INK.glass;
  g.fillRect(0, 0, w, h);
  const eyes = f.eyes || [];
  let shown = 0;
  g.fillStyle = INK.seen;
  strips((p, a, b) => {
    const s = Math.min(...eyes.map(r => seenAbove(r, p.x, p.z)));
    if (s > 9999 || Y(s) < 0) return;
    g.fillRect(a, 0, b - a, Y(s));
    shown += b - a;
  });
  // the guns' reach is a dome with its top cut out
  let guns = null;
  g.fillStyle = INK.foe + '4d';
  strips((p, a, b) => {
    const d = Math.min(...(f.teeth || []).map(q => Math.hypot(q.L - p.x, spot(q)[2] - p.z)));
    if (!(d < GUNS)) return;
    const high = Math.min(Math.sqrt(GUNS * GUNS - d * d), d * Math.tan(STEEP) + 12);
    g.fillRect(a, Y(high), b - a, Y(Math.max(0, p.h)) - Y(high));
    guns = [guns ? guns[0] : a, b];
  });
  g.fillStyle = INK.deep;
  g.fillRect(0, Y(0), w, h);
  g.fillStyle = INK.hill;
  g.beginPath();
  g.moveTo(0, h);
  for (const p of ground) g.lineTo(X(p.u), Y(p.h));
  g.lineTo(w, Y(ground.at(-1).h));
  g.lineTo(w, h);
  g.fill();
  g.fillStyle = INK.mine;
  g.fillRect(X(home) - 5, Y(20), 10, Y(6) - Y(20));
  // What would have worked.
  const way = ghost && better(ghost, ground, home, p => Math.min(...eyes.map(r => seenAbove(r, p.x, p.z))));
  if (way) {
    g.strokeStyle = INK.advice;
    g.lineWidth = 2;
    g.setLineDash([6, 5]);
    g.beginPath();
    for (const [u, y] of way) g.lineTo(X(u), Y(y));
    g.stroke();
    g.setLineDash([]);
  }
  const line = (colour, width, test) => {
    g.strokeStyle = colour;
    g.lineWidth = width;
    g.lineJoin = 'round';
    g.beginPath();
    let down = false;
    for (const p of P) {
      if (test(p)) g[down ? 'lineTo' : 'moveTo'](X(p.u), Y(p.y));
      down = test(p);
    }
    g.stroke();
  };
  line(INK.mine, 2.5, () => true);
  line(INK.foe, 4, p => p.y > p.s);
  const ex = Math.max(9, Math.min(w - 9, X(P.at(-1).u))),
    ey = Math.max(9, Y(P.at(-1).y));
  g.strokeStyle = INK.foe;
  g.lineWidth = 3.5;
  g.beginPath();
  if (f.end === 'hit') g.arc(ex, ey, 7, 0, 7);
  else for (const s of [-1, 1]) (g.moveTo(ex - 6, ey - 6 * s), g.lineTo(ex + 6, ey + 6 * s));
  g.stroke();
  const dots = l =>
    (l || []).slice(1).flatMap(([u, y], i) => [0, 0.2, 0.4, 0.6, 0.8].map(k => ({ l: X(u + (l[i][0] - u) * k) - 3, r: X(u + (l[i][0] - u) * k) + 3, t: Y(y + (l[i][1] - y) * k) - 3, b: Y(y + (l[i][1] - y) * k) + 3 })));
  // Words, each only where it has room, and none on top of another or on the path.
  g.font = '13px "PT Sans",Arial';
  const used = P.map(p => ({ l: X(p.u) - 4, r: X(p.u) + 4, t: Y(p.y) - 4, b: Y(p.y) + 4 })).concat({ l: ex - 10, r: ex + 10, t: ey - 10, b: ey + 10 }, dots(way)),
    word = (text, colour, spots) => {
      const wide = g.measureText(text).width;
      for (const [cx, y] of spots) {
        const l = Math.max(6, Math.min(w - wide - 6, cx - wide / 2)),
          q = { l: l - 3, r: l + wide + 3, t: y - 12, b: y + 4 };
        if (q.t < 0 || q.b > h || used.some(o => o.l < q.r && o.r > q.l && o.t < q.b && o.b > q.t)) continue;
        used.push(q);
        g.fillStyle = colour;
        g.fillText(text, l, y);
        return;
      }
    };
  const tops = x => [14, 30, 46, 62].map(y => [x, y]);
  if (way) {
    const [u, y] = way[Math.floor(way.length / 2)];
    word('Try this', INK.advice, [[X(u), Y(y) - 7], [X(u) - 50, Y(y) - 7], [X(u) - 70, Y(y) + 16], [X(way[0][0]) + 20, Y(way[0][1]) - 7], [X(way[0][0]) + 20, Y(way[0][1]) + 17]]);
  }
  if (guns && f.end === 'guns') word('Guns reach here', INK.caution, [...tops((guns[0] + guns[1]) / 2), ...tops(guns[0] - 60)]);
  if (shown > w * 0.15) word('Radar sees you up here', INK.caution, [...tops(X(home) - 75 - w * 0.1), ...tops(w / 2)]);
  if (x0 > 0) word(`Last ${((last - x0) / 1000).toFixed(1)} of ${(all / 1000).toFixed(0)} km`, INK.words, [[60, h - 5], [60, 14], [60, 30]]);
}
// The line to draw in dashes, as [u, height] pairs. Low: just off the ground all the way, then in. Dive: level, then down from
// about 300 m. Top: climb, then down on the roof.
function better(kind, ground, home, seen) {
  const before = ground.filter(p => p.u < home);
  if (!before.length || home - before[0].u < 350) return null;
  // no use where the land itself lifts it into view
  if (kind === 'low' && before.filter(p => p.u < home - 200 && p.h + 15 > seen(p)).length > before.length * 0.15) return null;
  if (kind === 'low') return [...before.filter(p => p.u < home - 200).map(p => [p.u, Math.max(0, p.h) + 15]), [home, 12]];
  // in level from the height it really flew, if that was any use
  const was = before.findLast(p => p.u < home - 290)?.y,
    tall = kind === 'top' ? 300 : was > 15 && was < 120 ? was : 50,
    drop = kind === 'top' ? 215 : 290,
    from = Math.max(before[0].u, home - (kind === 'top' ? 1000 : 800));
  return [...(kind === 'top' ? [[from, 60], [Math.min(home - drop - 60, from + 380), tall]] : [[from, tall]]), [home - drop, tall], [home, 14]];
}
