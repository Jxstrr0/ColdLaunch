// A stretch of coast for trying the gun: one radar post that launches at you, no shells from shore, and a long straight leg.
export const range = threats => ({
  id: 'range',
  side: 'red',
  ship: 'boat',
  sea: 'rough',
  route: [[-600, -250], [-200, 300], [-200, 2600]],
  targets: [{ id: 'radar', kind: 'radar', name: 'Radar post', must: true, z: 0, L: 1900, seed: 1, radar: { r: 1700 } }],
  threats,
});
