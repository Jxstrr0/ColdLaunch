// Every sound in the game. Two layers: simple sounds made here from noise and waves, which always work, and recordings
// from assets/sounds laid over them once they have loaded. The recordings load after the first tap, so nothing waits.
//
// Most sounds take a place in the world, { x, z }, as their last argument: further away is quieter, duller and a little
// late, and it comes from that side. Leave it out for something at your ear.
//
// The recordings are cut by tools/sounds.py, and assets/sounds/sources.json says where each one came from.
import { set, onSet } from './settings.js';
const ONCE =
    'key1 key2 key3 clunk guard fire hatch eject light alarm cannon1 cannon2 cannon3 boom1 boom2 far1 far2 burst splash1 splash2 clang tink1 tink2 hit away load static thunder1 thunder2 slap1 slap2 creak1 creak2 creak3 teletype',
  // seconds each loop runs before it repeats. The file holds a little extra at both ends.
  LOOPS = { sea: 12, roar: 7, rush: 6, engine: 7, wind: 14, rain: 9 },
  LEAD = 0.15,
  LOUD = 0.7,
  got = {}; // name -> its recording
let ac, out, water, mouth, noise, roar, wind;
const waiting = []; // who wants to know when sound can be heard
export let on = true;

export function wake() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    ac = new A();
    out = ac.createGain();
    out.gain.value = LOUD * set.sound * set.all;
    // several bangs at once are held back, so nothing crackles
    const c = ac.createDynamicsCompressor(),
      last = ac.createGain();
    last.gain.value = 0.8;
    out.connect(c);
    // the sea, the weather and the ship have a volume of their own
    water = ac.createGain();
    water.gain.value = LOUD * set.sea * set.all;
    water.connect(c);
    c.connect(last);
    // voices go around the main volume, which drops while they talk
    mouth = ac.createGain();
    mouth.gain.value = set.voices * set.all;
    mouth.connect(c);
    ac.onstatechange = tell;
    last.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    roar = loop(noise, 'lowpass', 420, 0.7);
    wind = loop(noise, 'bandpass', 900, 0.6);
    fetchAll();
  }
  if (ac.state !== 'running' && on) ac.resume();
}
// Browsers only let sound start from a tap. A phone also stops it for a call or when you leave, so any tap wakes it again.
for (const n of ['pointerup', 'click', 'keydown']) addEventListener(n, wake, true);
document.addEventListener('visibilitychange', () => ac && (document.hidden ? ac.suspend() : on && ac.resume()));
onSet(() => {
  on = set.all > 0;
  if (!ac) return;
  level();
  mouth.gain.setTargetAtTime(set.voices * set.all, ac.currentTime, 0.03);
  if (on) ac.resume().then(tell);
});
const ok = () => ac && ac.state === 'running' && on;
const level = () => {
  const t = ac.currentTime,
    hush = LOUD * set.all * (talking && set.voices ? 0.45 : 1); // everything makes way for a voice
  out.gain.setTargetAtTime(hush * set.sound, t, 0.05);
  water.gain.setTargetAtTime(hush * set.sea, t, 0.05);
};
const tell = () => ok() && waiting.splice(0).forEach(f => f());
/** Wait until sound is on and the browser lets it play. */
export const awake = () => new Promise(f => (ok() ? f() : waiting.push(f)));

// ---- Voices. voice.js decides who says what.

let talking = null;
/** Turn a downloaded recording into something speak() can play. Null if it can't. */
export const decode = bytes => (ac ? ac.decodeAudioData(bytes.slice(0)).catch(() => null) : null);
/** Somebody talks, over everything else. net: from off the ship, so it sounds like a radio. */
export function speak(buffer, net) {
  const s = ac.createBufferSource(),
    me = {};
  let last = s;
  s.buffer = buffer;
  if (net)
    for (const [type, f] of [['highpass', 420], ['highpass', 420], ['lowpass', 2900]]) {
      const F = ac.createBiquadFilter();
      F.type = type;
      F.frequency.value = f;
      last = last.connect(F);
    }
  last.connect(mouth);
  me.stop = () => s.stop();
  me.done = new Promise(f => {
    s.onended = () => {
      if (talking === me) (talking = null), level();
      f();
    };
  });
  talking = me;
  level();
  s.start(ac.currentTime + 0.12); // just after the click of the key
  return me;
}

// Something that plays on and on, silent until its g is turned up. from, to: the part to repeat, in seconds.
function loop(buffer, type, f, q, from = 0, to = 0, into = out) {
  const s = ac.createBufferSource(),
    F = ac.createBiquadFilter(),
    g = ac.createGain();
  Object.assign(s, { buffer, loop: true, loopStart: from, loopEnd: to });
  F.type = type;
  F.frequency.value = f;
  F.Q.value = q;
  g.gain.value = 0;
  s.connect(F);
  F.connect(g);
  g.connect(into);
  s.start(0, from);
  return { F, g, s };
}
async function fetchAll() {
  // The sounds you meet first come first. One that fails is left to the simple sound under it.
  for (const n of [...ONCE.split(' ').slice(0, 9), ...Object.keys(LOOPS), ...ONCE.split(' ').slice(9)])
    try {
      const r = await fetch(new URL(`../assets/sounds/${n}.mp3`, import.meta.url));
      if (!r.ok) continue;
      const b = await ac.decodeAudioData(await r.arrayBuffer());
      if (!LOOPS[n]) got[n] = b;
      else if (n !== 'roar' && n !== 'rush') bed[n] = loop(b, 'lowpass', 14000, 0.3, LEAD, LEAD + LOOPS[n], water);
      else {
        // the recording takes over from the noise that stood in for it
        const L = loop(b, 'lowpass', 1200, 0.3, LEAD, LEAD + LOOPS[n]),
          old = n === 'roar' ? roar : wind;
        if (n === 'roar') roar = { ...L, real: true };
        else wind = { ...L, real: true };
        old.s.stop();
      }
    } catch {}
  weather(...now);
}

// ---- Where sounds come from

let ear = null; // the camera
export const hearFrom = cam => (ear = cam);
// How a place sounds from here: v quieter, lp duller, late seconds, pan side to side.
function heard(at) {
  if (!at || !ear) return { v: 1, lp: 20000, late: 0, pan: 0 };
  const dx = at.x - ear.position.x,
    dz = at.z - ear.position.z,
    d = Math.hypot(dx, dz) || 1,
    m = ear.matrixWorld.elements; // its first column points to the right
  return {
    v: 1 / (1 + d / 700),
    lp: 700 + 17000 / (1 + d / 260),
    late: Math.min(1.2, d / 1500), // true sound would be seconds behind the picture, which reads as a mistake
    pan: Math.max(-0.8, Math.min(0.8, ((dx * m[0] + dz * m[2]) / d) * Math.min(1, d / 40))),
  };
}
const any = a => a[Math.floor(Math.random() * a.length)];
// Play a recording. v: loudness. rate: speed, and pitch with it. from, dur: only part of it, fading at the end. wait: seconds
// before it starts.
function play(names, { v = 1, rate = 1, at, hp, from = 0, dur, wait = 0, into = out } = {}) {
  const b = got[any(names.split(' '))];
  if (!b) return false;
  const h = heard(at),
    t = ac.currentTime + h.late + wait,
    s = ac.createBufferSource(),
    g = ac.createGain();
  let last = s;
  const then = n => ((last = last.connect(n)), n);
  s.buffer = b;
  s.playbackRate.value = rate * (0.97 + Math.random() * 0.06); // never quite the same twice
  if (h.lp < 15000) Object.assign(then(ac.createBiquadFilter()), { type: 'lowpass' }).frequency.value = h.lp;
  if (hp) Object.assign(then(ac.createBiquadFilter()), { type: 'highpass' }).frequency.value = hp;
  if (h.pan && ac.createStereoPanner) then(ac.createStereoPanner()).pan.value = h.pan;
  g.gain.value = v * h.v;
  then(g).connect(into);
  s.start(t, from);
  if (dur) {
    g.gain.setValueAtTime(v * h.v, t + dur - 0.15);
    g.gain.linearRampToValueAtTime(0, t + dur);
    s.stop(t + dur);
  }
  return true;
}

// ---- The simple sounds underneath

function burst(type, f, q, v, dur, to = f, when = 0) {
  const t = ac.currentTime + when,
    s = ac.createBufferSource(),
    F = ac.createBiquadFilter(),
    g = ac.createGain();
  s.buffer = noise;
  F.type = type;
  F.Q.value = q;
  F.frequency.setValueAtTime(f, t);
  F.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(F);
  F.connect(g);
  g.connect(out);
  s.start(t, Math.random());
  s.stop(t + dur);
}
function tone(type, f, v, dur, to = f, when = 0) {
  const t = ac.currentTime + when,
    o = ac.createOscillator(),
    g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g);
  g.connect(out);
  o.start(t);
  o.stop(t + dur);
}
const S =
  f =>
  (...a) =>
    ok() && f(...a);
// The same sound asked for twice at once is played once. gap: seconds.
const once = (gap, f) => {
  let last = -9;
  return S((...a) => {
    if (ac.currentTime - last < gap) return;
    last = ac.currentTime;
    f(...a);
  });
};

// ---- Hatches and launches

export const hatch = S(at => {
    play('hatch', { v: 0.9, at }) || burst('highpass', 2200, 0.6, 0.7, 0.2);
    [420, 1130, 1870].forEach(f => tone('triangle', f, got.hatch ? 0.06 : 0.3, 0.7, f * 0.97));
  }),
  // The cold launch: gas throws the missile out, before its motor lights.
  eject = S(at => {
    const real = play('eject', { v: 0.95, at });
    burst('lowpass', 3000, 0.5, real ? 0.4 : 0.8, 0.2, 300);
    burst('lowpass', 300, 0.5, 0.6, 1, 60);
    tone('sine', 60, 0.5, 0.6, 28);
  }),
  light = S(at => {
    const real = play('light', { v: 1, at });
    burst('bandpass', 500, 0.7, real ? 0.45 : 1.2, 1.1, 2400);
  }),
  whoosh = S(() => {
    const real = play('light', { v: 0.7, rate: 1.15 });
    burst('bandpass', 500, 0.7, real ? 0.5 : 1.2, 1.1, 2400);
  }),
  pop = S(at => play('burst', { v: 0.35, rate: 1.7, at }) || burst('lowpass', 3000, 0.5, 0.8, 0.2, 300)),
  load = S(() => play('load', { v: 0.5 }) || burst('lowpass', 900, 1, 0.3, 0.15, 200)),
  // An air defence missile, or one of theirs.
  away = S(at => play('away', { v: 0.85, at }) || burst('bandpass', 500, 0.7, 0.9, 1.1, 2400));
// Riding along with a missile. r: how hard its motor burns, w: how fast the air goes by.
export function air(r, w) {
  if (!ac) return;
  const t = ac.currentTime;
  roar.g.gain.setTargetAtTime(r * (roar.real ? 1 : 0.5), t, 0.08);
  roar.F.frequency.setTargetAtTime(roar.real ? 700 + r * 5000 : 300 + r * 500, t, 0.1);
  wind.g.gain.setTargetAtTime(w * (wind.real ? 0.38 : 0.22), t, 0.1);
  wind.F.frequency.setTargetAtTime(wind.real ? 600 + w * 5000 : 500 + w * 1100, t, 0.1);
  // the ship and her sea are left behind
  if (riding !== w > 0.15) ((riding = w > 0.15), weather(...now));
}
let riding = false;

// ---- Guns and hits

export const boom = S((v = 1, at) => {
    const h = heard(at).v,
      real = play('boom1 boom2', { v, at });
    burst('lowpass', 2200, 0.5, (real ? 0.6 : 1.3) * v * h, 1.5, 70);
    tone('sine', 85, v * h, 1.1, 24);
  }),
  // Something stopped in the air.
  crack = S((v = 1, at) => {
    const real = play('burst', { v, at });
    burst('lowpass', 2600, 0.5, (real ? 0.4 : 1) * v * heard(at).v, 0.8, 90);
  }),
  // The ship is hit: a bang and torn steel, right under you.
  hit = S((v = 1) => {
    play('hit', { v });
    burst('lowpass', 1800, 0.5, 0.7 * v, 1.2, 60);
    tone('sine', 70, v, 1.4, 22);
  }),
  // Something aboard stops working, a moment after the bang. what: hatch, gun or radar.
  broke = S(what => {
    const wait = 0.55;
    if (what === 'radar') {
      play('static', { v: 0.3, hp: 400, from: Math.random() * 4, dur: 1.3, wait });
      return tone('sine', 5000, 0.03, 0.9, 200, wait);
    }
    play('clang', { v: 0.5, rate: 0.72, wait }) || burst('highpass', 1600, 0.6, 0.4, 0.3, 700, wait);
    play('creak1 creak2 creak3', { v: 0.7, rate: 0.8, wait: wait + 0.15 });
    if (what === 'gun') tone('sawtooth', 210, 0.09, 1.4, 34, wait); // its motor runs down
  }),
  // And works again: a wrench, then it shuts.
  mended = S(what => {
    play('tink1 tink2', { v: 0.4, hp: 500, rate: 0.8 });
    play('tink1 tink2', { v: 0.45, hp: 500, rate: 0.85, wait: 0.22 });
    if (what === 'gun') tone('sawtooth', 40, 0.05, 0.8, 190, 0.4);
    if (what === 'radar') tone('sine', 3000, 0.012, 0.5, 9000, 0.45);
    play('shut', { v: 0.5, wait: 0.5 }) || burst('lowpass', 900, 2, 0.35, 0.1, 200, 0.5);
  }),
  far = S(at => {
    const real = play('far1 far2', { v: 0.6, at });
    burst('lowpass', 300, 0.5, real ? 0.35 : 0.8, 1, 60);
    tone('sine', 60, 0.4, 0.6, 28);
  }),
  splash = S((v = 1, at) => play('splash1 splash2', { v, at }) || burst('lowpass', 1400, 0.5, 0.6 * v, 1.2, 200)),
  clang = S(() => {
    const real = play('clang', { v: 0.9 });
    [420, 1130, 1870].forEach(f => tone('triangle', f, real ? 0.1 : 0.3, 0.7, f * 0.97));
    if (!real) burst('highpass', 2200, 0.6, 0.7, 0.2);
  }),
  // Shore guns, heard from the missile they are after.
  gun = S(() => play('cannon1 cannon2 cannon3', { v: 0.32, rate: 0.8 }) || burst('lowpass', 1500, 0.8, 0.35, 0.1, 260)),
  // The ship's own.
  cannon = once(0.06, () => {
    const real = play('cannon1 cannon2 cannon3', { v: 0.6 });
    burst('lowpass', 2600, 0.7, real ? 0.25 : 0.5, 0.11, 180);
    tone('sine', 120, 0.35, 0.09, 45);
  }),
  tink = S(at => {
    const real = play('tink1 tink2', { v: 0.5, hp: 700, at });
    tone('triangle', 2100, real ? 0.05 : 0.18, 0.12, 1500);
  }),
  // Something is coming at the ship. A wave sounds it once.
  alarm = once(6, () => play('alarm', { v: 0.42 }) || [0, 0.28, 0.56].forEach(w => tone('square', 620, 0.07, 0.2, 470, w)));

// ---- The console

export const tick = once(0.07, () => play('key1 key2 key3', { v: 0.4 }) || burst('bandpass', 1500, 5, 0.2, 0.04)),
  clunk = once(0.07, () => play('clunk', { v: 0.5 }) || burst('lowpass', 900, 2, 0.35, 0.08, 200)),
  // The red guard flies back, and then the contact closes.
  guard = S(() => play('guard', { v: 0.45 }) || burst('bandpass', 1900, 3, 0.25, 0.05)),
  contact = S(() => play('fire', { v: 0.7 }) || burst('lowpass', 1200, 2, 0.4, 0.09, 200)),
  // The small monitor: its tube warms up, or goes dark.
  tube = S(v => {
    play('clunk', { v: 0.25, rate: 1.4 });
    v ? tone('sine', 3000, 0.012, 0.5, 9000) : tone('sine', 5000, 0.012, 0.25, 400);
  }),
  print = S((secs = 2.4) => play('teletype', { v: 0.16, dur: secs })),
  seen = S(() => tone('square', 880, 0.05, 0.07)),
  locked = S(() => {
    tone('square', 1250, 0.06, 0.07);
    tone('square', 1250, 0.06, 0.07, 1250, 0.11);
  }),
  good = S(() => [392, 523, 659, 784].forEach((f, i) => tone('triangle', f, 0.16, 0.45, f, i * 0.11)));
// A click before someone speaks. From off the ship it comes through with hiss, for as long as they talk.
export const squelch = S((net, secs = 2) => {
  if (net) {
    const real = play('static', { v: 0.09, hp: 500, from: Math.random() * 4, dur: Math.min(6, secs) });
    tone('square', 1040, 0.02, 0.06, 1040, 0.2);
    if (real) return burst('bandpass', 1900, 3, 0.12, 0.12);
  }
  burst('bandpass', 1900, 3, 0.16, net ? 0.28 : 0.06);
});
// Every button on the page clicks, unless it has a sound of its own.
addEventListener('click', e => {
  const b = e.target.closest?.('button');
  if (!b || b.matches('.con-fire')) return;
  b.matches('[data-tab]') ? clunk() : tick();
});

// ---- The sea, the weather and the ship: always there, under everything

const bed = {},
  // how loud each is, and about how many seconds between waves slapping the bow and between creaks (0: never)
  SEA = {
    calm: { sea: 0.13, wind: 0.05, slap: 0, creak: 0 },
    moderate: { sea: 0.22, wind: 0.1, slap: 17, creak: 26 },
    rough: { sea: 0.31, wind: 0.17, slap: 10, creak: 17 },
    heavy: { sea: 0.4, wind: 0.28, slap: 6.5, creak: 11 },
  };
let now = ['calm', 'clear'], // alongside, until a mission says otherwise
  next = {};
/** sea and light are the mission's own words, as in world/sea.js and world/sky.js. */
export function weather(sea = 'rough', light = 'overcast') {
  if (sea !== now[0] || light !== now[1]) next = {};
  now = [sea, light];
  if (!ac) return;
  const s = SEA[sea] || SEA.rough,
    level = { sea: s.sea, wind: s.wind, rain: light === 'storm' ? 0.3 : 0, engine: 0.17 };
  for (const n in bed) bed[n].g.gain.setTargetAtTime(level[n] * (riding ? 0.12 : 1), ac.currentTime, 0.7);
}
// Call it while the ship is sailing: the odd wave, creak or roll of thunder.
export function sail(dt) {
  if (!ok() || riding) return;
  const s = SEA[now[0]] || SEA.rough,
    every = { slap: s.slap, creak: s.creak, thunder: now[1] === 'storm' ? 24 : 0 };
  for (const n in every) {
    if (!every[n]) continue;
    next[n] ??= every[n] * (0.3 + Math.random() * 0.7);
    if ((next[n] -= dt) > 0) continue;
    next[n] = every[n] * (0.6 + Math.random() * 0.8);
    if (n === 'slap') play('slap1 slap2', { v: 0.4 + Math.random() * 0.3, into: water });
    if (n === 'creak') play('creak1 creak2 creak3', { v: 0.1 + Math.random() * 0.08, into: water });
    if (n === 'thunder') play('thunder1 thunder2', { v: 0.35 + Math.random() * 0.4, into: water });
  }
}
