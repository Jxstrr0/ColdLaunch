// The flying station: what the missile is doing, and the two things you can tell it. Steering is a drag in the window.
import { dial } from '../ui/console.js';
import { makeTape } from '../ui/tape.js';
import { floorAt } from '../sim/land.js';
import { lineTo, knows } from '../sim/flight.js';
import { part, power } from '../data/weapons.js';

// act: dive() sends it down or calls it off, use() sets off the extra.
export function pilotStation(el, act) {
  el.className = 'ps';
  el.innerHTML = `<div class="ps-dials"><div></div><div></div><div></div></div>
    <div class="ps-tape"></div>
    <div class="ps-keys"><button class="con-key" id="gad"></button><button class="con-fire" id="dive"><span>Dive on target<small></small></span></button></div>`;
  const [a, b, c] = el.querySelector('.ps-dials').children,
    height = dial(a, { label: 'Height', unit: 'metres', max: 300, big: 150, quick: true }),
    speed = dial(b, {
      label: 'Speed',
      unit: 'kilometres an hour',
      max: 800,
      big: 400,
      red: [0, 170],
      quick: true,
    }),
    fuel = dial(c, { label: 'Fuel', unit: 'percent', max: 100, big: 50, red: [0, 15], quick: true }),
    gad = el.querySelector('#gad'),
    dive = el.querySelector('#dive'),
    steep = dive.querySelector('small'),
    tape = makeTape(el.querySelector('.ps-tape'));
  dive.onclick = act.dive;
  gad.onclick = act.use;
  let was = '';
  return {
    // f: the missile in hand. The red on the height dial is where radar can see it, if its camera is good enough to know.
    tick(f) {
      const up = Math.max(0, f.y - floorAt(f.m, f.x, f.z)),
        kmh = Math.round((f.v * 3.6) / 10) * 10,
        left = Math.max(0, (f.fuel / power(f.b).burn) * 100),
        g = part('gadget', f.b.gadget),
        clear = knows(f);
      height(Math.min(300, f.y), Math.round(up) + ' m');
      height.red(clear && f.floor < 9999 ? f.floor : undefined);
      speed(Math.min(800, kmh), kmh + '');
      fuel(left, left ? Math.round(left) + '%' : 'Out');
      // each one rings itself in red when it is the reason you are in trouble
      height.hot(f.seen && !f.end);
      speed.hot(f.stall && !f.end);
      fuel.hot(left < 15 && !f.end);
      tape(f);
      const down = Math.round(Math.max(0, lineTo(f).down) * 57.3),
        key = [f.dive, down, f.uses, g.id, f.end].join();
      if (key === was) return;
      was = key;
      dive.classList.toggle('open', !!f.dive && !f.end);
      steep.textContent = f.end
        ? 'This one is spent'
        : f.dive
          ? 'Going in. Press to pull out'
          : down + '° down';
      gad.hidden = !g.uses;
      gad.innerHTML = `${g.name}<small>${f.uses ? f.uses + ' left' : 'Used'}</small>`;
      gad.disabled = !f.uses;
      dive.disabled = !!f.end;
    },
  };
}
