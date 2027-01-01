// The tracking station: the whole fight on one plot. Your missiles on their way, what is coming back, and how far the
// coast can see. With missiles that fly themselves, this is where you follow them; the camera only shows the last seconds.
import { spot } from '../sim/land.js';
import { heard } from '../sim/mission.js';
import { radarOut } from '../sim/damage.js';
import { doing } from './guide.js';
import { paintLand, squares, mark, labels } from '../ui/glass.js';
import { INK, inkOf } from '../ui/ink.js';

const TRAIL = 40, // how many old positions a missile keeps, one a second
  ROWS = 5;
const LATELY = 40; // seconds one that failed stays on the list, so that you can ask why
const warn = /Chased|Under fire|No link|Drifting/;

// act.watch(f): show this missile on the camera. act.why(f): say why this one failed.
export function trackStation(el, run, act) {
  el.className = 'ts';
  el.innerHTML = `<div class="con-screen ts-glass"><canvas role="img"></canvas></div><div class="ts-list" role="group" aria-label="Missiles in the air"></div>`;
  const map = el.querySelector('canvas'),
    list = el.querySelector('.ts-list'),
    paper = document.createElement('canvas'),
    trails = new Map();
  let W = 0,
    H = 0,
    k = 1,
    x0 = 0,
    mid = 0,
    was = '',
    shown = [], // the missile behind each key
    marked = 0;
  const wide = []; // places off the edge of the first picture that a missile has gone, or will
  const X = p => W / 2 + (p.z - mid) * k,
    Y = p => H - (p.x - x0) * k,
    told = m => m.report || { x: m.L, z: spot(m)[2] };

  // Out to sea at the bottom, the coast at the top, with the ship's whole route, every target and every missile's way there in
  // the picture. It only moves back when something would leave it, because the land has to be painted again.
  function fit() {
    const w = map.clientWidth,
      h = map.clientHeight,
      off = p => W && (X(p) < 8 || X(p) > W - 8 || Y(p) < 8 || Y(p) > H - 8),
      gone = run.flights.flatMap(f => [f, ...(f.plan?.points || [])]).filter(off);
    wide.push(...gone.map(p => ({ x: p.x, z: p.z })));
    if (!w || !h || (w === W && h === H && !gone.length)) return !!W;
    [W, H] = [w, h];
    const R = Math.min(2, devicePixelRatio || 1);
    map.width = W * R;
    map.height = H * R;
    const pts = [
        ...run.mission.route.map(([x, z]) => ({ x, z })),
        ...run.sites.filter(m => !m.hidden).map(told),
        ...wide,
      ],
      xs = pts.map(p => p.x),
      zs = pts.map(p => p.z),
      deep = Math.max(...xs) - Math.min(...xs) + 900,
      across = Math.max(...zs) - Math.min(...zs) + 900;
    k = Math.min(H / deep, W / across);
    x0 = (Math.min(...xs) + Math.max(...xs)) / 2 - H / k / 2;
    mid = (Math.min(...zs) + Math.max(...zs)) / 2;
    paper.width = Math.ceil(W / 1.5);
    paper.height = Math.ceil(H / 1.5);
    paintLand(paper, run.sites, (i, j) => ({ x: x0 + (H - j * 1.5) / k, z: mid + (i * 1.5 - W / 2) / k }));
    return true;
  }

  function plot(chosen) {
    const g = map.getContext('2d'),
      R = map.width / W;
    g.setTransform(R, 0, 0, R, 0, 0);
    g.drawImage(paper, 0, 0, W, H);
    squares(g, W, H, k, x0, mid - W / 2 / k);
    g.lineJoin = g.lineCap = 'round';
    const ring = (p, r, dash) => {
      g.setLineDash(dash);
      g.beginPath();
      g.arc(X(p), Y(p), r * k, 0, 7);
      g.stroke();
      g.setLineDash([]);
    };
    // the captain's route, still to come
    g.strokeStyle = INK.lit + '66';
    g.lineWidth = 1.5;
    g.setLineDash([2, 5]);
    g.beginPath();
    g.moveTo(X(run.ship), Y(run.ship));
    if (run.home === null)
      for (const [x, z] of run.mission.route.slice(run.leg)) g.lineTo(X({ z }), Y({ x }));
    g.stroke();
    for (const m of run.sites) {
      if (m.hidden && !m.dead) continue;
      const p = told(m),
        x = X(p),
        y = Y(p);
      g.strokeStyle = INK.foe + '99';
      g.lineWidth = 1.2;
      if (m.radar && !m.dead && heard(run, m)) ring(p, m.radar.r, [6, 5]);
      g.lineWidth = 2;
      g.strokeStyle = g.fillStyle = m.dead ? INK.dead : inkOf(m);
      g.beginPath();
      if (m.dead)
        (g.moveTo(x - 5, y - 5),
          g.lineTo(x + 5, y + 5),
          g.moveTo(x + 5, y - 5),
          g.lineTo(x - 5, y + 5),
          g.stroke());
      else (g.rect(x - 4.5, y - 4.5, 9, 9), g.fill());
    }
    // what the network calls them, clear of every mark
    const up = run.sites.filter(m => !m.hidden && !m.dead),
      taken = [run.ship, ...run.flights, ...up.map(told)].map(p => mark(X(p), Y(p), 6));
    labels(g, taken, up.map(m => [m, X(told(m)), Y(told(m))]), W, H);
    // missiles: a trail and an arrowhead, ringed if you are watching it
    const arrow = (x, y, a, s, col) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(0, -s);
      g.lineTo(s * 0.62, s * 0.7);
      g.lineTo(-s * 0.62, s * 0.7);
      g.fill();
      g.restore();
    };
    for (const f of run.flights) {
      g.strokeStyle = INK.mine + '88';
      g.lineWidth = 1.5;
      g.beginPath();
      for (const p of trails.get(f) || []) g.lineTo(X(p), Y(p));
      g.lineTo(X(f), Y(f));
      g.stroke();
      arrow(X(f), Y(f), f.yaw, 7, INK.mine);
      if (f !== chosen) continue;
      g.strokeStyle = INK.mine;
      g.beginPath();
      g.arc(X(f), Y(f), 11, 0, 7);
      g.stroke();
    }
    // With the radar hit, you still hear from your own missiles, but nothing else.
    if (radarOut(run))
      for (let i = 0; i < 260; i++) {
        g.fillStyle = `rgba(${INK.spark},${Math.random() * 0.6})`;
        g.fillRect(Math.random() * W, Math.random() * H, 2, 2);
      }
    else for (const q of run.threats) arrow(X(q), Y(q), Math.atan2(q.vz, q.vx), 8, INK.foe);
    arrow(X(run.ship), Y(run.ship), run.ship.heading, 9, INK.own);
    map.setAttribute(
      'aria-label',
      `Plot: ${radarOut(run) ? 'the radar is out. ' : ''}${run.flights.length} of your missiles in the air, ${run.threats.length} coming at the ship`,
    );
  }

  // Once a frame while the station is open. chosen: the missile on the camera.
  function draw(chosen) {
    if (run.t - marked > 1) {
      marked = run.t;
      for (const f of run.flights) {
        const t = trails.get(f) || [];
        t.push({ x: f.x, z: f.z });
        if (t.length > TRAIL) t.shift();
        trails.set(f, t);
      }
      for (const f of trails.keys()) if (!run.flights.includes(f)) trails.delete(f);
    }
    if (el.offsetParent === null || !fit()) return;
    plot(chosen);
    // the list: what each one is doing, and how long it has left to fly
    const gone = run.shots.filter(f => f.why && f.end !== 'hit' && !f.read && run.t - f.over < LATELY).reverse();
    shown = [...run.flights, ...gone].slice(0, ROWS);
    const rows = shown.map(f => {
        if (f.end) return [f, f.why.short, 'Why?'];
        const d = Math.hypot(f.m.L - f.x, spot(f.m)[2] - f.z);
        return [f, doing(f), f.end ? '' : Math.round(d / Math.max(40, f.v)) + ' s'];
      }),
      html =
        rows
          .map(
            ([f, what, left], i) =>
              `<button data-f="${i}" class="con-key${f === chosen ? ' on' : ''}${warn.test(what) ? ' warn' : ''}${f.end ? ' why' : ''}"><b>${f.hatch + 1}</b><span>${what}<small>${left}</small></span></button>`,
          )
          .join('') || '<p class="con-screen">Nothing of ours in the air</p>';
    if (html === was) return;
    // Change words in place, so a key never disappears from under a thumb.
    const keys = list.querySelectorAll('button');
    if (rows.length && keys.length === rows.length)
      rows.forEach(([f, what, left], i) => {
        keys[i].className = `con-key${f === chosen ? ' on' : ''}${warn.test(what) ? ' warn' : ''}${f.end ? ' why' : ''}`;
        keys[i].firstChild.textContent = f.hatch + 1;
        keys[i].lastChild.firstChild.textContent = what;
        keys[i].lastChild.lastChild.textContent = left;
      });
    else list.innerHTML = html;
    was = html;
  }
  list.onclick = e => {
    const b = e.target.closest('[data-f]');
    const f = b && shown[b.dataset.f];
    if (f) f.end ? act.why(f) : act.watch(f);
  };
  return { draw };
}
