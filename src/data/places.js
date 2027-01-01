// Where each mission happens and how hard its targets fight. The words are in campaign/; the numbers are here.
//
// The coast runs along z, with the sea on the low-x side. Each target sits L metres up its own inlet, and the inlets sit
// about 1300 m apart along z. seed changes the shape of an inlet.
// radar.r: how far it sees. most: how many missiles it sends at one of yours. guns: how fierce they are.
// armour: only a heavy warhead from above gets through. shells: chance that each shell hits the ship
// close in, once they have found the range (see shore() in sim/mission.js).
const KINDS = {
  radar: { radar: { r: 1700 } },
  bunker: { guns: 1, armour: true, shells: 0.24 },
  nest: { radar: { r: 2100 }, most: 3, guns: 0.95, shells: 0.22 },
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
    corranguns: { z: 1250, L: 2350, seed: 4.4, shells: 0.18, ridge: { ...RIDGE, x: 1600 } },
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

  // ---- The Western side ----
  // What was never going to shoot back sinks with one hit (tough: 1), so a choice is made by the first missile, not the second.
  w1: { route: pass(1300), velnik: { z: 0, L: 1900, seed: 2.1 }, barn: { z: 1300, L: 1950, seed: 4.8 } },
  w2: { route: pass(1300), kosta: { z: 900, L: 2050, seed: 1.6 }, kostamast: { z: 450, L: 2000, seed: 3.1, radar: { r: 450 } } },
  // Three ships at anchor off the mud, a good way apart.
  w3: {
    route: pass(1300, -1600),
    guardn: { L: 330, z: 0, heading: 1.5, radar: { r: 1500 }, most: 2, guns: 0.45, tough: 1, shells: 0.11 },
    tender: { L: 430, z: 650, heading: 1.8, tough: 1 },
    guards: { L: 360, z: 1300, heading: 1.62, radar: { r: 1500 }, most: 2, guns: 0.45, tough: 1, shells: 0.11 },
  },
  w4: {
    // Well out while there are ships inshore, then close in for the guns, which are a long way up behind their ridge.
    route: [[-2100, -1300], [-1300, -500], [-1150, 500], [-50, 1250], [-50, 1950], [-700, 2600], [-1600, 3300]],
    spotter: { L: 240, z: 0, heading: 1.5, radar: { r: 1700 }, most: 2, guns: 0.45, tough: 1, shells: 0.1 },
    ryabina: { L: 120, z: 700, heading: 1.3, tough: 1 },
    ridgeguns: { z: 1450, L: 2350, seed: 4.4, guns: 0.48, shells: 0.15, ridge: { ...RIDGE, x: 1600 } },
    owncabin: { z: 2650, L: 1900, seed: 1.9 },
  },
  // Two barges under way close to the shore. Aim ahead of them.
  w5: {
    route: standOff(8000, -600, 2200),
    answer: [reply('barge2', 'skimmer', 3), reply('barge1', 'skimmer', 3, 'target-hit', 'barge2')],
    barge1: { L: 260, z: -900, heading: 1.57, radar: { r: 1700 }, most: 2, guns: 0.8, tough: 1 },
    barge2: { L: 340, z: 600, heading: 1.57, radar: { r: 1700 }, most: 2, guns: 0.8, tough: 1 },
    jetty: { z: 2700, L: 1100, seed: 2.4 },
  },
  // Open sea. The two that zigzag are close together, and the slow one is well away from them.
  w6: {
    open: true,
    route: [[-7000, 3600], [-5800, 1700], [-3700, -500], [-3500, -2300], [-5400, -4100]],
    answer: [reply('tarl1', 'skimmer', 5), reply('tarl2', 'diver', 4, 'target-hit', 'tarl1')],
    tarl1: { course: [[1700, 900], [-1700, -1500], [700, -2900]], tough: 1, guns: 5 },
    tarl2: { course: [[2300, -500], [-1100, -2500], [1000, -3800]], tough: 1, guns: 5 },
    tug: { L: -300, z: 2700, heading: -0.7, tough: 1 },
  },
  // Our own jammer is in the middle, and its noise reaches the straight lines to both of theirs.
  w7: {
    route: standOff(9000, -600, 2000),
    answer: [reply('redship', 'skimmer', 4), reply('ostrapair', 'diver', 3, 'target-hit', 'ostra')],
    ostra: { z: -1150, L: 2000, seed: 1.1, radar: { r: 2200 }, most: 3, back: 1900 },
    tarnours: { z: 250, L: 1700, seed: 3.3, jamr: 1520 },
    ostrapair: { z: 1650, L: 1950, seed: 5.6, back: 1900 },
    redship: { course: [[-400, 3300], [-1000, 5600], [-1900, 4200]] },
  },
  // Two escorts go round and round a ship that is hardly moving. A missile that opens its eye too soon may see the wrong one.
  w8: {
    open: true,
    route: [[-7600, -3200], [-6400, -1400], [-4300, 900], [-4100, 2700], [-6000, 4500]],
    answer: [reply('esc1', 'skimmer', 6), reply('esc2', 'diver', 5, 'target-hit', 'esc1'), reply('esc1', 'skimmer', 5, 'target-hit', 'esc2')],
    esc1: { course: [[-1500, 1200], [0, 2800], [1500, 1200], [0, -400]], guns: 3 },
    esc2: { course: [[1500, 1200], [0, -400], [-1500, 1200], [0, 2800]], guns: 3 },
    towing: { L: 0, z: 1200, heading: 0.7, tough: 1 },
  },
  // So far out that only the big missile gets there.
  w9: {
    route: passage(39000),
    vetrinfake: { z: -430, L: 2430, seed: 1.2 },
    vetrin: { z: 0, L: 2450, seed: 2.2, radar: { r: 1300 }, twin: true, most: 3, guns: 1 },
    weather: { z: 450, L: 2600, seed: 3.3 },
  },
  // Everybody is heading north. Two of ours are in front, and two of theirs are catching up.
  w10: {
    route: passage(27000),
    ours2: { L: 420, z: -400, heading: -1.57, tough: 1 },
    ours1: { L: 240, z: 500, heading: -1.57, tough: 1 },
    fast1: { L: 180, z: 2700, heading: -1.57, radar: { r: 1800 }, most: 3, guns: 0.9, tough: 1 },
    fast2: { L: 260, z: 3500, heading: -1.57, radar: { r: 1800 }, most: 3, guns: 0.9, tough: 1 },
  },
  w11: {
    route: passage(27000),
    relay: { z: 0, L: 2200, seed: 1.9, radar: { r: 1500 }, most: 2, guns: 0.4 },
    records: { z: 190, L: 2200, beside: 'relay' },
    relaypair: { z: 1250, L: 2450, seed: 5.2, radar: { r: 2400 }, most: 4, guns: 1.1 },
  },
  // Stopped, or as good as. Theirs is a long way west, ours are coming from the north.
  w12: {
    open: true,
    pace: 0.15,
    route: [[-3000, 0], [-2990, 300], [-2985, 500], [-2985, 700], [-2990, 900], [-3000, 1150]],
    mine1: { L: -1500, z: -14500, heading: 1.62, tough: 1 },
    mine2: { L: -2300, z: -15300, heading: 1.6, tough: 1 },
    starlast: { L: -27000, z: 3000, heading: 0.2, tough: 1 },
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
    pace: P.pace, // how much of her usual speed she makes, on a day she is hardly moving
    threats: [...(mission.threats || []), ...(P.answer || [])],
    targets: mission.targets.map(t => {
      const s = { ...KINDS[t.kind], ...P[t.id], ...t };
      if (t.dummy || t.friendly || t.unarmed) delete s.radar, delete s.guns; // nothing aboard to shoot with
      if (t.extraguns) Object.assign(s, { guns: (s.guns || 0) * 1.35 || 0.4, shells: (s.shells || 0.15) * 1.3 });
      if (t.alert) s.farShells = true;
      return s;
    }),
  };
}
