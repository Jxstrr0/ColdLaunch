// The home port. She lies with her port side to the quay, and the harbour is built round wherever she is, so nothing in the
// mission has to know about it. It is only there while you are ashore: at sea it is taken away.
// Each side has its own: PORTS says how the two differ. The pieces are assets/models/harbour.glb and harbour_west.glb, built by the
// scripts of the same names in tools/blender. Only your own side's is fetched, and until it has loaded she just lies at sea.
import * as T from 'three';
import { scene, mesh, rnd, seed } from './kit.js';
import { loader, unpack, forget } from './models.js';
import { kit, loadModel, ours } from './ship.js';
import { shelter, heightAt } from './sea.js';
import { sheet, rows } from './ground.js';
import { grow, clear } from './plants.js';
import { puff } from './fx.js';
import { mergeGeometries } from '../../vendor/three/utils/BufferGeometryUtils.js';

const YARD = 2.4, // metres above the sea
  WALL = 6, // the quay and the breakwater are modelled this much higher than they stand
  M = new T.Matrix4(),
  V = new T.Vector3(),
  port = new T.Group();
port.visible = false;
scene.add(port);
let here = null, // one of PORTS, below
  at = null, // { x, z, heading } while she lies here
  built = null, // the ship it was built for
  woods = null,
  jibs = [],
  moored = [],
  lamps = [],
  chimney = null;

/** Lay her alongside. dark: the lamps are lit. */
export function dock(ship, dark) {
  if (here !== PORTS[ours()]) leave();
  const mine = (here = PORTS[ours()]);
  at = { x: ship.x, z: ship.z, heading: ship.heading, dark };
  built = null;
  return (mine.loading ||= loader
    .loadAsync(new URL(`../../assets/models/${mine.file}.glb`, import.meta.url).href)
    .then(({ scene: model }) => {
      const p = unpack(model);
      p.quay.material.side = T.FrontSide;
      p.quay.material.map.anisotropy = 4;
      mine.pieces = p;
      return true;
    })
    .catch(e => (console.warn('The home port did not load, so she waits at sea.', e), false)));
}
/** Cast off: open sea again. */
export function leave() {
  if (!at) return;
  at = null;
  port.visible = false;
  shelter(0, 0, 0);
  if (woods) clear(woods), (woods = null);
  // give the pictures' memory back; they are sent again next time she is here
  if (here.pieces) forget(here.pieces.quay.material);
}
export const docked = () => port.visible;

const smooth = (a, b, v) => ((v = Math.max(0, Math.min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v));
// The land behind: a flat yard, hills beyond it, and a headland at each end of the quay. x runs ahead, d inland from the quay's edge.
// steep: how high the hills climb, by how much they differ, and how far inland they start and stop climbing. capes: the same for the headlands. bank: a
// first step up behind the yard, high enough for grass.
function high(x, d, { steep, capes, bank } = here) {
  const wall = Math.abs(x) < 188;
  d += smooth(200, 340, -x) * 330 + smooth(215, 330, x) * 150;
  const flat = wall ? (d < 9 ? -8 : YARD - 0.1) : -8 + smooth(-26, 40, d) * (8 + YARD + 1.5);
  const n = Math.sin(x * 0.012 + 1) * Math.cos(d * 0.011) + 0.5 * Math.sin(x * 0.027 + d * 0.019);
  return flat + smooth(110, 140, d) * bank + smooth(steep[2], steep[3], d) * (steep[0] + steep[1] * n) + smooth(60, 240, d) * smooth(200, 330, Math.abs(x)) * (capes[0] + capes[1] * n);
}
// What stands where, for each side. stands: piece, metres ahead, metres inland, turn in quarter circles. arms: the breakwaters, metres
// ahead and metres out to sea; she leaves between the lights at their ends. company: model, metres ahead, metres between it and the quay,
// how wide it is. rooms: where the lit windows go, the same rows as rooms() in harbour.py: ahead, inland, half width, half depth, floors,
// step, how many are lit. hill: what stands on the slope. tree: whether one grows at a place. kind: which, see plants.js. tall: metres, and how
// much more at most.
const PORTS = {
  // Steep rock and dark forest over white blocks, tin sheds and a works with a chimney.
  red: {
    file: 'harbour',
    steep: [92, 34, 135, 430],
    capes: [26, 12],
    bank: 0,
    stands: [['office', 24, 50], ['warehouse', -78, 44], ['warehouse', -136, 47], ['works', 92, 56], ['tanks', 152, 62], ['barracks', -40, 92], ['barracks', 22, 104], ['trolley', -24, 17, 0.03], ['trolley', -39, 18.4, -0.05], ['lorry', -52, 25, 0.1], ['lorry', 50, 27, 0.95], ['lorry', 54, 27, 1.05], ['lorry', -106, 26, -1], ['stores', 4, 27, 0], ['stores', 76, 26, 1], ['stores', -122, 25, 2], ['stores', 120, 28, 0.2]],
    arms: [[[-250, 250], [-90, 262], [85, 236]], [[262, 118], [226, 176]]],
    cranes: [[-42, 0.12], [58, -0.9]],
    company: [['sweeper', 138, 1.4, 9.4], ['salvage', -146, 1.4, 14.8]],
    rooms: [[24, 50, 15, 6, 3, 2.9, 0.5], [-40, 92, 20, 5.5, 3, 2.7, 0.35], [22, 104, 20, 5.5, 3, 2.7, 0.35]],
    hill: [],
    smoke: [104, 25.5, 70],
    tree: (x, d, y, z) => rnd() <= 0.25 + 0.75 * smooth(14, 30, y) && Math.sin(x * 0.017) * Math.cos(z * 0.014) + rnd() * 1.1 >= 0.1,
    kind: () => (rnd() < 0.55 ? 0 : rnd() < 0.6 ? 2 : 1),
    tall: [8, 8],
  },
  // Brick and slate under low green hills: fields with hedges, and a village going up to its church.
  blue: {
    file: 'harbour_west',
    steep: [46, 13, 104, 720],
    capes: [5, 2],
    bank: 4.5,
    stands: [['office', -66, 50], ['warehouse', -128, 46], ['works', 4, 58], ['warehouse', 72, 46], ['tanks', 152, 62], ['barracks', -112, 96], ['barracks', -56, 100], ['trolley', -22, 17, 0.03], ['trolley', 52, 18.4, -0.05], ['lorry', -50, 27, 0.1], ['lorry', -38, 27, 0.95], ['lorry', 100, 26, -1], ['stores', -12, 27, 0], ['stores', 30, 26, 1], ['stores', -100, 25, 2], ['stores', 124, 28, 0.2]],
    arms: [[[262, 118], [170, 226], [-16, 252]], [[-250, 190], [-122, 218]]],
    cranes: [[-44, 0.5]],
    company: [['hunter', -134, 1.4, 8], ['hunter', -131, 10.6, 8], ['hunter', 128, 1.4, 8]],
    rooms: [[-66, 50, 15, 6, 3, 2.9, 0.5], [-112, 96, 20, 5.5, 3, 2.7, 0.35], [-56, 100, 20, 5.5, 3, 2.7, 0.35]],
    hill: [['church', -84, 208, 0.06], ...[[150, [-196, -174, -150, -24, 0, 26, 50, 78, 104, 134]], [178, [-182, -158, -132, -40, -14, 14, 42, 66]], [212, [-168, -140, -34, -6, 24, 54]], [246, [-120, -62, -36, 2]]].flatMap(([d, row], r) => row.map((x, i) => [(i * 5 + r) % 3 ? 'cottage' : 'cottage_red', x + ((i * 7) % 5) - 2, d + ((i * 11) % 9) - 4, (((i * 3 + r) % 7) - 3) * 0.05]))],
    smoke: [-61, 19, 100],
    // along the hedges, round the fields, and in a few small woods
    tree: (x, d, y) => {
      const a = x * 0.95 + d * 0.3, b = d * 0.95 - x * 0.3, edge = (v, size) => Math.abs(v - Math.round(v / size) * size);
      if (d < 275 && Math.abs(x) < 215) return d > 130 && rnd() < 0.1;
      return Math.sin(x * 0.011 + 2) * Math.cos(d * 0.013) > 0.62 || edge(a, 104) < 2.6 || edge(b + 14 * Math.sin(a * 0.02), 66) < 2.6 || rnd() < 0.012;
    },
    kind: () => (rnd() < 0.5 ? 2 : rnd() < 0.75 ? 3 : 1),
    tall: [5, 6],
  },
};
function build() {
  built = kit;
  const { pieces } = here;
  if (woods) clear(woods);
  const kept = new Set(Object.values(pieces).map(q => q.geometry));
  port.traverse(q => q.geometry && !kept.has(q.geometry) && !q.userData.lent && q.geometry.dispose());
  port.clear();
  jibs = [];
  moored = [];
  lamps = [];
  seed(4242);
  const edge = -(kit.wide || 12) / 2 - 1.4, // the quay's face, in the ship's own terms
    c = Math.cos(at.heading),
    s = Math.sin(at.heading);
  port.position.set(at.x, 0, at.z);
  port.rotation.y = -at.heading;
  port.add(sheet(rows(-760, 760, 0, 15, 260, 60), rows(-900, 330, edge - 40, 13, 130, 70), (x, z) => high(x, edge - z), (x, z, y) => smooth(12, 24, y) * (0.55 + 0.6 * Math.sin(x * 0.017) * Math.cos(z * 0.014))));

  const still = [],
    // x ahead, d inland, turn in quarter circles or part of one
    put = (name, x, d, turn = 0, y = YARD) => still.push(pieces[name].geometry.clone().applyMatrix4(M.makeRotationY(turn * (Math.PI / 2)).setPosition(x, y, edge - d))),
    low = YARD - WALL;
  for (let x = -165; x <= 165; x += 30) put('quay', x, 0, 0, low);
  put('quay_end', 185, 0, 0, low);
  for (const p of here.stands) put(...p);
  // On the hill a piece sits as deep as its footing allows, so the ground never comes up through the floor.
  for (const [name, x, d, turn] of here.hill) put(name, x, d, turn, high(x, d + 4) - 2.8);
  for (let x = -160; x <= 170; x += 47) {
    put('lamp', x, 19.5);
    lamps.push([x, YARD + 11.1, edge - 17.3]);
  }
  for (const way of here.arms) {
    for (let i = 1; i < way.length; i++) {
      const [ax, az] = way[i - 1],
        [bx, bz] = way[i],
        n = Math.round(Math.hypot(bx - ax, bz - az) / 29);
      for (let k = 0; k < n; k++) put('mole', ax + ((bx - ax) * (k + 0.5)) / n, edge - (az + ((bz - az) * (k + 0.5)) / n), Math.atan2(az - bz, bx - ax) / (Math.PI / 2), low);
    }
    const [x, z] = way.at(-1);
    put('light', x, edge - z, 0, low);
    lamps.push([x, low + 17.4, z]);
  }
  for (const [x, turn] of here.cranes) {
    put('crane', x, 7.25);
    const j = mesh(pieces.jib.geometry, pieces.quay.material, port, x, YARD + pieces.jib.position.y, edge - 7.25);
    j.rotation.y = turn;
    jibs.push({ j, turn });
  }
  mesh(mergeGeometries(still), pieces.quay.material, port);
  for (const g of still) g.dispose();
  chimney = [here.smoke[0], YARD + here.smoke[1], edge - here.smoke[2]];

  // Company along the same quay.
  for (const [name, x, off, wide] of here.company)
    loadModel(name)
      .then(model => {
        if (built !== kit || !at) return;
        const q = model.clone();
        q.traverse(o => (o.userData.lent = true));
        q.position.set(x, 0, edge + off + wide / 2);
        port.add(q);
        moored.push(q);
      })
      .catch(() => {});
  if (at.dark) lights(edge);

  const trees = [];
  for (let t = 0; trees.length < 2400 && t < 14000; t++) {
    const x = (rnd() - 0.5) * 1300,
      z = 300 - rnd() * 1050,
      y = high(x, edge - z);
    if (y < 9 || !here.tree(x, edge - z, y, z)) continue;
    const kind = here.kind();
    trees.push({ x: at.x + x * c - z * s, y: y - 0.3, z: at.z + x * s + z * c, kind, high: here.tall[0] + rnd() * here.tall[1], turn: rnd() * 6.3, tint: 1.05 + rnd() * 0.65 });
  }
  woods = grow(scene, trees);
  shelter(at.x - 95 * s, at.z + 95 * c, 250, [at.x - edge * s, at.z + edge * c, s, -c]);
  port.visible = true;
}
// After dark: a glow round every lamp and a pool of light under it, and people still up in some of the rooms.
// All of it is one mesh of flat squares, added onto the picture, so it costs one draw.
function lights(edge) {
  const list = [],
    // a square of light: k is its brightness, spot true for a soft round one
    square = (g, k, spot, tint = '#ffc070') => {
      if (!spot) g.attributes.uv.array.fill(0.5);
      const c = new T.Color(tint).multiplyScalar(k).toArray();
      g.setAttribute('color', new T.BufferAttribute(new Float32Array(Array.from({ length: g.attributes.position.count }, () => c).flat()), 3));
      list.push(g);
    };
  for (const [x, y, z] of lamps) {
    square(new T.PlaneGeometry(1, 1).translate(x, y, z), 2, false, '#ffe2b0');
    square(new T.PlaneGeometry(9, 9).translate(x, y, z + 0.4), 0.8, true);
    if (y < 14) square(new T.PlaneGeometry(34, 34).rotateX(-Math.PI / 2).translate(x, YARD + 0.35, z), 0.55, true);
  }
  for (const [x, d, w, deep, floors, step, share] of here.rooms)
    for (let f = 0, n = Math.floor((2 * (w - 1.2)) / step); f < floors; f++)
      for (let i = 0; i <= n; i++) {
        const a = (i - n / 2) * step;
        if (rnd() < share && Math.abs(a) > 3.6) square(new T.PlaneGeometry(1.3, 1.5).translate(x + a, YARD + 2.3 + f * 3.2, edge - d + deep + 0.32), 0.75, false, rnd() < 0.8 ? '#ffb75e' : '#d8e6c8');
      }
  for (const [name, x, d, turn] of here.hill)
    for (const [a, b] of name === 'church' ? [] : [[-3.3, 1.5], [2, 1.5], [-3.3, 3.9], [2, 3.9]])
      if (rnd() < 0.5) square(new T.PlaneGeometry(0.95, 1.2).translate(a, 3 + b, 3.85).applyMatrix4(M.makeRotationY((turn * Math.PI) / 2).setPosition(x, high(x, d + 4) - 2.8, edge - d)), 0.9, false, '#ffb75e');
  round ||= soft();
  port.add(new T.Mesh(mergeGeometries(list), new T.MeshBasicMaterial({ map: round, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })));
}
let round = null;
function soft() {
  const c = document.createElement('canvas'),
    g = Object.assign(c, { width: 64, height: 64 }).getContext('2d'),
    r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, k] of [[0, 1], [0.12, 0.62], [0.35, 0.22], [0.65, 0.06], [1, 0]]) r.addColorStop(at, `rgb(${k * 255},${k * 255},${k * 255})`);
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
}
export function tick(dt, clock) {
  if (!at || !here.pieces) return;
  if (built !== kit) build(); // a bigger ship came in, or the port has only just loaded
  for (const { j, turn } of jibs) j.rotation.y = turn + Math.sin(clock * 0.09 + turn * 9) * 0.25;
  for (const q of moored) {
    q.getWorldPosition(V);
    q.position.y = heightAt(V.x, V.z, clock) * 0.6;
  }
  if (Math.random() < dt * 1.6) {
    V.set(...chimney).applyMatrix4(port.matrixWorld);
    puff(V.x, V.y, V.z, 1, 7, '#77736b', '#aaa69c', [3, 6, 2], 3);
  }
}
