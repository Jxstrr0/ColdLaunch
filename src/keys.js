// Playing with a keyboard: the same keys you would press with a thumb. Steering and the gun have their own, in input.js and
// screens/gun.js. The small letters on the desk come from data-key, and only show where there is a mouse.
import { frame } from './ui.js';
import { game, screen } from './game.js';

const find = q => [...frame.el.querySelectorAll(q)].find(b => !b.disabled && b.getClientRects().length),
  STATIONS = { m: 'missiles', f: 'fly', g: 'gun', t: 'track' };
for (const [key, id] of Object.entries(STATIONS)) {
  const tab = frame.el.querySelector(`[data-tab="${id}"]`);
  if (tab) tab.dataset.key = key.toUpperCase();
}
const photo = { click: () => import('./photo.js').then(q => game.held || q.openPhoto()) };
function press(key) {
  if (game.held) return (key === 'Escape' && find('#menu .keys .back')) || (/^(Escape|Enter)$/.test(key) && find('#menu .keys .red'));
  if (key === 'p' && !/title|trial/.test(screen.name)) return photo;
  if (screen.name === 'title' && key === 'Escape') return !find('#t-set') && (find('#t-stay, #t-back') || find('#sheet .keys .red')); // always the way back
  if (key === 'Enter') return find('#plan .red') || (!find('#plan > *') && find('#sheet .keys .red'));
  if (key === 'Escape') return find('#ch-back, #rs-close') || find('#pause');
  if (find('#plan > *')) return null;
  if (/^[0-9]$/.test(key)) return find(`[data-h="${(+key + 9) % 10}"]`); // 0 is the tenth hatch
  if (key === ' ') return game.f ? null : find('#fire');
  if (key === 'x') return find('#fast');
  if (key === 'v') return find('#looks .on + button') || find('#looks button'); // the next view along
  return STATIONS[key] && find(`[data-tab="${STATIONS[key]}"]`);
}
// On the start screen and in the menu, the up and down arrows go from one key to the next, and Enter presses it.
function walk(key) {
  const way = { ArrowDown: 1, ArrowUp: -1 }[key];
  if (!way || !(game.held || screen.name === 'title')) return false;
  const all = [...frame.el.querySelectorAll(game.held ? '#menu :is(button, input)' : '#sheet :is(button, input)')].filter(b => !b.disabled && b.getClientRects().length),
    at = all.indexOf(document.activeElement);
  all.at(at < 0 ? (way > 0 ? 0 : -1) : (at + way) % all.length)?.focus({ focusVisible: true });
  return true;
}
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('textarea')) return;
  if (walk(e.key)) return e.preventDefault();
  if (e.repeat) return;
  if (e.target.closest?.('button, input') && (e.key === ' ' || e.key === 'Enter')) return; // it presses itself
  const b = press(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  if (!b) return;
  e.preventDefault();
  b.click();
});
// A button clicked with the mouse would keep the focus, and then the space bar would press it again instead of firing.
addEventListener('click', e => e.detail && e.target.closest?.('button')?.blur());
