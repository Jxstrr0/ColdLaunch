// Where each mission happens and how hard its targets fight. The words are in campaign/; the numbers are here.
//
// The coast runs along z, with the sea on the low-x side. Each target sits L metres up its own inlet, and the inlets sit
// about 1300 m apart along z. seed changes the shape of an inlet.
// radar.r: how far it sees. most: how many missiles it sends at one of yours. guns: how fierce they are.
// armour: only a heavy warhead from above gets through. shells: chance that each shell hits the ship close in.
const KINDS = {
  radar: { radar: { r: 1700 } },
  bunker: { guns: 1, armour: true, shells: 0.32 },
  nest: { radar: { r: 2100 }, most: 3, guns: 0.95, shells: 0.26 },
  hut: {},
};
const RIDGE = { x: 1780, h: 88, w: 210 };
// A pass along the coast: in from the south, along at x = near, and away again after the last inlet at z = end.
const pass = (end, near = -200) => [
  [-1500, -900],
  [near - 400, -250],
  [near, 300],
  [near, Math.max(700, end - 350)],
  [near - 500, end + 300],
  [-1600, end + 700],
];
const PLACES = {
  m1: { route: pass(1300), gannet: { z: 0, L: 1900, seed: 1 }, gannetguns: { z: 1300, L: 1950, seed: 2.7 } },
  m2: { route: pass(1300), harrow: { z: 0, L: 2050, seed: 2.7 }, mast: { z: 1300, L: 1900, seed: 5.2 } },
  m3: { route: pass(400, -50), sallow: { z: 0, L: 2600, seed: 4.4, ridge: RIDGE } },
  m4: { route: pass(1350), lantern: { z: 0, L: 1950, seed: 6.1 }, cutler: { z: 1350, L: 2100, seed: 3.6 } },
  m5: {
    route: pass(2500, -50), // close in: the ridge guns are a long way up their inlet
    corran: { z: 0, L: 1900, seed: 0.4 },
    corranguns: { z: 1250, L: 2350, seed: 4.4, ridge: { ...RIDGE, x: 1600 } },
    cabin: { z: 2500, L: 1900, seed: 1.9 },
  },
};
// A story mission with its numbers filled in, ready for startRun().
export function placed(mission) {
  const P = PLACES[mission.id];
  if (!P) return null; // written, but not built yet
  return {
    ...mission,
    route: P.route,
    targets: mission.targets.map(t => {
      const s = { ...KINDS[t.kind], ...P[t.id], ...t };
      if (t.extraguns) Object.assign(s, { guns: (s.guns || 0) * 1.35 || 0.4, shells: (s.shells || 0.15) * 1.3 });
      if (t.alert) s.farShells = true;
      return s;
    }),
  };
}
