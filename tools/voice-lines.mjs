// Every line anyone says in the campaign, once each, in the order the story meets them.
// `node tools/voice-lines.mjs` checks that each has a recording in assets/voices, and lists any that are only shown (unless marked `quiet: true`).
// Add `all` to print every line with the name of its recording.
import fs from 'fs';
import * as C from '../campaign/campaign.js';
import { named } from '../campaign/names.js';

export function allLines() {
  const out = new Map();
  for (const [side, pre] of [['red', ''], ['blue', 'w']]) {
    const R = named(C.CAMPAIGNS[side]);
    const add = where => l => {
      const clip = C.clip(l, side);
      if (!out.has(clip)) out.set(clip, { clip, who: l.who, say: l.say, quiet: l.quiet, side, where: pre + where });
    };
    for (const [event, lines] of Object.entries(R.everyday)) lines.forEach(add('everyday ' + event));
    Object.values(C.LESSONS[side]).forEach(add('everyday lesson'));
    R.sunk.flat().forEach(add('everyday sunk'));
    let n = 0;
    for (const a of R.acts) {
      for (const m of a.missions) {
        n++;
        m.port.forEach(add(n + ' port'));
        m.brief.lines.forEach(add(n + ' brief'));
        // with the everyday lines, as said by anyone standing in for the usual crew
        C.onAir({ ...m, side }).forEach(add(n + ' radio'));
        for (const [grade, lines] of Object.entries(m.debrief)) lines.forEach(add(n + ' debrief ' + grade));
      }
      a.endings.forEach(e => e.lines.forEach(add('ending')));
    }
  }
  return [...out.values()];
}

if (process.argv[1]?.endsWith('voice-lines.mjs')) {
  const lines = allLines(),
    files = new Set(Object.values(JSON.parse(fs.readFileSync(new URL('../assets/voices/index.json', import.meta.url)))).flat().map(c => c[0])),
    show = l => console.log(`${l.clip} | ${l.where} | ${l.say}`);
  if (process.argv[2] === 'all') lines.forEach(show);
  // Only the first act of the Western side is recorded so far, so the rest of its lines are only counted.
  const blue = lines.filter(l => l.side === 'blue' && !l.quiet && !files.has(l.clip)),
    silent = lines.filter(l => l.side === 'red' && !l.quiet && !files.has(l.clip)),
    spare = [...files].filter(f => !lines.some(l => l.clip === f));
  if (silent.length) console.log('Shown but not recorded:'), silent.forEach(show);
  if (blue.length) console.log(`Western lines not recorded: ${blue.length}, ${blue.reduce((n, l) => n + l.say.length, 0)} characters`);
  if (spare.length) console.log('Recordings nobody uses any more: ' + spare.join(', '));
  console.log(`${lines.length} lines, ${lines.filter(l => files.has(l.clip)).length} recorded`);
}
