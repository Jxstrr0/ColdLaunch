// Ships you can serve on. The bow points along +x, in metres from the ship's middle.
// hatches: where each launch hatch sits. long ones take the big motor.
const row = (n, x, long) =>
  Array.from({ length: n }, (_, i) => ({ x: x + (i >> 1) * 3.2, z: i % 2 ? 1.4 : -1.4, long }));
export const SHIPS = {
  missileboat: { kind: 'Small missile boat', speed: 15, hull: 6, hatches: [...row(4, 11.5, false), ...row(2, 17.9, true)] },
};
