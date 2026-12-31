// Missile parts. Every number is invented for play.
// A build is one id per slot: { motor, head, fins, eye, gadget }. A slot a build doesn't name uses that slot's first part,
// so new slots can be added here without breaking old saves.
export const PARTS = {
  motor: [
    { id: 'std', name: 'Standard', kg: 20, burn: 19, cost: 0, say: 'Short legs, and you carry plenty' },
    {
      id: 'long',
      name: 'Long burn',
      kg: 34,
      burn: 32,
      cost: 0,
      say: 'Flies half again as far, but you carry few',
    },
  ],
  head: [
    { id: 'light', name: 'Light', kg: 15, cost: 0, say: 'Fine for dishes and guns' },
    { id: 'heavy', name: 'Heavy', kg: 34, cost: 2, say: 'Breaks concrete, if it lands on the roof' },
  ],
  fins: [
    { id: 'small', name: 'Small', kg: 6, turn: 0.95, drag: 1, cost: 0, say: 'Slick, but slow to turn' },
    { id: 'big', name: 'Big', kg: 12, turn: 1.7, drag: 1.14, cost: 1, say: 'Turns hard enough to dodge' },
  ],
  eye: [
    { id: 'old', name: 'Old camera', kg: 0, cost: 0, say: 'Grainy, drifts, only roughly knows the target' },
    {
      id: 'sharp',
      name: 'Sharp camera',
      kg: 3,
      cost: 3,
      say: 'Clear picture, holds true, shows how low is low enough',
    },
  ],
  gadget: [
    { id: 'none', name: 'Empty', kg: 0, cost: 0, say: 'Saves weight' },
    { id: 'hug', name: 'Ground hugger', kg: 9, cost: 2, say: 'Let go down low and it follows the land' },
    { id: 'decoy', name: 'Decoys', kg: 12, cost: 2, uses: 2, say: 'Two bursts that fool their missiles' },
    { id: 'kick', name: 'Kick', kg: 16, cost: 3, uses: 1, say: 'One big shove, for outrunning guns' },
  ],
};
export const SLOTS = { motor: 'Motor', head: 'Warhead', fins: 'Fins', eye: 'Camera', gadget: 'Extra' };
// The heaviest set of parts a hatch can throw, in kg.
export const LIMIT = 80;
// What you own on day one.
export const STARTER = ['std', 'long', 'light', 'small', 'none', 'old'];
export const BASIC = { motor: 'std', head: 'light', fins: 'small', eye: 'old', gadget: 'none' };

export const part = (slot, id) => PARTS[slot].find(p => p.id === id) || PARTS[slot][0];
export const weight = b => Object.keys(PARTS).reduce((a, s) => a + (part(s, b[s]).kg || 0), 0);
