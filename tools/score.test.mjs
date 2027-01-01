// Does the music follow the danger? It asks src/score.js about moments of a mission. node tools/score.test.mjs
import assert from 'node:assert/strict';
globalThis.addEventListener ??= () => {};
globalThis.document ??= { addEventListener() {}, body: {} };
const { danger } = await import('../src/score.js');
const site = { L: 1000, z: 0, seed: 1 },
  at = (d, more) => ({ m: site, x: 1000 - d, y: 20, z: 0, v: 100, lock: 0, ...more }),
  coming = (d, more) => ({ k: { hurt: 2, speed: 120 }, d, ...more }),
  run = more => ({ hull: 6, home: null, ship: { x: -3000, z: 0, heading: 0 }, sites: [], damage: { lost: null, out: [] }, launches: [], flights: [], threats: [], ...more }),
  quiet = danger(run()),
  rising = list => list.every((v, i) => !i || v > list[i - 1]);

assert(quiet < 0.2, 'quiet sea');
const mine = [2000, 1200, 600, 200].map(d => at(d)),
  ride = mine.map(f => danger(run({ flights: [f] }), f));
assert(rising([quiet, ...ride]), `your missile closing in: ${ride}`);
assert(danger(run({ flights: [mine[1]] })) < ride[1], 'one you are not riding should be calmer');
const f = at(1200, { lock: 0.9 });
assert(danger(run({ flights: [f] }), f) > ride[1], 'their radar on you');
const theirs = [2800, 1500, 700, 300].map(d => danger(run({ threats: [coming(d)] })));
assert(rising([quiet, ...theirs]) && theirs[3] > 0.95, `theirs closing in: ${theirs}`);
assert(danger(run({ threats: [{ ...coming(200), k: { hurt: 0, speed: 65 } }] })) === quiet, 'a practice drone is not danger');
assert(danger(run({ sites: [{ ...site, shells: 1 }], ship: { x: -1000, z: 0 } })) > quiet, 'shore guns in reach');
assert(danger(run({ hull: 1, damage: { lost: null, out: [{}] } })) > quiet, 'badly hit');
assert(danger(run({ hull: 0, damage: { lost: 2, out: [] }, threats: [coming(200)] })) <= quiet, 'she is lost');
console.log('the music follows the danger');
