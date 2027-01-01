// The game as an app: on a home screen, over the whole screen, awake at sea, and playable with no signal.
import { set, onSet } from './settings.js';
import { onScreen, screen } from './game.js';
import { look } from './quality.js';

const root = document.documentElement;
/** Opened from a home screen, so it has the whole screen and a save that lasts. */
export const installed = !!navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
/** An iPhone or iPad looking at the game's own page in its browser, where it could be put on the home screen. */
export const addable = !installed && window.top === window && /iPhone|iPad|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;

// Typing (a save code) can leave an iPhone's page pushed up, with every key a little off from where it is drawn. Put it back.
const settle = () => scrollY && !document.activeElement?.matches('textarea') && scrollTo(0, 0);
addEventListener('scroll', settle);
addEventListener('focusout', () => setTimeout(settle, 50));

// Full screen. iPhones have none, and an app on the home screen doesn't need it.
export const canFill = !!document.fullscreenEnabled && !installed;
export const filled = () => !!document.fullscreenElement;
export const fill = (on = !filled()) => (on ? root.requestFullscreen() : document.exitFullscreen()).catch(() => {});
export const onFill = fn => document.addEventListener('fullscreenchange', fn);

// At sea a missile can be minutes on its way with nobody touching the phone, so ask for the screen to stay on.
let lock = null,
  asking = false;
async function stayAwake() {
  const want = set.awake && !!(screen.desk || screen.awake) && !document.hidden;
  if (asking || want === !!lock || !navigator.wakeLock) return;
  asking = true;
  try {
    if (!want) await lock.release();
    else {
      const l = await navigator.wakeLock.request('screen');
      l.onrelease = () => lock === l && (lock = null); // the phone lets go of it whenever you leave
      lock = l;
    }
  } catch {} // a battery saver may say no
  if (!want) lock = null;
  asking = false;
}
onScreen(() => setTimeout(stayAwake)); // once the new screen is in place
onSet(() => setTimeout(stayAwake));
document.addEventListener('visibilitychange', stayAwake);

// Pictures a second, for anyone wondering how their phone is doing.
const box = Object.assign(document.createElement('div'), { id: 'fps' });
document.querySelector('#window').append(box);
onSet(() => (box.hidden = !set.fps));
let n = 0,
  since = 0;
/** Once for every picture. now: in milliseconds. */
export function counted(now) {
  n++;
  if (now - since < 1000) return;
  if (set.fps) box.textContent = `${Math.round((n * 1000) / (now - since))} a second, ${look.name}`;
  n = 0;
  since = now;
}

// Keep the files that have been used, for when there is no signal (sw.js). Only on the game's own address.
// On the first visit most files arrive before it is listening, so ask for those once more: they come from the browser's own store.
if (window.top === window && /(^|\.)longlight\.games$/.test(location.hostname) && navigator.serviceWorker) {
  const { serviceWorker: keeper } = navigator,
    again = () => [location.href, ...performance.getEntriesByType('resource').map(r => r.name)].forEach(u => u.startsWith(location.origin) && fetch(u).catch(() => {}));
  if (!keeper.controller) keeper.addEventListener('controllerchange', again, { once: true });
  keeper.register(new URL('../sw.js', import.meta.url), { updateViaCache: 'none' }).catch(() => {});
}
// Ask the phone not to clear the save away when it runs short of room.
if (installed) navigator.storage?.persist?.().catch(() => {});
