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
  ship: { radar: { r: 2400 }, most: 3, guns: 1.4, tough: 2 },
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
// Act two on: she stays off metres out to sea, well past the reach of shore guns, while her missiles do the travelling.
const standOff = (off, from, to) => [
  [-off - 1100, from - 1500],
  [-off, from],
  [-off, to],
  [-off - 1200, to + 1300],
];
// answer: what they send back once you start shooting, on top of what the story sends. While your missiles are on their way,
// this is what you do. gap: seconds between them, so the crew can't take them one by one.
const reply = (from, kind, count, on = 'flying', target) => ({ on, target, from, kind, count, delay: 5, gap: count > 4 ? 0.8 : 1.2 });
// Act three: past the coast from tens of kilometres off, at x = -off. Her missiles need minutes to get there, and the waves that
// come back meanwhile are the mission's threats.
const passage = off => [
  [-off - 300, -3000],
  [-off, -2200],
  [-off, -700],
  [-off, 1000],
  [-off, 2400],
  [-off - 1000, 3200],
];
const PLACES = {
  m1: { route: pass(1300), gannet: { z: 0, L: 1900, seed: 1 }, gannetguns: { z: 1300, L: 1950, seed: 2.7 } },
  // North is the smaller z. She comes to the mast first, which is good practice for the bunker.
  m2: { route: pass(1300), harrow: { z: 1300, L: 2050, seed: 2.7 }, mast: { z: 0, L: 1900, seed: 5.2 } },
  // One target, a long way in, so she stays in front of the inlet long enough for three or four tries.
  m3: {
    route: [[-1500, -1300], [-450, -650], [-50, -350], [-50, 600], [-550, 950], [-1600, 1500]],
    sallow: { z: 0, L: 2600, seed: 4.4, ridge: RIDGE },
  },
  m4: { route: pass(1350), lantern: { z: 0, L: 1950, seed: 6.1 }, cutler: { z: 1350, L: 2100, seed: 3.6 } },
  m5: {
    route: pass(2500, -50), // close in: the ridge guns are a long way up their inlet
    corran: { z: 0, L: 1900, seed: 0.4 },
    corranguns: { z: 1250, L: 2350, seed: 4.4, ridge: { ...RIDGE, x: 1600 } },
    cabin: { z: 2500, L: 1900, seed: 1.9 },
  },
  // An island. The battery sits in the mouth of the inlet, right under the straight line in: it stops one missile, not two
  // together, and never one that comes in from behind.
  m6: {
    route: standOff(8000, -500, 1900),
    isle: { x: 1950, z: 300, r: 1350 },
    farrow: { z: 300, L: 2100, seed: 1.4, radar: { r: 3600 } },
    farrowguns: { z: 300, L: 1420, beside: 'farrow', guns: 6 },
  },
  // Four at anchor. The last leg goes close enough for the short missiles.
  m7: {
    route: [[-8200, -3600], [-7300, -2200], [-5200, -900], [-1950, 300], [-3900, 2600]],
    answer: [reply('marl3', 'skimmer', 3), reply('marl2', 'skimmer', 3, 'target-hit', 'marl3'), reply('marl3', 'skimmer', 3, 'target-hit', 'marl2')],
    marl1: { L: 300, z: -1050, seed: 2.2, heading: 1.45 },
    marl2: { L: 380, z: -350, seed: 4.1, heading: 1.62 },
    marl3: { L: 320, z: 350, seed: 0.8, heading: 1.5 },
    marl4: { L: 390, z: 1050, seed: 5.3, heading: 1.6 },
  },
  // The jammer points out to sea and is thin behind. The enemy ship steams up and down in front of it all.
  m8: {
    route: standOff(9000, -600, 2000),
    answer: [reply('blueship', 'skimmer', 7), reply('pair', 'diver', 5, 'target-hit', 'tarn')],
    tarn: { z: 0, L: 1950, seed: 3.3, back: 1900, jamr: 1500, behind: 0.2, ridge: { x: 1500, h: 70, w: 200 } },
    pair: { z: 1250, L: 1900, seed: 5.6, back: 1900 },
    blueship: { course: [[-150, -1300], [-350, 2200], [-900, 600]] },
  },
  // Another island. The shed shares the bunker's yard.
  m9: {
    route: standOff(10000, -400, 2200),
    isle: { x: 1900, z: 550, r: 1450 },
    answer: [reply('ostenguns', 'diver', 4), reply('ostenguns', 'skimmer', 3, 'miss')],
    ostenguns: { z: 0, L: 1650, seed: 0.9 },
    ostenbunker: { z: 1100, L: 2000, seed: 2.6 },
    shed: { z: 1290, L: 2000, beside: 'ostenbunker' },
  },
  // Open sea. Three ships close in together, near enough for the short missiles by the last leg. The fourth drifts alone.
  m10: {
    open: true,
    route: [[-6800, -3200], [-5600, -1400], [-3500, 900], [-3300, 2700], [-5200, 4500]],
    answer: [reply('lead', 'skimmer', 6), reply('left', 'diver', 5, 'target-hit', 'lead'), reply('right', 'skimmer', 4, 'target-hit', 'left')],
    lead: { jamr: 700, course: [[1900, -900], [-2200, 1900], [600, 3400]] },
    left: { course: [[2500, -1300], [-1500, 1600], [1200, 3200]] },
    right: { course: [[2200, -200], [-1900, 2700], [800, 4200]] },
    friend: { L: -300, z: -3300, heading: 0.7 },
  },
  // So far out that only the big missile gets there. Only a roof breaker opens it, and the two beside it are decoys.
  m11: {
    route: passage(39000),
    stonefake1: { z: -430, L: 2430, seed: 1.2 },
    stonehead: { z: 0, L: 2450, seed: 4, radar: { r: 1300 }, twin: true, most: 3, guns: 1 },
    stonefake2: { z: 440, L: 2620, seed: 3.3 },
  },
  // The sweeper runs ahead of both destroyers, at their speed.
  m12: {
    route: passage(27000),
    harl1: { L: 150, z: -1000, moves: 5, most: 4 },
    harl2: { L: 250, z: -2000, moves: 5, most: 4 },
    sweeper: { L: 450, z: 0, moves: 5 },
  },
  // The battery is around the corner from the post, so a missile has to turn at the mouth of its inlet.
  m13: {
    route: passage(27000),
    orrin: { z: 0, L: 2300, seed: 1.9, ridge: { x: 1400, h: 95, w: 230 }, radar: { r: 2200 }, twin: true, most: 3, guns: 0.5 },
    orrinpair: { z: 1100, L: 2450, seed: 5.2, radar: { r: 2400 }, most: 4, guns: 1.1 },
    lonerock: { z: 2400, L: 1900, seed: 0.6 },
  },
  // No coast. The missile boats run south towards the two ships lying together.
  m14: {
    open: true,
    route: passage(29000),
    hunter1: { L: 500, z: -6600, heading: 1.52, moves: true, radar: { r: 1800 }, most: 3, guns: 0.9, tough: 1 },
    hunter2: { L: 250, z: -7200, heading: 1.5, moves: true, radar: { r: 1800 }, most: 3, guns: 0.9, tough: 1 },
    meeting: { L: 700, z: 600, heading: 1.2 },
    oldboat: { L: 670, z: 640, heading: 1.2 },
  },
};
// A story mission with its numbers filled in, ready for startRun().
export function placed(mission) {
  const P = PLACES[mission.id];
  if (!P) return null; // written, but not built yet
  return {
    ...mission,
    route: P.route,
    open: P.open,
    isle: P.isle,
    threats: [...(mission.threats || []), ...(P.answer || [])],
    targets: mission.targets.map(t => {
      const s = { ...KINDS[t.kind], ...P[t.id], ...t };
      if (t.dummy || t.friendly) delete s.radar, delete s.guns; // nothing aboard to shoot with
      if (t.extraguns) Object.assign(s, { guns: (s.guns || 0) * 1.35 || 0.4, shells: (s.shells || 0.15) * 1.3 });
      if (t.alert) s.farShells = true;
      return s;
    }),
  };
}
