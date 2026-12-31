// Small helpers for the cards, buttons and the bar along the top.
import * as A from './audio.js';
import { save, onScreen } from './game.js';
import { makeFrame } from './ui/frame.js';
export const $ = q => document.querySelector(q);
export const km = d => (d / 1000).toFixed(1) + ' km';
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
// The window and the desk. Ashore there is no desk, and the picture fills the screen.
export const frame = makeFrame();
onScreen(s => frame.bare(!s.desk));
// Fill the card at the bottom. An empty one disappears.
export function sheet(html) {
  $('#sheet').innerHTML = html;
  $('#sheet').scrollTop = 0;
}
// Every button that matches gets the same tap, and the click sound. fn gets the button's data-* values.
export const on = (q, fn) =>
  document.querySelectorAll(q).forEach(
    e =>
      (e.onclick = () => {
        A.wake();
        A.tick();
        fn(e.dataset);
      }),
  );
// The bar along the top when there is no desk: your data, then any buttons [id, label, action], then sound.
export function topBar(buttons = [], pills = true) {
  $('#top').innerHTML =
    (pills ? `<div class="pill">Data ${save.lab.data}</div>` : '') +
    `<div class="right">${buttons.map(([id, label]) => `<button id="${id}">${label}</button>`).join('')}` +
    `<button id="snd">${A.on ? 'Sound on' : 'Sound off'}</button></div>`;
  for (const [id, , act] of buttons) on('#' + id, act);
  sound('#snd');
}
function sound(q) {
  const b = $(q);
  b.onclick = () => {
    A.wake();
    A.setOn(!A.on);
    (b.querySelector('span') || b).textContent = A.on ? 'Sound on' : 'Sound off';
  };
}
// The same bar at sea: plates over the window.
export function onStage(plates, buttons) {
  frame.status.innerHTML = `${plates}<i class="gap"></i>${[
    ...buttons,
    ['sound', A.on ? 'Sound on' : 'Sound off'],
  ]
    .map(([id, label]) => `<button class="con-plate" id="${id}"><span>${label}</span></button>`)
    .join('')}`;
  for (const [id, , act] of buttons) on('#' + id, act);
  sound('#sound');
}
export const talk = (lines, people) =>
  `<div class="talk">${lines.map(l => `<p><b>${people[l.who]?.name || l.who}</b>${l.say}</p>`).join('')}</div>`;
