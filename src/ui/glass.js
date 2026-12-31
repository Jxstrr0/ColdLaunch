// The coast, painted in amber for a chart: darker is lower, with a bright line along the shore.
import { land } from '../sim/land.js';

const TONE = [
    [25, 15, 7],
    [58, 35, 14],
    [76, 47, 18],
    [97, 61, 24],
    [120, 77, 31],
  ],
  level = h => (h < 0 ? 0 : h < 40 ? 1 : h < 90 ? 2 : h < 140 ? 3 : 4);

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
        [...(edge ? (Math.min(other, v) ? [150, 98, 42] : [255, 180, 77]) : TONE[v]), 255],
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
  g.strokeStyle = '#ffb44d26';
  g.lineWidth = 1;
  g.beginPath();
  for (let x = Math.ceil(x0 / step) * step, y; (y = H - (x - x0) * k) > 0; x += step) (g.moveTo(0, y), g.lineTo(W, y));
  for (let z = Math.ceil(z0 / step) * step, x; (x = (z - z0) * k) < W; z += step) (g.moveTo(x, 0), g.lineTo(x, H));
  g.stroke();
  g.font = '400 13px "PT Sans", Arial, sans-serif';
  g.textAlign = 'right';
  g.fillStyle = '#ffb44dc0';
  g.fillText(step < 1000 ? `${step} m squares` : `${step / 1000} km squares`, W - 8, H - 5);
  g.textAlign = 'left';
}

// Somewhere to write a name beside its mark at px, py, clear of the edges and of everything in taken. w: how wide it is.
// Tries each height in turn, above (-) or below. Gives back where the words start, or null if there is no room.
export function nameSpot(taken, px, py, w, W, H, tries) {
  const x = Math.max(6, Math.min(W - w - 6, px - w / 2));
  for (const up of tries) {
    const y = py + up,
      r = { l: x - 3, r: x + w + 3, t: y - 12, b: y + 4 };
    if (r.t < 2 || r.b > H - 2 || taken.some(o => o.l < r.r && r.l < o.r && o.t < r.b && r.t < o.b)) continue;
    taken.push(r);
    return { x, y };
  }
  return null;
}
export const mark = (x, y, r) => ({ l: x - r, r: x + r, t: y - r, b: y + r });
