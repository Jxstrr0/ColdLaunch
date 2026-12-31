// Plays the story through every possible set of hits and checks nothing is broken. Run: node tools/campaign.mjs
import * as C from '../campaign/campaign.js'; import { PEOPLE } from '../campaign/red/index.js'; import { named } from '../campaign/names.js';
import assert from 'node:assert/strict';
const { missions, everyday, endings } = named(C.CAMPAIGNS.red), count = { ways: 0, chars: 0, lines: 0 }, seen = new Set(), used = new Set();
const EVENTS = ['start', 'leg', 'inrange', 'launch', 'seen', 'sam', 'guns', 'target-hit', 'miss', 'shiphit', 'hull-low', 'incoming', 'stopped', 'last-missile', 'turn-home', 'end'];
const REAL = /russia|soviet|ukrain|turk|nato|crimea|odes+a|sevastopol|black sea|granit|zircon|kalibr|tomahawk|harpoon|america/i;

// Every fact a `when` can name: target ids, results, and anything set by a mission.
const facts = new Set(missions.flatMap(m => [...m.targets.map(t => t.id), ...['won', 'part', 'lost'].map(g => m.id + '-' + g), ...(m.sets || []).map(s => s.fact)]));
const line = (l, max) => { count.lines++; count.chars += l.say.length; assert(PEOPLE[l.who], 'unknown speaker ' + l.who); assert(l.say.length <= max, `too long (${l.say.length}): ${l.say}`); assert(!REAL.test(l.say), 'real name: ' + l.say); assert(!/[{}]/.test(l.say), 'name not filled in: ' + l.say); };
const whens = o => { if (o && typeof o === 'object') { if (typeof o.when === 'string') for (const w of o.when.split(' ')) assert(facts.has(w.replace('!', '')), 'unknown fact ' + w); Object.values(o).forEach(whens); } };
for (const m of missions) {
  whens(m); assert(m.targets.some(t => t.must), m.id + ' has nothing to win');
  [...m.port, ...m.brief.lines, ...Object.values(m.debrief).flat()].forEach(l => line(l, 170));
  for (const l of m.radio) { line(l, 115); assert(EVENTS.includes(l.on), 'unknown event ' + l.on); if (l.target) assert(m.targets.some(t => t.id === l.target)); }
  for (const i of m.brief.intel) { assert(i.sure || i.truth, 'wrong intel needs its truth: ' + i.say); assert(!REAL.test(i.say)); }
}
whens(endings); endings.forEach(e => e.lines.forEach(l => line(l, 170))); for (const [on, ls] of Object.entries(everyday)) { assert(EVENTS.includes(on)); ls.forEach(l => line(l, 60)); }

// Walk every combination of targets hit or missed, all the way to an ending.
(function walk(s) {
  const m = C.open(s); if (!m) { const e = C.ending(s); assert(e); seen.add(e.id); count.ways++; return; }
  assert(m.port.length && m.brief.lines.length);
  for (let n = 0; n < 2 ** m.targets.length; n++) {
    const r = C.record(s, { hit: m.targets.filter((t, i) => n >> i & 1).map(t => t.id), hull: 3 });
    assert(r.lines.length, `${m.id} ${r.grade} has no debrief`); r.lines.forEach(l => used.add(l.say)); walk(r.state);
  }
})(C.fresh());
assert.equal(seen.size, endings.length, 'an ending can never be reached');
for (const m of missions) for (const l of Object.values(m.debrief).flat()) assert(used.has(l.say), 'never said: ' + l.say);
// The radio says a mission's own lines once, then everyday ones in turn.
{ const m = C.open(C.fresh()), h = {}; assert.equal(C.radio(m, 'launch', h).length, 1); assert.notEqual(C.radio(m, 'launch', h)[0], C.radio(m, 'launch', h)[0]); assert.equal(C.radio(m, 'start', h).length, 2); assert.equal(C.radio(m, 'start', h).length, 0); }
assert.deepEqual(C.open(JSON.parse(JSON.stringify(C.fresh()))).id, 'm1');
console.log(`Story is sound: ${count.ways} ways through, ${seen.size} endings, ${count.lines} lines, ${count.chars} characters.`);
