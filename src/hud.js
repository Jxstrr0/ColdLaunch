// What you read while flying: height, fuel, warnings, the box round the target.
import * as T from 'three';
import { $, km } from './ui.js';
import { game, save } from './game.js';
import { cam } from './camera.js';
import { part } from './data/weapons.js';
import { floorAt } from './sim/land.js';
import { guess, lineTo } from './sim/flight.js';
const P = new T.Vector3(),
  TOP = 260; // metres at the top of the height bar
const say = (s, c = '') => {
  const w = $('#warn');
  if (w.textContent !== s) w.textContent = s;
  w.className = c;
};
export function show(f) {
  $('#fly').className = 'show';
  $('#gad').style.display = part('gadget', f.b.gadget).uses ? '' : 'none';
  $('#dive').disabled = false;
  $('#grain').style.opacity = f.b.eye === 'old' ? 0.13 : 0;
  eyes();
}
export function hide() {
  $('#fly').className = '';
  $('#c').style.filter = '';
  say('');
}
// Outside view or sensor view.
export function eyes() {
  $('#fly').classList.toggle('nose', game.nose);
  $('#c').style.filter = game.nose ? 'grayscale(1) sepia(.35) contrast(1.25) brightness(1.05)' : '';
}
export function tick(f, dt) {
  const sharp = f.b.eye === 'sharp',
    L = lineTo(f),
    up = v => Math.max(0, Math.min(1, 1 - v / TOP));
  $('#mark').style.top = `calc(${up(f.y) * 100}% - ${up(f.y) * 5}px)`;
  $('#red').style.height = sharp && f.floor < 9999 ? up(f.floor) * 100 + '%' : '0';
  $('#altl').innerHTML =
    `${Math.round(f.y - floorAt(f.m, f.x, f.z))} m up<br>${Math.round((f.v * 3.6) / 10) * 10} km/h`;
  $('#fuel i').style.width = Math.max(0, (f.fuel / part('motor', f.b.motor).burn) * 100) + '%';
  P.set(...guess(f)).project(cam);
  const r = sharp ? 34 : Math.max(44, Math.min(150, 40 + L.d * 0.06)),
    b = $('#box'),
    x = Math.max(24, Math.min(innerWidth - 24, ((P.x + 1) / 2) * innerWidth)),
    y = Math.max(70, Math.min(innerHeight - 130, ((1 - P.y) / 2) * innerHeight));
  b.className = sharp ? 'sharp' : '';
  b.style.cssText = `display:${P.z < 1 ? 'block' : 'none'};left:${x}px;top:${y}px;width:${r}px;height:${r}px`;
  b.firstChild.textContent = sharp
    ? Math.round(L.d / 10) * 10 + ' m'
    : 'About ' + km(Math.round(L.d / 300) * 300 || 200).replace('0.0', '0.1');
  $('#dive small').textContent = f.dive ? 'Going in' : Math.round(Math.max(0, L.down) * 57.3) + '° down';
  const g = part('gadget', f.b.gadget);
  if (g.uses) {
    $('#gad').innerHTML = `${g.name}<small>${f.uses ? f.uses + ' left' : 'Used'}</small>`;
    $('#gad').disabled = !f.uses;
  }
  if (f.b.eye === 'old')
    $('#grain').style.backgroundPosition = `${(Math.random() * 220) | 0}px ${(Math.random() * 220) | 0}px`;
  game.struck = Math.max(0, (game.struck || 0) - dt);
  if (f.stall) say('Too slow, falling', 'hot');
  else if (f.guns) say('Guns!', 'hot');
  else if (f.inc.some(i => !i.fooled)) say('Missile coming', 'hot');
  else if (game.struck > 0) say('The ship is hit', 'hot');
  else if (f.seen) say(f.lock > 0.6 ? 'They see you. Get low.' : 'Something sees you', 'hot');
  else if (f.fuel <= 0) say('Out of fuel, gliding');
  else say('');
  $('#tip').textContent = save.flown < 3 && f.t < 6 ? 'Drag to steer. Let go to hold your height.' : '';
}
// Film grain for the old camera.
{
  const n = document.createElement('canvas');
  n.width = n.height = 110;
  const g = n.getContext('2d'),
    d = g.createImageData(110, 110);
  for (let i = 0; i < d.data.length; i += 4) {
    d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255;
    d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  $('#grain').style.backgroundImage = `url(${n.toDataURL()})`;
}
