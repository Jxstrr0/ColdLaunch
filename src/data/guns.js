// The ship's own guns. Every number is invented for play.
// speed: metres a second. spread: how far shells wander, in radians. life: seconds before a shell burns out.
// heat: how much one shell adds (1 is too hot to fire). cool: how much is lost a second. turn: radians a second.
// down, up: how far the barrels tip. arc: how far a mount turns either side of where it faces,
// unless something aboard is in its way (data/ships.js).
export const GUNS = {
  twin: {
    name: 'Twin autocannon',
    rate: 12,
    speed: 620,
    drop: 5,
    spread: 0.0042,
    life: 2.1,
    heat: 0.024,
    cool: 0.3,
    turn: 2,
    down: -0.14,
    up: 1.35,
    arc: 2.45,
    rounds: 480,
  },
};
// The Western gun: one fast barrel, and the same shells in the air, so neither side is better defended. apart: metres between barrels.
GUNS.rapid = { ...GUNS.twin, name: 'Rapid-fire gun', apart: 0 };
// What you aim with. lead: marks where to aim, worked out for you. steady: how much of the ship's roll it takes out.
export const SIGHTS = {
  ring: { name: 'Ring sight', lead: false, steady: 0.35, say: 'A steel ring. Watch the tracer and walk it on' },
  director: { name: 'Gun director', lead: true, steady: 0.9, say: 'Marks where to aim, and holds steady in a swell' },
};
// Interceptors: missiles that stop missiles. The crew fires them, or you pick what they go for. They never use up the ones you attack with.
// near, far: how close and how far a threat can be, in metres. sure: how often one that gets there works. load: seconds
// between launches. cold: thrown straight out of the deck before it lights, like yours.
export const SAMS = {
  short: { name: 'Short-range', near: 260, far: 1700, speed: 330, turn: 2.6, sure: 0.6, rounds: 8, load: 3.5 },
  long: { name: 'Long-range', near: 900, far: 5000, speed: 520, turn: 1.8, sure: 0.75, rounds: 4, load: 5, cold: true },
};
// What the ship can be fitted with, bought or handed over by the story, in the same shape as a missile part. startRun gets
// the ids you own. Defence is brief in act one and grows until, late on, it is what you do while your missiles fly, so most
// of what act three has left to buy is here. Each one mends a different weakness.
export const FITS = [
  { id: 'director', name: 'Gun director', stage: 1, cost: 5, needs: [], say: 'Marks where to aim, and holds steady in a swell' },
  { id: 'drill', name: 'Gun drill', stage: 1, cost: 5, needs: [], say: 'Your crew shoots straighter when you are busy' },
  { id: 'sam1', name: 'Short-range interceptors', stage: 3, cost: 0, story: true, needs: [], say: 'Missiles that stop missiles. Tap a threat on the scope to launch one' },
  { id: 'jackets', name: 'Water jackets', stage: 3, cost: 9, needs: ['sam1'], beats: 'Hot barrels', say: 'Cooled barrels. The gun fires far longer before it is too hot' },
  { id: 'parties', name: 'Repair parties', stage: 3, cost: 8, needs: ['sam1'], beats: 'Damage', say: 'Whatever a hit knocks out is working again in half the time' },
  { id: 'loaders', name: 'Extra interceptors', stage: 3, cost: 12, needs: ['sam1'], beats: 'Running out', say: 'Half as many again in the launchers' },
  { id: 'sam2', name: 'Long-range interceptors', stage: 4, cost: 14, needs: ['sam1'], say: 'Reaches far out, before they can crowd you' },
  { id: 'fuses', name: 'Near-miss fuses', stage: 4, cost: 20, needs: ['director', 'sam1'], beats: 'Fast ones', say: 'Gun shells burst beside a target, so close is good enough' },
  { id: 'guides', name: 'Guidance radar', stage: 4, cost: 16, needs: ['sam2'], beats: 'Misses', say: 'Your interceptors hardly ever miss' },
];
