// Turns what happens in a mission into things you see and hear: hatches, launches, missiles in the air, bangs, radio.
import { Euler, Quaternion, Vector3 } from 'three';
import * as W from './world/index.js';
import * as A from './audio.js';
import { gunners, land, spot } from './sim/land.js';
import { LAUNCH } from './sim/mission.js';
import { stageOf } from './data/weapons.js';
import { award } from './sim/research.js';
import { reasonFor } from './sim/why.js';
import { game, save, keep } from './game.js';
import { calm } from './settings.js';
import { cam, feel, mix } from './camera.js';
import { thumb } from './input.js';
import * as radio from './radio.js';
import * as teach from './teach.js';
import * as tape from './tape.js';
import { hear } from './screens/bridge.js';

const rnd = k => (Math.random() - 0.5) * k,
  loading = new Set(), // hatches with a spare on its way in
  V = new Vector3(),
  seenBy = new Map(); // a launch or a flight -> { m: its missile, ... }
let star = null; // the missile a replay is about
export const rollOf = f => seenBy.get(f)?.roll || 0;
export const meshOf = f => seenBy.get(f)?.m;
const drop = q => {
  seenBy.get(q)?.m.remove();
  seenBy.delete(q);
};
// A new mission: draw its coast and clear the last one's missiles.
export function open(run) {
  if (!run.demo) tape.start(run);
  for (const q of [...seenBy.keys()]) drop(q);
  W.build(run.sites, run.mission.moored);
  radio.hush();
  A.weather(run.mission.sea, run.mission.light);
}

// Called every frame the mission is moving.
export function frame(run, dt) {
  A.hearFrom(cam);
  A.sail(dt, 1 - Math.max(0, run.hull) / run.kit.hull, run.damage.out.length);
  A.closing(Math.min(...run.threats.map(q => (q.k.hurt && !q.end ? q.d / q.k.speed : 99))), dt);
  for (const h of run.hatches) if (h.state === 'loading') loading.add(h);
    else if (loading.delete(h)) A.load();
  lids(run, h => h.began, run.t, dt);
  for (const l of run.launches) if (l.t > 0) lift(run, l, dt);
  tape.sea(run);
  for (const e of run.ev) if (e.on === 'flying') leave(run, e.f);
  for (const f of run.flights) air(f, dt, run);
  if (!game.f || game.f.end) A.air(0, 0.1);
  for (const e of run.ev) happen(run, e);
  run.ev.length = 0;
  if (run.gun && run.gun.fired > shells) A.cannon();
  shells = run.gun?.fired || 0;
}

const ease = k => ((k = Math.max(0, Math.min(1, k))), k * k * (3 - 2 * k)),
  STAYS = 3, // seconds a hatch stands open and smoking once its missile has gone
  E = new Euler(0, 0, 0, 'YZX'),
  TIPPED = new Quaternion(),
  Q = new Quaternion(),
  UP = new Vector3(0, 1, 0),
  ajar = new Map(); // hatch -> how it smokes, and whether it has banged shut yet
/** Every hatch, at t on the patrol's clock. began: says when one last started to open, if it has. */
export function lids(run, began, t, dt) {
  for (const h of run.hatches) {
    const at = t - (began(h) ?? Infinity),
      gone = at - LAUNCH.pop,
      spent = gone > 0 && (gone < 20 || h.state !== 'ready'), // until a spare has gone in
      k = W.launch.lidAt(at, LAUNCH.pop + STAYS);
    W.hatch(h.i, k || (h.state === 'out' ? 0.12 : 0), spent);
    if (!(at > 0 && gone < STAYS + 1.2)) {
      ajar.delete(h.i);
      continue;
    }
    const s = ajar.get(h.i) || {};
    ajar.set(h.i, s);
    if (at > 0.03 && !s.clank) ((s.clank = true), at < 0.5 && A.hatch(run.ship));
    if (dt > 0 && at > 0.15 && gone < STAYS + 0.4) W.launch.breath(s, dt, W.hatchAt(h.i), gone < 0.9 ? 0.07 : 0.12 + 0.07 * gone);
    if (gone > STAYS + 1.1 && !s.shut) ((s.shut = true), A.shut(run.ship));
  }
}
// Hand a missile over from its launch to its flight.
function leave(run, f) {
  const l = [...seenBy.keys()].find(q => q.h?.i === f.hatch && q.from);
  if (!l) return;
  tape.leave(run, f, l);
  handOver(l, f);
}
// The launch: hatch open, cold pop, a beat in the air with the engine dark, tip over towards the target, light up, gone.
export function lift(run, l, dt) {
  const t = l.t,
    i = l.h.i,
    { launch } = W;
  let s = seenBy.get(l);
  if (!s) seenBy.set(l, (s = { m: W.makeMissile(l.h.b), t: 0 }));
  const g = s.m.group,
    tube = W.hatchTube(i),
    big = tube ? 1.45 : 1, // the ones in the side tubes are twice the missile
    mouth = W.hatchAt(i);
  if (!l.from || !s.out) {
    // It stands in its hatch, and leans as she does.
    const way = V.set(tube ? 0.966 : 0, tube ? 0.259 : 1, 0).applyQuaternion(W.ship.quaternion);
    s.axis = way.toArray();
    s.h = -W.ship.rotation.y;
    if (tube) s.stood = new Quaternion().setFromEuler(E.set(W.ship.rotation.x, -s.h, Math.asin(way.y)));
    else s.stood = new Quaternion().setFromUnitVectors(UP, way).multiply(Q.setFromEuler(E.set(0, -(l.bear ?? s.h), Math.PI / 2)));
    const deep = (s.m.nose || 5.2 * big) + 1; // its nose waits a metre down
    s.p = [mouth.x, mouth.y, mouth.z].map((a, n) => a - s.axis[n] * deep);
    g.position.fromArray(s.p);
    g.quaternion.copy(s.stood);
    s.m.fold(1);
  }
  s.m.down = l.from || tube ? null : mouth;
  if (!l.from) return s.m.glare();
  const out = t - LAUNCH.pop,
    go = t - LAUNCH.light;
  if (!s.out) {
    s.out = true;
    s.t = LAUNCH.pop;
    s.big = big;
    s.wings = tube; // a side tube throws it ahead, lower and harder, so its wings have to carry it at once
    // she carries it along, as it was moving with her
    const { kit, damage, mission, ship } = run,
      way = kit.speed * (damage?.pace ?? 1) * (mission.pace ?? 1);
    s.v = [Math.cos(ship.heading) * way, 0, Math.sin(ship.heading) * way];
    // One going straight back over a big ship would fly through her mast, so it swings out round it first.
    const off = Math.sin(l.bear - ship.heading), // how far to one side its target is
      out = (mouth.z - ship.z) * Math.cos(ship.heading) - (mouth.x - ship.x) * Math.sin(ship.heading); // and its hatch
    s.round = W.kit.long < 120 || Math.cos(l.bear - ship.heading) > 0 ? 0 : -Math.sign(off * 30 + out) * ROUND * (1 - ease((Math.abs(off) - 0.2) / 0.25));
    A.eject(l.from);
    launch.eject(mouth, s.axis, big);
    W.jolt(i, big);
    feel.quake = Math.max(feel.quake, 0.28);
  }
  // Its nose comes round from the way out of the hatch to the way to the target, still a little up when the engine lights.
  const tip = launch.tipAt(out),
    rise = 0.36 - 0.28 * ease(go / (LAUNCH.clear - LAUNCH.light));
  TIPPED.setFromEuler(E.set(0, -l.bear - s.round * (1 - ease((go - 0.5) / 0.6)), rise));
  g.quaternion.slerpQuaternions(s.stood, TIPPED, tip);
  const nose = V.set(1, 0, 0).applyQuaternion(g.quaternion).toArray();
  for (; s.t < t - 1e-6; ) {
    const d = Math.min(1 / 60, t - s.t);
    launch.stepThrow(s, d, s.t - LAUNCH.pop, s.t - LAUNCH.light, nose, s.axis);
    s.t += d;
  }
  g.position.fromArray(s.p);
  s.m.fold(1 - ease((out - 0.55) / 0.3)); // fins snap out once it's clear of the hatch
  s.m.burn(go > 0 ? 1.7 + Math.max(0, 0.9 - go * 2) : 0);
  s.m.glare();
  // Where its two ends are, and which way its fire points.
  const back = nose.map(v => -v),
    tail = -s.m.tail,
    at = d => s.p.map((a, n) => a + back[n] * d),
    up = (s.p[0] - mouth.x) * s.axis[0] + (s.p[1] - mouth.y) * s.axis[1] + (s.p[2] - mouth.z) * s.axis[2]; // how far its middle is out of the hatch
  s.seen = up > 0;
  if (up > tail && go < 0 && dt > 0) launch.rise(s, ...at(tail), s.v[1], mouth, big);
  // A kick at the nose starts it turning, and one the other way stops it.
  const side = tube ? [-Math.sin(s.h), 0, Math.cos(s.h)] : [-Math.cos(l.bear), 0, -Math.sin(l.bear)];
  if (tip > 0 && !s.push) (s.push = true), launch.nudge(...at(-tail * 0.8), side, big), A.jet(l.from);
  if (tip > 0.8 && !s.stop) (s.stop = true), launch.nudge(...at(-tail * 0.8), tube ? side.map(v => -v) : [0, -1, 0], big), A.jet(l.from);
  if (go > -0.25 && !s.bare) (s.bare = true), s.m.shed('cover', false, s.v);
  if (go > 0 && !s.lit) {
    s.lit = true;
    A.light(l.from);
    feel.quake = Math.max(feel.quake, 0.5);
    launch.ignite(...at(tail), back, big);
  }
  if (go > 0) launch.boost(s, ...at(tail), back, big);
}

/** From its launch to its flight. Its smoke carries on from where the launch left it, and so does the missile: the flight starts
 *  a little further on, so what you see hangs back at first and catches up. late says how far back, and how fast that changes. */
export function handOver(l, f) {
  const { m, go, p, v, left, big } = seenBy.get(l),
    c = Math.cos(f.pitch) * f.v,
    way = [c * Math.cos(f.yaw), Math.sin(f.pitch) * f.v, c * Math.sin(f.yaw)],
    late = left && { t: 0, by: p.map((a, i) => a - [f.x, f.y, f.z][i] + way[i] * f.t), v: v.map((a, i) => a - way[i]) };
  drop(f);
  seenBy.set(f, { m, roll: 0, gun: 0, smoke: go?.smoke, big, late });
  seenBy.delete(l);
}
const ROUND = 0.5, // radians
  LATE = 2; // seconds to catch up
/** You are about to ride along with it, so it is where it is. */
export function catchUp(f) {
  const s = seenBy.get(f);
  if (!s?.late) return;
  s.late = null;
  s.m.point(f, s.roll);
}
// How far back it is drawn now.
function lag(s, dt) {
  if (!s.late) return [0, 0, 0];
  const { by, v } = s.late,
    k = (s.late.t += dt) / LATE;
  if (k >= 1) return (s.late = null), [0, 0, 0];
  const a = (2 * k - 3) * k * k + 1,
    b = ((k - 2) * k + 1) * k * LATE;
  return by.map((d, i) => d * a + v[i] * b);
}
const LEAVE = [LAUNCH.pop + 0.2, LAUNCH.light - 0.35]; // from when to when the camera swoops back from above the hatch
/** What the outside camera should look at: { p, w: how much, near: how close }, for each missile on its way out. The first of a
 *  salvo also has over: how far the camera is up above its hatch, 1 to 0, with hatch and tube to say where and what that is. */
export function thrown() {
  const all = [];
  for (const [q, s] of seenBy) {
    const t = q.h ? q.t : s.late ? LAUNCH.clear + s.late.t : 99, // seconds since its hatch began to open
      w = ease(t / 0.5) * (1 - ease((t - LAUNCH.light - 0.5) / 2));
    if (w <= 0) continue;
    const at = q.h && W.hatchAt(q.h.i);
    all.push({ s, t, hatch: at, tube: at && W.hatchTube(q.h.i), p: at && !s.seen ? at : s.m.group.position, w, near: ease(t / 0.45) * (1 - ease((t - LAUNCH.pop - 0.15) / 1)) });
  }
  // one after another: the camera stays back once the first has gone, or it would never be still
  for (const q of all) {
    q.near *= 1 - 0.75 * Math.max(0, ...all.filter(o => o !== q).map(o => o.w));
    q.s.first ??= all.length === 1;
    const k = (q.t - LEAVE[0]) / (LEAVE[1] - LEAVE[0]);
    q.over = q.hatch && q.s.first ? (calm ? +(k < 0.5) : 1 - ease(k)) : 0; // a plain cut for anyone who asked for less motion
  }
  return all;
}
// A missile in the air. Only the one you are watching makes noise. run: the mission to write it down in, unless it is a replay.
export function air(f, dt, run) {
  let s = seenBy.get(f);
  if (!s) seenBy.set(f, (s = { m: W.makeMissile(f.b), roll: 0, gun: 0 }));
  const mine = f === (star || game.f),
    cy = Math.cos(f.yaw),
    sy = Math.sin(f.yaw);
  for (const e of f.ev) {
    if (e === 'sam' && mine) A.locked(), A.away({ x: f.m.L, z: spot(f.m)[2] });
    if (e === 'kick') mine && A.whoosh(), mine && (feel.shake = 1);
    if (e === 'noise') mine && A.contact();
    if (e === 'decoy') {
      if (mine) A.pop();
      for (let i = 0; i < 14; i++) W.flare(f.x - cy * 6, f.y, f.z - sy * 6, [cy * 40 + rnd(40), rnd(34) + 7, sy * 40 + rnd(60)]);
    }
    if (e === 'pop') W.flak(...f.popAt, 2.2), mine && A.pop();
  }
  s.roll = f.roll ?? mix(s.roll, mine && !f.dive ? thumb().x * 0.9 : 0, 5, dt);
  if (f.roll === undefined && f.guns && f.is.gadget === 'jink') s.roll = mix(s.roll, 1.3 * Math.sign(Math.sin(f.t * 5)), 9, dt); // throwing itself about
  if (f === game.f && !star) s.late = null; // you are riding along with it
  const [lx, ly, lz] = lag(s, dt);
  s.m.point(f, s.roll);
  s.m.group.position.add(V.set(lx, ly, lz));
  s.m.fly(f, dt, s.roll); // the booster drops, the wings open, the fins steer
  const fire = f.kick > 0 ? 2.2 : f.fuel > 0 ? 1 : 0;
  if (run) tape.air(run, f, s.roll, fire);
  f.ev.length = 0;
  s.m.burn(fire);
  s.m.group.visible = !(mine && game.nose && !star);
  if (mine) A.air(fire * 0.5, Math.min(1, f.v / 150));
  s.m.glare();
  const c = Math.cos(f.pitch),
    k = s.m.tail - 0.8;
  // thick at first, while the booster is still burning out, then each engine's own; an air breather leaves next to nothing
  if (fire && dt > 0) W.cruise(s, f.b.motor, f.t, f.kick > 0, f.x + lx + k * c * cy, f.y + ly + k * Math.sin(f.pitch), f.z + lz + k * c * sy, [-c * cy * 12, -Math.sin(f.pitch) * 12, -c * sy * 12], (s.big ??= f.b.frame === 'kochan' ? 1.45 : 1));
  if (f.y < 20 && land(f.m, f.x, f.z) < 0) W.skim((s.low ||= {}), f.x, f.z, f.yaw, f.v, f.y);
  // hit and hurting: it burns and trails black
  if (f.hp < 0.6) {
    if (Math.random() < dt * 28) W.puff(f.x, f.y, f.z, 0.7, 1.8, '#2b2725', '#77716a', [0, 2, 0], 3);
    if (Math.random() < dt * 9) W.sparks(f.x, f.y, f.z, [cy * f.v * 0.6, 0, sy * f.v * 0.6], 3);
  }
  if (f.guns) {
    if ((s.gun -= dt) < 0) {
      s.gun = 0.06;
      W.shootAt(f, f.guns);
      if (mine && Math.random() < 0.5) A.gun();
      if (mine) feel.shake = Math.max(feel.shake, 0.35);
    }
  } else if (mine && f.seen && f.lock < 1 && (s.gun -= dt) < 0) {
    s.gun = 0.4 - f.lock * 0.28;
    A.seen();
  }
}

// Sounds of defending the ship.
const DEFENCE = {
  incoming: () => A.alarm(save.story.side),
  'hull-low': () => A.bell(),
  start: (e, run) => run.demo || A.telegraph(),
  'turn-home': () => A.telegraph(),
  crippled: () => A.telegraph(),
  'gun-hit': e => A.tink(e.q),
  stopped: e => A.crack(0.9, e.q),
  'drone-down': e => A.crack(0.7, e.q),
  'passer-down': e => A.crack(1, e.q),
  struck(e, run) {
    A.hit();
    feel.quake = Math.max(feel.quake, 1);
    if (run.gun.sighting) W.shock(W.woundAt(e.q.at), cam);
  },
  lost: () => (A.boom(0.8), A.bell(3)),
  'hatch-out': () => A.broke('hatch'),
  'gun-out': () => A.broke('gun'),
  'radar-out': () => A.broke('radar'),
  fixed: e => A.mended(e.o.kind),
  cover: e => A.away(e.c),
};
let shells = 0;
function happen(run, e) {
  W.gunEvent(e);
  if (!run.demo) hear(e);
  DEFENCE[e.on]?.(e, run);
  if (e.on === 'flying') {
    e.f.eyes = run.sites.filter(m => m.radar && !m.dead); // for the side view afterwards
    e.f.teeth = gunners(run.sites);
    if (!run.demo) save.flown++;
  }
  if (e.on === 'target-hit' || e.on === 'miss' || e.on === 'hurt') ended(e.f, run);
  if (e.on === 'splash' || e.on === 'shiphit') {
    const s = run.ship;
    A.far(e.target && { x: e.target.L, z: spot(e.target)[2] });
    if (e.on === 'splash') {
      const at = { x: s.x + 30 + rnd(90), z: s.z + rnd(144) };
      W.splash(at.x, at.z, 1.5);
      A.splash(0.9, at);
    } else {
      const at = W.woundAt(e.at);
      W.blast(at.x, at.y, at.z, 0.5, ['#7f8f90', '#7c3f2e']);
      feel.quake = 1.4;
      game.struck = 1.6;
      A.hit(0.75);
      if (navigator.vibrate) navigator.vibrate(120);
    }
  }
  if (run.demo) return;
  if (e.on === 'lost') radio.hush(); // nothing else matters now
  else if (run.damage.lost !== null) return;
  // once she is beaten, only what happens next matters
  // and when a hit knocks something out, what broke is the news
  const out = run.ev.some(e => /^(hatch|gun|radar)-out$/.test(e.on));
  if ((!run.beaten && run.damage.lost === null && !out) || (e.on !== 'shiphit' && e.on !== 'struck')) {
    // some lines only suit a missile that flies itself
    const self = e.on === 'launch' ? stageOf(run.hatches[e.hatch].b) > 1 : e.on === 'seen' ? e.f.stage > 1 : undefined;
    radio.call(e.on, { n: e.n, target: e.target?.id, self });
  }
  if (!run.beaten && run.damage.lost === null) teach.hear(e, run);
}

// A missile's last moment, wherever you are looking.
function ended(f, run) {
  tape.end(run, f);
  bang(f, f === game.f);
  f.over = run.t;
  f.why = reasonFor(f, run); // now, while everything is still where it was
  if (run.demo) return; // nothing counts
  f.taught = award(save.lab, f.m.id, f.end);
  keep();
}
/** What that looks and sounds like. mine: you are watching it. */
export function bang(f, mine) {
  const s = seenBy.get(f),
    [x, y, z] = spot(f.m);
  s.m.burn(0);
  if (f.end === 'hit' || f.end === 'hurt' || f.end === 'fooled') {
    if (f.m.dead) W.wreck(f.m);
    if (f.m.kind === 'ship') W.strike(f.x, Math.max(4, f.y), f.z, f.yaw, 2);
    else W.blast(x, y + 6, z, 1.9);
    A.boom(1, f);
    if (mine) feel.quake = 1.6;
  } else if (f.end === 'light' || f.end === 'flat') {
    if (mine) A.clang();
    W.blast(f.x, f.y, f.z, 0.35, ['#e4e3d6', '#b8321f']);
    f.bounce = [-22, 24, 16];
    if (mine) feel.quake = 0.5;
  } else if (f.end === 'ground' && land(f.m, f.x, f.z) < 0) {
    W.splash(f.x, f.z, 2);
    A.splash(0.9, f);
  } else {
    W.blast(f.x, f.y, f.z, 0.7, ['#e4e3d6', '#b8321f', '#2b3130']);
    A.boom(0.8, f);
    if (mine) feel.quake = 1;
  }
  if (mine && navigator.vibrate) navigator.vibrate(f.end === 'hit' ? [60, 40, 160] : 80);
  if (!f.bounce || !mine) drop(f);
}
// A replay borrows the same missiles and the same bangs. star is the one it is about, and the real ones wait out of sight.
export function stand(f) {
  if (!star && f) for (const s of seenBy.values()) (s.was = s.m.group.visible), (s.m.group.visible = false);
  if (!f) for (const [q, s] of seenBy) s.was === undefined ? drop(q) : ((s.m.group.visible = s.was), delete s.was);
  star = f;
}
// A missile that bounced off tumbles away while you watch.
export function tumble(f, dt, floor) {
  const m = meshOf(f);
  if (!m || !f.bounce) return;
  f.bounce[1] -= 26 * dt;
  f.x += f.bounce[0] * dt;
  f.y = Math.max(floor + 1, f.y + f.bounce[1] * dt);
  f.z += f.bounce[2] * dt;
  m.group.position.set(f.x, f.y, f.z);
  m.group.rotation.z += 5 * dt;
}
export const forget = drop;
