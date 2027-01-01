// Ships that can be targets. Models are assets/models/<key>.glb, built by tools/blender/fleet.py.
// long, wide, high: the hull a missile can hit, in metres. speed: metres a second when a mission says only "moves: true".
export const HULLS = {
  destroyer: { name: 'Destroyer', long: 168, wide: 17, high: 17, speed: 8 },
  frigate: { name: 'Frigate', long: 134, wide: 14, high: 14, speed: 8 },
  flagship: { name: 'Command ship', long: 174, wide: 17.6, high: 22, speed: 8 },
  hunter: { name: 'Missile boat', long: 55, wide: 8, high: 8, speed: 12 },
  barge: { name: 'Barge in disguise', long: 150, wide: 16, high: 15, speed: 0 },
  salvage: { name: 'Salvage ship', long: 80, wide: 14.8, high: 15, speed: 3 },
  sweeper: { name: 'Minesweeper', long: 56, wide: 9.4, high: 10, speed: 5 },
  boat: { name: 'Small missile boat', long: 72, wide: 12, high: 12, speed: 0 },
  // Eastern ships, for the Western side to shoot at. like: the model she borrows until her own is built.
  cruiser: { name: 'Cruiser', long: 186, wide: 20.8, high: 20, speed: 8 },
  patrol: { name: 'Patrol ship', long: 104, wide: 12.6, high: 14, speed: 8, like: 'frigate' },
  raider: { name: 'Missile boat', long: 56, wide: 10.2, high: 10, speed: 12, like: 'hunter' },
  tender: { name: 'Tender', long: 92, wide: 15, high: 15, speed: 4, like: 'salvage' },
  launchbarge: { name: 'Launch barge', long: 68, wide: 13, high: 8, speed: 2, like: 'barge' },
};
// Which hull plays which target in the campaign, by target id. A target may also just say "model".
const CAST = {
  marl1: 'barge',
  marl2: 'destroyer',
  marl3: 'frigate',
  marl4: 'barge',
  blueship: 'flagship',
  lead: 'flagship',
  left: 'frigate',
  right: 'destroyer',
  friend: 'salvage',
  harl1: 'destroyer',
  harl2: 'destroyer',
  sweeper: 'sweeper',
  hunter1: 'hunter',
  hunter2: 'hunter',
  meeting: 'flagship',
  oldboat: 'boat',
};
export const modelOf = t => t.model || CAST[t.id] || (t.dummy ? 'barge' : t.friendly ? 'salvage' : 'destroyer');
