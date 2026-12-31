// Missile parts, as data. Every part and number is invented for play. Nothing here describes a real weapon.
//
// A build is one id per slot. A slot a build doesn't name uses that slot's first part, so old saves keep working.
// The rule that keeps the game honest: each gadget answers ONE kind of defence.
// Run node tools/tree.mjs after changing any number here.
//
//   cost   data to research it (0 = you start with it)      needs  part ids you must know first
//   fits   which missiles can carry it (none = all)         beats  the defence it answers, shown on the tree
//   story  the campaign hands it over when its time comes, so it is never for sale
export const PARTS = {
  // The body: which missile this is. "base" is its own weight, "limit" is what the parts may add up to.
  frame: [
    { id: 'rubanok', name: 'Kolun', kg: 0, hatch: 'any', base: 32, limit: 80, push: 960, legs: 1, cost: 0, say: 'Small and plentiful. Short legs' },
    { id: 'topolka', name: 'Verstak', kg: 0, hatch: 'long', base: 60, limit: 116, push: 2700, legs: 8, sly: 4.5, cost: 0, story: true, needs: ['auto'], say: 'Crosses the horizon. Needs a long hatch' },
    { id: 'kochan', name: 'Zhernov', kg: 0, hatch: 'tube', base: 120, limit: 150, push: 6200, legs: 16, sly: 7, cost: 0, story: true, needs: ['topolka', 'route'], say: 'Huge, with very long legs. It thinks for itself' },
  ],
  motor: [
    { id: 'std', name: 'Standard', kg: 20, burn: 19, cost: 0, say: 'Short legs, and you carry plenty' },
    { id: 'long', name: 'Long burn', kg: 34, burn: 32, cost: 0, say: 'Flies half again as far, but you carry few' },
    { id: 'ram', name: 'Ram engine', kg: 58, burn: 17, push: 3.6, floor: 120, cost: 22, needs: ['kochan'], fits: ['kochan'], beats: 'Everything slow', say: 'Too fast to catch, but it cannot fly low or turn tight' },
  ],
  head: [
    { id: 'light', name: 'Light', kg: 15, punch: 1, cost: 0, say: 'Fine for dishes and guns' },
    { id: 'heavy', name: 'Heavy', kg: 34, punch: 2, breaks: 1, cost: 3, beats: 'Concrete', say: 'Breaks concrete, if it lands on the roof' },
    { id: 'burst', name: 'Wide burst', kg: 24, punch: 1, near: 30, cost: 6, needs: ['auto'], beats: 'Near misses', say: 'Close is good enough. Useless on concrete' },
    { id: 'deep', name: 'Roof breaker', kg: 52, punch: 3, breaks: 2, cost: 12, needs: ['heavy', 'topolka'], fits: ['topolka', 'kochan'], beats: 'Buried bunkers', say: 'Goes through anything from above. Very heavy' },
  ],
  fins: [
    { id: 'small', name: 'Small', kg: 6, turn: .95, drag: 1, cost: 0, say: 'Slick, but slow to turn' },
    { id: 'big', name: 'Big', kg: 12, turn: 1.7, drag: 1.14, cost: 2, say: 'Turns hard enough to dodge' },
    { id: 'vane', name: 'Jet vanes', kg: 16, turn: 2.3, dead: .9, drag: 1.04, cost: 7, needs: ['big', 'auto'], say: 'Turns hardest of all, until the motor stops' },
  ],
  eye: [
    { id: 'old', name: 'Old camera', kg: 0, see: 520, cost: 0, say: 'Grainy, drifts, only roughly knows the target' },
    { id: 'sharp', clear: true, name: 'Sharp camera', kg: 3, see: 800, cost: 4, say: 'Clear picture, holds true, shows how low is low enough' },
    { id: 'heat', clear: true, name: 'Heat eye', kg: 6, see: 900, cost: 7, needs: ['sharp', 'auto'], beats: 'Targets that move', say: 'Finds warm things from far off. A lit stove fools it' },
    { id: 'match', clear: true, name: 'Picture matcher', kg: 9, see: 620, cost: 10, needs: ['sharp', 'route'], beats: 'Dummies', say: 'Knows the real one from a fake, but only up close' },
  ],
  gadget: [
    { id: 'none', name: 'Empty', kg: 0, cost: 0, say: 'Saves weight' },
    { id: 'hug', name: 'Ground hugger', kg: 9, cost: 3, beats: 'Radar', say: 'Let go down low and it follows the land' },
    { id: 'decoy', name: 'Decoys', kg: 12, cost: 3, uses: 2, beats: 'Missiles', say: 'Two bursts that fool their missiles' },
    { id: 'kick', name: 'Kick', kg: 16, cost: 4, uses: 1, beats: 'Guns', say: 'One big shove, for outrunning guns' },
    { id: 'link', name: 'Clean link', kg: 8, cost: 4, beats: 'Jamming', say: 'Your picture and your hands get through the noise' },
  ],
  // Who flies it. This is the spine of the tree: each one changes your job.
  brain: [
    { id: 'hand', name: 'By hand', kg: 0, stage: 1, cost: 0, say: 'You steer it the whole way' },
    { id: 'auto', name: 'Autopilot', kg: 4, stage: 2, cost: 0, story: true, say: 'Flies itself, a bit off. You correct it, several at once' },
    { id: 'route', name: 'Route keeper', kg: 7, stage: 3, cost: 0, story: true, needs: ['auto', 'topolka'], fits: ['topolka', 'kochan'], say: 'You draw the route and the destination. It does the rest' },
    { id: 'pack', name: 'Pack mind', kg: 10, stage: 4, cost: 0, story: true, needs: ['route', 'kochan'], fits: ['topolka', 'kochan'], say: 'They share what they see. One looks, the others stay low' },
  ],
};

export const SLOTS = { frame: 'Missile', motor: 'Motor', head: 'Warhead', fins: 'Fins', eye: 'Eye', gadget: 'Extra', brain: 'Guidance' };
// The heaviest set of parts the small missile can lift, in kg. Use limit(build) for any missile.
export const LIMIT = 80;
// Past this many metres from where it was fired, your picture and your hands no longer reach a missile.
export const LINK = 4500;
// The first part of every slot costs nothing, and so does anything else marked cost 0, unless the story brings it.
export const BASIC = Object.fromEntries(Object.keys(PARTS).map(s => [s, PARTS[s][0].id]));
export const STARTER = Object.values(PARTS).flat().filter(p => !p.cost && !p.story).map(p => p.id);

export const part = (slot, id) => PARTS[slot].find(p => p.id === id) || PARTS[slot][0];
export const weight = b => Object.keys(PARTS).reduce((a, s) => a + (part(s, b[s]).kg || 0), 0);
export const limit = b => part('frame', b.frame).limit;
// Guidance stage: 1 by hand, 2 corrected, 3 planned, 4 pack.
export const stageOf = b => part('brain', b.brain).stage;
// What the whole missile weighs, how hard its motor pushes, for how long, and how much of the weight is fuel.
export function power(b) {
  const F = part('frame', b.frame),
    M = part('motor', b.motor);
  return { mass: F.base + weight(b), push: F.push * (M.push || 1), burn: M.burn * F.legs, fuel: F.base / 4 };
}
// What stops this build from flying, in plain words. Empty means it is ready. h is the hatch, if you have one in mind.
export function faults(b, h) {
  const F = part('frame', b.frame),
    over = weight(b) - F.limit,
    out = over > 0 ? [`${over} kg too heavy`] : [];
  for (const s in PARTS) {
    const p = part(s, b[s]);
    if (p.fits && !p.fits.includes(F.id)) out.push(`${p.name} does not fit the ${F.name}`);
  }
  if (h && F.hatch !== 'any' && !h[F.hatch]) out.push(`${F.name} needs a ${F.hatch === 'long' ? 'long hatch' : 'big tube'}`);
  return out;
}
