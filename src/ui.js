// Small helpers for the cards, buttons and the bar along the top.
import * as A from './audio.js';
import { save, onScreen } from './game.js';
import { makeFrame } from './ui/frame.js';
export const $ = q => document.querySelector(q);
export const km = d => (d / 1000).toFixed(1) + ' km';
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const frame = makeFrame();
frame.era = 1;
// Voices and view keys belong to the bridge.
onScreen(s => frame.el.classList.toggle('ashore', !s.desk));
// Fill the card: what it says, and the keys along its bottom edge. An empty one gives the desk back.
export const sheet = (html, keys = '') =>
  frame.card(html && `<div class="body">${html}</div><div class="keys">${keys}</div>`);
// Every button on the card that matches gets the same tap. fn gets the button's data-* values. audio.js adds the click.
// Buttons anywhere else need their own root: the desk keeps its keys while a card is up, and some have the same names.
export const on = (q, fn, root = $('#sheet')) =>
  root.querySelectorAll(q).forEach(
    e =>
      (e.onclick = () => {
        A.wake();
        fn(e.dataset);
      }),
  );
// The plates along the top of the picture, then any keys [id, label, action], then sound.
export function plates(html, keys = []) {
  frame.status.innerHTML = `${html}<i class="gap"></i>${[...keys, ['sound', A.on ? 'Sound on' : 'Sound off']]
    .map(([id, label]) => `<button class="con-plate" id="${id}"><span>${label}</span></button>`)
    .join('')}`;
  for (const [id, , act] of keys) on('#' + id, act, frame.status);
  $('#sound').onclick = () => {
    A.wake();
    A.setOn(!A.on);
    $('#sound span').textContent = A.on ? 'Sound on' : 'Sound off';
  };
}
// The same with your data on it, for everything ashore.
export const ashore = () => plates(`<span class="con-plate">Data ${save.lab.data}</span>`);
export const talk = (lines, people) =>
  `<div class="con-screen talk">${lines.map(l => `<p><b>${people[l.who]?.name || l.who}</b>${l.say}</p>`).join('')}</div>`;
