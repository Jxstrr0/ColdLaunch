// The research tree: what you know, what it costs to learn more, and what losing a missile teaches you. No drawing here.
// A lab is a small plain object, so it can sit inside the save.
// It holds the missile parts, and what can be fitted to the ship itself (slot 'ship', from data/guns.js).
import { PARTS, STARTER, part } from '../data/weapons.js';
import { FITS } from '../data/guns.js';

export const NODES = Object.entries({ ...PARTS, ship: FITS }).flatMap(([slot, list]) => list.map(p => ({ ...p, slot })));
export const node = id => NODES.find(p => p.id === id);
export const newLab = () => ({ data: 0, own: [...STARTER], hits: {}, known: [], hints: [] });

// Losing a missile teaches you about what stopped it: the answers to it get one data cheaper.
export const LESSONS = {
  shot: ['decoy', 'hug'],
  guns: ['kick'],
  light: ['heavy', 'deep'],
  jammed: ['link', 'auto'],
  wide: ['burst', 'sharp'],
  fooled: ['match'],
  empty: ['heat'],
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
  return c && lab.hints.includes(id) ? Math.max(1, c - 1) : c;
}
// Can you learn this now? If not, why says what is missing. locked means data alone won't do it.
export function canLearn(lab, id) {
  const p = node(id),
    price = cost(lab, id),
    no = (why, more) => ({ ok: false, cost: price, why, ...more });
  if (lab.own.includes(id)) return no('You have this', { own: true });
  const lack = (p.needs || []).filter(n => !lab.own.includes(n));
  if (lack.length) return no('First: ' + lack.map(n => node(n).name).join(', '), { locked: true });
  if (p.slot === 'ship' && !p.cost) return no('Comes with a later ship.', { locked: true }); // only the story hands these over
  const left = p.proof ? p.proof.hits - (lab.hits[p.proof.brain] || 0) : 0;
  if (left > 0) return no(`${left} more ${left > 1 ? 'hits' : 'hit'}: ${part('brain', p.proof.brain).name.toLowerCase()}`, { locked: true });
  return lab.data < price ? no(`Needs ${price} data`) : { ok: true, cost: price, why: '' };
}
export function learn(lab, id) {
  const c = canLearn(lab, id);
  if (!c.ok) return false;
  lab.data -= c.cost;
  lab.own.push(id);
  return true;
}
// Pay out one finished flight. Failing in a new way pays more than failing the same way twice.
export function award(lab, targetId, end, build) {
  const hit = end === 'hit' || end === 'hurt',
    k = targetId + end,
    first = !lab.known.includes(k),
    got = first ? (hit ? 4 : 3) : 1,
    hints = hit ? [] : (LESSONS[end] || []).filter(i => !lab.own.includes(i) && !lab.hints.includes(i)),
    brain = part('brain', build.brain).id;
  if (first) lab.known.push(k);
  lab.data += got;
  lab.hints.push(...hints);
  if (hit) lab.hits[brain] = (lab.hits[brain] || 0) + 1;
  return { got, first, hints };
}
// The story hands something over: a part id, or 'stage2' to 'stage4' for a guidance stage and everything it needs.
export function grant(lab, what) {
  const id = node(what) ? what : PARTS.brain.find(p => 'stage' + p.stage === what)?.id;
  if (!id) return false;
  for (const n of node(id).needs || []) grant(lab, n);
  if (!lab.own.includes(id)) lab.own.push(id);
  return true;
}
