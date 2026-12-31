// Keeps the crew's voices in a few files, one for each mission, so a phone fetches one instead of a hundred.
// To add a recording, save it as assets/voices/<clip name>.mp3 and run `node tools/voice-pack.mjs`. It goes into the
// pack of the mission that says it first, the loose file is deleted, and recordings nobody says any more are dropped.
// `node tools/voice-pack.mjs out <folder>` takes them all out again as separate files.
import fs from 'fs';
import { allLines } from './voice-lines.mjs';

const dir = new URL('../assets/voices/', import.meta.url),
  list = new URL('index.json', dir),
  at = pack => new URL(`pack-${pack}.mp3`, dir);

const have = new Map(); // clip name -> its bytes
if (fs.existsSync(list))
  for (const [pack, clips] of Object.entries(JSON.parse(fs.readFileSync(list)))) {
    const all = fs.readFileSync(at(pack));
    let from = 0;
    for (const [clip, size] of clips) have.set(clip, all.subarray(from, (from += size)));
  }

const [, , out, folder] = process.argv;
if (out === 'out') {
  fs.mkdirSync(folder, { recursive: true });
  for (const [clip, bytes] of have) fs.writeFileSync(`${folder}/${clip}.mp3`, bytes);
  console.log(`${have.size} recordings in ${folder}`);
} else {
  const loose = fs.readdirSync(dir).filter(f => f.endsWith('.mp3') && !f.startsWith('pack-'));
  for (const f of loose) have.set(f.slice(0, -4), fs.readFileSync(new URL(f, dir)));
  const packs = {};
  for (const l of allLines()) if (have.has(l.clip)) (packs[l.where.split(' ')[0]] ??= []).push(l.clip);
  for (const f of fs.readdirSync(dir)) if (f.startsWith('pack-')) fs.unlinkSync(new URL(f, dir));
  for (const [pack, clips] of Object.entries(packs)) {
    fs.writeFileSync(at(pack), Buffer.concat(clips.map(c => have.get(c))));
    packs[pack] = clips.map(c => [c, have.get(c).length]);
  }
  fs.writeFileSync(list, JSON.stringify(packs) + '\n');
  for (const f of loose) fs.unlinkSync(new URL(f, dir));
  console.log(`${Object.values(packs).flat().length} recordings in ${Object.keys(packs).length} packs`);
}
