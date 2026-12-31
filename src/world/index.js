// The whole 3D world. Everything else draws through this file.
import * as sky from './sky.js';
import * as sea from './sea.js';
import * as coast from './coast.js';
import * as fx from './fx.js';
export { scene } from './kit.js';
export { shine, setWeather } from './sky.js';
export { heightAt, wakes } from './sea.js';
export { build, wreck } from './coast.js';
export { ship, hatch, hatchAt, from, ready } from './ship.js';
export { makeMissile } from './missile.js';
export { puff, blast, splash, shootAt } from './fx.js';
import { place } from './ship.js';
import * as defence from './defence.js';
export { happened as gunEvent } from './defence.js';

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
  if (run) defence.tick(dt, run, cam);
  fx.tick(dt, flights, cam);
  sky.tick(dt, clock, cam);
  sea.tick(dt, clock, cam, coast.coast);
}
