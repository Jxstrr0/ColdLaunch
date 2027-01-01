// What a missile drops on its way: the spent booster, the cover off its nose, the two bottles of the Kick extra. Each one
// is the real piece of the model, so it looks the same falling as it did bolted on. It tumbles, smokes a little, and lands.
import * as T from 'three';
import { scene, rv } from './kit.js';
import { emit } from './smoke.js';
import { spark, flash } from './glow.js';
import { trail, splash, wet, floorOf, puff } from './fx.js';

const falling = [],
  V = new T.Vector3(),
  Q = new T.Quaternion(),
  B = new T.Box3(),
  MOST = 14; // pieces in the air at once: a full salvo's boosters
// How each one leaves. back: how hard it is pushed off, down: and which way. slow: how soon the air stops it. spin: how wildly.
const WAYS = {
  booster: { back: 9, down: 5, slow: 0.55, spin: 1.5 },
  cover: { back: -13, down: -9, slow: 1.3, spin: 7 },
  kick: { back: 7, down: 4, slow: 0.8, spin: 3 },
};
/** Let a piece of a missile go. name: which. o: the piece, still on it. group: the missile. v: how fast the missile is going, [x, y, z]. fire: a spent motor's { tail }, which goes on smoking. */
export function cast(name, o, group, v, fire) {
  const way = WAYS[name],
    // The bottles and the halves of a cover part company. A booster is one piece.
    bits = name === 'booster' || o.children.length < 2 ? [o] : [...o.children];
  for (const [i, bit] of bits.entries()) {
    B.setFromObject(bit).getCenter(V);
    const g = new T.Group(); // turns about its own middle
    g.position.copy(V);
    scene.add(g);
    g.updateMatrixWorld();
    g.attach(bit);
    const side = bits.length > 1 ? (i % 2 ? -1 : 1) : 0,
      out = new T.Vector3(-way.back, -way.down, side * 9).applyQuaternion(group.quaternion),
      p = { g, way, v: out.add(V.set(...v)), spin: new T.Vector3(rv(way.spin), rv(way.spin), -way.spin * (0.6 + Math.random() * 0.5)), t: 0, smoke: fire && { at: g.worldToLocal(group.localToWorld(new T.Vector3(fire.tail, 0, 0))) } };
    falling.push(p);
    if (name !== 'cover') {
      // the bolts that held it go off
      flash(...g.position, 3.5, 0.09, '#ffc890', 2);
      for (let n = 0; n < 7; n++) spark(...g.position, v.map(a => a * 0.8 + rv(40)), 0.2 + Math.random() * 0.3, 0.07);
    }
  }
  while (falling.length > MOST) falling.shift().g.removeFromParent();
}
export function tick(dt) {
  if (!(dt > 0)) return;
  for (let i = falling.length; i--; ) {
    const p = falling[i],
      { g, v, way } = p;
    p.t += dt;
    v.multiplyScalar(Math.exp(-way.slow * dt));
    v.y -= 20 * dt;
    g.position.addScaledVector(v, dt);
    Q.setFromAxisAngle(V.copy(p.spin).normalize(), p.spin.length() * dt);
    g.quaternion.multiply(Q);
    const { x, y, z } = g.position;
    if (p.smoke && p.t < 2.6) {
      const at = g.localToWorld(V.copy(p.smoke.at)),
        k = 1 - p.t / 2.6;
      trail(p.smoke, at.x, at.y, at.z, 2.2, (x, y, z) => emit({ x: x + rv(0.3), y, z: z + rv(0.3), v: [rv(3), rv(3), rv(3)], r: 0.3 + 0.5 * k, grow: 2.8, life: 1 + k, c: '#cfcac0', to: '#a9a49a', cover: 0.5 * k, drag: 2 }));
    }
    if (y > floorOf(x, z) && p.t < 12) continue;
    if (p.t < 12) wet(x, z) ? splash(x, z, 0.8) : puff(x, y + 1, z, 1.6, 2.2, '#a89f8c', '#8d8574', [0, 3, 0]);
    g.removeFromParent();
    falling.splice(i, 1);
  }
}
/** Clear the air. */
export const clear = () => {
  for (const p of falling) p.g.removeFromParent();
  falling.length = 0;
};
