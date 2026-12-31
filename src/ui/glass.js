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
