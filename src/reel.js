// Plays back a missile's last flight from the tape (tape.js): the hatch and the launch, a while beside it on the way in, then
// the end in slow motion. It uses the same world, missiles and bangs as the patrol did, put back to how they stood at the time,
// and puts everything right again afterwards.
//
//   play(run, f, { title, done })   f: a missile that has ended. done() is called when you have seen enough
import { Vector3 } from 'three';
import * as W from './world/index.js';
import * as A from './audio.js';
import * as show from './show.js';
import * as voice from './voice.js';
import { land, floorAt, spot } from './sim/land.js';
import { LAUNCH } from './sim/mission.js';
import { asAt } from './sim/damage.js';
import { part } from './data/weapons.js';
import { stage } from './stage.js';
import { game } from './game.js';
import { frame, on, km } from './ui.js';
import { makeGauges } from './ui/gauges.js';
import { cam, feel, jog, lens, mix, onTarget } from './camera.js';
import { calm } from './settings.js';
import { tapeOf, flightAt, shipAt, moverAt, stood, flown } from './tape.js';
import { openPhoto } from './photo.js';

const V = new Vector3(),
  AIM = new Vector3(),
  AT = new Vector3(),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  ease = k => ((k = clamp(k, 0, 1)), k * k * (3 - 2 * k));
const gauges = makeGauges(); // for the bare steel on a tall card
let R = null; // the replay on show

export function play(run, f, { title, done }) {
  const tape = tapeOf(run),
    log = tape?.flights.get(f);
  if (!log?.end || R) return;
  R = {
    run, f, tape, log, title, done,
    t: 0, // the patrol's own clock, where the replay has got to
    cut: 0,
    age: 0, // seconds this cut has been showing
    pace: 1,
    angle: 0,
    ghosts: new Map(), // what stands in for each missile, and each launch
    was: run.sites.map(m => ({ m, hp: m.hp, dead: m.dead, L: m.L, z: m.z, heading: m.heading, way: m.way, slid: m.slid })),
    ship: { ...run.ship },
  }; // prettier-ignore
  // She is as she was, and nothing that was coming at her just now belongs in the picture.
  R.world = Object.assign(Object.create(run), { ship: R.ship, threats: [], shells: [], wet: null, ...asAt(run, log.launch?.t ?? log.rows[0][0]) });
  R.cuts = cuts();
  game.held = true;
  voice.hush();
  show.stand(f);
  frame.el.classList.add('filming');
  stage.reel = { frame: step, camera: () => R.cuts[R.cut].eye(), light, at: () => R.ship, flights: () => R.flying, run: () => R.world, subject };
  card();
  go(0);
}

function finish() {
  const { run, tape, done } = R;
  clear();
  show.stand(null);
  for (const { m, ...was } of R.was) {
    Object.assign(m, was);
    W.rewind(m, m.dead ? (stood(tape, m, run.t).dead ?? 999) : null);
  }
  show.lids(run, h => h.began, run.t, 0);
  A.air(0, 0.1);
  R = stage.reel = null;
  game.held = false;
  frame.el.classList.remove('filming');
  frame.menu('');
  done?.();
}

// ---- What happened when

// Everything in the air goes, for a jump to another moment.
function clear() {
  for (const g of R.ghosts.values()) show.forget(g);
  R.ghosts.clear();
  R.flying = [];
  W.sweep();
}
function go(n) {
  R.cut = n;
  R.age = 0;
  clear();
  feel.quake = 0;
  R.t = R.cuts[n].from;
  R.pace = R.cuts[n].pace(R.t);
  for (const { m } of R.was) {
    const { hp, dead } = stood(R.tape, m, R.t);
    Object.assign(m, { hp, dead: dead !== null });
    W.rewind(m, dead);
  }
  cue();
}
// The frame a replay takes up by itself. Gives back how much of its own time went by.
function step(real) {
  const c = R.cuts[R.cut];
  R.pace = mix(R.pace, c.pace(R.t), 12, real);
  const dt = real * R.pace,
    from = R.t;
  R.t += dt;
  R.age += real;
  if (R.t > c.to) return go(R.cut + 1), act(R.t, 0), 0;
  act(from, dt);
  A.hearFrom(cam);
  return dt;
}
// Put everything where it was at R.t. Whatever came to an end since from gets its bang.
function act(from, dt) {
  const { tape, run, t, f } = R;
  Object.assign(R.ship, shipAt(tape, t));
  for (const [m, rows] of tape.movers) if (rows.length) [, m.L, m.z, m.heading, m.way, m.slid] = moverAt(rows, t);
  R.flying = [];
  show.lids(R.world, h => began(h), t, dt);
  const loose = R.ghosts.get('loose');
  if (loose) show.tumble(loose, dt, floorAt(f.m, loose.x, loose.z));
  for (const [q, log] of tape.flights) {
    const { rows, launch: l } = log,
      up = l && t - l.t;
    if (up > 0 && up < LAUNCH.clear) {
      const g = ghost(l, () => ({ h: { i: l.hatch, b: l.b }, bear: l.bear }));
      g.t = up;
      g.from = up >= LAUNCH.pop ? l.from : null;
      show.lift(R.world, g, dt);
      continue;
    }
    if (!rows.length || t < rows[0][0]) continue;
    if (log.end && t >= log.end) {
      const g = R.ghosts.get(log);
      if (from >= log.end || !g) continue;
      R.ghosts.delete(log);
      const h = tape.hits.find(h => h.f === q);
      pose(g, log, log.end);
      g.end = q.end;
      Object.assign(h.m, { dead: h.dead, hp: h.hp });
      show.bang(g, q === f);
      if (q === f && g.bounce) R.ghosts.set('loose', g); // it tumbles away
      continue;
    }
    const launched = l && R.ghosts.get(l),
      g = ghost(log, () => ({ b: q.b, m: q.m, is: q.is, ev: [], sent: new Map(), lock: 1, notes: log.notes.filter(n => n.t > t), spent: log.notes.some(n => n.e === 'kick' && n.t <= t) }));
    pose(g, log, t);
    if (launched) (R.ghosts.delete(l), show.handOver(launched, g));
    if (q === f) show.stand(g);
    while (g.notes[0]?.t <= t) {
      const n = g.notes.shift();
      g.ev.push(n.e);
      if (n.at) g.popAt = n.at;
    }
    show.air(g, dt);
    R.flying.push(g);
  }
}
// When a hatch last started to open, by then.
const began = h => {
  const all = [...R.tape.flights.values()].filter(q => q.launch?.hatch === h.i && q.launch.t <= R.t).map(q => q.launch.t);
  return all.length ? Math.max(...all) : undefined;
};
const ghost = (key, make) => R.ghosts.get(key) || (R.ghosts.set(key, make()), R.ghosts.get(key));
// Everything show.js and the shore look at on a missile, as it was at t.
function pose(g, log, t) {
  const r = flightAt(log, t),
    [, x, y, z, yaw, pitch, roll, v, fire, hp, seen] = r;
  Object.assign(g, { x, y, z, yaw, pitch, roll, v, hp, seen: seen > 0.5, guns: r.guns || null, t: t - log.rows[0][0], fuel: fire > 0.5 ? 1 : 0, kick: fire > 1.1 ? 1 : 0 });
  const k = r.next ? (t - r.now[0]) / (r.next[0] - r.now[0]) : 0;
  g.inc = (r.inc || []).map(a => {
    const b = r.next?.inc?.find(b => b.q === a.q) || a,
      to = g.sent.get(a.q) || (g.sent.set(a.q, {}), g.sent.get(a.q));
    for (const c of ['x', 'y', 'z', 'dx', 'dy', 'dz', 't']) to[c] = a[c] + (b[c] - a[c]) * k;
    return to;
  });
}

// ---- The cuts, and where the camera stands in each

const star = () => R.ghosts.get(R.log);
// What the camera can be pointed at: photo.js asks too.
function subject(what) {
  if (what === 'ship') return AT.set(R.ship.x, 6, R.ship.z);
  const g = star(),
    l = R.ghosts.get(R.log.launch),
    m = l?.from && show.meshOf(l);
  if (what === 'missile') return g ? AT.copy(show.meshOf(g)?.group.position ?? g) : m ? AT.copy(m.group.position) : null;
  return AT.set(...R.end);
}
// Where the shadows fall.
const light = () => (subject('missile') && R.t > (R.log.launch?.t ?? 0) + LAUNCH.clear) || R.t >= R.log.end ? [AT.x, AT.y, AT.z] : [R.ship.x, 0, R.ship.z];

function cuts() {
  const { f, log } = R,
    E = log.end,
    l = log.launch,
    clearAt = l ? l.t + LAUNCH.clear : log.rows[0][0],
    last = Math.max(clearAt + 0.4, E - 1),
    all = [];
  R.end = onTarget(f) ? spot(f.m) : [f.x, f.y, f.z];
  if (f.m.kind === 'ship') {
    // she was somewhere else then
    const [, x, z] = moverAt(R.tape.movers.get(f.m), E);
    // and a long ship may be hit at one end, so look between her middle and the burst
    if (onTarget(f)) R.end = [x + (f.x - x) * 0.55, 7, z + (f.z - z) * 0.55];
  }
  if (l) {
    const pop = l.t + LAUNCH.pop,
      lit = l.t + LAUNCH.light;
    all.push({
      from: l.t - 0.5,
      to: Math.min(clearAt + 0.9, last - 0.1),
      pace: t => (t < pop - 0.05 ? 1 : t < pop + 0.5 ? 0.45 : t < lit - 0.05 ? 0.85 : t < lit + 0.3 ? 0.45 : 1),
      eye: byTheHatch,
    });
  }
  const run = Math.max(clearAt + 1, E - 5);
  if (last - run > 1.5) all.push({ from: run, to: last, pace: () => 0.85, eye: alongside });
  R.looks = vantages();
  all.push({ from: last, to: Infinity, pace: t => (t < E - 0.35 ? 0.5 : t < E + 0.3 ? 0.17 : t < E + 1.2 ? 0.35 : 0.6), eye: atTheEnd });
  return all;
}
// Low over the water off her side, looking up as it goes.
function byTheHatch() {
  const { launch: l } = R.log,
    big = (W.kit.long || 72) / 72,
    back = Math.max(1, 1.15 / cam.aspect),
    hatch = W.hatchAt(l.hatch),
    c = Math.cos(R.ship.heading),
    s = Math.sin(R.ship.heading),
    // the side it goes off to, so it crosses in front of you, but not so near that it flies into your face
    side = (Math.sin(l.bear - R.ship.heading) >= 0 ? 1 : -1) * (R.angle % 2 ? -1 : 1),
    ahead = (R.angle > 1 ? -34 : 30) * big ** 0.5,
    out = 30 * back * big ** 0.4;
  cam.position.set(hatch.x + c * ahead - s * side * out, 0, hatch.z + s * ahead + c * side * out);
  cam.position.y = Math.max(W.heightAt(cam.position.x, cam.position.z) + 2.6, 6.5 * big ** 0.5);
  const m = subject('missile'),
    k = m ? ease((R.t - l.t - LAUNCH.pop) / 0.9) : 0;
  AIM.copy(hatch).setY(hatch.y + 3);
  if (m) AIM.lerp(V.copy(m), 0.25 + 0.6 * k);
  lens(52);
  place();
}
// Flying beside it, drifting from its tail to its nose.
function alongside() {
  const g = star();
  if (!g) return;
  const c = Math.cos(g.yaw),
    s = Math.sin(g.yaw),
    size = Math.max(1, -(show.meshOf(g)?.tail || -5) / 5),
    wide = Math.max(1, 1.3 / cam.aspect), // a narrow window stands further off, to fit all of it in
    side = R.angle % 2 ? -1 : 1,
    { from, to } = R.cuts[R.cut],
    k = ease((R.t - from) / (to - from)),
    along = (-16 + 25 * k) * size,
    out = (R.angle > 1 ? 8 : 13) * size * wide;
  cam.position.set(g.x + c * along - s * side * out, g.y + (R.angle > 1 ? 7 : 2.2) * size, g.z + s * along + c * side * out);
  cam.position.y = Math.max(cam.position.y, floorAt(g.m, cam.position.x, cam.position.z) + 2);
  lens(48);
  AIM.set(g.x + c * 3 * size, g.y, g.z + s * 3 * size);
  place(0.05);
}
// Places to watch the end from, best first: well to one side of the way it came, with no hill in between.
function vantages() {
  const { f, log } = R,
    [x, y, z] = R.end,
    near = flightAt(log, log.end - 1),
    back = f.yaw + Math.PI,
    D = onTarget(f) ? Math.max(84, (f.m.hull?.long || 0) * 0.85) : 58,
    blocked = (px, py, pz, qx, qy, qz) => {
      let worst = 0;
      for (let i = 1; i < 12; i++) {
        const k = i / 12;
        worst = Math.max(worst, land(f.m, px + (qx - px) * k, pz + (qz - pz) * k) + 2 - (py + (qy - py) * k));
      }
      return worst;
    },
    all = [];
  for (const side of [1, -1])
    for (const off of [0.75, 1.1, 1.45, 1.9, 2.4])
      for (const up of [0.13, 0.32, 0.6]) {
        const a = back + side * off,
          px = x + Math.cos(a) * D,
          pz = z + Math.sin(a) * D,
          py = Math.max(y + up * D, floorAt(f.m, px, pz) + 4);
        all.push({ side, a, up: py - y, D, bad: blocked(px, py, pz, x, y + 9, z) + 0.6 * blocked(px, py, pz, near[1], near[2], near[3]) + Math.abs(off - 1.1) * 3 + up * 6 });
      }
  all.sort((p, q) => p.bad - q.bad);
  const first = all[0];
  return [first, all.find(q => q.side !== first.side), all.find(q => q.up > D * 0.5) || first];
}
function atTheEnd() {
  const { a, up, D } = R.looks[R.angle],
    [x, y, z] = R.end,
    since = R.t - R.log.end,
    far = D * Math.max(1, 1.1 / cam.aspect) * (1 + 0.25 * ease(since / 3)),
    turn = a + (calm ? 0 : Math.max(0, since) * 0.035),
    m = subject('missile');
  cam.position.set(x + Math.cos(turn) * far, 0, z + Math.sin(turn) * far);
  cam.position.y = Math.max(y + (up * far) / D, floorAt(R.f.m, cam.position.x, cam.position.z) + 4);
  AIM.set(x, y + 5 + 9 * ease(since / 1.5), z);
  // it comes into the side of the picture, and the camera lets it
  if (m) AIM.lerp(V.copy(m).sub(AIM).clampLength(0, 70).add(AIM), cam.aspect < 1.2 ? 0.3 : 0.42);
  lens(50);
  place(feel.quake * 1.5);
}
function place(shake = feel.quake) {
  cam.position.y += jog(shake);
  cam.lookAt(AIM);
  cam.rotateZ(jog(shake * 0.01));
}

// ---- The card beside it

function card() {
  const { f, run, title } = R,
    name = `${part('frame', f.b.frame).name || 'Missile'}, hatch ${f.hatch + 1}`,
    past = [f.fired && `${f.fired} missile${f.fired > 1 ? 's' : ''}`, f.hp < 1 && 'their guns'].filter(Boolean).join(' and ');
  const box = frame.menu(
    `<div class="body"><h1 class="con-plate">${title}</h1>
      <div class="con-screen facts"><span>${f.m.name}</span><b>${name}</b>
        <span>Flew</span><b>${km(flown(f))}</b><span>Came in at</span><b>${Math.round((f.v * 3.6) / 10) * 10} km/h</b>
        ${past && /hit|hurt|fooled/.test(f.end) ? `<span>Got past</span><b>${past}</b>` : ''}</div>
      <div class="row"><button class="con-key" id="rl-next"></button><button class="con-key" id="rl-angle">Other angle</button></div></div>
    <div class="keys"><button class="con-key" id="rl-photo">Photo</button><button class="con-key red" id="rl-back">Back</button></div>`,
  );
  box.firstChild.after(gauges);
  on('#rl-next', () => go(R.cut < R.cuts.length - 1 ? R.cut + 1 : 0), box);
  on('#rl-angle', () => ((R.angle = (R.angle + 1) % 3), R.cut === R.cuts.length - 1 && go(R.cut)), box);
  on('#rl-photo', () => openPhoto(() => (card(), cue())), box);
  on('#rl-back', finish, box);
}
function cue() {
  const key = frame.el.querySelector('#rl-next');
  if (key) key.textContent = R.cut < R.cuts.length - 1 ? 'Skip ahead' : 'Again';
}
