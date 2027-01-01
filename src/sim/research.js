// The research tree: what you know, what it costs to learn more, and what losing a missile teaches you. No drawing here.
// A lab is a small plain object, so it can sit inside the save.
// It holds the missile parts, and what can be fitted to the ship itself (slot 'ship', from data/guns.js).
import { kit, starter } from '../data/weapons.js';
import { FITS } from '../data/guns.js';

// Each side has its own missile parts, and both fit the same things to the ship.
const tree = side => Object.entries({ ...kit(side), ship: FITS }).flatMap(([slot, list]) => list.map(p => ({ ...p, slot })));
export const NODES = tree('red');
const WEST = tree('blue');
// Everything there is to know in this lab. Labs from before there was a second side have no side, and are Eastern.
export const nodesOf = lab => (lab.side === 'blue' ? WEST : NODES);
export const node = id => NODES.find(p => p.id === id) || WEST.find(p => p.id === id);
export const newLab = (side = 'red') => ({ ...(side === 'red' ? {} : { side }), data: 0, own: [...starter(side)], known: [], hints: [] });

// Losing a missile teaches you about what stopped it: the answers to it get a third cheaper.
export const LESSONS = {
  shot: ['decoy', 'hug'],
  guns: ['kick'],
  light: ['heavy', 'deep'],
  jammed: ['link', 'auto'],
  wide: ['burst', 'sharp'],
  fooled: ['match'],
  empty: ['heat'],
};
const LESSONS_WEST = {
  shot: ['noise', 'keeper'],
  guns: ['jink'],
  light: ['hard', 'double'],
  jammed: ['wire', 'ear'],
  wide: ['scatter', 'zoom'],
  fooled: ['scene'],
  empty: ['zoom'],
};
// What to say about each new way a flight can end: [title, what to think about].
export const WHY = {
  wide: ['Landed wide', 'An autopilot is always a little off. Watch it, and nudge the amber cross onto the target.'],
  jammed: ['Lost the link', 'Their jamming cut your picture and your hands. A clean link gets through, and so does a missile with its own eyes.'],
  fooled: ['Hit a decoy', 'It was a fake. Only a picture matcher can always tell.'],
  empty: ['Found nothing there', 'The report was off, or the target had moved. Aim where it will be, and have it start looking earlier.'],
  hurt: ['Hit, but still standing', 'That one takes more than one hit. Send several, or something heavier.'],
};
export function cost(lab, id) {
  const c = node(id).cost;
  return lab.hints.includes(id) ? Math.ceil((c * 2) / 3) : c;
}
// Can you learn this now? If not, why says what is missing. locked means data alone won't do it.
export function canLearn(lab, id) {
  const p = node(id),
    price = cost(lab, id),
    no = (why, more) => ({ ok: false, cost: price, why, ...more });
  if (lab.own.includes(id)) return no('You have this', { own: true });
  if (p.story) return no('Comes later in the story.', { locked: true });
  const lack = (p.needs || []).filter(n => !lab.own.includes(n));
  if (lack.length) return no('First: ' + lack.map(n => node(n).name).join(', '), { locked: true });
  return lab.data < price ? no(`Needs ${price} data`) : { ok: true, cost: price, why: '' };
}
export function learn(lab, id) {
  const c = canLearn(lab, id);
  if (!c.ok) return false;
  lab.data -= c.cost;
  lab.own.push(id);
  return true;
}
// Pay out one finished flight. The first hit on each target pays most. Failing in a way you have never seen pays nearly as
// well, seeing it at a new target pays a little, and the same thing again always pays 1, so nobody comes home with nothing.
export function award(lab, targetId, end) {
  const hit = end === 'hit' || end === 'hurt',
    k = targetId + (hit ? 'hit' : end),
    first = !lab.known.includes(k),
    got = !first ? 1 : hit ? 4 : lab.known.includes(end) ? 2 : 3,
    hints = hit ? [] : ((lab.side === 'blue' ? LESSONS_WEST : LESSONS)[end] || []).filter(i => !lab.own.includes(i) && !lab.hints.includes(i));
  if (first) lab.known.push(k);
  if (!hit && !lab.known.includes(end)) lab.known.push(end);
  lab.data += got;
  lab.hints.push(...hints);
  return { got, first, hints };
}
// The story hands something over: a part id, or 'stage2' to 'stage4' for a guidance stage and everything it needs.
// If you had already built that part, you get its data back, once, so buying early is never a waste. Returns that data.
export function grant(lab, what) {
  const id = node(what) ? what : kit(lab.side).brain.find(p => 'stage' + p.stage === what)?.id,
    given = (lab.given ||= []);
  if (!id || given.includes(id)) return 0;
  given.push(id);
  const back = lab.own.includes(id) ? node(id).cost : 0;
  lab.data += back;
  give(lab, id);
  return back;
}
function give(lab, id) {
  for (const n of node(id).needs || []) give(lab, n);
  if (!lab.own.includes(id)) lab.own.push(id);
}
