// Your progress as a piece of text, to carry it to another phone or computer. Each address, and the game on a home screen,
// keeps a save of its own, so this is the only way between them.
//
//   await write()      the code for what you have now
//   await read(text)   what a code holds, checked and ready for load(), or null if it isn't one
//   load(kept)         puts it in place of what you have. What you had is kept once, for undo()
import { acts } from './story.js';
import { nodesOf, node, newLab } from './sim/research.js';
import { SLOTS, part, sideOf } from './data/weapons.js';
import { save, keep, blank, endReplay } from './game.js';

const MARK = 'COLD1.',
  BEFORE = 'cold-launch-before';
const squeeze = async (bytes, How) =>
  new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new How('deflate-raw'))).arrayBuffer());

export async function write() {
  endReplay(); // the hatches of an old patrol are not yours to keep
  const bytes = await squeeze(new TextEncoder().encode(JSON.stringify(save)), CompressionStream);
  return MARK + btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}
export async function read(text) {
  try {
    const code = text.replace(/\s/g, '');
    if (!code.startsWith(MARK)) return null;
    const packed = atob(code.slice(MARK.length).replaceAll('-', '+').replaceAll('_', '/'));
    return check(JSON.parse(new TextDecoder().decode(await squeeze(Uint8Array.from(packed, c => c.charCodeAt(0)), DecompressionStream))));
  } catch {
    return null; // cut short, or something else altogether
  }
}
export function load(kept) {
  try {
    localStorage.setItem(BEFORE, JSON.stringify(save));
  } catch {}
  put(kept);
}
export const before = () => {
  try {
    return check(JSON.parse(localStorage.getItem(BEFORE)));
  } catch {
    return null;
  }
};
export function undo() {
  const was = before();
  if (!was) return;
  localStorage.removeItem(BEFORE);
  put(was);
}
function put(kept) {
  endReplay();
  for (const k in save) delete save[k];
  Object.assign(save, blank(), kept);
  keep();
}

// A code can come from anywhere, so nothing in it is taken on trust: only plain words and numbers, and only parts and
// missions that exist. Throws if it makes no sense.
const DEEP = 12; // the other side's drawn routes lie deepest, at 8
const plain = (v, deep = 0) => {
  if (v === null || typeof v === 'boolean' || Number.isFinite(v)) return v;
  if (typeof v === 'string' && /^[\w .,!:-]{0,80}$/.test(v)) return v;
  if (Array.isArray(v) && deep < DEEP && v.length < 2000) return v.map(q => plain(q, deep + 1));
  if (typeof v === 'object' && deep < DEEP) return Object.fromEntries(Object.entries(v).filter(([k]) => /^\w{1,40}$/.test(k) && k !== '__proto__').map(([k, q]) => [k, plain(q, deep + 1)]));
  throw Error('not a save');
};
const list = l => (Array.isArray(l) ? l.filter(s => typeof s === 'string') : []),
  count = (n, most = 1e6) => Math.max(0, Math.min(most, Math.floor(+n) || 0));
function story(s, side) {
  if (!s || s.side !== side) throw Error('not a story');
  const last = acts(side).flatMap(a => a.missions).length,
    log = (Array.isArray(s.log) ? s.log : []).filter(r => r && typeof r === 'object').map(r => ({ ...r, hit: list(r.hit), ...(r.fooled && { fooled: list(r.fooled) }) }));
  return { ...s, at: Math.min(count(s.at, last), log.length), facts: list(s.facts), log };
}
function half({ story: s, lab, load, old }, side) {
  const fresh = newLab(side),
    ids = new Set(nodesOf(fresh).map(n => n.id)),
    real = b => b && typeof b === 'object' && sideOf(b) === side && Object.keys(b).every(k => SLOTS[k] && part(k, b[k]).id === b[k]);
  if ((lab?.side || 'red') !== side) throw Error('not a lab');
  return {
    story: story(s, side),
    lab: {
      ...lab,
      data: count(lab.data),
      own: [...new Set([...fresh.own, ...list(lab.own).filter(i => ids.has(i))])],
      known: list(lab.known),
      hints: list(lab.hints).filter(node),
      ...(lab.given && { given: list(lab.given).filter(node) }),
    },
    load: Array.isArray(load) && load.every(real) ? load : [],
    ...(old && { old: story(old, side) }),
  };
}
function check(raw) {
  const was = plain(raw),
    side = was.story.side,
    other = side === 'red' ? 'blue' : 'red';
  if (!['red', 'blue'].includes(side)) throw Error('no such side');
  return {
    ...half(was, side),
    flown: count(was.flown),
    told: list(was.told),
    away: was.away?.[other] ? { [other]: half(was.away[other], other) } : {},
  };
}
