// Turns what happens in a mission into things you see and hear: hatches, launches, missiles in the air, bangs, radio.
import { Vector3 } from 'three';
import * as W from './world/index.js';
import * as A from './audio.js';
import { gunners, land, spot } from './sim/land.js';
import { LAUNCH } from './sim/mission.js';
import { part, stageOf } from './data/weapons.js';
import { award } from './sim/research.js';
import { reasonFor } from './sim/why.js';
import { game, save, keep } from './game.js';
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
  for (const h of run.hatches) if (h.state !== 'opening') W.hatch(h.i, h.state === 'empty' ? 1 : h.state === 'out' ? 0.12 : 0);
  for (const l of run.launches) if (l.t > 0) lift(run, l, dt);
  tape.sea(run);
  for (const f of run.flights) air(f, dt, run);
  if (!game.f || game.f.end) A.air(0, 0.1);
  for (const e of run.ev) happen(run, e);
  run.ev.length = 0;
  if (run.gun && run.gun.fired > shells) A.cannon();
  shells = run.gun?.fired || 0;
}

// The launch: hatch open, cold pop, tip over towards the target, light up, gone.
export function lift(run, l, dt) {
  const t = l.t,
    i = l.h.i;
  let s = seenBy.get(l);
  if (!s) seenBy.set(l, (s = { m: W.makeMissile(l.h.b) })), (s.m.group.visible = false);
  W.hatch(i, Math.min(1, t / 0.45));
  if (t > 0.1 && !s.clank) (s.clank = true), A.hatch(run.ship);
  if (t > 0.12 && t < LAUNCH.pop + 0.9) W.launch.breath(s, dt, W.hatchAt(i));
  if (!l.from) return;
  const p = l.from,
    y0 = (s.y0 ??= W.hatchAt(i).y),
    bx = Math.cos(l.bear),
    bz = Math.sin(l.bear),
    up = Math.min(1, (t - LAUNCH.pop) / 1.05),
    tip = Math.min(1, Math.max(0, (t - 1.65) / 0.5)),
    go = Math.max(0, t - LAUNCH.light),
    tube = W.hatchTube(i),
    big = tube ? 1.45 : 1, // the ones in the side tubes are twice the missile
    h = tube ? (s.h ??= -W.ship.rotation.y) : l.bear; // a side tube throws it ahead of the ship
  if (!s.out) {
    s.out = s.m.group.visible = true;
    A.eject(p);
    W.launch.eject(W.hatchAt(i), tube ? [Math.cos(h) * 0.97, 0.26, Math.sin(h) * 0.97] : [0, 1, 0], big);
    feel.quake = 0.25;
  }
  const far = go * go * 62,
    x = p.x + bx * far,
    z = p.z + bz * far,
    y = y0 + 1 + (30 - y0) * (1 - (1 - up) ** 2) - (up === 1 && !go ? (t - 1.8) * 2 : 0);
  const ease = tip * tip * (3 - 2 * tip);
  if (tube) {
    // out of a side tube: thrown ahead of the ship, nose a little up, then round to the target
    const out = 26 * (1 - (1 - up) ** 2) * (1 - Math.min(1, go)),
      turn = Math.atan2(Math.sin(l.bear - h), Math.cos(l.bear - h));
    s.m.group.position.set(x + Math.cos(h) * out, y, z + Math.sin(h) * out);
    s.m.group.rotation.set(0, -(h + turn * ease), (Math.PI / 12 + Math.sin(up * Math.PI) * 0.35) * (1 - ease) + 0.12 * ease);
  } else {
    s.m.group.position.set(x, y, z);
    s.m.group.rotation.set(0, -l.bear, Math.PI / 2 - ease * (Math.PI / 2 - 0.12));
  }
  s.m.fold(1 - Math.min(1, Math.max(0, (up - 0.35) / 0.4))); // fins snap out once it's clear of the hatch
  s.m.burn(go > 0 ? 1.7 + Math.max(0, 0.9 - go * 2) : 0);
  s.m.glare();
  // Where its two ends are, and which way its fire points.
  const g = s.m.group,
    back = V.set(-1, 0, 0).applyQuaternion(g.quaternion).toArray(),
    at = d => [x0(0) + back[0] * d, x0(1) + back[1] * d, x0(2) + back[2] * d],
    x0 = k => g.position.getComponent(k),
    tail = -s.m.tail;
  if (up < 1 && dt > 0) W.launch.rise(s, ...at(tail), (2 * (30 - y0) * (1 - up)) / 1.05, W.hatchAt(i), big);
  // A kick at the nose starts it turning, and one the other way stops it.
  const side = tube ? [-Math.sin(h), 0, Math.cos(h)] : [-bx, 0, -bz];
  if (tip > 0 && !s.push) (s.push = true), W.launch.nudge(...at(-tail * 0.8), side, big);
  if (tip > 0.8 && !s.stop) (s.stop = true), W.launch.nudge(...at(-tail * 0.8), tube ? side.map(v => -v) : [0, -1, 0], big);
  if (go > 0 && !s.lit) {
    s.lit = true;
    A.light(p);
    feel.quake = 0.5;
    W.launch.ignite(...at(tail), back, big);
  }
  if (go > 0) W.launch.boost(s, ...at(tail), back, big);
}

/** From its launch to its flight. Its smoke carries on from where the launch left it. */
export function handOver(l, f) {
  const { m, go } = seenBy.get(l);
  drop(f);
  seenBy.set(f, { m, roll: 0, gun: 0, smoke: go?.smoke });
  seenBy.delete(l);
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
  s.m.point(f, s.roll);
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
  if (fire && dt > 0) W.cruise(s, f.b.motor, f.t, f.kick > 0, f.x + k * c * cy, f.y + k * Math.sin(f.pitch), f.z + k * c * sy, [-c * cy * 12, -Math.sin(f.pitch) * 12, -c * sy * 12]);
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
    // hand the missile over from its launch to its flight
    const l = [...seenBy.keys()].find(q => q.h?.i === e.f.hatch && q.from);
    if (l) tape.leave(run, e.f, l);
    if (l) handOver(l, e.f);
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
