// The music. At sea it is four layers of one piece, all playing at once (tools/score.py plays them and says what each is). How
// much you hear of each goes with the danger: a bare low note while nothing happens, everybody when a missile is seconds away,
// yours or theirs. On the start screen it is your side's own tune.
//
//   frame(dt)           every frame, even while the menu is up
//   danger(run, f)      0 to 1, with f the missile you are riding. No sound in here, so tools/score.test.mjs can ask it
import { game, save, screen } from './game.js';
import { lineTo } from './sim/flight.js';
import { LAUNCH, shelled, danger as shelling } from './sim/mission.js';
import { rack } from './audio.js';
import { set } from './settings.js';

const LEAD = 0.15, // what each file repeats at its start
  // how long each piece runs before it repeats, in seconds
  LONG = { deep: 76.8, pulse: 38.4, clock: 38.4, high: 38.4, red: 48, blue: 48 },
  // the danger at which each layer starts to be heard, when it is all there, and how loud that is
  LAYERS = { deep: [-1, 0, 0.7], pulse: [0.2, 0.4, 0.8], clock: [0.42, 0.66, 0.75], high: [0.68, 0.92, 0.85] },
  TUNE = 0.85,
  SHORE = 0.45; // in port the low notes stay under the talking
const clamp = v => Math.max(0, Math.min(1, v)),
  // 0 when there is more than far seconds left, 1 when there is less than near
  soon = (secs, near, far) => clamp((far - secs) / (far - near));

export function danger(run, f) {
  const { damage } = run;
  if (damage.lost !== null) return 0.1; // it is over, and quiet
  let d = 0.1;
  const up = v => (d = Math.max(d, v));
  if (run.launches.length) up(0.3);
  for (const q of run.flights) {
    if (q.end) continue;
    const mine = q === f,
      near = soon(lineTo(q).d / Math.max(40, q.v), 3, mine ? 22 : 12);
    up(mine ? 0.36 + 0.5 * near : 0.24 + 0.3 * near); // one that finds its own way is easier on the nerves
    if (mine && (q.guns || q.lock > 0.5)) up(0.62 + 0.34 * near);
  }
  for (const q of run.threats) if (q.k.hurt && !q.end) up(0.5 + 0.5 * soon(q.d / Math.max(60, q.k.speed), 3, 24));
  if (shelled(run)) up(0.24 + 0.24 * shelling(run)); // their guns can reach her
  if (damage.out.length) up(0.28);
  if (run.hull <= 2) up(0.36);
  return d;
}

const on = {}; // name -> { g, s }, or 'coming' while it is fetched
let heat = 0, // the danger, following on slowly
  rest = 0, // seconds since the tune was last wanted
  zero = 0; // when the layers began: a late one joins in at the right bar
async function bring(name) {
  on[name] = 'coming';
  const { ac, into, ready } = rack();
  try {
    await ready; // the sounds of the ship come first
    const r = await fetch(new URL(`../assets/music/${name}.mp3`, import.meta.url));
    if (!r.ok) throw Error(r.status);
    const buffer = await ac.decodeAudioData(await r.arrayBuffer()),
      s = ac.createBufferSource(),
      g = ac.createGain(),
      long = LONG[name],
      t = ac.currentTime + 0.05;
    Object.assign(s, { buffer, loop: true, loopStart: LEAD, loopEnd: LEAD + long });
    g.gain.value = 0;
    s.connect(g).connect(into);
    if (name in LAYERS) zero ||= t;
    s.start(t, LEAD + (name in LAYERS ? (t - zero) % long : 0));
    on[name] = { g, s };
  } catch {
    setTimeout(() => delete on[name], 20000); // no signal: play on without, and ask again later
  }
}
function drop(name) {
  on[name].s.stop();
  delete on[name];
}
let wait = 0;
export function frame(dt) {
  if ((wait -= dt) > 0) return;
  const step = 0.1 - wait;
  wait = 0.1;
  const R = rack();
  if (!R) return; // nobody has tapped yet
  const { run } = game,
    side = save.story.side,
    tune = screen.name === 'title',
    sea = !tune && screen.desk && run,
    want = {};
  if (tune) want[side] = TUNE;
  else {
    const to = sea ? danger(run, game.f) : 0;
    heat += (to - heat) * (1 - Math.exp(-step / (to > heat ? 1 : 4.5)));
    for (const [n, [a, b, v]] of Object.entries(LAYERS)) {
      const k = clamp((heat - a) / (b - a));
      want[n] = (sea ? 1 : n === 'deep' ? SHORE : 0) * v * k * k * (3 - 2 * k);
    }
  }
  const t = R.ac.currentTime;
  for (const n in want) if (!on[n] && set.music * set.all) bring(n);
  for (const n in on) if (on[n].g) on[n].g.gain.setTargetAtTime(want[n] || 0, t, n in LAYERS ? 0.35 : 1.2);
  rest = tune ? 0 : rest + step;
  for (const n in on) if (!(n in LAYERS) && on[n].g && (rest > 8 || n !== side)) drop(n); // the tunes are big once unpacked
  // Out of the way while a hatch opens and the missile is thrown out. Behind the menu it goes on next door.
  const pop = sea && run.launches.some(l => l.t > 0 && l.t < LAUNCH.light + 0.4);
  R.into.gain.setTargetAtTime(game.held ? 0.5 : pop ? 0.4 : 1, t, pop ? 0.12 : 0.6);
  R.door.frequency.setTargetAtTime(game.held ? 420 : 18000, t, 0.15);
}
