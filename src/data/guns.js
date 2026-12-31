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
// the ids you own. Defence is brief in act one and grows until, late on, it is what you do while your missiles fly.
export const FITS = [
  { id: 'director', name: 'Gun director', stage: 1, cost: 3, needs: [], say: 'Marks where to aim, and holds steady in a swell' },
  { id: 'drill', name: 'Gun drill', stage: 1, cost: 2, needs: [], say: 'Your crew shoots straighter when you are busy' },
  { id: 'sam1', name: 'Short-range interceptors', stage: 3, cost: 0, needs: [], say: 'Missiles that stop missiles. Tap a threat on the scope to launch one' },
  { id: 'loaders', name: 'Extra interceptors', stage: 3, cost: 4, needs: ['sam1'], say: 'Half as many again in the launchers' },
  { id: 'sam2', name: 'Long-range interceptors', stage: 4, cost: 6, needs: ['sam1'], say: 'Reaches far out, before they can crowd you' },
];
