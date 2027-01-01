// The whole 3D world. Everything else draws through this file.
import * as sky from './sky.js';
import * as sea from './sea.js';
import * as coast from './coast.js';
import * as fx from './fx.js';
import * as lens from './lens.js';
import * as harbour from './harbour.js';
import * as plants from './plants.js';
import { ready as groundReady } from './ground.js';
export { scene } from './kit.js';
export { shine, setWeather } from './sky.js';
export { heightAt, ready as seaReady } from './sea.js';
/** Get the ripples and what steel mirrors ready. Call it just before drawing the world. */
export const prepare = renderer => (sea.prepare(renderer), sky.mirror(renderer));
export { dock, leave, docked } from './harbour.js';
export { wreck, ready as shoreReady } from './coast.js';
export const landReady = Promise.all([plants.ready, groundReady]);
export { ship, kit, setShip, hatch, hatchAt, hatchTube, jolt, from } from './ship.js';
export { onModel } from './models.js';
export { makeMissile } from './missile.js';
export { loadMissile } from './missile-model.js';
export { puff, blast, strike, shock, splash, shootAt, exhaust, skim, sparks, flak, flare } from './fx.js';
export { cruise, plume, LIKE } from './plume.js';
export * as launch from './launch.js';
import { emit, bright } from './smoke.js';
export { emit };
import { place } from './ship.js';
import * as ships from './ships.js';
import * as defence from './defence.js';
import * as damage from './damage.js';
import * as rig from './rig.js';
import * as paint from './paint.js';
import * as shed from './shed.js';
import * as alongside from './alongside.js';
export { woundAt } from './damage.js';
export { happened as gunEvent } from './defence.js';

/** Clear the air, for a cut to another time or place. */
export const sweep = () => (fx.sweep(), shed.clear());

/** The smoke is in. The ship is in once setShip() says so. */
export const { ready } = fx;
/** Draw a mission's coast and the ships lying off it. moored: there is a small boat tied up to yours. */
export function build(place, moored) {
  sweep(); // the last one's smoke doesn't belong in this one
  coast.build(place);
  ships.build(place);
  alongside.moor(moored);
}

/** Put a target back to how it stood at another time, for a replay. See coast.js. */
export const rewind = (m, gone) => (coast.rewind(m, gone), ships.rewind(m, gone));

/** Bring the sea and the sky to a camera far from the main one, before it takes its picture. Then bring them back. */
export const around = cam => (sea.under(cam), sky.over(cam));

// Seconds since the page opened: waves, radar dishes and the ship's roll all run off this one clock.
export let clock = 0;
let was = null;
// dt: seconds. at: the ship { x, z, heading }. flights: missiles in the air.
// run: the mission, for the ship's guns and what is coming at it. high: how many pixels high the picture is.
export function tick(dt, at, flights, cam, run, high) {
  clock += dt;
  const moved = was ? Math.min(3, Math.hypot(at.x - was.x, at.z - was.z)) : 0;
  was = { x: at.x, z: at.z };
  place(at, moved, clock);
  alongside.tick(clock, at.heading, harbour.docked());
  coast.tick(dt, clock, flights);
  ships.hide(harbour.docked());
  ships.tick(dt, clock, flights);
  if (run) defence.tick(dt, run), damage.tick(dt, run, clock);
  harbour.tick(dt, clock);
  coast.show(!harbour.docked());
  plants.tick(cam);
  sky.tick(dt, clock, cam);
  paint.tick();
  rig.tick(clock, cam);
  shed.tick(dt);
  fx.tick(dt, clock, flights, cam, high);
  sea.spindrift(dt, cam, emit);
  sea.lights(bright, fx.rings);
  sea.tick(dt, clock, cam, coast.coast);
  const { rain, wind } = sky.now;
  lens.tick(dt, cam, rain, wind, cam.position.y - sea.heightAt(cam.position.x, cam.position.z), fx.rings);
}
