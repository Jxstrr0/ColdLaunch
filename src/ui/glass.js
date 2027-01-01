// The coast, painted for a chart: darker is lower, with a bright line along the shore.
import { land } from '../sim/land.js';
import { INK, called, sources, inkOf } from './ink.js';

const level = h => (h < 0 ? 0 : h < 40 ? 1 : h < 90 ? 2 : h < 140 ? 3 : 4);

/** How to ask for a canvas that is drawn once and then left. It stays off the graphics chip: Safari shows one from there as empty
    once it has been out of sight, under the menu for one. */
export const LASTS = { willReadFrequently: true };
// canvas: gets one pixel per spot. back(i, j): where in the world that pixel is, { x, z }.
export function paintLand(canvas, sites, back) {
  const { width: W, height: H } = canvas,
    g = canvas.getContext('2d'),
    im = g.createImageData(W, H);
  let below = [];
  for (let j = 0; j < H; j++) {
    const row = [];
    for (let i = 0; i < W; i++) {
      const p = back(i, j),
        v = (row[i] = level(land(sites, p.x, p.z))),
        other = Math.min(row[i - 1] ?? v, below[i] ?? v), // a line where the height steps up, brightest at the shore
        edge = Math.max(row[i - 1] ?? v, below[i] ?? v, v) !== Math.min(other, v);
      im.data.set(
        [...(edge ? (Math.min(other, v) ? INK.rise : INK.shore) : INK.land[v]), 255],
        (j * W + i) * 4,
      );
    }
    below = row;
  }
  g.putImageData(im, 0, 0);
}

// Ruled squares over a chart, and how big they are, so a distance can be judged by eye. k: pixels to a metre. The bottom left
// corner of the page is at x0, z0, with x going up it and z across.
export function squares(g, W, H, k, x0, z0) {
  const step = [250, 500, 1000, 2000, 5000].find(s => s * k > 24) || 10000;
  g.strokeStyle = INK.lit + '26';
  g.lineWidth = 1;
  g.beginPath();
  for (let x = Math.ceil(x0 / step) * step, y; (y = H - (x - x0) * k) > 0; x += step) (g.moveTo(0, y), g.lineTo(W, y));
  for (let z = Math.ceil(z0 / step) * step, x; (x = (z - z0) * k) < W; z += step) (g.moveTo(x, 0), g.lineTo(x, H));
  g.stroke();
  g.font = '400 13px "PT Sans", Arial, sans-serif';
  g.textAlign = 'right';
  g.fillStyle = INK.lit + 'c0';
  g.fillText(step < 1000 ? `${step} m squares` : `${step / 1000} km squares`, W - 8, H - 5);
  g.textAlign = 'left';
}

// Somewhere to write a name beside its mark at px, py, clear of the edges and of everything in taken. w: how wide it is.
// Tries each height in turn, above (-) or below, and after the first two, level with the mark to its right or left. What is
// soft in taken (your route) may be written over if there is nowhere else. Gives back where the words start, or null if
// there is no room.
export function nameSpot(taken, px, py, w, W, H, tries) {
  const x = Math.max(6, Math.min(W - w - 6, px - w / 2)),
    at = tries.map(up => [x, py + up]),
    level = Math.max(py + 5, 15); // a mark at the very top still gets a name beside it
  at.splice(2, 0, [px + 13, level], [px - 13 - w, level]);
  for (const all of [true, false])
    for (const [x, y] of at) {
      const r = { l: x - 3, r: x + w + 3, t: y - 12, b: y + 4 };
      if (r.l < 2 || r.r > W - 2 || r.t < 2 || r.b > H - 2) continue;
      if (taken.some(o => (all || !o.soft) && o.l < r.r && r.l < o.r && o.t < r.b && r.t < o.b)) continue;
      taken.push(r);
      return { x, y };
    }
  return null;
}
export const mark = (x, y, r) => ({ l: x - r, r: x + r, t: y - r, b: y + r });

// What the network calls each contact, written beside its mark, and then how sure it is wherever there is still room.
// all: [[contact, x, y], ...], the one that matters most first.
export function labels(g, taken, all, W, H) {
  g.textAlign = 'left';
  g.strokeStyle = INK.glass;
  g.lineWidth = 4;
  const write = (m, font, text, px, y, tries) => {
    g.fillStyle = inkOf(m);
    g.font = font;
    const at = nameSpot(taken, px, y, g.measureText(text).width, W, H, tries);
    if (at) (g.strokeText(text, at.x, at.y), g.fillText(text, at.x, at.y));
    return at;
  };
  const put = all
    .filter(([m]) => called(m))
    .map(([m, x, y]) => [m, x, y, write(m, '600 13px Oswald, "Arial Narrow", Arial, sans-serif', called(m), x, y, [-11, 22, -28, 39, 56, 73])]);
  // one that had to go far off gets a line back to its mark
  g.lineWidth = 1;
  for (const [m, x, y, at] of put) {
    if (!at || Math.abs(at.y - y) < 34) continue;
    g.strokeStyle = inkOf(m) + '80';
    g.beginPath();
    g.moveTo(x, y + Math.sign(at.y - y) * 7);
    g.lineTo(x, at.y > y ? at.y - 14 : at.y + 5);
    g.stroke();
  }
  g.strokeStyle = INK.glass;
  g.lineWidth = 4;
  for (const [m, x, y, at] of put)
    if (at && sources(m)) write(m, '700 11px "PT Sans", Arial, sans-serif', sources(m), x, at.y, at.y < y ? [-17] : [17]);
}
