// Things that come at the ship. Every number is invented for play.
// speed: metres a second. hp: shells it takes to stop. size: how close a shell must pass to count, in metres (kinder than
// it looks). hurt: hull lost if it gets through. low: height it keeps over water. top: height it climbs to before it dives.
// weave: how far it swings from side to side, in metres, once it is close.
export const THREATS = {
  skimmer: { name: 'Low missile', speed: 120, hp: 3, size: 3.6, hurt: 2, low: 7, weave: 9 },
  diver: { name: 'High missile', speed: 135, hp: 3, size: 4, hurt: 2, top: 420, weave: 6 },
  fast: { name: 'Fast low missile', speed: 175, hp: 3, size: 4, hurt: 2, low: 9, weave: 4 },
  // A practice target. It flies past the ship and does no harm.
  drone: { name: 'Practice drone', speed: 65, hp: 2, size: 4, hurt: 0, low: 45, weave: 12, pass: 170 },
  // The biggest Eastern missile, on its way to have a look. It goes right over and does no harm. on: what the radio hears.
  passer: { name: 'Very fast, very big', on: 'passer', speed: 260, hp: 14, size: 5, hurt: 0, low: 48, weave: 0, pass: 12 },
};
