// The kinds of launch cell, and where their lids and rams sit. Drawn by src/world/silo.js.
// hinge: where a lid hangs, from the middle of the mouth. turn: which way it lies, 0 being ahead. ram: its foot (ahead, up, out),
// how far along the lid it pushes, how thick and how long it is. These are the numbers in silos.py.
const ram = (x, y, z, lug, r, long) => ({ x, y, z, lug, r, long }),
  KINDS = {
  red: {
    short: { cell: 'cell', lid: 'lid_s', hinge: [-1.24, 0.3], turns: [0], ram: ram(0.7, 0.13, 1.3, 0.62, 0.062, 1.12) },
    long: { cell: 'cell', lid: 'lid_l', hinge: [-1.24, 0.3], turns: [0], ram: ram(0.7, 0.13, 1.3, 0.62, 0.062, 1.12) },
    tube: { cell: 'tube', lid: 'cap', hinge: [-0.06, 2.02], turns: [0] },
  },
  blue: {
    short: { cell: 'cell', lid: 'lid_s', hinge: [-1.24, 0.17], turns: [0], ram: ram(0.62, 0.09, 1.27, 0.5, 0.042, 1.05) },
    long: { cell: 'cell', lid: 'lid_l', hinge: [-1.24, 0.17], turns: [0], ram: ram(0.62, 0.09, 1.27, 0.5, 0.042, 1.05) },
    // the biggest: two doors that part in the middle
    big: { cell: 'cell_big', lid: 'leaf', hinge: [-1.56, 0.17], turns: [Math.PI / 2, -Math.PI / 2], ram: ram(-0.25, 0.09, 1.56, 0.5, 0.05, 0.62) },
  },
};
/** The kind of cell a hatch in ships.js is. side: 'blue', or red. */
export const kindOf = (h, side = 'red') => KINDS[side][h.tube ? 'tube' : h.big ? 'big' : h.long ? 'long' : 'short'];
