// The research screen: four stages of guidance down the page, and every part under the stage that opens it.
//   openResearch(el, lab, onClose)   el is emptied and filled. lab is changed in place when something is learned.
import { SLOTS as PART_SLOTS, kit } from '../data/weapons.js';
import { nodesOf, node, canLearn, learn, cost } from '../sim/research.js';

const SLOTS = { ...PART_SLOTS, ship: 'Ship' };
export const STAGES = [
  { n: 1, name: 'By hand', job: 'You steer it in.' },
  { n: 2, name: 'Corrected', job: 'It flies itself. You nudge the ones going wide.' },
  { n: 3, name: 'Planned', job: 'You draw the route and the destination, then let go.' },
  { n: 4, name: 'Pack', job: 'They share what they see. You choose when to spend them.' },
];
// The stage a part belongs under: the latest guidance anywhere in what it needs.
export const tier = p => Math.max(p.slot === 'brain' ? p.stage : 1, ...(p.needs || []).map(n => tier(node(n))));

export function openResearch(el, lab, onClose, onLearn = () => {}) {
  const NODES = nodesOf(lab),
    brains = kit(lab.side).brain;
  // Open on the next thing you could have: affordable if there is one, or else the cheapest that nothing stands in the way of.
  const open = NODES.map(p => [p.id, canLearn(lab, p.id)]).filter(([, c]) => !c.own && !c.locked);
  let pick = (open.find(([, c]) => c.ok) || open.sort((a, b) => a[1].cost - b[1].cost)[0])?.[0] || null;
  const state = p => {
      const c = canLearn(lab, p.id);
      return c.own ? 'own' : c.locked ? 'locked' : c.ok ? 'ready' : 'short';
    },
    tag = (p, s) => (s === 'own' ? 'Yours' : p.story ? 'Later' : s === 'locked' ? 'Locked' : cost(lab, p.id) + ' data');
  // With nothing you can buy, the way on is the red key.
  const broke = () => !NODES.some(p => canLearn(lab, p.id).ok);
  function tile(p) {
    const s = state(p),
      cheap = s !== 'own' && lab.hints.includes(p.id);
    return `<button class="con-key rs-part ${s === 'own' ? 'own on' : s}${pick === p.id ? ' picked' : ''}" data-id="${p.id}" aria-pressed="${pick === p.id}">
      <small>${SLOTS[p.slot]}</small><b>${p.name}</b><em>${tag(p, s)}</em>${cheap ? '<i>Cheaper now</i>' : ''}</button>`;
  }
  function detail() {
    if (!pick) return '<p class="rs-hint">Tap a part to see what it does and what it needs.</p>';
    const p = node(pick),
      c = canLearn(lab, pick),
      // Nothing to spend: say where data comes from, so nobody waits here for it.
      short = !c.own && !c.locked && !c.ok,
      why = c.own ? (p.slot === 'ship' ? 'It is fitted.' : 'You have this. Fit it when you load a hatch.') : short ? `You have ${lab.data} data and this takes ${c.cost}. Every missile you fire brings some back, hit or miss.` : c.why;
    return `<div><b>${p.name}</b><p>${p.say}.${p.beats ? ` <span>Answers: ${p.beats.toLowerCase()}.</span>` : ''}</p>
      ${why ? `<p class="rs-why">${why}</p>` : ''}${lab.hints.includes(pick) && !c.own ? '<p class="rs-why">Losing that missile taught you something, so this costs less.</p>' : ''}</div>
      ${c.own || p.story ? '' : `<button class="con-key red" id="rs-learn" ${c.ok ? '' : 'disabled'}>Research<small>${c.cost} data</small></button>`}`;
  }
  function draw(top = 0) {
    const has = b => lab.own.includes(brains[b - 1].id);
    el.innerHTML = `<section class="con-panel rs" aria-label="Research">
      <header><h1 class="con-plate">Research</h1><span class="con-screen rs-data"><b>${lab.data}</b> data</span><button class="con-key${broke() ? ' red' : ''}" id="rs-close">Done</button></header>
      <div class="rs-list">${STAGES.map(s => {
        const list = NODES.filter(p => p.slot !== 'brain' && p.slot !== 'ship' && tier(p) === s.n && (p.cost || p.slot === 'frame')),
          brain = brains[s.n - 1];
        return `<div class="rs-stage ${has(s.n) ? 'lit' : ''}"><div class="rs-num">${s.n}</div>
          <div class="rs-head"><h2>${s.name}</h2><p>${s.job}</p>${s.n > 1 ? tile({ ...brain, slot: 'brain' }) : ''}</div>
          <div class="rs-grid">${list.map(tile).join('')}</div></div>`;
      }).join('')}
        <div class="rs-stage rs-ship"><div class="rs-num"><svg viewBox="0 0 24 24" width="22" aria-hidden="true"><path d="M2 14h20l-3 6H5zM7 13V9h7v4zM10 8V3h1.5v5z" fill="currentColor"/></svg></div>
          <div class="rs-head"><h2>The ship</h2><p>For stopping what comes back. Your crew works these unless you take over.</p></div>
          <div class="rs-grid">${NODES.filter(p => p.slot === 'ship').map(tile).join('')}</div></div></div>
      <footer class="con-screen rs-detail">${detail()}</footer></section>`;
    el.querySelector('.rs-list').scrollTop = top;
    el.querySelector('#rs-close').onclick = () => ((el.innerHTML = ''), onClose?.());
    for (const b of el.querySelectorAll('[data-id]')) b.onclick = () => ((pick = b.dataset.id), again());
    const go = el.querySelector('#rs-learn');
    if (go) go.onclick = () => learn(lab, pick) && (onLearn(pick), again());
  }
  const again = () => draw(el.querySelector('.rs-list').scrollTop);
  draw();
  // with the stage it belongs to at the top of the page
  el.querySelector('.rs-list').scrollTop = el.querySelector('.picked')?.closest('.rs-stage').offsetTop - el.querySelector('.rs-list').offsetTop - 4 || 0;
}
