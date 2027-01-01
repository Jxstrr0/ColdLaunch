// The story: which mission comes next, and how earlier missions change it. No drawing and no flight rules here.
//
// The story remembers a list of short words, for example 'gannet' once the Gannet Head radar is destroyed.
// Anything in a mission file can carry `when: 'gannet !harrow'`, which means: gannet is remembered AND harrow is not.
import { RED, PEOPLE as redCrew } from './red/index.js';
import { lessons as red } from './red/lessons.js';
import { BLUE, PEOPLE as blueCrew } from './blue/index.js';
import { lessons as blue } from './blue/lessons.js';
import { named } from './names.js';
export const CAMPAIGNS = { red: RED, blue: BLUE };
export const LESSONS = named({ red, blue });
export const CREWS = { red: redCrew, blue: blueCrew }; // who speaks, on each side

export const fresh = (side = 'red') => ({ side, at: 0, facts: [], log: [] });
export const holds = (when, facts) => !when || when.split(' ').every(w => w[0] === '!' ? !facts.includes(w.slice(1)) : facts.includes(w));

// Every mission in order, each knowing which act it is in and whether it closes that act.
const all = side => CAMPAIGNS[side].acts.flatMap((a, i) => a.missions.map((m, j) => ({ ...m, act: { n: i + 1, title: a.title, later: a.later, opens: a.opens, first: j === 0, last: j === a.missions.length - 1 } })));

// The next mission with its story changes already made, or null when there is no more story.
export function open(state) {
  const m = all(state.side)[state.at]; if (!m) return null;
  const now = list => (list || []).filter(l => holds(l.when, state.facts));
  // `changes` on a target are laid over it, in order: a mission left half done makes the next one harder.
  const target = ({ changes, ...t }) => now(changes).reduce((a, { when, ...c }) => ({ ...a, ...c }), t);
  const supply = now(m.supply).reduce((a, s) => ({ short: a.short + (s.short || 0), long: a.long + (s.long || 0), hull: a.hull + (s.hull || 0) }), { short: 0, long: 0, hull: 0 });
  return named({ ...m, port: now(m.port), brief: { ...m.brief, lines: now(m.brief.lines), intel: now(m.brief.intel) }, targets: now(m.targets).map(target), radio: now(m.radio), threats: now(m.threats), supply });
}

// won: every target that had to go is gone. part: something was hit. lost: nothing was.
// On a mission marked `hold` nothing has to go: hitting nothing is the win.
export function grade(mission, hit) {
  const must = mission.targets.filter(t => t.must);
  if (mission.hold) return hit.length ? 'part' : 'won';
  return must.every(t => hit.includes(t.id)) ? 'won' : hit.length ? 'part' : 'lost';
}

// Take a finished mission and move the story on. Returns the new state and the debrief to show.
// result: { hit: ['gannet'], fooled: [ids of dummies hit], big: true if the biggest missile was fired, sunk: true if she was lost, hull: 4, ... }.
// Losing never ends the campaign.
export function record(state, result) {
  const m = open(state), all = [...result.hit, ...(result.fooled || [])], hit = m.targets.map(t => t.id).filter(id => all.includes(id)), g = result.sunk ? 'lost' : grade(m, hit);
  const facts = [...new Set([...state.facts, ...hit, m.id + '-' + g, ...(result.big ? [m.id + '-big'] : [])])];
  for (const s of m.sets || []) if (!facts.includes(s.fact) && holds(s.when, facts)) facts.push(s.fact);
  const lines = [...(result.sunk && !m.hold ? towed(m, state.at) : m.debrief[g]), ...(m.debrief.always || [])].filter(l => holds(l.when, facts));
  return { state: { ...state, at: state.at + 1, facts, log: [...state.log, { id: m.id, grade: g, ...result, hit }] }, grade: g, lines };
}

// What is said after losing her, whichever mission it was.
const towed = (m, n) => (s => s[n % s.length].filter(l => !(l.regular && m.stand?.[l.who])))(CAMPAIGNS[m.side].sunk);

// The story as it stood just before mission n (0 is the first), told again from its log.
export const before = (state, n) => (state.log.length < n ? { ...state, at: n } : state.log.slice(0, n).reduce((s, r) => record(s, r).state, fresh(state.side)));
export const acts = side => CAMPAIGNS[side].acts;

// The closing scene, if the mission just recorded was the last of its act. Otherwise null.
// Within an act's list the first ending that fits wins.
export function ending(state) {
  const m = all(state.side)[state.at - 1]; if (!m || !m.act.last) return null;
  const e = CAMPAIGNS[state.side].acts[m.act.n - 1].endings.find(e => holds(e.when, state.facts));
  return named({ ...e, lines: e.lines.filter(l => holds(l.when, state.facts)) });
}

// What is said when something happens. A mission's own lines come first and are each said once, as a short exchange.
// After that one everyday line is used, in turn. `heard` is an empty object kept for one mission.
export function radio(mission, event, heard, detail = {}) {
  heard.said ||= []; heard.turn ||= {};
  const own = mission.radio.filter(l => l.on === event && !heard.said.includes(l) && (l.n === undefined || l.n === detail.n) && (!l.target || l.target === detail.target) && fits(l, detail.self));
  if (own.length) { heard.said.push(...own); return own; }
  const any = everyday(mission, event, detail.self);
  if (!any.length) return [];
  const n = heard.turn[event] = (heard.turn[event] ?? -1) + 1; return [any[n % any.length]];
}
// Some lines are only right for a missile that flies itself (self), others for one flown by hand (hand).
const fits = (l, self) => !(l.self && self === false) && !(l.hand && self === true);
// The everyday lines that suit a mission. `stand` is who covers for someone who isn't at their post: they say most of
// the same things, but not the ones marked `regular`.
function everyday(mission, event, self) {
  const skip = mission.stage >= 3 ? 'near' : 'far', stand = mission.stand || {};
  return (CAMPAIGNS[mission.side].everyday[event] || []).filter(l => !l[skip] && !(l.regular && stand[l.who]) && fits(l, self)).map(l => ({ ...l, who: stand[l.who] || l.who }));
}
// Everything that might be said while a mission is sailed, so the recordings can be fetched before they are needed.
export const onAir = mission => [...mission.radio, ...Object.keys(CAMPAIGNS[mission.side].everyday).flatMap(e => everyday(mission, e))];

// The name of a line's recording in assets/voices. It is made from who speaks and the exact words, so a line that is
// rewritten loses its recording and is only shown, never heard saying something else. Both sides have a captain and a
// radar operator, and now and then they say the same words, so the Western recordings are marked with a w.
export function clip({ who, say }, side) {
  let h = 2166136261;
  for (const c of say) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
  return (side === 'blue' ? 'w-' : '') + who + '-' + h.toString(36);
}
