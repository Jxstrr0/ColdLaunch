// The bridge: one fixed screen with a window on the live 3D world and a desk below it. Each job on the desk is a "station".
//
//   const frame = makeFrame();
//   frame.add('missiles', 'Missiles', { desk: 350, open(el), close(), alert: () => false });
//   frame.show('missiles');
//   const { w, h } = frame.size();     the window in pixels. Use this for the camera and for anything drawn over the picture.
//
// desk is how many pixels of a phone's height the controls need. The window gets the rest.
//
// Three things take turns in the space beside the window, so nothing ever covers the view: the desk, a card (the briefing,
// the workshop, the debrief), and paper laid over either (the route chart, research).
import { useInk } from './ink.js';

export function makeFrame(host = document.body) {
  const el = document.createElement('div');
  el.id = 'frame';
  el.innerHTML = `
    <div id="window"><div id="over"></div><div id="status"></div><p id="radio" aria-live="polite"></p><div id="looks" role="group" aria-label="View"></div></div>
    <div id="desk" class="con-panel"><div id="tabs" role="group" aria-label="Stations"></div><div id="tell" aria-hidden="true"></div><div id="ask"></div><div id="station"></div><div id="spill" aria-hidden="true"><i hidden></i><i hidden></i><i hidden></i></div></div><div id="plan"></div><div id="menu" class="con-panel"></div>`;
  host.prepend(el);
  const card = document.getElementById('sheet') || document.createElement('main');
  card.id = 'sheet';
  el.insertBefore(card, el.querySelector('#plan'));
  const at = id => el.querySelector('#' + id),
    win = at('window'),
    canvas = document.getElementById('c') || document.createElement('canvas');
  canvas.id = 'c';
  win.prepend(canvas);
  const stations = new Map(),
    told = [];
  let now = null,
    size = { w: 1, h: 1 },
    seen = '';
  function measure() {
    const w = win.clientWidth,
      h = win.clientHeight;
    if (!w || !h || (w === size.w && h === size.h)) return;
    size = { w, h };
    for (const fn of told) fn(size);
  }
  new ResizeObserver(measure).observe(win);
  measure();

  return {
    el,
    canvas,
    over: at('over'), // draw markers and sights in here
    status: at('status'), // small plates along the top
    size: () => size,
    onsize: fn => (told.push(fn), fn(size)),
    get now() {
      return now?.id;
    },
    add(id, label, s) {
      const room = document.createElement('div'),
        tab = document.createElement('button');
      room.hidden = true;
      tab.textContent = label;
      tab.dataset.tab = id;
      tab.onclick = () => this.show(id);
      at('station').append(room);
      at('tabs').append(tab);
      stations.set(id, { desk: 350, ...s, id, room, tab });
      return room;
    },
    // gone: not on this ship. off: nothing to do there just now.
    tab(id, { gone = false, off = false }) {
      const { tab } = stations.get(id);
      tab.hidden = gone;
      tab.disabled = off;
    },
    // Go to a station, or to none.
    show(id) {
      const s = stations.get(id) || null,
        was = now;
      if (s === now) return;
      now = s;
      was?.close?.();
      if (now !== s) return; // closing it led somewhere else
      for (const q of stations.values()) {
        q.room.hidden = q !== s;
        q.tab.classList.toggle('on', q === s);
        q.tab.setAttribute('aria-pressed', q === s);
      }
      if (!s) return;
      this.room(s.desk);
      s.open?.(s.room);
    },
    // Give the desk more or less of a phone's height.
    room(px) {
      el.style.setProperty('--desk', px + 'px');
      measure();
    },
    // The card, in the desk's place. With nothing on it, the desk comes back.
    card(html) {
      card.innerHTML = html;
      el.classList.toggle('carded', !!html);
      measure();
    },
    // Paper laid over the desk or the card. It takes more of a phone's height, and hands back a place to draw.
    plan(on = true) {
      el.classList.toggle('planning', on);
      measure();
      return at('plan');
    },
    // The menu, over all of those. They keep what is on them until it is gone.
    menu(html) {
      at('menu').innerHTML = html;
      el.classList.toggle('stopped', !!html);
      measure();
      return at('menu');
    },
    // The view keys: [['outside', 'Outside'], ...], which one is lit, and what to do when one is pressed.
    looks(list, lit, pick) {
      const box = at('looks'),
        key = JSON.stringify([list, lit]);
      if (key === seen) return;
      seen = key;
      box.innerHTML = list
        .map(
          ([id, label]) =>
            `<button data-look="${id}" class="${id === lit ? 'on' : ''}" aria-pressed="${id === lit}">${label}</button>`,
        )
        .join('');
      for (const b of box.children) b.onclick = () => pick(b.dataset.look);
    },
    // How modern the desk is: 1, 2 or 3, one for each act. The colours and shapes are in css/era.css.
    get era() {
      return +el.dataset.era || 1;
    },
    set era(n) {
      if (+el.dataset.era === n) return;
      el.dataset.era = n;
    },
    // Whose desk it is: 'red' or 'blue'. The Western colours are in css/west.css.
    get side() {
      return el.dataset.side || 'red';
    },
    set side(s) {
      if (this.side === s) return;
      el.dataset.side = s;
      useInk(s);
    },
    // Somebody talks. With no line, they are done.
    say(who, line) {
      const p = at('radio');
      if (!line) return p.classList.remove('on');
      p.innerHTML = '<b></b><span></span>';
      p.firstChild.textContent = who;
      p.lastChild.textContent = line;
      p.classList.add('on');
    },
    get talking() {
      return at('radio').classList.contains('on');
    },
    // Once a frame: light the tab of any station that needs you.
    tick() {
      for (const s of stations.values()) s.tab.classList.toggle('alert', s !== now && !!s.alert?.());
    },
  };
}
