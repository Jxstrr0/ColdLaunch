// Proving grounds: one target per thing the tech tree has to answer. tools/tree.mjs checks the balance on these, and missions
// can copy the fields. from is where the ship lies, in metres along x (the coast starts near 500).
//
// What a target can have, besides what the first mission uses (radar, most, guns, armour, ridge, shells):
//   jams   metres its jamming reaches (true = 1000)        twin   true: it can only fight one of your missiles at a time
//   dummy  true: a fake. hot (0 to 1.2) is how warm it is   tough  hits it takes (a heavy warhead counts as 2, a roof breaker 3)
//   moves  metres a second along the coast (true = 7)       armour 2 = buried deep, only a roof breaker gets in
//   wants  what a sensible player would bring, so the check can see how often a good idea works
//   off    metres the report is wrong by
export const PROVING = [
  { id: 'radar', stage: 2, name: 'Radar post', from: 0, sites: [{ id: 'a', kind: 'radar', L: 1900, seed: 1, radar: { r: 1700 } }] },
  { id: 'bunker', stage: 2, name: 'Bunker', from: 0, sites: [{ id: 'a', kind: 'bunker', L: 2050, seed: 2.7, guns: 1, armour: true }] },
  {
    id: 'nest',
    stage: 2,
    name: 'Past the ridge',
    from: 0,
    sites: [{ id: 'a', kind: 'nest', L: 2600, seed: 4.4, ridge: { x: 1780, h: 88, w: 210 }, radar: { r: 2100 }, most: 3, guns: 0.95 }],
  },
  { id: 'jammer', stage: 2, name: 'Jamming post', from: 0, sites: [{ id: 'a', kind: 'radar', L: 2500, seed: 3.1, jams: 900, guns: 0.9 }] },
  {
    id: 'twins',
    stage: 2,
    name: 'Twin batteries',
    from: 0,
    sites: [{ id: 'a', kind: 'radar', L: 2600, seed: 5.2, radar: { r: 2300 }, twin: true, guns: 1.3, tough: 2 }],
  },
  {
    id: 'station',
    stage: 3, wants: { eye: ['match'], way: ['low', 'top'] },
    name: 'Far station',
    from: -4400,
    sites: [
      { id: 'a', kind: 'radar', L: 2300, seed: 1.9, ridge: { x: 1400, h: 95, w: 230 }, radar: { r: 3200 }, most: 3, twin: true, guns: 0.8, off: 120 },
      { id: 'b', kind: 'radar', dummy: true, z: 420, L: 2200, seed: 0.6 },
      { id: 'c', kind: 'radar', dummy: true, z: -460, L: 2420, seed: 2.8 },
    ],
  },
  {
    id: 'runner',
    stage: 3, wants: { way: ['low', 'top'] },
    name: 'Supply ship',
    from: -6300,
    sites: [{ id: 'a', kind: 'ship', L: 150, seed: 0.4, moves: 9, radar: { r: 1500 }, guns: 1.5, off: 50 }],
  },
  { id: 'vault', stage: 3, wants: { head: ['deep'], way: ['top'] }, name: 'Buried depot', from: -4400, sites: [{ id: 'a', kind: 'bunker', L: 2400, seed: 2.2, armour: 2, guns: 1, off: 40 }] },
  {
    id: 'hush',
    stage: 3, wants: { gadget: ['link'], way: ['low', 'top'] },
    name: 'Far jammer',
    from: -4400,
    sites: [{ id: 'a', kind: 'radar', L: 2300, seed: 3.1, jams: 2200, guns: 0.9, off: 90 }],
  },
  {
    id: 'fort',
    stage: 4, wants: { eye: ['match'], head: ['heavy', 'deep'], way: ['low', 'top'] },
    name: 'Harbour fortress',
    from: -7200,
    sites: [
      { id: 'a', kind: 'nest', L: 2500, seed: 4, radar: { r: 4200 }, twin: true, guns: 1.6, tough: 4, off: 200 },
      { id: 'b', kind: 'nest', dummy: true, hot: 0.9, z: 430, L: 2380, seed: 1.2 },
      { id: 'c', kind: 'nest', dummy: true, hot: 1.1, z: -440, L: 2620, seed: 3.3 },
    ],
  },
];
// One proving target as a mission the normal runner can sail.
export const provingMission = p => ({
  id: 'proving-' + p.id,
  side: 'red',
  kit: { kind: 'Test barge', speed: 0, hull: 6, hatches: Array.from({ length: 6 }, (_, i) => ({ x: i * 3, z: 0, long: true, tube: true })) },
  route: [
    [p.from, 0],
    [p.from, 9000],
  ],
  targets: p.sites.map((s, i) => ({ z: 0, name: p.sites.length > 1 ? `Contact ${'one two three'.split(' ')[i]}` : p.name, must: !s.dummy, ...s })),
  radio: [],
});
