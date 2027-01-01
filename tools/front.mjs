// The screens around the missions: the title, the menu, sailing an old mission again, turning the story back, a new story,
// and the years between acts. Checks what each does to the save. node tools/front.mjs [width] [height] [folder for pictures]
import assert from 'node:assert/strict';
import { openGame } from './page.mjs';
const [, , w = 390, h = 664, out] = process.argv,
  tab = await openGame(w, h, { front: true }),
  { p } = tab;
const go = s => p.evaluate(s => {
    GAME.hold = GAME.blind = true;
    for (let t = 0; t < s; t += 1 / 30) GAME.frame(1 / 30);
    GAME.blind = false;
  }, s),
  tap = async s => {
    await p.evaluate(s => {
      const e = document.querySelector(s);
      if (!e || e.disabled) throw Error(`cannot tap ${s} on ${GAME.view}`);
      e.click();
    }, s);
    await go(0.2);
  },
  now = () => p.evaluate(() => ({ view: GAME.view, at: GAME.save.story.at, facts: GAME.save.story.facts.join(), h1: document.querySelector('#sheet h1')?.textContent, t: GAME.game.run.t, shots: GAME.game.run.shots.length, own: GAME.save.lab.own.length, load: GAME.save.load.length, flown: GAME.save.flown, data: GAME.save.lab.data })),
  shot = async name => {
    for (const x of await tab.audit()) console.log(`${name}: ${x}`);
    if (out) await p.waitForTimeout(900), await tab.draw(), await p.screenshot({ path: `${out}/${name}.png` });
  };
// Seven missions in, with the cruiser's twelve hatches loaded.
const sailed = n => p.evaluate(async n => {
  const { open, record, fresh } = await import('/campaign/campaign.js'), S = GAME.save;
  S.story = fresh();
  for (let i = 0; i < n; i++) S.story = record(S.story, { hit: i % 2 ? [] : open(S.story).targets.map(t => t.id), hull: 4 }).state;
  S.load = Array.from({ length: 12 }, () => ({ ...S.load[0] }));
  GAME.go(GAME.screens.title);
}, n);

assert.equal((await now()).view, 'title');
await go(18);
let s = await now();
assert(s.shots > 0, 'nothing launched on the title screen');
assert.equal(s.flown + s.data, 0, 'the title screen counted as play');
await shot('title');

await sailed(7);
const was = await now();
await tap('#t-list'), await shot('missions');
await tap('[data-m="1"]'), await shot('mission');
await tap('#next');
s = await now();
assert.deepEqual([s.view, s.h1, s.at, s.facts], ['port', 'Thick Walls', 7, was.facts]);
await tap('#next'), await tap('#next'), await tap('#next'), await go(5);
await tap('#pause'), await shot('menu');
await tap('#mn-how'), await shot('how'), await tap('#mn-back');
await tap('#mn-set'), assert.equal(await p.evaluate(() => !!document.querySelector('[data-set=save]')), false, 'a save can be loaded at sea'), await tap('#set-done');
s = await now();
await go(3);
assert.equal((await now()).t, s.t, 'the clock ran under the menu');
await tap('#mn-on'), await go(1);
assert((await now()).t > s.t, 'the clock did not start again');
await tap('#pause'), await tap('#mn-home'), await tap('#mn-home');
assert.equal(await p.evaluate(() => GAME.game.run.home !== null), true, 'she would not turn for home early');
await tap('#pause'), assert.equal(await p.evaluate(() => !!document.querySelector('#mn-home')), false), await tap('#mn-title');
assert.equal((await now()).view, 'deck', 'left without asking twice');
await tap('#mn-title');
s = await now();
assert.deepEqual([s.view, s.at, s.facts, s.load], ['title', 7, was.facts, 12]);
// The same mission to its end: the story still doesn't move.
await tap('#t-list'), await tap('[data-m="1"]'), await tap('#next');
await p.evaluate(() => GAME.go(GAME.screens.debrief)), await go(0.2), await tap('#next');
s = await now();
assert.deepEqual([s.view, s.at, s.facts, s.load], ['title', 7, was.facts, 12]);

// The settings, tab by tab.
await tap('#t-set');
for (const t of ['sound', 'picture', 'words', 'controls']) await tap(`[data-set=${t}]`), await shot('set-' + t);
await p.evaluate(() => { const f = document.querySelector('#set-steer'); f.value = 10; f.oninput(); });
assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('cold-launch-settings')).steer), 2);
await tap('#set-flip');
assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('cold-launch-settings')).flip), true);
// The speed test: runs by itself, says how it went, and nothing in it counts as play.
{
  const was = await p.evaluate(() => JSON.stringify(GAME.save)),
    key = name => p.evaluate(name => [...document.querySelectorAll('.set-page button')].find(b => b.textContent.startsWith(name)).click(), name);
  await tap('[data-set=picture]'), await key('Speed report'), await shot('speed'), await key('Speed test');
  await p.waitForTimeout(4000);
  await go(34);
  assert.equal(await p.evaluate(() => document.querySelector('#trial').textContent), 'Drawn once');
  await p.waitForTimeout(2300), await go(0.1); // this part goes by the real clock
  await tap('#stop');
  assert.deepEqual([(await now()).view, await p.evaluate(() => JSON.stringify(GAME.save))], ['title', was]);
  await tap('#t-set');
}
// Your progress as a code: it comes back the same, and something broken or made up changes nothing.
await tap('[data-set=save]'), await shot('set-save');
const coded = await p.evaluate(async () => {
  const code = await import('/src/save-code.js'),
    sorted = v => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort().map(([k, q]) => [k, sorted(q)])) : Array.isArray(v) ? v.map(sorted) : v),
    S = GAME.save,
    all = () => JSON.stringify(sorted([S.story, S.lab, S.load])),
    text = await code.write(),
    mine = all(),
    bad = [];
  S.story = { ...S.story, at: 0, facts: [], log: [] };
  const other = all();
  for (const t of ['', 'hello', text.slice(0, -20), 'COLD1.AAAA']) if (await code.read(t)) bad.push(t);
  code.load(await code.read(text));
  const back = all() === mine;
  code.undo();
  const undone = all() === other;
  code.load(await code.read(text));
  // the other side's story waits inside it, with the routes you drew
  const { play } = await import('/src/game.js'),
    was = S.story.side;
  play(was === 'red' ? 'blue' : 'red');
  S.story.log.push({ id: 'w9', grade: 'won', hit: [], routes: [{ way: 'low', points: [{ x: 1, z: 2 }], dest: { x: 3, z: 4 } }] });
  S.story.at = 1;
  // the biggest missile can't carry everything the one before it did, and a hatch that can't fly keeps her in port
  const { loadFor } = await import('/src/game.js'),
    { faults } = await import('/src/data/weapons.js'),
    { grant } = await import('/src/sim/research.js');
  for (const g of ['stage4', 'wire']) grant(S.lab, g);
  S.load = loadFor('thornhaven').map(b => ({ ...b, frame: 'drover', brain: 'pilot', gadget: 'wire' }));
  if (loadFor('thornhaven').some(b => faults(b).length)) bad.push('a hatch that cannot fly');
  play(was);
  const both = await code.read(await code.write());
  if (JSON.stringify(sorted(both?.away)) !== JSON.stringify(sorted(S.away))) bad.push('both sides');
  S.away = {};
  // one with a page's worth of mischief in it
  S.story.facts.push('<img src=x>');
  const nasty = await code.write();
  S.story.facts.pop();
  if (await code.read(nasty)) bad.push('markup');
  return { back, undone, bad, long: text.length };
});
assert.deepEqual([coded.back, coded.undone, coded.bad], [true, true, []], JSON.stringify(coded));
console.log(`a save code is ${coded.long} letters`);
await tap('#set-done');

await tap('#t-list'), await tap('[data-m="3"]'), await tap('#t-turn'), await tap('#t-turn');
s = await now();
assert.deepEqual([s.view, s.h1, s.at], ['port', 'Slow Lift', 3]);
assert(was.facts.startsWith(s.facts), 'turning back changed what happened before');
await p.evaluate(() => GAME.go(GAME.screens.title)), await tap('#t-list');
assert.equal(await p.evaluate(() => document.querySelectorAll('[data-m]').length), 7, 'later missions fell off the list');
await tap('#next'), await tap('#t-new'), await shot('new');
await tap('#t-keep');
s = await now();
assert.deepEqual([s.at, s.facts], [0, '']);

await sailed(5);
await tap('#next'), await tap('#next'), await go(2.5), await shot('years'); // the act's ending, then the years after it
await tap('#next'), await p.waitForTimeout(5000), await go(3), await shot('act');
await tap('#next');
s = await now();
assert.deepEqual([s.view, s.h1], ['port', 'New Paint']);
await p.evaluate(() => GAME.go(GAME.screens.port));
assert.equal((await now()).h1, 'New Paint', 'the years went by twice');

// The other side has its own story, parts and hatches, and leaves this one exactly as it was.
const mine = () => p.evaluate(() => JSON.stringify([GAME.save.story, GAME.save.lab, GAME.save.load])),
  east = await mine();
await p.evaluate(() => GAME.go(GAME.screens.title)), await go(0.5);
await tap('[data-side="blue"]'), await shot('west-ask');
await tap('#t-stay');
assert.equal(await mine(), east, 'looking west changed the East');
await tap('[data-side="blue"]'), await tap('#next'), await p.waitForTimeout(2500), await go(3), await shot('west');
assert.deepEqual(await p.evaluate(() => [GAME.view, GAME.save.story.side, GAME.save.lab.side, GAME.save.story.at, document.querySelector('#desk').closest('[data-side]')?.dataset.side || document.querySelector('[data-side="blue"].on')?.dataset.side]), ['title', 'blue', 'blue', 0, 'blue']);
await tap('#next'), await p.waitForTimeout(1500), await shot('west-port');
assert.deepEqual([(await now()).view, (await now()).h1], ['port', 'Return Call']);
await p.evaluate(() => { GAME.save.story.at = 2; GAME.go(GAME.screens.title); });
const west = await mine();
await tap('[data-side="red"]');
assert.equal(await mine(), east, 'the East came back changed');
await tap('[data-side="blue"]'); // no warning the second time
assert.equal(await mine(), west, 'the West came back changed');
await tap('[data-side="red"]');

// An act's ending waits for you if the game was closed before you saw it, even the last one of all. Then it is over.
for (const n of [10, 14]) {
  await sailed(n);
  assert.match(await p.evaluate(() => document.querySelector('.now').textContent), /The act is over/);
  await tap('#next');
  const end = (await now()).h1;
  await p.evaluate(() => GAME.go(GAME.screens.title));
  await tap('#next');
  assert.equal((await now()).h1, end, 'the ending was lost');
  await tap('#next');
  s = await now();
  assert.notEqual(s.h1, end, 'the ending came twice');
  await p.evaluate(() => GAME.go(GAME.screens.title));
  assert.doesNotMatch(await p.evaluate(() => document.querySelector('.now').textContent), /The act is over/);
}

// With words on screen turned off, a line you can hear is not written out, and one with no recording still is.
await p.keyboard.press('a'); // wakes the sound
const written = (line, words, voices = 1) => p.evaluate(async ([line, words, voices]) => {
  const { change } = await import('/src/settings.js'), radio = await import('/src/radio.js');
  change('words', words), change('voices', voices);
  radio.hush(), radio.queue(line), radio.tick(9);
  await new Promise(r => setTimeout(r, 1200));
  return document.querySelector('#radio').classList.contains('on');
}, [line, words, voices]);
const heard = { who: 'captain', say: 'Slow ahead. Let them think we are fishing.' };
assert.deepEqual(
  [await written(heard, true), await written(heard, false), await written({ ...heard, quiet: true }, false), await written(heard, false, 0)],
  [true, false, true, true],
  'the wrong lines were written out',
);
await tab.close();
assert.equal(tab.errors, 0);
console.log('All good');
