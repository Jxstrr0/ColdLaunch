// Ship's instruments for the bare steel beside a wide window: how far she is leaning, which way she points, and her
// builder's plate. They are bolted to every card, and show only where there is room (css/console.css).
import { NAMES } from '../../campaign/names.js';

const DEEP = 30, // degrees of lean at the end of the scale
  WIDE = 2.4, // the scale is stretched, so a small roll still shows
  all = new Set();
const rad = d => (d * Math.PI) / 180,
  spot = (deg, r) =>
    `${(60 + Math.sin(rad(deg)) * r).toFixed(1)} ${(60 - Math.cos(rad(deg)) * r).toFixed(1)}`,
  tick = (deg, a, b, w) => `<path d="M${spot(deg, a)}L${spot(deg, b)}" stroke-width="${w}"/>`,
  words = (at, size, text, more = '') =>
    `<text x="${at.split(' ')[0]}" y="${+at.split(' ')[1] + size * 0.36}" font-size="${size}" ${more}>${text}</text>`,
  body =
    inside => `<svg viewBox="0 0 120 120" text-anchor="middle" font-family="Oswald,Arial Narrow,Arial" font-weight="600" fill="#ebe3cb">
    <circle cx="60" cy="60" r="59" fill="#141c1b"/><circle cx="60" cy="60" r="56.5" fill="#8b9691"/><circle cx="60" cy="60" r="54" fill="#151412"/>
    ${inside}<path d="M20 38A46 46 0 0 1 84 18A60 60 0 0 0 20 38Z" fill="#fff" opacity=".09"/></svg>`;

// A weighted pointer hangs straight down while the ship, and the scale on her wall, lean around it.
function lean() {
  let scale = '';
  for (let d = -DEEP; d <= DEEP; d += 5) {
    const at = 180 + d * WIDE;
    scale += tick(at, 48, d % 10 ? 44 : 41, d % 10 ? 1.2 : 2.4);
    if (d % 10 === 0) scale += words(spot(at, 34), 13, Math.abs(d));
  }
  return body(`<g stroke="#ebe3cb">${scale.replace(/<text/g, '<text stroke="none"')}</g>
    <text x="60" y="38" font-size="14">Roll</text>
    <g class="turns"><path d="M58.6 60L61.4 60L61.4 72L60 100L58.6 72Z" fill="var(--needle)"/><circle cx="60" cy="78" r="5.5" fill="var(--needle)"/></g>
    <circle cx="60" cy="60" r="6" fill="#2d2c29" stroke="#55534c"/>`);
}
// The card floats, so north stays north, and the ship's bow is always the mark at the top.
function compass() {
  let card = '';
  for (let d = 0; d < 360; d += 10) {
    card += tick(d, 48, d % 30 ? 44.5 : 41, d % 30 ? 1.2 : 2.4);
    if (d % 30) continue;
    const letter = 'NESW'[d / 90];
    card += words(
      '60 27',
      letter ? 17 : 11,
      letter || d / 10,
      `transform="rotate(${d} 60 60)"${d ? '' : ' fill="var(--wire)"'}`,
    );
  }
  return body(`<g class="turns" stroke="#ebe3cb">${card.replace(/<text/g, '<text stroke="none"')}
      <path d="M60 38L66 60L60 82L54 60Z" fill="none" stroke-width="1.5"/><path d="M60 38L66 60L54 60Z" fill="#d8452b" stroke="none"/></g>
    <path d="M60 14L55 3L65 3Z" fill="var(--wire)"/>`);
}

export function makeGauges() {
  const el = document.createElement('div');
  el.className = 'gauges';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<div>${lean()}</div><div>${compass()}</div><p></p>`;
  const [roll, card] = el.querySelectorAll('.turns');
  all.add({ el, roll, card, plate: el.lastChild });
  return el;
}
// Once a frame. roll (to starboard) and heading are the ship's, in radians. The enemy coast lies to the east.
export function turnGauges(roll, heading, ship) {
  const lean = Math.max(-DEEP, Math.min(DEEP, (roll * 180) / Math.PI)) * WIDE,
    points = 90 + (heading * 180) / Math.PI;
  for (const g of all) {
    if (!g.el.isConnected) continue;
    g.roll.setAttribute('transform', `rotate(${(-lean).toFixed(1)} 60 60)`);
    g.card.setAttribute('transform', `rotate(${(-points).toFixed(1)} 60 60)`);
    if (g.ship !== ship) g.plate.textContent = NAMES[(g.ship = ship)] || '';
  }
}
