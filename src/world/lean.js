// Shapes made lighter for the graphics chip: several parts as one, and the same shape with fewer corners, where nobody can tell.
import * as T from 'three';
import { look } from '../quality.js';
const M = new T.Matrix4();

// Several parts as one shape, in the terms of whatever holds them.
export function fuse(list, holder) {
  const n = list.reduce((a, o) => a + o.geometry.attributes.position.count, 0),
    at = new Float32Array(n * 3),
    way = new Int8Array(n * 4), // the chip likes them in fours
    uv = new Float32Array(n * 2),
    index = [],
    V = new T.Vector3(),
    turn = new T.Matrix3(),
    home = holder ? holder.matrixWorld.clone().invert() : new T.Matrix4();
  let i = 0;
  for (const o of list) {
    const { position: p, normal: q, uv: t } = o.geometry.attributes,
      ix = o.geometry.index,
      size = Math.min(ix.count, o.geometry.drawRange.count), // without what lean() put on the end
      flip = M.multiplyMatrices(home, o.matrixWorld).determinant() < 0;
    turn.getNormalMatrix(M);
    for (let k = 0; k < size; k += 3) index.push(i + ix.getX(k), i + ix.getX(k + (flip ? 2 : 1)), i + ix.getX(k + (flip ? 1 : 2)));
    for (let k = 0; k < p.count; k++, i++) {
      V.fromBufferAttribute(p, k).applyMatrix4(M).toArray(at, i * 3);
      V.fromBufferAttribute(q, k).applyNormalMatrix(turn).multiplyScalar(127).toArray(way, i * 4);
      uv[i * 2] = t.getX(k);
      uv[i * 2 + 1] = t.getY(k);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(at, 3));
  g.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(way, 4), 3, 0, true));
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  g.setIndex(n > 65535 ? new T.Uint32BufferAttribute(index, 1) : new T.Uint16BufferAttribute(index, 1));
  return g;
}
// For every corner of a shape, the first one found in the same box, size metres wide.
function gather(p, size) {
  const boxes = new Map(),
    to = new Uint32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const box = Math.round(p.getX(i) / size) + ' ' + Math.round(p.getY(i) / size) + ' ' + Math.round(p.getZ(i) / size);
    if (!boxes.has(box)) boxes.set(box, i);
    to[i] = boxes.get(box);
  }
  return to;
}
const flat = (a, b, c) => a === b || b === c || c === a;
/** Let a part throw its shadow with far fewer corners: a dot of the shadow picture is wider than they are anyway. The short
 *  list of corners goes on the end of its own, once, and only the shadow is drawn from there. A computer's finer one gets them all. */
export function lean(o, size) {
  const g = o.geometry;
  if (!g.userData.lean) {
    const all = g.index.array,
      to = gather(g.attributes.position, size),
      few = [],
      had = new Set();
    for (let k = 0; k < all.length; k += 3) {
      const t = [to[all[k]], to[all[k + 1]], to[all[k + 2]]];
      const low = t.indexOf(Math.min(...t)),
        name = t[low] + ' ' + t[(low + 1) % 3] + ' ' + t[(low + 2) % 3]; // the same three, the same way round
      if (!flat(...t) && !had.has(name)) had.add(name), few.push(...t);
    }
    const both = new all.constructor(all.length + few.length);
    both.set(all);
    both.set(few, all.length);
    g.setIndex(new T.BufferAttribute(both, 1));
    g.setDrawRange(0, all.length);
    g.userData.lean = [all.length, few.length];
  }
  const [from, n] = g.userData.lean;
  o.onBeforeShadow = () => look.shade > 2000 || g.setDrawRange(from, n);
  o.onAfterShadow = () => g.setDrawRange(0, from);
}
// The same shape with every corner moved to the first one found in its box, size metres wide, and whatever is left with no
// width taken out. Each patch of the picture is kept to itself, so none is stretched over its neighbours.
export function fewer(g, size) {
  const { position: p } = g.attributes,
    old = g.index.array,
    patch = Uint32Array.from({ length: p.count }, (_, i) => i),
    top = i => {
      while (patch[i] !== i) i = patch[i] = patch[patch[i]];
      return i;
    },
    firsts = new Map(),
    index = [];
  for (let k = 0; k < old.length; k += 3) (patch[top(old[k])] = top(old[k + 1])), (patch[top(old[k + 1])] = top(old[k + 2]));
  const spot = gather(p, size), // the corner it moves to
    same = spot.map((to, i) => {
      // and the one of its own patch that stands for it there
      const k = top(i) + ' ' + to;
      if (!firsts.has(k)) firsts.set(k, i);
      return firsts.get(k);
    });
  for (let k = 0; k < old.length; k += 3) {
    const [a, b, c] = [old[k], old[k + 1], old[k + 2]];
    if (!flat(spot[a], spot[b], spot[c])) index.push(same[a], same[b], same[c]);
  }
  // only the corners that are left
  const used = [...new Set(index)],
    now = new Map(used.map((i, n) => [i, n])),
    out = new T.BufferGeometry();
  for (const [name, wide, type] of [['position', 3, Float32Array], ['normal', 3, Float32Array], ['uv', 2, Float32Array]]) {
    const a = g.attributes[name],
      to = new type(used.length * wide);
    used.forEach((i, n) => {
      for (let c = 0; c < wide; c++) to[n * wide + c] = a.getComponent(name === 'position' ? spot[i] : i, c);
    });
    out.setAttribute(name, new T.BufferAttribute(to, wide));
  }
  out.setIndex(new T.Uint16BufferAttribute(index.map(i => now.get(i)), 1));
  return out;
}
