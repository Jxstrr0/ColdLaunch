// The story: which mission comes next, and how earlier missions change it. No drawing and no flight rules here.
//
// The story remembers a list of short words, for example 'gannet' once the Gannet Head radar is destroyed.
// Anything in a mission file can carry `when: 'gannet !harrow'`, which means: gannet is remembered AND harrow is not.
import { RED } from './red/index.js';
import { named } from './names.js';
export const CAMPAIGNS = { red: RED };

export const fresh = (side = 'red') => ({ side, at: 0, facts: [], log: [] });
export const holds = (when, facts) => !when || when.split(' ').every(w => w[0] === '!' ? !facts.includes(w.slice(1)) : facts.includes(w));

// The next mission with its story changes already made, or null when the campaign is over.
export function open(state) {
  const m = CAMPAIGNS[state.side].missions[state.at]; if (!m) return null;
  const now = list => (list || []).filter(l => holds(l.when, state.facts));
  // `changes` on a target are laid over it, in order: a mission left half done makes the next one harder.
  const target = ({ changes, ...t }) => now(changes).reduce((a, { when, ...c }) => ({ ...a, ...c }), t);
  const supply = now(m.supply).reduce((a, s) => ({ short: a.short + (s.short || 0), long: a.long + (s.long || 0), hull: a.hull + (s.hull || 0) }), { short: 0, long: 0, hull: 0 });
  return named({ ...m, port: now(m.port), brief: { ...m.brief, lines: now(m.brief.lines), intel: now(m.brief.intel) }, targets: now(m.targets).map(target), radio: now(m.radio), supply });
}

// won: every target that had to go is gone. part: something was hit. lost: nothing was.
export function grade(mission, hit) {
  const must = mission.targets.filter(t => t.must);
  return must.every(t => hit.includes(t.id)) ? 'won' : hit.length ? 'part' : 'lost';
}

// Take a finished mission and move the story on. Returns the new state and the debrief to show.
// result: { hit: ['gannet'], hull: 4, ... }. Losing never ends the campaign.
export function record(state, result) {
  const m = open(state), hit = m.targets.map(t => t.id).filter(id => result.hit.includes(id)), g = grade(m, hit);
  const facts = [...new Set([...state.facts, ...hit, m.id + '-' + g])];
  for (const s of m.sets || []) if (!facts.includes(s.fact) && holds(s.when, facts)) facts.push(s.fact);
  const lines = [...m.debrief[g], ...(m.debrief.always || [])].filter(l => holds(l.when, facts));
  return { state: { ...state, at: state.at + 1, facts, log: [...state.log, { id: m.id, grade: g, ...result, hit }] }, grade: g, lines };
}

// How the act closes. The first ending that fits wins.
export const ending = state => named(CAMPAIGNS[state.side].endings.find(e => holds(e.when, state.facts)));

// What is said when something happens. A mission's own lines come first and are each said once, as a short exchange.
// After that one everyday line is used, in turn. `heard` is an empty object kept for one mission.
export function radio(mission, event, heard, detail = {}) {
  heard.said ||= []; heard.turn ||= {};
  const own = mission.radio.filter(l => l.on === event && !heard.said.includes(l) && (l.leg === undefined || l.leg === detail.leg) && (!l.target || l.target === detail.target));
  if (own.length) { heard.said.push(...own); return own; }
  const any = CAMPAIGNS[mission.side].everyday[event]; if (!any) return [];
  const n = heard.turn[event] = (heard.turn[event] ?? -1) + 1; return [any[n % any.length]];
}
