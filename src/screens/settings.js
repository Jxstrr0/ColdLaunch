// The settings: five tabs of faders, switches and choices. The title screen shows them on its card, and the menu at sea over the
// desk. What each one does is in src/settings.js.
//
//   settings(box, done)   fills box and calls done() when you are finished. At sea there is no Save tab.
import { set, change, reset } from '../settings.js';
import { counter } from '../ui/console.js';
import { makeGauges } from '../ui/gauges.js';
import { save, keep } from '../game.js';
import { acts } from '../story.js';
import { grand } from '../quality.js';
import { canFill, filled, fill, onFill, addable } from '../app.js';
import * as code from '../save-code.js';
import * as A from '../audio.js';
import { reportPage } from './trial.js';

// A fader: its setting, its name, and how a number from 0 to 10 becomes the setting. 5 is as it was made, 10 is twice that.
const tenth = [n => n / 10, v => v * 10],
  twice = [n => 2 ** (n / 5 - 1), v => (Math.log2(v) + 1) * 5];
const fader = (key, label, [to, from] = tenth) => ({ key, label, to, from });
// A switch: what it says when it is on, and when it is off.
const flick = (key, label, on, off) => ({ key, label, on, off });
const TABS = {
  sound: ['Sound', [fader('all', 'Everything'), fader('voices', 'Voices'), fader('sound', 'Weapons'), fader('music', 'Music'), fader('sea', 'Sea and ship')]],
  controls: [
    'Controls',
    [
      fader('steer', 'Steering', twice),
      fader('aim', 'Gun', twice),
      flick('flip', 'Pull back to climb', 'Drag down and the missile goes up', 'Drag up and the missile goes up'),
      flick('awake', 'Keep the screen on', 'While you are at sea', 'The screen can go to sleep at sea'),
    ],
  ],
  picture: [
    'Picture',
    [
      { key: 'look', pick: [['auto', 'Auto'], ['save', 'Save battery'], ['full', 'Full'], ...(grand ? [['grand', 'Finest']] : [])] },
      fader('bright', 'Brightness', [n => 1.67 ** (n / 5 - 1), v => (Math.log(v) / Math.log(1.67) + 1) * 5]),
      fader('shake', 'Shaking'),
      flick('tilt', 'Lean into turns', 'The picture tips with the missile', 'The picture stays level'),
      flick('lens', 'Water on the lens', 'Rain and spray run down the picture', 'The picture stays dry'),
      flick('fps', 'Show the frame rate', 'At the bottom of the picture', 'How smoothly it is running'),
    ],
  ],
  words: [
    'Words',
    [
      flick('words', 'Words on screen', 'What the crew says is written out', 'Voices only'),
      flick('big', 'Bigger words', 'On every card and over the radio', 'The usual size'),
    ],
  ],
  save: ['Save', []],
};
const LOOKS = {
  auto: 'As fine as it can be without slowing down.',
  save: 'A softer picture, 30 times a second. Easy on the battery.',
  full: 'Always sharp, even if it slows down.',
  grand: 'With glow and soft shadows. Needs a strong computer.',
};
let tab = 'sound'; // the one you were last at
const gauges = makeGauges();

export function settings(box, done, ashore = false) {
  if (tab === 'save' && !ashore) tab = 'sound';
  box.innerHTML = `<div class="body"><h1 class="con-plate">Settings</h1>
      <div class="set-tabs" role="tablist">${Object.entries(TABS)
        .filter(([id]) => ashore || id !== 'save')
        .map(([id, [name]]) => `<button class="con-key" role="tab" data-set="${id}">${name}</button>`)
        .join('')}</div>
      <div class="set-page" role="tabpanel"></div></div>
    <div class="keys"><button class="con-key red" id="set-done">Done</button></div>`;
  box.querySelector('.body').after(gauges);
  const page = box.querySelector('.set-page'),
    tabs = box.querySelectorAll('[data-set]');
  const show = id => {
    tab = id;
    for (const b of tabs) b.classList.toggle('on', b.dataset.set === id), b.setAttribute('aria-selected', b.dataset.set === id);
    page.innerHTML = '';
    id === 'save' ? savePage(page) : controls(page, TABS[id][1]);
    if (id === 'picture') pictureMore(page, ashore, () => show('picture'));
    if (id === 'words') wordsMore(page);
  };
  for (const b of tabs) b.onclick = () => show(b.dataset.set);
  box.querySelector('#set-done').onclick = done;
  show(tab);
}

function controls(page, list) {
  const rack = document.createElement('div');
  rack.className = 'faders';
  for (const c of list) {
    if (c.to) rack.append(...slide(c));
    else if (c.pick) page.append(...choice(c));
    else {
      if (rack.childElementCount && !rack.isConnected) page.append(rack);
      page.append(toggle(c));
    }
  }
  if (rack.childElementCount && !rack.isConnected) page.append(rack);
}
function slide({ key, label, to, from }) {
  const name = Object.assign(document.createElement('label'), { textContent: label, htmlFor: 'set-' + key }),
    f = Object.assign(document.createElement('input'), { type: 'range', className: 'con-fader', id: 'set-' + key, min: 0, max: 10, step: 1 }),
    count = document.createElement('span'),
    wheels = counter(count, 2),
    draw = () => (f.style.setProperty('--at', f.value / 10), wheels(+f.value));
  f.value = Math.round(from(set[key]));
  draw();
  f.oninput = () => {
    A.wake();
    change(key, to(+f.value));
    draw();
    A.tick();
  };
  return [name, f, count];
}
// state: what it is now, and act: what pressing it does, when it isn't one of the settings.
function toggle({ key, label, on, off, state = () => set[key], act = () => change(key, !set[key]) }) {
  const b = document.createElement('button');
  b.className = 'con-key set-switch';
  b.id = 'set-' + key;
  b.innerHTML = `<i class="con-bat"></i><b>${label}</b><small></small>`;
  b.draw = () => {
    b.firstChild.classList.toggle('up', state());
    b.lastChild.textContent = state() ? on : off;
    b.setAttribute('aria-pressed', state());
  };
  b.onclick = () => (act(), b.draw());
  b.draw();
  return b;
}
function choice({ key, pick }) {
  const row = document.createElement('div'),
    note = document.createElement('p');
  row.className = 'set-pick';
  note.className = 'con-screen set-note';
  row.innerHTML = pick.map(([v, name]) => `<button class="con-key" data-v="${v}">${name}</button>`).join('');
  const draw = () => {
    for (const b of row.children) b.classList.toggle('on', b.dataset.v === set[key]), b.setAttribute('aria-pressed', b.dataset.v === set[key]);
    note.textContent = LOOKS[set[key]] || LOOKS.auto;
  };
  for (const b of row.children) b.onclick = () => (change(key, b.dataset.v), draw());
  draw();
  return [row, note];
}
const key = (label, small, act) => {
  const b = Object.assign(document.createElement('button'), { className: 'con-key', innerHTML: `${label}<small>${small}</small>` });
  b.onclick = () => act(b);
  return b;
};
const row = (...keys) => {
  const r = document.createElement('div');
  r.className = 'row';
  r.append(...keys);
  return r;
};
let redraw = null;
onFill(() => redraw?.isConnected && redraw.draw());
function pictureMore(page, ashore, back) {
  page.append(row(key('Speed report', 'How smoothly it runs here', () => reportPage(page, ashore, back))));
  if (canFill) page.append((redraw = toggle({ key: 'fill', label: 'Full screen', on: 'Escape brings the window back', off: 'In a window', state: filled, act: fill })));
}
function wordsMore(page) {
  page.append(
    row(
      key('Explain it all again', save.told.length ? 'The crew’s first tips' : 'Nothing explained yet', b => {
        save.told = [];
        keep();
        b.lastChild.textContent = 'They will';
      }),
      key('Settings as they came', 'All but your story', b => {
        reset();
        b.lastChild.textContent = 'Done';
        for (const s of page.querySelectorAll('.set-switch')) s.draw();
      }),
    ),
  );
}

// ---- Carrying your progress to another phone

const SIDE = { red: 'East', blue: 'West' };
// How far a save has got, in words: "East, 6 of 14. West, 2 of 12."
const far = s => {
  const at = [s.story, ...Object.values(s.away || {}).map(a => a.story)];
  return at.map(t => `${SIDE[t.side]}, ${t.at} of ${acts(t.side).flatMap(a => a.missions).length} sailed`).join('. ') + '.';
};
const el = (tag, cls, html = '') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });
function savePage(page) {
  const was = code.before();
  page.append(
    el('div', 'con-screen', `<p><b>On this device</b></p><p>${far(save)}</p>`),
    el('p', 'slip', `Your story is saved here and nowhere else. To carry on somewhere else, copy the code here and load it there.${addable ? ' <b>On an iPhone</b>, press Share, then Add to Home Screen: the game fills the screen, and its save is kept for good. Copy your code first, because the one on your home screen starts a save of its own.' : ''}`),
    row(
      key('Copy my code', 'To take with you', async b => {
        const text = await code.write();
        try {
          await navigator.clipboard.writeText(text);
          b.lastChild.textContent = 'Copied';
        } catch {
          show(page, text); // not allowed here, so hand it over by hand
        }
      }),
      key('Load a code', 'From another device', () => take(page)),
    ),
  );
  if (was) page.append(row(key('Undo the last load', far(was), b => b.classList.contains('red') ? (code.undo(), again(page)) : sureOf(b))));
}
const sureOf = b => (b.classList.add('red'), (b.lastChild.textContent = 'Press again to go back to this one'));
const again = page => ((page.innerHTML = ''), savePage(page));
const field = text => Object.assign(el('textarea', 'set-code'), { value: text, spellcheck: false, autocapitalize: 'off', autocomplete: 'off', ariaLabel: 'Save code' });
function show(page, text) {
  const box = field(text);
  box.readOnly = true;
  page.replaceChildren(el('p', 'slip', 'Copy all of this.'), box, row(key('Back', 'To your save', () => again(page))));
  box.select();
}
function take(page) {
  const box = field(''),
    note = el('p', 'con-screen', 'Paste the code from your other device.');
  let good = null,
    turn = 0;
  const go = key('Load it', 'In place of this one', () => {
    if (!good) return;
    code.load(good);
    A.good();
    again(page);
  });
  go.disabled = true;
  box.placeholder = 'COLD1.';
  box.oninput = async () => {
    const my = ++turn,
      kept = await code.read(box.value);
    if (my !== turn) return;
    good = kept;
    go.disabled = !good;
    note.innerHTML = good ? `<b>Found:</b> ${far(good)}` : box.value.trim() ? 'That is not a whole code. Copy it again, all of it.' : 'Paste the code from your other device.';
  };
  page.replaceChildren(note, box, row(key('Back', 'Change nothing', () => again(page)), go));
  box.focus();
}
