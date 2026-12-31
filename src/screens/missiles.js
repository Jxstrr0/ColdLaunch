// The missile station: pick a target, pick a hatch, fire. It stays on the desk through the whole launch, so the next hatch
// is one press away while the last missile is still climbing.
import { dial, fireSwitch } from '../ui/console.js';
import { range, known, armed } from '../sim/mission.js';
import { reach } from '../sim/flight.js';
import { WAYS, planFor } from '../sim/guidance.js';
import { part, faults, stageOf } from '../data/weapons.js';
import { game } from '../game.js';
import { on, km } from '../ui.js';

const WORD = { opening: 'Away', empty: 'Gone' };
// The foredeck seen from above.
const DECK = `<svg class="deck" viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 3H128C160 5 186 26 199 50C186 74 160 95 128 97H0Z" fill="#26302f"/><path d="M0 7H127C157 9 181 28 193 50C181 72 157 91 127 93H0Z" fill="#7c3f2e"/>
  <path d="M0 13H124M0 87H124M150 20V80" stroke="#0003" stroke-width="1.5" fill="none"/><circle cx="162" cy="50" r="9" fill="#93a1a0" stroke="#26302f" stroke-width="2"/><path d="M168 47H186M168 53H186" stroke="#26302f" stroke-width="2.5"/></svg>`;

// act: fire(hatch, target, plan) sends one off and says true if it went; route(hatch, target) opens the chart for one that
// needs its route drawn; refit() and home() are the other two keys.
// What is picked is in game.target and game.hatch.
export function missileStation(el, run, act) {
  // Two rows, port and starboard. The cruiser's side tubes get a column of their own at the back, or the keys get too small.
  const col = h => (h.tube ? 0 : h.x),
    row = h => Math.sign(h.z),
    cols = [...new Set(run.hatches.map(col))].sort((a, b) => a - b),
    rows = [...new Set(run.hatches.map(row))].sort((a, b) => a - b);
  el.className = 'ms';
  el.innerHTML = `
    <div class="ms-targets" role="group" aria-label="Target"></div>
    <div class="ms-mid">
      <div class="ms-board">${DECK}<div class="ms-hatches${cols.length > 4 ? ' many' : ''}" role="group" aria-label="Hatch" style="grid-template:repeat(${rows.length},minmax(0,1fr))/repeat(${cols.length},minmax(0,1fr))"></div></div>
      <div class="range"></div>
    </div>
    <div class="ms-act"><button class="con-key" id="home">Head home<small>End the run</small></button><button class="con-key" id="way"><b></b><small></small></button><button class="con-key" id="refit">Refit<small></small></button><button id="fire">Fire<small></small></button></div>`;
  const $ = q => el.querySelector(q);
  $('.ms-hatches').innerHTML = run.hatches
    .map(
      h =>
        `<button data-h="${h.i}" style="grid-area:${rows.indexOf(row(h)) + 1}/${cols.indexOf(col(h)) + 1}">${h.i + 1}<small></small></button>`,
    )
    .join('');
  const hatches = [...$('.ms-hatches').children],
    fire = $('#fire');
  on('.ms-hatches [data-h]', d => ((game.hatch = +d.h), draw()));
  on('#home', act.home);
  on('#refit', act.refit);
  on('#way', () => ((ways[game.target.id] = wayTo(game.target) === 'low' ? 'top' : 'low'), draw()));
  fireSwitch(fire, () => {
    const m = game.target,
      stage = stageOf(run.hatches[game.hatch].b);
    if (stage > 2) act.route(game.hatch, m);
    else if (act.fire(game.hatch, m, stage === 2 ? planFor(m, wayTo(m)) : undefined)) next();
    draw();
    setTimeout(() => fire.classList.remove('open'), 350);
  });
  // How a missile with an autopilot goes in: low, or over the top and down. Concrete only gives way from above.
  const ways = {},
    wayTo = m => ways[m.id] || (m.armour ? 'top' : 'low');
  // One key for each target we know of. A new one can turn up during a mission.
  let sites = [],
    targets = [];
  function list() {
    sites = known(run);
    $('.ms-targets').innerHTML = sites
      .map(m => `<button class="con-key" data-t="${m.id}"><b></b><small></small></button>`)
      .join('');
    targets = [...$('.ms-targets').children];
    on('.ms-targets [data-t]', d => ((game.target = sites.find(m => m.id === d.t)), draw()));
  }
  // After a shot, move on to the next loaded hatch, one like it if there is one.
  function next() {
    const was = run.hatches[game.hatch],
      left = run.hatches.filter(h => h.state === 'ready'),
      h = left.find(h => !!h.long === !!was.long) || left[0];
    if (h) game.hatch = h.i;
  }
  const put = (e, key, v) => e[key] !== v && (e[key] = v);
  let scale = 0,
    needle = null;
  function draw() {
    if (known(run).length !== sites.length) list();
    const h = run.hatches[game.hatch],
      far = reach(h.b),
      m = game.target,
      d = range(run, m),
      loaded = h.state === 'ready',
      wrong = faults(h.b, h);
    targets.forEach((b, i) => {
      const s = sites[i];
      put(b.firstChild, 'textContent', s.name);
      put(b.lastChild, 'textContent', s.dead ? 'Destroyed' : km(range(run, s)) + (s.must ? '' : ', extra'));
      put(
        b,
        'className',
        `con-key${s === m ? ' on' : ''}${s.dead ? ' down' : loaded && far > range(run, s) ? ' near' : ''}`,
      );
      b.setAttribute('aria-pressed', s === m);
      b.disabled = s.dead;
    });
    hatches.forEach(b => {
      const q = run.hatches[b.dataset.h];
      put(b, 'className', q.state !== 'ready' ? q.state : (q.long ? 'long' : '') + (q === h ? ' on' : ''));
      put(
        b.lastChild,
        'textContent',
        q.state === 'loading' ? Math.ceil(q.wait) + ' s' : WORD[q.state] || km(reach(q.b)),
      );
      b.disabled = q.state !== 'ready';
    });
    // The red part of the dial is where this missile falls short.
    const max = [4, 8, 16, 32, 64, 100].find(n => n * 1000 >= Math.max(far, 3000)) || 100;
    if (max !== scale) needle = dial($('.range'), { label: 'Range', unit: 'km', max: (scale = max) });
    needle.red(far / 1000);
    needle(+(d / 1000).toFixed(2), km(d));
    const stage = stageOf(h.b);
    put(fire.querySelector('span').firstChild, 'data', stage > 2 ? 'Draw route' : 'Fire');
    const words =
      run.home !== null
        ? 'Heading home'
        : !loaded
          ? armed(run)
            ? 'Loading'
            : 'None left'
          : wrong[0] ||
            (m.dead ? 'Already destroyed' : far < d + 40 ? 'Would fall short' : `Hatch ${h.i + 1}`);
    put(fire.querySelector('small'), 'textContent', words);
    fire.disabled = !loaded || !!wrong[0] || m.dead || run.home !== null;
    const build = $('#refit').lastChild;
    put(
      build,
      'textContent',
      loaded
        ? `${part('head', h.b.head).name} head, ${part('motor', h.b.motor).name.toLowerCase()} motor`
        : 'Empty',
    );
    $('#refit').disabled = !loaded;
    const way = $('#way');
    way.hidden = stage !== 2 || !loaded;
    put(way.firstChild, 'textContent', WAYS[wayTo(m)].name);
    put(way.lastChild, 'textContent', wayTo(m) === 'low' ? 'Under their radar' : 'Down on the roof');
    const job = run.sites.every(q => q.dead || !q.must);
    $('#home').hidden = !way.hidden && !job && run.home === null;
    put($('#home'), 'disabled', run.home !== null || !job);
    put(
      $('#home').lastChild,
      'textContent',
      run.home !== null ? 'On our way' : job ? 'Job done' : 'Job not done',
    );
  }
  draw();
  return { draw };
}
