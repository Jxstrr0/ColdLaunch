// What you see and press while stage 2 to 4 missiles are in the air: one chip per missile, the marker you nudge, taking over,
// and answering a pack that asks which contact to go for.
//   const guide = makeGuide(el, { run, watch, screen })
//     watch(f)          called when you tap a missile
//     screen(x, y, z)   world point to screen: { x, y, front }
//   guide.tick(f)       once a frame, with the missile you are watching
//   guide.hear(e)       for every event in run.ev
import { tell, take } from '../sim/guidance.js';
import { spot } from '../sim/land.js';
import { called } from '../ui/ink.js';

// One or two words on what a missile is doing.
export function doing(f) {
  if (f.end) return f.end === 'hit' ? 'Hit' : 'Gone';
  if (f.inc.some(i => !i.fooled)) return 'Chased';
  if (f.guns) return 'Under fire';
  if (f.dive) return 'Going in';
  if (f.taken || f.stage === 1) return 'Your hands';
  if (f.cut && f.stage < 3) return 'No link';
  if (f.pack?.look === f && !f.pack.known) return 'Looking';
  if (f.mark) return 'Locked on';
  if (f.stage === 2) return Math.hypot(...f.off) > 30 ? 'Drifting' : 'On line';
  return f.awake ? 'Searching' : 'On route';
}
const warn = /Chased|Under fire|No link|Drifting/;

export function makeGuide(el, { run, watch, screen }) {
  el.innerHTML = '<div class="gd-chips" role="group" aria-label="Missiles in the air"></div><div class="gd-aim" hidden><i></i></div><div class="con-panel gd-ask" hidden></div><button class="con-key gd-take" hidden></button>';
  const [chips, aim, ask, hands] = el.children;
  let pack = null,
    was = '',
    asked = '';
  hands.onclick = () => now && take(now, !now.taken);
  let now = null;
  function drawAsk() {
    const open = pack && !pack.known && pack.all.some(f => !f.end);
    ask.hidden = !open;
    if (!open) return (pack = null);
    const seen = [...pack.seen].filter(([m]) => !m.dead),
      html = `<b>They see ${seen.length === 1 ? 'one contact' : seen.length + ' contacts'}</b><small>Pick one, or let them decide.</small>${seen.map(([m], i) => `<button class="con-key" data-i="${i}">${m.name || 'Contact ' + (i + 1)}${called(m) && `<i class="net" data-says="${called(m)}">${called(m)}</i>`}<span><i></i></span></button>`).join('')}`;
    if (html !== asked) {
      ask.innerHTML = asked = html;
      for (const b of ask.querySelectorAll('button')) b.onclick = () => pack && tell(pack, seen[b.dataset.i][0]);
    }
    ask.querySelectorAll('span i').forEach((b, i) => (b.style.width = seen[i][1] * 100 + '%')); // how sure they are of it
  }
  return {
    hear(e) {
      if (e.on === 'ask') (pack = e.pack), (asked = '');
    },
    tick(f) {
      now = f;
      const up = run.flights,
        key = up.map(q => q.n + doing(q) + (q === f)).join();
      if (key !== was) {
        was = key;
        chips.hidden = up.length < 2 && !(up[0]?.stage > 1);
        chips.innerHTML = up.map((q, i) => `<button data-i="${i}" class="con-key ${q === f ? 'on' : ''}${warn.test(doing(q)) ? ' warn' : ''}"><b>${q.n}</b>${doing(q)}</button>`).join('');
        chips.querySelectorAll('button').forEach((b, i) => (b.onclick = () => watch(up[i])));
      }
      // The marker: where an autopilot is really heading. Drag it onto the target.
      const loose = f && !f.end && f.stage === 2 && !f.taken && !f.mark;
      let p = null;
      if (loose) {
        const [x, y, z] = spot(f.m);
        p = screen(x + f.off[0], y, z + f.off[1]);
      }
      aim.hidden = !p?.front;
      if (p?.front) (aim.style.transform = `translate(${p.x}px,${p.y}px)`), aim.classList.toggle('good', Math.hypot(...f.off) < 14), aim.classList.toggle('cut', f.cut);
      hands.hidden = !(f && f.stage === 2 && !f.end);
      if (!hands.hidden) hands.textContent = f.taken ? 'Give it back' : 'Take over';
      drawAsk();
    },
    close() {
      el.innerHTML = '';
    },
  };
}
