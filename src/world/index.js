// The whole 3D world. Everything else draws through this file.
import * as sky from './sky.js';
import * as sea from './sea.js';
import * as coast from './coast.js';
import * as fx from './fx.js';
export { scene } from './kit.js';
export { shine, setWeather } from './sky.js';
export { heightAt } from './sea.js';
export { wreck, ready as shoreReady } from './coast.js';
export { ship, kit, setShip, hatch, hatchAt, hatchTube, from, ready } from './ship.js';
export { makeMissile } from './missile.js';
export { loadMissile } from './missile-model.js';
export { puff, blast, splash, shootAt } from './fx.js';
import { place } from './ship.js';
import * as ships from './ships.js';
import * as defence from './defence.js';
import * as damage from './damage.js';
export { woundAt } from './damage.js';
export { happened as gunEvent } from './defence.js';

/** Draw a mission's coast and the ships lying off it. */
export function build(place) {
  coast.build(place);
  ships.build(place);
}

// Seconds since the page opened: waves, radar dishes and the ship's roll all run off this one clock.
export let clock = 0;
let was = null;
// dt: seconds. at: the ship { x, z, heading }. flights: missiles in the air.
// run: the mission, for the ship's guns and what is coming at it.
export function tick(dt, at, flights, cam, run) {
  clock += dt;
  const moved = was ? Math.min(3, Math.hypot(at.x - was.x, at.z - was.z)) : 0;
  was = { x: at.x, z: at.z };
  place(at, moved, clock);
  coast.tick(dt, clock, flights);
  ships.tick(dt, clock, flights);
  if (run) defence.tick(dt, run, cam), damage.tick(dt, run, clock);
  fx.tick(dt, flights, cam);
  sky.tick(dt, clock, cam);
  sea.tick(dt, clock, cam, coast.coast);
}
