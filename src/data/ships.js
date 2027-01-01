// Ships you can serve on. The bow points along +x, in metres from the ship's middle.
// hatches: where each launch hatch sits. long ones take the big motor.
const row = (n, x, long) =>
  Array.from({ length: n }, (_, i) => ({ x: x + (i >> 1) * 3.2, z: i % 2 ? 1.4 : -1.4, long }));
// mast: how far ahead of her middle the main radar stands.
// mounts: where each autocannon sits, how high its barrels are, and which way it faces (0 is ahead). arc: how far it turns
// before her own tubes or upper works fill the sight. Between them they must cover the whole way round.
// eye: how much higher than usual the gunner's eye sits, to see over a barrel right in the middle.
// side: 'blue' for a Western ship. Without it she is red. A model is only loaded when you go aboard.
export const SHIPS = {
  boat: { kind: 'Small missile boat', speed: 15, hull: 6, mast: -4, hatches: [...row(4, 11.5, false), ...row(2, 17.9, true)],
    gun: 'twin', mounts: [{ x: 25, y: 6.65, face: 0, arc: 2.3 }, { x: -26, y: 6.95, face: Math.PI, arc: 2.1 }] },
  // The cruiser. tube: the front pair of her big angled side tubes. long, wide: her size in metres. stem: where the bow meets
  // the water. view: how much further ahead and higher than the boat's the launch camera looks.
  cruiser: {
    kind: 'Missile cruiser',
    speed: 15,
    hull: 12,
    long: 186,
    wide: 20.8,
    stem: 83,
    mast: 10.5,
    view: { ahead: 26, up: 5 },
    // Four short and six long in the foredeck, front to back in the model: hatch_0 is nearest the bridge.
    hatches: [
      ...Array.from({ length: 10 }, (_, i) => ({ x: 34 + (i >> 1) * 3.3, z: i % 2 ? 1.75 : -1.75, long: i > 3 })),
      { x: 34 + 3.3, z: -7.1, long: true, tube: true },
      { x: 34 + 3.3, z: 7.1, long: true, tube: true },
    ],
    gun: 'twin',
    mounts: [
      { x: 63.5, y: 12.3, face: 0, node: 'gun_bow' },
      { x: -56.4, y: 13.4, face: Math.PI, arc: 1.75, node: 'gun_stern' },
    ],
    // Air defence: two-armed launchers, and round lids that stay shut until late in the game.
    sams: [
      { x: 54.6, y: 11.7, face: 0, node: 'sam_fore' },
      { x: -27.5, y: 14.1, face: Math.PI, node: 'sam_aft' },
    ],
    longsams: [1, 2, 3, 4].map(n => ({ x: n < 3 ? -35.4 : -31.6, y: 9.3, z: n % 2 ? 2.7 : -2.7, node: `lrsam_${n}` })),
  },
  // The Western side's first ship. She carries and shoots what the boat does, so missions for one can be measured by the other.
  escort: {
    side: 'blue',
    kind: 'Light frigate',
    speed: 15,
    hull: 6,
    long: 96,
    wide: 12.4,
    stem: 42,
    mast: -1.2,
    view: { ahead: 6, up: 1.5 },
    hatches: [...row(4, 14.9, false), ...row(2, 21.3, true)],
    gun: 'rapid',
    mounts: [
      { x: 30.2, y: 8.7, face: 0, eye: 0.35, node: 'gun_bow' },
      { x: -29.4, y: 13.2, face: Math.PI, eye: -0.2, node: 'gun_stern' },
    ],
  },
  // The Western side's big ship, the one the East meets as HULLS.flagship. She carries what the cruiser does, all of it straight up
  // out of the deck. big: an extra large hatch, for the biggest missile.
  thornhaven: {
    side: 'blue',
    kind: 'Command ship',
    speed: 15,
    hull: 12,
    long: 174,
    wide: 17.6,
    stem: 78,
    mast: 18,
    view: { ahead: 34, up: 6 },
    hatches: [
      ...Array.from({ length: 10 }, (_, i) => ({ x: 48.2 + (i >> 1) * 3.2, z: i % 2 ? 1.45 : -1.45, long: i > 3 })),
      { x: 44.5, z: -1.75, long: true, big: true },
      { x: 44.5, z: 1.75, long: true, big: true },
    ],
    gun: 'rapid',
    mounts: [
      { x: 66, y: 12.6, face: 0, eye: 0.35, node: 'gun_bow' },
      { x: -75, y: 8.1, face: Math.PI, eye: 0.35, node: 'gun_stern' },
    ],
    sams: [
      { x: -1.2, y: 14.5, face: 0, node: 'sam_fore' },
      { x: -32, y: 24.2, face: Math.PI, node: 'sam_aft' },
    ],
    longsams: [1, 2, 3, 4].map(n => ({ x: n < 3 ? -60.8 : -67.2, y: 6.6, z: n % 2 ? -2.6 : 2.6, node: `lrsam_${n}` })),
  },
};
