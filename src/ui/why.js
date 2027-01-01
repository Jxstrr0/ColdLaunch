// The slip that says why a missile ended as it did, what to do next time, and which part would help.
import { answer, answerSay, ours } from '../sim/why.js';
import { save } from '../game.js';
// The last missile out of a hatch, if it failed and you have not looked at why. Nothing once the hatch has another one in it.
export const puzzle = (run, h) => {
  const f = h.state === 'empty' && run.shots.findLast(f => f.hatch === h.i);
  return f && f.why && f.end !== 'hit' && !f.read ? f : null;
};
export const whySlip = (f, named) => {
  const { title, why, next } = f.why,
    part = f.end === 'hit' ? '' : answerSay(answer(f, save.lab), save.lab);
  return `<div class="slip why"><p>${named ? `<b>${title}.</b> ` : ''}${why}</p>${next ? `<p><b>Next time</b>${next} ${part}</p>` : ''}</div>`;
};
// The part to go straight to when refitting, if it is aboard or can be paid for now. ship: the hatches, to find one it fits.
export function remedy(f, hatches) {
  const q = answer(f, save.lab);
  if (!q?.ok || f.end === 'hit') return null;
  const h = hatches.find(h => h.state === 'ready' && h.b.frame === f.b.frame && h.b[q.slot] !== q.p.id && (q.slot !== 'motor' || h.long));
  return h ? { slot: q.slot, part: q.p.id, name: ours(q.slot, q.p), hatch: h.i } : null;
}
