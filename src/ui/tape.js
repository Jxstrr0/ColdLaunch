// The flight recorder: a roll of paper running under a pen that draws how high your missile is, over the land it has passed.
// The line turns red wherever radar could see it. Newer desks have a screen instead of paper.
//
//   const tape = makeTape(el);   el: where it goes
//   tape(f)                      every frame, with the missile you are flying
import { floorAt } from '../sim/land.js';
import { INK } from './ink.js';

const SPEED = 15, // how fast the paper runs, in pixels a second
  TOP = 320, // metres at the top of the paper. The low part is stretched, because that is where it matters
  LINES = [0, 25, 100, 300],
  PEN = 30; // how far the pen is from the right edge
const PAPER = {
  red: { back: '#e9dfc4', rule: '#b9653f55', hole: '#2a241b', land: '#a99878', pen: '#26324a', hot: '#c5260f', word: '#5b4a33' },
  blue: { back: '#f0f0e8', rule: '#6f8ea355', hole: '#22272b', land: '#aab4b6', pen: '#1d4f86', hot: '#cf2a14', word: '#4a5660' },
};
const glass = () => ({ back: INK.glass, rule: INK.lit + '30', hole: null, land: INK.hill, pen: INK.mine, hot: INK.foe, word: INK.words });

export function makeTape(host) {
  host.innerHTML = '<canvas role="img" aria-label="Recorder: your height so far, over the land"></canvas>';
  const c = host.firstChild,
    rolls = new WeakMap(); // what has been drawn for each missile
  let last = -1,
    who = null;
  // Words beside the line, each once in a while: what happened, and when.
  const note = (r, t, key, on, word) => {
    if (on && !r.was[key]) r.notes.push({ t, word });
    r.was[key] = on;
  };
  return f => {
    let r = rolls.get(f);
    if (!r) rolls.set(f, (r = { at: [], notes: [], was: {} }));
    for (let i = r.at.length; i < f.path.length; i++) {
      const p = f.path[i],
        seen = p.y > p.s;
      r.at.push({ t: p.t, y: p.y, land: floorAt(f.m, p.x, p.z), seen });
      note(r, p.t, 'seen', seen, 'Seen');
    }
    note(r, f.t, 'sam', f.inc.length > 0, 'Missile');
    note(r, f.t, 'guns', !!f.guns, 'Guns');
    note(r, f.t, 'dive', !!f.dive, 'Dive');
    note(r, f.t, 'dry', f.fuel <= 0, 'No fuel');
    note(r, f.t, 'cut', !!f.cut, 'No link');
    if (f === who && f.t - last < 0.045 && f.t >= last && !f.end) return;
    const W = c.clientWidth,
      H = c.clientHeight;
    if (!W) return; // no room for it on this desk
    [who, last] = [f, f.t];
    const k = Math.min(2.5, ((devicePixelRatio || 1) * c.getBoundingClientRect().width) / W),
      g = c.getContext('2d'),
      desk = host.closest('[data-era]')?.dataset || {},
      paper = desk.era !== '3',
      EDGE = H < 90 ? 8 : 12, // the strip with the holes
      P = paper ? PAPER[desk.side] || PAPER.red : glass(),
      foot = H - EDGE - 3,
      X = t => W - PEN - (f.t - t) * SPEED,
      Y = y => foot - Math.sqrt(Math.max(0, Math.min(1, y / TOP))) * (foot - EDGE - 12);
    if (c.width !== Math.round(W * k)) ((c.width = Math.round(W * k)), (c.height = Math.round(H * k)));
    g.setTransform(k, 0, 0, k, 0, 0);
    g.fillStyle = P.back;
    g.fillRect(0, 0, W, H);
    // ruled every five seconds, and at the heights worth knowing
    g.strokeStyle = P.rule;
    g.lineWidth = 1;
    g.beginPath();
    for (let t = Math.floor(f.t / 5) * 5 + 5, x; (x = X(t)) > 0; t -= 5) (g.moveTo(x, EDGE), g.lineTo(x, H - EDGE));
    for (const y of LINES) (g.moveTo(0, Y(y)), g.lineTo(W, Y(y)));
    g.stroke();
    const from = Math.max(0, r.at.findIndex(p => X(p.t) > -4)),
      at = r.at.slice(from);
    if (at.length) at.push({ ...at.at(-1), t: f.t, y: f.end ? at.at(-1).y : f.y }); // right up to the pen
    g.fillStyle = P.land;
    g.beginPath();
    g.moveTo(X(at[0]?.t ?? f.t), foot + 3);
    for (const p of at) g.lineTo(X(p.t), Y(p.land));
    g.lineTo(X(f.t), foot + 3);
    g.fill();
    g.lineJoin = g.lineCap = 'round';
    for (const hot of [false, true]) {
      g.strokeStyle = hot ? P.hot : P.pen;
      g.lineWidth = hot ? 3 : 2;
      g.beginPath();
      at.forEach((p, i) => (i && (!hot || p.seen) ? (g.moveTo(X(at[i - 1].t), Y(at[i - 1].y)), g.lineTo(X(p.t), Y(p.y))) : 0));
      g.stroke();
    }
    g.font = '600 12px Oswald, "Arial Narrow", Arial, sans-serif';
    // what happened, along the top, on a second line when two come close together
    let end = [-9, -9];
    for (const n of r.notes) {
      const x = X(n.t),
        w = g.measureText(n.word).width,
        row = end[0] < x ? 0 : 1;
      if (x < -60 || (row && end[1] >= x)) continue;
      end[row] = x + w + 6;
      g.fillStyle = P.hot;
      g.fillRect(x, EDGE + 2, 1.5, 11 + row * 12);
      g.fillText(n.word, x + 4, EDGE + 11 + row * 12);
    }
    g.fillStyle = P.word;
    let free = H; // on a narrow strip, only the ones with room
    for (const y of LINES.slice(1)) {
      if (Y(y) > free - 13 || (y === 100 && Y(y) - Y(300) < 13)) continue;
      g.fillText(y + (y === 300 ? ' m' : ''), 5, (free = Y(y) - 2));
    }
    if (paper) {
      // the holes that pull it along, then the roller's shade at each end
      g.fillStyle = P.hole;
      g.beginPath();
      for (let x = W + 7 - ((f.t * SPEED) % 14); x > -4; x -= 14) for (const y of [EDGE / 2, H - EDGE / 2]) (g.moveTo(x + 2.4, y), g.arc(x, y, 2.4, 0, 7));
      g.fill();
      const s = g.createLinearGradient(0, 0, W, 0);
      s.addColorStop(0, '#0009');
      s.addColorStop(0.09, '#0000');
      s.addColorStop(0.9, '#0000');
      s.addColorStop(1, '#0009');
      g.fillStyle = s;
      g.fillRect(0, 0, W, H);
    }
    // the pen, on a thin steel arm
    const y = at.length ? Y(at.at(-1).y) : foot,
      x = W - PEN;
    g.strokeStyle = paper ? '#3b3a36' : P.pen;
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(W + 4, H * 0.5);
    g.lineTo(x + 6, y);
    g.stroke();
    g.fillStyle = P.hot;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 10, y - 4);
    g.lineTo(x + 10, y + 4);
    g.fill();
  };
}
