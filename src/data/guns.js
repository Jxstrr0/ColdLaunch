// The ship's own guns. Every number is invented for play.
// speed: metres a second. spread: how far shells wander, in radians. life: seconds before a shell burns out.
// heat: how much one shell adds (1 is too hot to fire). cool: how much is lost a second. turn: radians a second.
// down, up: how far the barrels tip. arc: how far a mount turns either side of where it faces.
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
