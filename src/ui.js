// Small helpers for the cards, buttons and the bar along the top.
import * as A from './audio.js';
import { game, save, screen } from './game.js';
export const $ = q => document.querySelector(q);
export const km = d => (d / 1000).toFixed(1) + ' km';
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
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
// The top bar: hull at sea or data on a card, then any buttons [id, label, action], then sound.
export function topBar(buttons = [], pills = true) {
  const run = game.run;
  $('#top').innerHTML =
    (pills
      ? screen.name === 'deck'
        ? `<div class="pill ${run.hull < 3 ? 'bad' : ''}">Hull ${Math.max(0, run.hull)}</div>`
        : `<div class="pill">Data ${save.lab.data}</div>`
      : '') +
    `<div class="right">${buttons.map(([id, label]) => `<button id="${id}">${label}</button>`).join('')}` +
    `<button id="snd">${A.on ? 'Sound on' : 'Sound off'}</button></div>`;
  for (const [id, , act] of buttons) on('#' + id, act);
  $('#snd').onclick = () => {
    A.wake();
    A.setOn(!A.on);
    $('#snd').textContent = A.on ? 'Sound on' : 'Sound off';
  };
}
export const talk = (lines, people) =>
  `<div class="talk">${lines.map(l => `<p><b>${people[l.who]?.name || l.who}</b>${l.say}</p>`).join('')}</div>`;
