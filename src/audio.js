// Every sound in the game. Two layers: simple sounds made here from noise and waves, which always work, and recordings
// from assets/sounds laid over them once they have loaded. The recordings load after the first tap, so nothing waits.
//
// Most sounds take a place in the world, { x, z }, as their last argument: further away is quieter, duller and a little
// late, and it comes from that side. Leave it out for something at your ear.
//
// The recordings are cut by tools/sounds.py, and assets/sounds/sources.json says where each one came from.
import { set, onSet } from './settings.js';
const ONCE =
    'key1 key2 key3 clunk guard fire hatch eject light shut alarm cannon1 cannon2 cannon3 boom1 boom2 far1 far2 burst splash1 splash2 clang tink1 tink2 hit away load static thunder1 thunder2 slap1 slap2 creak1 creak2 creak3 teletype buzz whoop bell telegraph groan1 groan2 groan3 groan4 knock1 knock2 knock3 vent spark1 spark2',
  // seconds each loop runs before it repeats. The file holds a little extra at both ends.
  LOOPS = { sea: 12, roar: 7, rush: 6, engine: 7, wind: 14, rain: 9, below: 11, flood: 9 },
  LEAD = 0.15,
  LOUD = 0.7,
  got = {}; // name -> its recording
let ac, out, water, mouth, music, stand, door, ready, noise, roar, wind;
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
    // the music: through a door that shuts while the menu is up, then its own volume. score.js plays it
    door = ac.createBiquadFilter();
    door.type = 'lowpass';
    music = ac.createGain();
    music.gain.value = set.music * set.all;
    door.connect(music);
    music.connect(c);
    stand = ac.createGain();
    stand.connect(door);
    ac.onstatechange = tell;
    last.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    roar = loop(noise, 'lowpass', 420, 0.7);
    wind = loop(noise, 'bandpass', 900, 0.6);
    ready = fetchAll();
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
  music.gain.setTargetAtTime(set.music * set.all * (talking && set.voices ? 0.4 : 1), t, 0.25);
};
/** For score.js: where the music goes in, and when the ship's own sounds have all arrived. Null before the first tap. */
export const rack = () => (ac && on ? { ac, into: stand, door, ready } : null);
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
  for (const n of [...ONCE.split(' ').slice(0, 10), ...Object.keys(LOOPS), ...ONCE.split(' ').slice(10)])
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
  // The cold launch: gas throws the missile out, before its motor lights. A thump you feel in the deck, the tube ringing hollow as
  // it empties, and then it stops, because the quiet while the missile hangs there is half of it.
  eject = S(at => {
    const { v } = heard(at),
      real = play('eject', { v: 0.95, at, dur: 1.15 });
    burst('lowpass', 2200, 0.5, (real ? 0.45 : 0.8) * v, 0.16, 240);
    burst('bandpass', 420, 2.5, 0.5 * v, 0.55, 110); // the hollow of the tube
    tone('sine', 88, 0.75 * v, 0.5, 26);
    play('groan2', { v: 0.16, rate: 1.5, from: 1.4, dur: 1.2, wait: 0.12 }); // and she takes the weight of it
  }),
  // and shuts again, once it has smoked itself out
  shut = S(at => {
    play('shut', { v: 0.7, rate: 0.85, at }) || burst('lowpass', 900, 2, 0.4, 0.16, 160);
    tone('sine', 74, 0.22, 0.35, 40);
  }),
  // A little jet at its nose.
  jet = S(at => burst('highpass', 1700, 0.5, 0.16 * heard(at).v, 0.22, 3200)),
  // The motor catches: a crack, then the roar, which drops away as it goes.
  light = S(at => {
    const { v } = heard(at),
      real = play('light', { v: 1, at });
    burst('highpass', 1900, 0.5, 0.5 * v, 0.07, 900);
    burst('bandpass', 500, 0.7, (real ? 0.45 : 1.2) * v, 1.1, 2400);
    tone('sine', 64, 0.6 * v, 1.3, 30, 0.03);
    burst('bandpass', 1500, 0.6, 0.3 * v, 3.4, 190, 0.45);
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
  if (riding !== w > 0.15) ((riding = w > 0.15), weather(...now, hurt));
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
  // Something is coming at the ship. A wave sounds it once: a horn in the East, a rising whoop in the West.
  alarm = once(6, side => play(side === 'blue' ? 'whoop' : 'alarm', { v: side === 'blue' ? 0.3 : 0.42 }) || [0, 0.28, 0.56].forEach(w => tone('square', 620, 0.07, 0.2, 470, w))),
  // The bell for real trouble: her hull is nearly gone. times: how often it goes round.
  bell = once(8, (times = 1) => {
    for (let i = 0; i < times; i++) play('bell', { v: 0.3, rate: 0.94, wait: 0.9 + i * 4.3 });
  }),
  // The bridge telegraph rings down to the engines: under way, or for home.
  telegraph = once(4, () => play('telegraph', { v: 0.3 }));
// A buzzer on the desk while something is about to hit her. It quickens: secs is how long she has.
const CLOSE = 7;
let beep = 0;
export function closing(secs, dt) {
  if (!(secs < CLOSE)) return void (beep = 0);
  if (!ok() || (beep -= dt) > 0) return;
  beep = 0.24 + 0.11 * secs;
  play('buzz', { v: 0.17 }) || tone('square', 440, 0.04, 0.1);
}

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
  // how loud each is, and about how many seconds between waves slapping the bow, between creaks, and between the long
  // groans of her hull (0: never)
  SEA = {
    calm: { sea: 0.13, wind: 0.05, slap: 0, creak: 0, groan: 75 },
    moderate: { sea: 0.22, wind: 0.1, slap: 17, creak: 26, groan: 48 },
    rough: { sea: 0.31, wind: 0.17, slap: 10, creak: 17, groan: 32 },
    heavy: { sea: 0.4, wind: 0.28, slap: 6.5, creak: 11, groan: 21 },
  };
let hurt = 0, // how much of her hull is gone, 0 to 1
  now = ['calm', 'clear'], // alongside, until a mission says otherwise
  next = {};
/** sea and light are the mission's own words, as in world/sea.js and world/sky.js. */
export function weather(sea = 'rough', light = 'overcast', harm = 0) {
  if (sea !== now[0] || light !== now[1]) next = {};
  now = [sea, light];
  hurt = harm;
  if (!ac) return;
  const s = SEA[sea] || SEA.rough,
    level = { sea: s.sea, wind: s.wind, rain: light === 'storm' ? 0.3 : 0, engine: 0.17, below: 0.1, flood: hurt > 0.5 ? 0.3 * (hurt - 0.4) : 0 };
  for (const n in bed) bed[n].g.gain.setTargetAtTime(level[n] * (riding ? 0.12 : 1), ac.currentTime, 0.7);
}
// Call it while the ship is sailing: the odd wave, creak or roll of thunder, and what goes on below deck. harm: the share of her
// hull that is gone. broken: how many things are out. The worse she is, the more she groans, and then the water comes in.
export function sail(dt, harm = 0, broken = 0) {
  if (harm !== hurt) weather(...now, harm);
  if (!ok() || riding) return;
  const s = SEA[now[0]] || SEA.rough,
    k = 1 - 0.6 * harm,
    every = { slap: s.slap, creak: s.creak * k, groan: s.groan * k, knock: 34, vent: 58, spark: broken ? 5 : 0, thunder: now[1] === 'storm' ? 24 : 0 },
    roll = (a, b) => a + Math.random() * b;
  for (const n in every) {
    if (!every[n]) continue;
    next[n] = Math.min(next[n] ?? every[n] * roll(0.3, 0.7), every[n] * 1.4) - dt; // sooner, if things have just got worse
    if (next[n] > 0) continue;
    next[n] = every[n] * roll(0.6, 0.8);
    BELOW[n](roll, harm);
  }
}
const BELOW = {
  slap: roll => play('slap1 slap2', { v: roll(0.4, 0.3), into: water }),
  creak: (roll, harm) => play('creak1 creak2 creak3', { v: roll(0.1, 0.08) * (1 + harm), into: water }),
  groan: (roll, harm) => play('groan1 groan2 groan3 groan4', { v: roll(0.22, 0.14) * (1 + harm), rate: roll(0.85, 0.3), into: water }),
  // somebody with a wrench: two to four knocks, never quite even
  knock(roll) {
    const v = roll(0.07, 0.07),
      gap = roll(0.35, 0.25);
    for (let i = 0, n = 2 + Math.floor(Math.random() * 3); i < n; i++) play('knock1 knock2 knock3', { v: v * roll(0.7, 0.3), wait: i * gap * roll(0.92, 0.16), into: water });
  },
  vent: roll => play('vent', { v: roll(0.04, 0.04), rate: roll(0.8, 0.3), into: water }),
  spark: roll => play('spark1 spark2', { v: roll(0.06, 0.08), rate: roll(0.9, 0.3), into: water }),
  thunder: roll => play('thunder1 thunder2', { v: roll(0.35, 0.4), into: water }),
};
