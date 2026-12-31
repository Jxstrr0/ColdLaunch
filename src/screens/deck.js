// On the ship: the captain sails, you pick a target and a hatch, and fire.
import * as T from 'three';
import { fire, known, range, turnHome, armed } from '../sim/mission.js';
import { inbound } from '../sim/defence.js';
import { reach, lineTo } from '../sim/flight.js';
import { spot } from '../sim/land.js';
import { part } from '../data/weapons.js';
import { game, go } from '../game.js';
import { $, sheet, on, topBar, km } from '../ui.js';
import { aroundShip, cam } from '../camera.js';
import { orbit } from '../input.js';
import { hatchButtons } from './hatches.js';
import { loadout } from './loadout.js';
import { launch } from './launch.js';
import { flight } from './flight.js';
import { guns } from './guns.js';

let looks = '', // what the buttons were drawn from, so they are only redrawn when something changed
  wait = 0;
const V = new T.Vector3();
export const deck = {
  name: 'deck',
  enter() {
    Object.assign(game, { paused: false, f: null, nose: false });
    looks = '';
    this.frame(1);
  },
  leave() {
    game.fast = false;
    $('#tags').innerHTML = '';
  },
  frame(dt) {
    if ((wait -= dt) > 0) return;
    wait = 0.2;
    const run = game.run,
      sites = known(run);
    if (!game.target || game.target.dead) game.target = sites.find(m => m.must && !m.dead) || sites.find(m => !m.dead) || sites[0];
    if (run.hatches[game.hatch].state !== 'ready') {
      const next = run.hatches.findIndex(h => h.state === 'ready');
      if (next >= 0) game.hatch = next;
    }
    if (run.flights.length || run.launches.length || inbound(run)) game.fast = false;
    const now = JSON.stringify([
      run.hatches.map(h => h.state),
      sites.map(m => m.dead),
      game.target.id,
      game.hatch,
      run.flights.map(f => f.n),
      run.hull,
      run.home !== null,
      game.fast,
      run.threats.length > 0,
      inbound(run),
    ]);
    if (now !== looks) draw(run, sites);
    looks = now;
    update(run, sites);
  },
  camera(dt, t) {
    // Look over the ship at the coast, whichever way she is heading.
    aroundShip(Math.PI + 0.45 - game.run.ship.heading + orbit.a, innerWidth >= 900 ? 66 : 88, 24, -13);
    tags();
  },
};
function draw(run, sites) {
  const home = run.home !== null,
    canGo = !home && run.sites.every(m => m.dead || !m.must),
    busy = run.flights.length || run.launches.length || inbound(run);
  const keys = [];
  if (run.threats.length) keys.push(['take', 'Take the gun', () => go(guns)]);
  if (!home && !busy) keys.push(['fast', game.fast ? 'Normal speed' : 'Speed up', () => ((game.fast = !game.fast), (wait = 0))]);
  topBar(keys);
  sheet(
    (run.flights.length
      ? `<div class="row chips">${run.flights.map(f => `<button data-f="${f.n}">Missile ${f.n}<small></small></button>`).join('')}</div>`
      : '') +
      `<div class="row">${sites.map(m => `<button data-t="${m.id}" class="${m === game.target ? 'on' : ''}" ${m.dead ? 'disabled' : ''}>${m.name}<small></small></button>`).join('')}</div>
      ${hatchButtons(run)}
      <div class="fact"><span id="what"></span><b id="far"></b></div>
      <div class="row">${canGo ? '<button id="home" style="flex:.6">Head home</button>' : '<button id="refit" style="flex:.6">Refit</button>'}
      <button class="go" id="fire">Fire</button></div>`,
  );
  on('[data-f]', d => go(flight, run.flights.find(f => f.n === +d.f)));
  on('[data-t]', d => {
    game.target = run.sites.find(m => m.id === d.t);
    wait = 0;
  });
  on('[data-h]', d => {
    game.hatch = +d.h;
    wait = 0;
  });
  on('#refit', () => go(loadout, true));
  on('#home', () => turnHome(run));
  on('#fire', () => fire(run, game.hatch, game.target) && go(launch));
}
// The words that change all the time, without redrawing the buttons under your thumb.
function update(run, sites) {
  for (const m of sites) {
    const e = $(`[data-t="${m.id}"] small`);
    if (e) e.textContent = m.dead ? 'Destroyed' : km(range(run, m)) + (m.must ? '' : ', extra');
  }
  for (const f of run.flights) {
    const e = $(`[data-f="${f.n}"] small`);
    if (e) e.textContent = f.guns ? 'Under fire' : f.seen ? 'They see it' : km(lineTo(f).d) + ' to go';
  }
  const h = run.hatches[game.hatch],
    ok = h.state === 'ready' && !game.target.dead && run.home === null,
    b = h.b,
    far = reach(b),
    short = far < range(run, game.target) + 40;
  $('#what').textContent = `${part('head', b.head).name} warhead, ${part('eye', b.eye).name.toLowerCase()}`;
  $('#far').textContent =
    run.home !== null
      ? 'Heading home'
      : !armed(run)
        ? 'No missiles left'
        : `Flies ${km(far)}${short ? ', falls short' : ''}`;
  $('#far').className = short ? 'bad' : '';
  $('#fire').disabled = !ok;
}
// Names floating over the targets on the coast.
function tags() {
  const box = $('#tags'),
    sites = known(game.run);
  while (box.children.length < sites.length) box.append(Object.assign(document.createElement('div'), { className: 'tag' }));
  [...box.children].forEach((e, i) => {
    const m = sites[i];
    if (!m || m.dead) return void (e.style.display = 'none');
    const [x, y, z] = spot(m);
    V.set(x, y + 40, z).project(cam);
    const on = V.z < 1 && Math.abs(V.x) < 1.1 && V.y < 0.8 && V.y > -0.2;
    e.style.display = on ? '' : 'none';
    e.textContent = m.name;
    e.className = m === game.target ? 'tag on' : 'tag';
    e.style.transform = `translate(${((V.x + 1) / 2) * innerWidth}px, ${((1 - V.y) / 2) * innerHeight}px) translate(-50%, -100%)`;
  });
}
