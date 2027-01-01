// The chart: where you plan a stage 3 or 4 shot. Tap to add a turn, drag anything to move it, then fire.
//   openChart(el, { run, site, build, most }, done)   done(plan, howMany), or done(null) if you back out
// It only shows what the ship has been told: places as reported, not as they are, and dummies look like anything else.
import { land, river, watcher, jamReach } from '../sim/land.js';
import { heard } from '../sim/mission.js';
import { reach } from '../sim/flight.js';
import { WAYS, PACE, planFor } from '../sim/guidance.js';
import { part, stageOf } from '../data/weapons.js';
import { paintLand, squares, nameSpot, mark, labels, LASTS } from '../ui/glass.js';
import { INK, called, inkOf } from '../ui/ink.js';

const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// A heading as an angle on the page, where the coast (+x) is up.
const turned = h => Math.atan2(-Math.cos(h), Math.sin(h));
const km = d => (d / 1000).toFixed(1) + ' km';
const told = m => m.report || { x: m.L, z: river(m, m.L) };

// Metres flown from the ship through every turn to the destination.
export const length = (from, plan) => [...plan.points, plan.dest].reduce(([d, a], b) => [d + gap(a, b), b], [0, from])[0];
// Points along the route, every step metres: { x, z, d }.
export function along(from, plan, step = 90) {
  const out = [];
  let a = from,
    d = 0;
  for (const b of [...plan.points, plan.dest]) {
    const L = gap(a, b);
    for (let k = 0; k < L; k += step) out.push({ x: a.x + ((b.x - a.x) * k) / L, z: a.z + ((b.z - a.z) * k) / L, d: d + k });
    d += L;
    a = b;
  }
  return out;
}

export function openChart(el, { run, site, build, most = 1 }, done) {
  const ship = { x: run.ship.x, z: run.ship.z },
    shown = run.sites.filter(m => !m.dead && !m.hidden),
    plan = planFor(site, site.armour ? 'top' : 'low', ship, shown),
    far = reach(build),
    see = part('eye', build.eye).see,
    pack = stageOf(build) === 4;
  const added = [...plan.points]; // turns in the order they were put down, for taking them back
  let n = Math.min(most, pack ? 2 : 1),
    grab = null;
  el.innerHTML = `<section class="con-panel ch" aria-label="Chart">
    <header><h1 class="con-plate">Draw the route</h1><button class="con-key" id="ch-zoom"></button><button class="con-key" id="ch-back">Back</button></header>
    <div class="con-screen ch-glass"><canvas class="ch-map" role="img" aria-label="Chart of the coast. Tap to add a turn, drag to move it."></canvas></div>
    <div class="con-screen ch-glass"><canvas class="ch-side" role="img" aria-label="Side view along the route: the land, and the height where radar can see you"></canvas><div class="ch-fact"></div></div>
    <div class="row ch-ways">${Object.entries(WAYS)
      .map(([k, w]) => `<button class="con-key" data-way="${k}">${w.name}</button>`)
      .join('')}</div>
    <label class="ch-wake"><span></span><input class="con-fader" type="range" min="500" max="2600" step="100" value="${plan.wake}"></label>
    <div class="row ch-keys"><button class="con-key" id="ch-undo">Remove turn</button>${most > 1 ? '<button class="con-key" id="ch-n"></button>' : ''}<button class="con-key red" id="ch-go">Fire</button></div></section>`;
  const q = s => el.querySelector(s),
    map = q('.ch-map'),
    side = q('.ch-side'),
    R = Math.min(devicePixelRatio || 1, 2);

  // The sea is at the bottom and the coast at the top, so x runs up the page and z across it.
  const all = [ship, ...shown.map(told)],
    X = p => W / 2 + (p.z - mid) * k,
    Y = p => H - (p.x - x0) * k,
    back = (px, py) => ({ x: x0 + (H - py) / k, z: mid + (px - W / 2) / k }),
    paper = document.createElement('canvas'),
    S = 2;
  let W, H, x0, mid, k, near = false;
  function fit() {
    if (!map.clientWidth) return; // the menu is over it. The observer below comes back to it
    W = map.clientWidth;
    H = map.clientHeight;
    for (const c of [map, side]) (c.width = c.clientWidth * R), (c.height = c.clientHeight * R);
    paper.width = Math.ceil(W / S);
    paper.height = Math.ceil(H / S);
    look(near);
    draw();
  }
  // Look at the whole trip, or closely at the last stretch around the destination. Either way the land is painted once.
  function look(close) {
    near = close;
    if (near) {
      k = W / 1700;
      x0 = plan.dest.x - (H / k) * 0.6;
      mid = plan.dest.z;
    } else {
      x0 = Math.min(...all.map(p => p.x)) - 350;
      const top = Math.max(...all.map(p => p.x)) + 1200;
      mid = (Math.min(...all.map(p => p.z)) + Math.max(...all.map(p => p.z))) / 2;
      k = Math.min(H / (top - x0), W / Math.max(1600, ...all.map(p => Math.abs(p.z - mid) * 2 + 700)));
    }
    paintLand(paper, run.sites, (i, j) => back(i * S, j * S));
  }

  function drawMap() {
    const g = map.getContext('2d', LASTS);
    g.setTransform(R, 0, 0, R, 0, 0);
    g.drawImage(paper, 0, 0, W, H);
    squares(g, W, H, k, x0, mid - W / 2 / k);
    const ring = (p, r, dash, fill) => {
      g.beginPath();
      g.arc(X(p), Y(p), r * k, 0, 7);
      g.setLineDash(dash);
      if (fill) (g.fillStyle = fill), g.fill();
      g.stroke();
      g.setLineDash([]);
    };
    const NAMES = (g.font = '600 14px Oswald, "Arial Narrow", sans-serif');
    const pts = [ship, ...plan.points, plan.dest],
      taken = [mark(X(plan.dest), Y(plan.dest), 10), ...plan.points.map(p => mark(X(p), Y(p), 9)), ...shown.map(m => mark(X(told(m)), Y(told(m)), 5))];
    // words keep off the route too, where they can
    pts.slice(1).forEach((b, i) => {
      const [ax, ay, bx, by] = [X(pts[i]), Y(pts[i]), X(b), Y(b)],
        n = Math.ceil(Math.hypot(bx - ax, by - ay) / 10);
      for (let j = 0; j <= n; j++) taken.push({ ...mark(ax + ((bx - ax) * j) / n, ay + ((by - ay) * j) / n, 2), soft: true });
    });
    const sorted = [...shown].sort((a, b) => (b === site) - (a === site));
    // one you were ordered to sink looks like all the others
    const tone = m => (called(m) ? inkOf(m) : m.friendly && !m.ordered ? INK.friend : INK.lit);
    for (const m of sorted) {
      const p = told(m);
      g.strokeStyle = INK.danger;
      g.lineWidth = 1.2;
      if (m.radar && heard(run, m)) ring(p, m.radar.r, [7, 5]);
      if (m.jams) {
        g.beginPath();
        for (let a = 0; a < 6.3; a += 0.1) g.lineTo(X({ z: p.z + Math.sin(a) * jamReach(m, a) }), Y({ x: p.x + Math.cos(a) * jamReach(m, a) }));
        g.setLineDash([2, 4]);
        g.fillStyle = INK.danger + '26';
        g.fill();
        g.stroke();
        g.setLineDash([]);
      }
      g.strokeStyle = INK.lit;
      if (m.off) ring(p, m.off, [3, 3], INK.lit + '26');
      g.fillStyle = tone(m);
      g.beginPath();
      if (m.kind === 'ship') g.ellipse(X(p), Y(p), 8, 3.5, turned(m.heading), 0, 7);
      else g.rect(X(p) - 5, Y(p) - 5, 10, 10);
      g.fill();
      if (m.moves && !(m.kind === 'ship' && !m.way)) {
        // an arrow to where it will be when your missile gets there
        const [h, v] = m.kind === 'ship' ? [m.heading, m.way] : [Math.PI / 2, m.moves === true ? 7 : m.moves],
          L = ((v * length(ship, plan)) / PACE) * k;
        g.save();
        g.translate(X(p), Y(p));
        g.rotate(turned(h));
        g.beginPath();
        g.moveTo(Math.min(9, L), 0);
        g.lineTo(L, 0);
        g.lineTo(L - 5, -4);
        g.moveTo(L, 0);
        g.lineTo(L - 5, 4);
        g.stroke();
        g.restore();
      }
    }
    // your route
    g.strokeStyle = INK.mine;
    g.lineWidth = 3;
    g.lineJoin = 'round';
    g.beginPath();
    pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p), Y(p)));
    g.stroke();
    g.lineWidth = 1.5;
    ring(plan.dest, plan.wake, [1, 5]);
    for (const p of plan.points) {
      g.fillStyle = INK.tube;
      g.beginPath();
      g.arc(X(p), Y(p), 8, 0, 7);
      g.fill();
      g.lineWidth = 3;
      g.stroke();
    }
    const [dx, dy] = [X(plan.dest), Y(plan.dest)];
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(dx - 9, dy - 9);
    g.lineTo(dx + 9, dy + 9);
    g.moveTo(dx + 9, dy - 9);
    g.lineTo(dx - 9, dy + 9);
    g.stroke();
    // Each name, wherever there is room for it, and what the network calls it with it. Over the route, so they can be read.
    g.font = NAMES;
    const said = new Map(); // where each name went
    for (const m of sorted) {
      const p = told(m),
        wide = g.measureText(m.name || '').width,
        at = nameSpot(taken, X(p), Y(p), wide, W, H, [-13, 24, -29, 40, 56]);
      said.set(m, at ? [at.x + wide / 2, at.y] : [X(p), Y(p)]);
      if (!at) continue;
      g.fillStyle = tone(m);
      g.strokeStyle = INK.glass;
      g.lineWidth = 4;
      g.strokeText(m.name || '', at.x, at.y);
      g.fillText(m.name || '', at.x, at.y);
      if (m === site) labels(g, taken, [[m, ...said.get(m)]], W, H), (g.font = NAMES);
    }
    labels(g, taken, sorted.filter(m => m !== site).map(m => [m, ...said.get(m)]), W, H);
    g.fillStyle = INK.mine;
    g.beginPath();
    g.moveTo(X(ship), Y(ship) - 11);
    g.lineTo(X(ship) + 6, Y(ship) + 8);
    g.lineTo(X(ship) - 6, Y(ship) + 8);
    g.fill();
  }

  // From the side: the land under the route, the height you mean to fly, and where they can see you.
  function drawSide() {
    const g = side.getContext('2d', LASTS),
      w = side.clientWidth,
      h = side.clientHeight,
      P = along(ship, plan),
      D = length(ship, plan),
      top = 420,
      x = p => (p.d / D) * w,
      y = v => h - 8 - (Math.max(0, Math.min(top, v)) / top) * (h - 14),
      floor = part('motor', build.motor).floor || 0,
      want = G => Math.max(floor, plan.way === 'low' ? G + 25 : Math.max(G + 50, WAYS[plan.way].high)),
      rows = P.map(p => {
        const G = Math.max(0, land(run.sites, p.x, p.z)),
          S = watcher(run.sites, p.x, p.z).floor;
        return { p, G, S, fly: want(G) };
      });
    let seen = 0;
    g.setTransform(R, 0, 0, R, 0, 0);
    g.fillStyle = INK.glass;
    g.fillRect(0, 0, w, h);
    g.fillStyle = INK.seen;
    for (let i = 0; i < rows.length; i++) {
      const a = Math.floor(x(rows[i].p)),
        b = i + 1 < rows.length ? Math.floor(x(rows[i + 1].p)) : w;
      if (rows[i].S < 9999) g.fillRect(a, 0, b - a, y(rows[i].S));
    }
    g.fillStyle = INK.hill;
    g.beginPath();
    g.moveTo(0, h);
    for (const r of rows) g.lineTo(x(r.p), y(r.G));
    g.lineTo(w, h);
    g.fill();
    g.lineWidth = 3;
    for (let i = 1; i < rows.length; i++) {
      const bad = rows[i].fly > rows[i].S;
      if (bad) seen += rows[i].p.d - rows[i - 1].p.d;
      g.strokeStyle = bad ? '#ff8a6b' : INK.mine;
      g.beginPath();
      g.moveTo(x(rows[i - 1].p), y(rows[i - 1].fly));
      g.lineTo(x(rows[i].p), y(rows[i].fly));
      g.stroke();
    }
    return { D, seen };
  }

  function draw() {
    if (!W) return;
    drawMap();
    const { D, seen } = drawSide(),
      short = D > far;
    q('.ch-fact').innerHTML = `<span class="${short ? 'bad' : ''}">${km(D)} of ${km(far)}${short ? ', falls short' : ''}</span><span class="${seen > 300 ? 'bad' : ''}">${seen > 50 ? 'In radar for ' + km(seen) : 'Out of their radar'}</span>`;
    for (const b of el.querySelectorAll('[data-way]')) b.classList.toggle('on', b.dataset.way === plan.way), b.setAttribute('aria-pressed', b.dataset.way === plan.way);
    q('.ch-wake span').textContent = `Starts looking ${km(plan.wake)} out. Its eye sees ${km(see)}.`;
    q('input').style.setProperty('--at', (plan.wake - 500) / 2100);
    q('#ch-zoom').textContent = near ? 'Whole trip' : 'Look closer';
    q('#ch-undo').disabled = !plan.points.length;
    if (q('#ch-n')) q('#ch-n').innerHTML = `Send ${n}<small>of ${most}</small>`;
    q('#ch-go').disabled = short;
  }

  const spots = () => [...plan.points, plan.dest];
  // Where a finger is on the map, in the map's own pixels. A big screen shows the desk enlarged.
  const under = e => {
    const r = map.getBoundingClientRect();
    return [((e.clientX - r.left) * W) / r.width, ((e.clientY - r.top) * H) / r.height];
  };
  map.onpointerdown = e => {
    const [px, py] = under(e),
      hit = spots()
        .map(p => [Math.hypot(X(p) - px, Y(p) - py), p])
        .sort((a, b) => a[0] - b[0])[0];
    if (hit[0] < 26) grab = hit[1];
    else if (plan.points.length < 6) {
      // slot the new turn into the leg it lies closest to
      grab = back(px, py);
      const pts = [ship, ...spots()],
        extra = pts.slice(1).map((b, i) => gap(pts[i], grab) + gap(grab, b) - gap(pts[i], b));
      plan.points.splice(extra.indexOf(Math.min(...extra)), 0, grab);
      added.push(grab);
    }
    try {
      map.setPointerCapture(e.pointerId);
    } catch {}
    draw();
  };
  map.onpointermove = e => {
    if (!grab) return;
    const [px, py] = under(e);
    Object.assign(grab, back(Math.max(8, Math.min(W - 8, px)), Math.max(8, Math.min(H - 8, py))));
    draw();
  };
  map.onpointerup = map.onpointercancel = () => (grab = null);
  for (const b of el.querySelectorAll('[data-way]')) b.onclick = () => ((plan.way = b.dataset.way), draw());
  q('input').oninput = e => ((plan.wake = +e.target.value), draw());
  q('#ch-zoom').onclick = () => (look(!near), draw());
  q('#ch-undo').onclick = () => (plan.points.splice(plan.points.indexOf(added.pop()), 1), draw());
  if (q('#ch-n')) q('#ch-n').onclick = () => ((n = (n % most) + 1), draw());
  const close = (...a) => ((el.innerHTML = ''), done(...a));
  q('#ch-back').onclick = () => close(null);
  q('#ch-go').onclick = () => close(plan, n);
  fit();
  // the phone is turned on its side, or the window changes
  new ResizeObserver(() => map.clientWidth && (map.clientWidth !== W || map.clientHeight !== H) && fit()).observe(map);
  return { plan, draw };
}
