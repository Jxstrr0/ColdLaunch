// The moving parts of the consoles: dials, lamps and the fire switch. The look is in css/console.css and desk.css.
import * as A from '../audio.js';
import { calm } from '../settings.js';

// Needles have weight: they swing past, settle, and jump when something hits the ship. main.js turns them all once a frame.
const turning = new Set(),
  left = {}; // where each kind of needle was last, so a dial that is drawn again carries on from there
export function turnNeedles(dt, jolt = 0) {
  for (const turn of turning) turn(Math.min(dt, 0.05), jolt);
}

// A round instrument's case, and the glass that goes over its needle. Both fill a viewBox of 120 by 120.
const art = n => `<image href="${new URL(`../../assets/desk/${n}.webp`, import.meta.url).href}" width="120" height="120"/>`;
export const CASE = art('gauge'),
  GLASS = art('glass');

// A round dial. Give it a place to go and what it measures; it hands back set(value, words).
//   max: full scale. red: where the danger starts (or [from, to]). big: a number every so often. unit: said aloud by screen readers.
export function dial(host, { label, unit = '', max, big = max / 4, red, quick = false }) {
  const at = v => -125 + (Math.max(0, Math.min(max * 1.04, v)) / max) * 250, // degrees, 0 is straight up
    spot = (deg, r) =>
      [60 + Math.sin((deg * Math.PI) / 180) * r, 60 - Math.cos((deg * Math.PI) / 180) * r].map(n =>
        n.toFixed(1),
      ),
    zone = red === undefined ? null : Array.isArray(red) ? red : [red, max];
  let face = '';
  for (let i = 0; i <= max / big + 1e-6; i++) {
    const [x, y] = spot(at(i * big), 33);
    face += `<path d="M${spot(at(i * big), 48)}L${spot(at(i * big), 41)}" stroke-width="2.4"/><text x="${x}" y="${+y + 4}" font-size="13">${+(i * big).toFixed(1)}</text>`;
    if (i < max / big - 1e-6)
      for (let k = 1; k < 5; k++)
        face += `<path d="M${spot(at((i + k / 5) * big), 48)}L${spot(at((i + k / 5) * big), 44.5)}" stroke-width="1"/>`;
  }
  const arc = ([from, to]) =>
    `M${spot(at(from), 50.5)}A50.5 50.5 0 ${at(to) - at(from) > 180 ? 1 : 0} 1 ${spot(at(to), 50.5)}`;
  const STEP = 5, // degrees for each lamp of the lit scale that newer desks have instead of a needle
    lamps = deg => (deg <= -125 ? '' : `M${spot(-125, 45)}A45 45 0 ${deg > 55 ? 1 : 0} 1 ${spot(deg, 45)}`);
  host.innerHTML = `<svg class="con-dial" viewBox="0 0 120 120" role="img">
    ${CASE}
    <g class="lamps" fill="none" stroke-width="7" stroke-dasharray="3 0.927"><path d="${lamps(125)}" stroke="var(--wire)" opacity=".15"/><path class="lit" stroke="var(--wire)"/></g>
    <g class="face" fill="none" stroke="#ebe3cb">${face.replace(/<text/g, '<text fill="#ebe3cb" stroke="none" text-anchor="middle" font-family="Oswald,Arial Narrow,Arial" font-weight="600"')}<path class="zone" d="${zone ? arc(zone) : ''}" stroke="#d8452b" stroke-width="4.5"/></g>
    <g class="what" fill="#ebe3cb" text-anchor="middle" font-family="PT Sans,Arial"><text x="60" y="109" font-size="10.5" font-weight="700">${label}</text></g>
    <text class="read" x="60" y="98" font-size="18" fill="var(--wire)" text-anchor="middle" font-family="Oswald,Arial Narrow,Arial" font-weight="600"></text>
    <g class="needle"><path d="M58.6 72L60 19L62.4 72Z" fill="#000" opacity=".45" transform="translate(1.6 2.2)"/><path d="M57.8 70L59 17L61 17L62.2 70Z" fill="var(--needle)"/><circle cx="60" cy="60" r="7" fill="#2d2c29" stroke="#55534c"/></g>
    ${GLASS}
    <g class="crack" fill="none" stroke="#f4f0e2" stroke-width=".9" opacity=".75"><path d="M84 30L72 36L66 48L48 57L39 73M84 30L90 43L87 59L97 74M84 30L101 38M84 30L74 17M84 30L93 19M72 36L60 33L44 38M87 59L78 68L77 82"/><path d="M84 30L72.6 37L66.8 49" stroke="#000" opacity=".5"/><circle cx="84" cy="30" r="2.2" fill="#f4f0e2"/></g>
    <path class="alarm" d="M${spot(-153, 51)}A51 51 0 1 1 ${spot(153, 51)}" fill="none" stroke="#ff4a2c" stroke-width="5"/></svg>`;
  const svg = host.firstChild,
    needle = svg.querySelector('.needle'),
    read = svg.querySelector('.read');
  const lit = svg.querySelector('.lit'),
    [pull, drag] = quick ? [260, 22] : [70, 6.5];
  let want = -125,
    now = left[label] ?? -128,
    speed = 0,
    drawn = null,
    lamp = null;
  const draw = () => {
    left[label] = now;
    const deg = now.toFixed(1),
      to = Math.round((now + 125) / STEP) * STEP - 125;
    if (deg !== drawn) needle.setAttribute('transform', `rotate(${(drawn = deg)} 60 60)`);
    if (to !== lamp) lit.setAttribute('d', lamps((lamp = Math.min(125, to))));
  };
  const turn = (dt, jolt) => {
    if (!svg.isConnected) return turning.delete(turn);
    if (jolt) speed += (Math.random() - 0.5) * jolt;
    if (Math.abs(want - now) < 0.05 && Math.abs(speed) < 1) return;
    for (let t = dt; t > 0; t -= 1 / 120) {
      speed += ((want - now) * pull - speed * drag) / 120;
      now += speed / 120;
      if (now < -129 || now > 134) ((now = Math.max(-129, Math.min(134, now))), (speed *= -0.3)); // the stops
    }
    draw();
  };
  turning.add(turn);
  draw();
  const set = (v, words = '') => {
    if (read.textContent !== words) {
      read.textContent = words;
      svg.setAttribute('aria-label', `${label}: ${words || v + ' ' + unit}`);
    }
    want = at(v);
    if (calm && now !== want) ((now = want), draw());
  };
  // Move the red part while the dial is in use: set.red(from, to). With nothing, there is none.
  let shown = '';
  set.red = (from, to = max) => {
    const d = from === undefined || from >= max ? '' : arc([from, Math.min(to, max)]);
    if (d !== shown) svg.querySelector('.zone').setAttribute('d', (shown = d));
  };
  // A red ring when this dial is the one to look at, and a crack in its glass once the ship has been knocked about.
  set.hot = on => svg.classList.toggle('hot', !!on);
  set.crack = on => svg.classList.toggle('cracked', !!on);
  return set;
}

// A row of number wheels, like the ones that count miles. Give it how many wheels; it hands back set(number).
export function counter(host, wheels) {
  host.classList.add('con-count');
  host.setAttribute('role', 'img');
  host.innerHTML = '<i><u></u></i>'.repeat(wheels);
  const all = [...host.querySelectorAll('u')];
  return n => {
    host.setAttribute('aria-label', n);
    [...String(n).padStart(wheels, '0')].forEach(
      (d, i) => (all[i].style.transform = `translateY(${-10 * d}%)`),
    );
  };
}

// The guarded fire switch. One press is enough: the guard flies back, then it fires.
export function fireSwitch(button, fire) {
  button.classList.add('con-fire');
  button.innerHTML = `<span>${button.innerHTML}</span>`;
  button.onclick = () => {
    if (button.classList.contains('open')) return;
    button.classList.add('open');
    A.guard();
    setTimeout(() => (A.contact(), fire()), 170);
  };
}
