// The row of hatch buttons, used by the workshop and on the ship.
import { game } from '../game.js';
import { part } from '../data/weapons.js';
const STATE = { opening: 'Firing', empty: 'Empty', loading: 'Loading' };
export const hatchButtons = run =>
  `<div class="row hatches${run.hatches.length > 8 ? ' many' : ''}">${run.hatches
    .map(
      (h, i) =>
        `<button data-h="${i}" class="${i === game.hatch ? 'on' : ''} ${h.long ? 'long' : ''}" ${h.state === 'ready' ? '' : 'disabled'} aria-label="Hatch ${i + 1}, ${h.long ? 'long' : 'short'}">${h.long ? 'Long' : 'Short'}<small>${STATE[h.state] || part('head', h.b.head).name}</small></button>`,
    )
    .join('')}</div>`;
