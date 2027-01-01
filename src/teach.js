// Teaching: the crew explains each thing once, the first time it matters, and the key they mean glows while they talk.
// The words are the campaign's (lessons.js, one for each side). On the bridge they come over the radio. A card asks for its line
// with lesson() and shows it itself.
import { lessons } from './story.js';
import { game, save, keep } from './game.js';
import { queue } from './radio.js';
import { covers } from './sim/cover.js';
import { reach, lineTo } from './sim/flight.js';
import { range } from './sim/mission.js';
import { stageOf } from './data/weapons.js';
import { puzzle } from './ui/why.js';

// The key each one is about.
const KEY = {
  fire: '#fire',
  dive: '#dive',
  gun: '[data-tab=gun]',
  crew: '[data-tab=gun]',
  cover: '[data-tab=gun]',
  home: '#home',
  way: '#way',
  wait: '#fast',
  pack: '#ch-n',
  why: '.ms-hatches .why',
};
// Never played before: the first mission goes straight to sea.
export const newcomer = () => !save.flown && !save.story.at;
// The line, if it has not been said yet. Asking for it counts as saying it.
export function lesson(id) {
  if (save.told.includes(id)) return null;
  save.told.push(id);
  keep();
  const l = lessons()[id];
  return { ...l, who: game.run?.mission.stand?.[l.who] || l.who, key: KEY[id] || null };
}
export function teach(id) {
  const l = lesson(id);
  if (l) queue(l);
}
// Something happened.
export function hear(e, run) {
  if (e.on === 'drone') teach('gun');
  if (e.on === 'incoming') teach(covers(run) ? 'cover' : 'crew');
  if (e.on === 'flying' && e.f.stage > 2) teach('wait');
  if (e.on === 'target-hit' && run.home === null && run.sites.every(m => m.dead || !m.must)) teach('home');
}
// Looked at a few times a second on the bridge. f: the missile in your hands. station: which one is open.
export function look(run, f, station) {
  if (f && !f.end && f.stage === 1 && !f.dive && lineTo(f).flat < 420) teach('dive');
  if (station !== 'missiles') return;
  if (run.hatches.some(h => puzzle(run, h))) teach('why');
  const h = run.hatches[game.hatch],
    ready = h.state === 'ready' && reach(h.b) > range(run, game.target) + 40,
    { guns, armour, radar, dead } = game.target;
  if (ready && newcomer()) teach('fire');
  // before the first shot at a gun bunker, not after. (With a radar beside the guns, climbing is not the whole answer.)
  if (ready && guns && armour && !radar && !dead && stageOf(h.b) < 3) teach('guns');
  if (h.state === 'ready' && stageOf(h.b) === 2) teach('way');
}
