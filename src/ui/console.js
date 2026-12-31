// The moving parts of the consoles: paint, dials, lamps and the fire switch. The look is in css/console.css.
import * as A from '../audio.js';

// Paint the steel once: a fine hammered texture, a few scratches, and chips down to the red primer. The picture repeats.
export function paint() {
  const N = 512,
    c = document.createElement('canvas'),
    g = c.getContext('2d');
  c.width = c.height = N;
  let sd = 11;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  // Draw something at a random spot, and again on the far side, so the edges join up.
  const wrapped = draw => {
    const x = rnd() * N,
      y = rnd() * N;
    for (const dx of [-N, 0, N])
      for (const dy of [-N, 0, N]) {
        g.save();
        g.translate(x + dx, y + dy);
        draw();
        g.restore();
      }
  };
  for (let i = 0; i < 1100; i++) {
    const r = 3 + rnd() * 6,
      light = rnd() < 0.5;
    wrapped(() => {
      g.fillStyle = light ? '#ffffff09' : '#0000000c';
      g.beginPath();
      g.ellipse(0, 0, r, r * 0.8, 0, 0, 7);
      g.fill();
    });
  }
  for (let i = 0; i < 9; i++) {
    const a = rnd() * 3,
      l = 10 + rnd() * 40;
    wrapped(() => {
      g.rotate(a);
      g.fillStyle = '#ffffff1f';
      g.fillRect(0, 0, l, 1);
    });
  }
  for (let i = 0; i < 7; i++) {
    const r = 2 + rnd() * rnd() * 11,
      pts = [...Array(17)].map((_, k) => [(k / 17) * 6.283, r * (0.6 + rnd() * 0.6)]);
    const blob = (k, col) => {
      g.fillStyle = col;
      g.beginPath();
      for (const [a, q] of pts) g.lineTo(Math.cos(a) * q * k * 1.4, Math.sin(a) * q * k);
      g.fill();
    };
    wrapped(() => {
      blob(1.25, '#a9bfb8aa');
      blob(1, '#7c3f2e');
      blob(0.5, '#5a2c20');
    });
  }
  document.documentElement.style.setProperty('--paint-tile', `url(${c.toDataURL()})`);
}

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
  host.innerHTML = `<svg class="con-dial${quick ? ' quick' : ''}" viewBox="0 0 120 120" role="img">
    <circle cx="60" cy="60" r="59" fill="#141c1b"/><circle cx="60" cy="60" r="56.5" fill="#8b9691"/><circle cx="60" cy="60" r="54" fill="#151412"/>
    <g fill="none" stroke="#ebe3cb">${face.replace(/<text/g, '<text fill="#ebe3cb" stroke="none" text-anchor="middle" font-family="Oswald,Arial Narrow,Arial" font-weight="600"')}<path class="zone" d="${zone ? arc(zone) : ''}" stroke="#d8452b" stroke-width="4.5"/></g>
    <g fill="#ebe3cb" text-anchor="middle" font-family="PT Sans,Arial"><text x="60" y="82" font-size="9.6" font-weight="700">${label}</text></g>
    <text class="read" x="60" y="102" font-size="18" fill="#ffb44d" text-anchor="middle" font-family="Oswald,Arial Narrow,Arial" font-weight="600"></text>
    <g class="needle" style="transform-origin:60px 60px"><path d="M57.8 70L59 17L61 17L62.2 70Z" fill="#ff8a3a"/><circle cx="60" cy="60" r="7" fill="#2d2c29" stroke="#55534c"/></g>
    <path d="M20 38A46 46 0 0 1 84 18A60 60 0 0 0 20 38Z" fill="#fff" opacity=".09"/></svg>`;
  const svg = host.firstChild,
    needle = svg.querySelector('.needle'),
    read = svg.querySelector('.read');
  let was = null;
  const set = (v, words = '') => {
    if (read.textContent !== words) {
      read.textContent = words;
      svg.setAttribute('aria-label', `${label}: ${words || v + ' ' + unit}`);
    }
    if (v !== was) needle.style.transform = `rotate(${at((was = v)).toFixed(1)}deg)`;
  };
  // Move the red part while the dial is in use: set.red(from, to). With nothing, there is none.
  let shown = '';
  set.red = (from, to = max) => {
    const d = from === undefined || from >= max ? '' : arc([from, Math.min(to, max)]);
    if (d !== shown) svg.querySelector('.zone').setAttribute('d', (shown = d));
  };
  return set;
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
