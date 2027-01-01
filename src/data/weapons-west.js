// The Western missile parts, in the same shape as the Eastern ones in weapons.js. Every part and number is invented for play.
//
// The East builds big, fast and heavy. The West builds small, slow and exact: lighter bodies, weaker warheads, longer legs,
// and electronics that do by themselves what an Eastern part needs a button for. Each gadget still answers ONE defence.
// Run node tools/tree.mjs blue after changing any number here.
//
//   as     it follows the same flight rules as this Eastern part id (see is() in weapons.js)
//   sly    how hard it is for radar and guns to hold on to
//   asks   it goes by what the ship calls each contact (tag on a target), not by what it sees
//   err, drift   how far off an unclear camera's idea of the target is (metres), and how much it pulls to one side
export const WEST = {
  frame: [
    { id: 'drover', name: 'Bailiff', kg: 0, hatch: 'any', base: 27, limit: 64, push: 800, legs: 1.1, cost: 0, say: 'Small and light. Short legs' },
    { id: 'tollgate', name: 'Wayfarer', kg: 0, hatch: 'long', base: 52, limit: 92, push: 1950, legs: 10, sly: 4.5, cost: 0, story: true, needs: ['pilot'], say: 'Slim, slow and very long-legged. Needs a long hatch' },
    { id: 'kingbolt', name: 'Magistrate', kg: 0, hatch: 'big', base: 96, limit: 112, push: 3600, legs: 17, sly: 11, cost: 0, story: true, needs: ['tollgate', 'maps'], say: 'Angled all over, so radar slides off it. It thinks for itself' },
  ],
  motor: [
    { id: 'rocket', name: 'Rocket', kg: 16, burn: 20, cost: 0, say: 'Short legs, and you carry plenty' },
    { id: 'jet', name: 'Small jet', kg: 28, burn: 38, push: 0.9, trail: 0.35, cost: 0, say: 'Slower, and flies nearly twice as far, but you carry few' },
    { id: 'cool', name: 'Cool jet', kg: 40, burn: 42, push: 0.8, sly: 1.8, trail: 0.1, cost: 22, needs: ['kingbolt'], fits: ['kingbolt'], beats: 'Radar, far out', say: 'Hidden until it is nearly there. Slow, so guns get a long look' },
  ],
  head: [
    { id: 'plain', name: 'Standard', kg: 12, punch: 1, cost: 0, say: 'Fine for dishes and guns' },
    { id: 'hard', name: 'Hard nose', kg: 25, punch: 1, breaks: 1, cost: 3, beats: 'Concrete', say: 'Goes in through a concrete roof, then bursts' },
    { id: 'scatter', name: 'Scatter', kg: 19, punch: 1, near: 30, cost: 6, needs: ['pilot'], beats: 'Near misses', say: 'Covers a whole yard. Useless on concrete' },
    { id: 'double', name: 'Two-stage', kg: 41, punch: 2, breaks: 2, cost: 12, needs: ['hard', 'tollgate'], fits: ['tollgate', 'kingbolt'], beats: 'Buried bunkers', say: 'The first stage opens the roof for the second. Heavy' },
  ],
  fins: [
    { id: 'trim', name: 'Trim', kg: 5, turn: 1, drag: 1, cost: 0, say: 'Slick, but slow to turn' },
    { id: 'broad', name: 'Broad', kg: 10, turn: 1.75, drag: 1.13, cost: 2, say: 'Turns hard enough to dodge' },
    { id: 'tabs', name: 'Jet tabs', kg: 13, turn: 2.2, dead: 1, drag: 1.03, cost: 7, needs: ['broad', 'pilot'], say: 'Turns hardest of all, until the motor stops' },
  ],
  eye: [
    { id: 'tube', as: 'old', name: 'TV tube', kg: 0, see: 480, err: 80, drift: 0.03, cost: 0, say: 'The picture rolls and smears. Only roughly knows the target' },
    { id: 'zoom', clear: true, name: 'Zoom camera', kg: 3, see: 950, wide: 0.45, cost: 4, say: 'Clear picture from further off, but it only looks straight ahead' },
    { id: 'ear', name: 'Radar ear', kg: 6, see: 1500, hears: true, err: 80, drift: 0.03, cost: 8, needs: ['zoom', 'pilot'], beats: 'Jamming', say: 'Homes on anything that transmits. Deaf to everything else' },
    { id: 'scene', as: 'match', clear: true, name: 'Scene matcher', kg: 8, see: 560, cost: 10, needs: ['zoom', 'maps'], beats: 'Decoys', say: 'Compares what it sees with a photograph. Only works up close' },
  ],
  gadget: [
    { id: 'bare', as: 'none', name: 'Empty', kg: 0, cost: 0, say: 'Saves weight' },
    { id: 'keeper', as: 'hug', name: 'Height keeper', kg: 7, cost: 3, beats: 'Radar', say: 'Let go down low and it holds itself just off the ground' },
    { id: 'noise', name: 'Noise box', kg: 10, cost: 3, uses: 1, beats: 'Missiles', say: 'Seven seconds of noise. Nothing can hold on to you in it' },
    { id: 'jink', name: 'Jinker', kg: 9, cost: 4, beats: 'Guns', say: 'Throws itself about when guns open up. You do nothing' },
    { id: 'wire', as: 'link', name: 'Trailing wire', kg: 8, cost: 4, fits: ['drover'], beats: 'Jamming', say: 'Your picture comes down a wire, so noise cannot touch it' },
  ],
  brain: [
    { id: 'stick', as: 'hand', name: 'By hand', kg: 0, stage: 1, cost: 0, say: 'You steer it the whole way' },
    { id: 'pilot', as: 'auto', name: 'Autopilot', kg: 3, stage: 2, cost: 0, story: true, say: 'Flies itself, a bit off. You correct it, several at once' },
    { id: 'maps', as: 'route', name: 'Map reader', kg: 6, stage: 3, cost: 0, story: true, needs: ['pilot', 'tollgate'], fits: ['tollgate', 'kingbolt'], say: 'You draw the route and the destination. It reads the land on the way' },
    { id: 'net', as: 'pack', asks: true, name: 'Talker', kg: 8, stage: 4, cost: 0, story: true, needs: ['maps', 'kingbolt'], fits: ['tollgate', 'kingbolt'], say: 'They tell each other what they see, and ask the ship what it is' },
  ],
};
