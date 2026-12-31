// Shared pieces for everything that gets drawn: the scene, paints, and quick ways to make simple shapes.
import * as T from 'three';
export const scene = new T.Scene();
// Repeatable random numbers, so a coast looks the same every time.
let sd = 9;
export const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
export const seed = n => (sd = n);
// A plain random number between -k/2 and k/2.
export const rv = k => (Math.random() - 0.5) * k;
export const std = (c, o) =>
  new T.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true, ...o });
export const mesh = (g, m, p, x = 0, y = 0, z = 0) => {
  const q = new T.Mesh(g, m);
  q.position.set(x, y, z);
  q.castShadow = q.receiveShadow = true;
  p.add(q);
  return q;
};
export const box = (p, m, w, h, d, x, y, z) => mesh(new T.BoxGeometry(w, h, d), m, p, x, y, z);
export const cyl = (p, m, a, b, h, x, y, z, n = 12) =>
  mesh(new T.CylinderGeometry(a, b, h, n), m, p, x, y, z);
// Paints used in more than one place.
export const con = std('#a9a797'),
  conD = std('#7d7c70'),
  army = std('#66704f'),
  dark = std('#2b3130'),
  red = std('#b8321f'),
  pale = std('#d9dccd'),
  hullGrey = std('#7f8f90', { flatShading: false, roughness: 0.6 }),
  grey = std('#93a1a0'),
  lite = std('#aeb9b5');
// Fire and flares: added on top of what is behind, and never lost in the haze.
export const glow = c =>
  new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false, fog: false });
