// Plays the story through every possible set of hits and checks nothing is broken. Run: node tools/campaign.mjs
import * as C from '../campaign/campaign.js'; import { named } from '../campaign/names.js';
import assert from 'node:assert/strict'; import fs from 'node:fs';
const EVENTS = ['start', 'leg', 'inrange', 'launch', 'flying', 'seen', 'sam', 'guns', 'target-hit', 'miss', 'shiphit', 'hull-low', 'ask', 'agreed', 'incoming', 'stopped', 'struck', 'drone', 'drone-down', 'passer', 'passer-down', 'gun-hot', 'gun-empty', 'cover', 'cover-miss', 'cover-out', 'last-missile', 'turn-home', 'crippled', 'hatch-out', 'gun-out', 'radar-out', 'fixed', 'lost', 'end'];
const REAL = /russia|soviet|ukrain|turk|nato|crimea|odes+a|sevastopol|black sea|granit|zircon|kalibr|tomahawk|harpoon|america/i;
// No real names in the rest of the game's words either.
for (const dir of ['src', 'css'])
  for (const f of fs.readdirSync(dir, { recursive: true }).filter(f => /\.(js|css)$/.test(f)))
    assert(!/\b(russian?|soviet|ukrain\w*|turk(ey|ish)|nato|crimea\w*|odes+a|sevastopol|black sea|granit|zircon|kalibr|tomahawk|harpoon|exocet|americ\w*|brit(ain|ish))\b/i.test(fs.readFileSync(`${dir}/${f}`, 'utf8')), 'real name in ' + dir + '/' + f);

for (const side of Object.keys(C.CAMPAIGNS)) tell(side);
function tell(side) {
const { acts, everyday } = named(C.CAMPAIGNS[side]), missions = acts.flatMap(a => a.missions), count = { chars: 0, lines: 0 }, seen = new Set(), used = new Set();
const text = s => { assert(!REAL.test(s), 'real name: ' + s); assert(!/[{}]/.test(s), 'name not filled in: ' + s); };
const line = (l, max) => { count.lines++; count.chars += l.say.length; assert(C.CREWS[side][l.who], 'unknown speaker ' + l.who); assert(l.say.length <= max, `too long (${l.say.length}): ${l.say}`); text(l.say); };
// Every fact named by a `when`, checked against what can have happened by then.
const facts = new Set(), words = o => !o || typeof o !== 'object' ? [] : [...(typeof o.when === 'string' ? o.when.split(' ').map(w => w.replace('!', '')) : []), ...Object.values(o).flatMap(words)];
const known = (o, where) => { for (const w of words(o)) assert(facts.has(w), `${where} asks about "${w}" before it can be known`); };
const after = new Map(); // mission number -> facts anything later asks about
for (const a of acts) {
  for (const m of a.missions) {
    known([m.port, m.supply, m.brief, m.targets, m.radio, m.threats], m.id); // radio lines are picked when the mission opens
    for (const t of m.targets) { assert(!facts.has(t.id), 'target id used twice: ' + t.id); facts.add(t.id); text(t.name); }
    for (const g of ['won', 'part', 'lost', 'big']) facts.add(m.id + '-' + g);
    for (const h of m.threats || []) { assert(EVENTS.includes(h.on)); assert(!h.from || m.targets.some(t => t.id === h.from), 'threat from nowhere: ' + h.from); }
    for (const s of m.sets || []) { known(s, m.id); facts.add(s.fact); }
    known(m.debrief, m.id);
    assert(m.hold || m.targets.some(t => t.must), m.id + ' has nothing to win'); // on a hold, nothing has to go
    [...m.port, ...m.brief.lines, ...Object.values(m.debrief).flat()].forEach(l => line(l, 170));
    for (const l of m.radio) { line(l, 115); assert(EVENTS.includes(l.on), 'unknown event ' + l.on); if (l.target) assert(m.targets.some(t => t.id === l.target)); }
    for (const i of m.brief.intel) { assert(i.sure || i.truth, 'wrong intel needs its truth: ' + i.say); text(i.say); }
  }
  known(a.endings, a.title); a.endings.forEach(e => e.lines.forEach(l => line(l, 170)));
}
for (const [on, ls] of Object.entries(everyday)) { assert(EVENTS.includes(on)); ls.forEach(l => line(l, 60)); }
C.CAMPAIGNS[side].sunk.flat().forEach(l => line(l, 170));
// Losing her is a loss with its own words, whatever was hit on the way.
missions.forEach((m, i) => { if (m.hold) return; const r = C.record({ ...C.fresh(side), at: i }, { hit: [], sunk: true, hull: 0 }); assert(r.grade === 'lost' && r.lines.length && !m.debrief.lost.some(l => r.lines.includes(l) || r.lines.some(x => x.say === l.say))); });
missions.forEach((m, i) => { const act = acts.findIndex(a => a.missions.includes(m)); after.set(i, new Set(words([missions.slice(i), acts.slice(act).map(a => a.endings)]))); });

// Walk every combination of targets hit or missed. Paths that no later line can tell apart are walked once and counted.
let now = new Map([['', { s: C.fresh(side), n: 1n }]]), ways = 1n;
for (let i = 0; i < missions.length; i++) {
  const next = new Map(); ways = 0n;
  for (const { s, n } of now.values()) {
    const m = C.open(s); assert(m.port.length && m.brief.lines.length, m.id + ' opens in silence');
    // From stage 4 on, whether the big missile was fired at all matters too, so it is one more yes or no.
    // On a hold, losing her is the one way to lose, so it is tried too (b = -1).
    for (let b = m.hold ? -1 : 0; b < 2 ** (m.targets.length + (m.stage > 3)); b++) {
      const sunk = b < 0, got = sunk ? [] : m.targets.filter((t, k) => b >> k & 1), id = t => t.id;
      const r = C.record(s, { hit: got.filter(t => !t.dummy).map(id), fooled: got.filter(t => t.dummy).map(id), big: !sunk && !!(b >> m.targets.length), hull: sunk ? 0 : 3, sunk });
      assert(r.lines.length, `${m.id} ${r.grade} has no debrief`); r.lines.forEach(l => used.add(l.say)); ways += n;
      const e = C.ending(r.state); assert.equal(!!e, m.act.last, m.id + ' closing scene'); if (e) { seen.add(e.id); e.lines.forEach(l => used.add(l.say)); }
      const key = r.state.facts.filter(f => after.get(i + 1)?.has(f)).sort().join(), had = next.get(key); if (had) had.n += n; else next.set(key, { s: r.state, n });
    }
  }
  now = next;
}
for (const { s } of now.values()) assert.equal(C.open(s), null);
for (const a of acts) for (const e of a.endings) assert(seen.has(e.id), 'ending can never be reached: ' + e.id);
for (const l of [...missions.flatMap(m => Object.values(m.debrief).flat()), ...acts.flatMap(a => a.endings.flatMap(e => e.lines))]) assert(used.has(l.say), 'never said: ' + l.say);
// The radio says a mission's own lines once, then everyday ones in turn.
{ const m = C.open(C.fresh(side)), h = {}; assert.equal(C.radio(m, 'launch', h).length, 1); assert.notEqual(C.radio(m, 'launch', h)[0], C.radio(m, 'launch', h)[0]); assert.equal(C.radio(m, 'start', h).length, 2); assert.equal(C.radio(m, 'start', h).length, 0); }
console.log(`The ${side} story is sound: ${missions.length} missions, ${ways} ways through, ${seen.size} endings, ${count.lines} lines, ${count.chars} characters.`);
}
