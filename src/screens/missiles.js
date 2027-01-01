// The missile station: pick a target, pick a hatch, fire. It stays on the desk through the whole launch, so the next hatch
// is one press away while the last missile is still climbing.
import { dial, fireSwitch } from '../ui/console.js';
import { range, known, armed, LAUNCH } from '../sim/mission.js';
import { mend } from '../sim/damage.js';
import { reach } from '../sim/flight.js';
import { WAYS, planFor } from '../sim/guidance.js';
import { part, faults, stageOf } from '../data/weapons.js';
import { game } from '../game.js';
import { on, km } from '../ui.js';
import { called, sources } from '../ui/ink.js';
import { puzzle } from '../ui/why.js';

// How far a launch has got, on the lamps beside the range dial: what each says, and when it comes on.
const STEPS = [['Open', 0], ['Out', LAUNCH.pop], ['Lit', LAUNCH.light], ['Clear', LAUNCH.clear]];
const WORD = { opening: 'Away', empty: 'Gone' };
// The foredeck seen from above. more: how much further forward the bow is on a longer ship.
const deck = (
  more = 0,
) => `<svg class="deck" viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 3H${128 + more}C${160 + more * 0.6} 5 ${186 + more * 0.2} 26 199 50C${186 + more * 0.2} 74 ${160 + more * 0.6} 95 ${128 + more} 97H0Z" fill="#26302f"/><path d="M0 7H${127 + more}C${157 + more * 0.6} 9 ${181 + more * 0.2} 28 193 50C${181 + more * 0.2} 72 ${157 + more * 0.6} 91 ${127 + more} 93H0Z" fill="var(--deck, #7c3f2e)"/>
  <linearGradient id="deck-sheen" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".2"/><stop offset=".45" stop-opacity="0"/><stop offset="1" stop-opacity=".38"/></linearGradient><path d="M0 7.6H${127 + more}C${157 + more * 0.6} 9.6 ${181 + more * 0.2} 28.6 192.4 50C${181 + more * 0.2} 71.4 ${157 + more * 0.6} 90.4 ${127 + more} 92.4H0Z" fill="url(#deck-sheen)" stroke="#ffffff30" stroke-width=".7"/>
  <path d="M0 13H${124 + more}M0 87H${124 + more}" stroke="#0003" stroke-width="1.5" fill="none"/><ellipse cx="${166 + more * 0.45}" cy="50" rx="${more ? 6 : 9}" ry="9" fill="#93a1a0" stroke="#26302f" stroke-width="2"/><ellipse cx="${165.3 + more * 0.45}" cy="48.6" rx="${more ? 4 : 6}" ry="6" fill="#fff" opacity=".28"/><path d="M${171 + more * 0.35} 47H188M${171 + more * 0.35} 53H188" stroke="#26302f" stroke-width="2.5"/></svg>`;

// The hatches as keys, each where it really is on the deck. look(h) says how one stands: { on, off, kind, word }.
export function hatchBoard(hatches, look) {
  // Two rows, port and starboard. The cruiser's side tubes get a column of their own at the back, or the keys get too small.
  const col = h => (h.tube ? 0 : h.x),
    row = h => Math.sign(h.z),
    line = of => [...new Set(hatches.map(of))].sort((a, b) => a - b),
    [rows, cols] = [line(row), line(col)],
    many = cols.length > 4;
  return `<div class="ms-board">${deck(many ? 36 : 0)}<div class="ms-hatches${many ? ' many' : ''}" role="group" aria-label="Hatch" style="grid-template:repeat(${rows.length},minmax(0,1fr))/repeat(${cols.length},minmax(0,1fr))">${hatches
    .map(h => {
      const { on, off, kind, word } = look(h);
      return `<button class="${kind}${on ? ' on' : ''}" data-h="${h.i}" ${off ? 'disabled' : ''} style="grid-area:${rows.indexOf(row(h)) + 1}/${cols.indexOf(col(h)) + 1}">${h.i + 1}<small>${word}</small></button>`;
    })
    .join('')}</div></div>`;
}

// act: fire(hatch, target, plan) sends one off and says true if it went; route(hatch, target) opens the chart for one that
// needs its route drawn; refit() and home() are the other two keys.
// why(f) says why a missile failed.
// What is picked is in game.target and game.hatch.
export function missileStation(el, run, act) {
  el.className = 'ms';
  el.innerHTML = `
    <div class="ms-targets" role="group" aria-label="Target"></div>
    <div class="ms-mid">
      ${hatchBoard(run.hatches, () => ({ kind: '', word: '' }))}
      <div class="range"></div>
      <div class="ms-seq" aria-hidden="true"><b class="con-plate">Launch</b>${STEPS.map(([name]) => `<span class="con-lamp">${name}</span>`).join('')}</div>
      <div class="ms-hull"></div>
    </div>
    <div class="ms-act"><button class="con-key" id="home">Head home<small>End the patrol</small></button><button class="con-key" id="way"><i class="con-bat"></i><b></b><small></small></button><button class="con-key" id="refit">Refit<small></small></button><button id="fire">Fire<small></small></button></div>`;
  const $ = q => el.querySelector(q),
    broken = i => run.damage.out.find(o => o.kind === 'hatch' && o.i === i);
  const hatches = [...$('.ms-hatches').children],
    fire = $('#fire'),
    steps = [...$('.ms-seq').querySelectorAll('.con-lamp')],
    hull = dial($('.ms-hull'), { label: 'Hull', max: run.kit.hull, big: run.kit.hull / 2, red: [0, 2] });
  // Tap a broken hatch to send the repair crew there first. Any other gets picked.
  // One whose missile never arrived says why.
  on('.ms-hatches [data-h]', d => (puzzle(run, run.hatches[d.h]) ? act.why(puzzle(run, run.hatches[d.h])) : run.hatches[d.h].state === 'out' ? mend(run, broken(+d.h)) : (game.hatch = +d.h), draw()), el);
  on('#home', act.home, el);
  on('#refit', act.refit, el);
  on('#way', () => ((ways[game.target.id] = wayTo(game.target) === 'low' ? 'top' : 'low'), draw()), el);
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
      .map(m => `<button class="con-key" data-t="${m.id}"><b></b><i class="net" hidden></i><small></small></button>`)
      .join('');
    targets = [...$('.ms-targets').children];
    on('.ms-targets [data-t]', d => ((game.target = sites.find(m => m.id === d.t)), draw()), el);
  }
  // After a shot, move on to the next loaded hatch, one like it if there is one.
  function next() {
    const was = run.hatches[game.hatch],
      left = run.hatches.filter(h => h.state === 'ready'),
      h = left.find(h => !!h.long === !!was.long && !!h.big === !!was.big) || left.find(h => !!h.long === !!was.long) || left[0];
    if (h) game.hatch = h.i;
  }
  const put = (e, key, v) => e[key] !== v && (e[key] = v);
  // What the ship's network calls a contact. Ships without one leave it out.
  const net = (e, m) => {
    const says = m ? called(m) : '';
    put(e, 'hidden', !says);
    put(e, 'textContent', says);
    if (e.dataset.says !== says) e.dataset.says = says;
    put(e, 'title', m ? sources(m) : '');
  };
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
      net(b.children[1], s.dead ? null : s);
      put(b.lastChild, 'textContent', s.dead ? 'Destroyed' : km(range(run, s)) + (s.must || run.mission.hold ? '' : ', extra'));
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
      const o = q.state === 'out' && broken(q.i),
        lost = puzzle(run, q),
        crew = o && o === run.damage.out[0]; // the repair crew is there now
      put(b, 'className', o ? 'out' + (crew ? ' crew' : '') : q.state !== 'ready' ? q.state + (lost ? ' why' : '') : (q.big ? 'long big' : q.long ? 'long' : '') + (q === h ? ' on' : ''));
      put(
        b.lastChild,
        'textContent',
        o ? (crew ? Math.ceil(o.left) + ' s' : 'Out') : q.state === 'loading' ? Math.ceil(q.wait) + ' s' : lost ? 'Why?' : WORD[q.state] || km(reach(q.b)),
      );
      b.disabled = q.state !== 'ready' && !o && !lost;
      b.setAttribute('aria-label', o ? `Hatch ${q.i + 1} is out. ${crew ? 'The crew is repairing it' : 'Send the repair crew here first'}` : lost ? `Missile from hatch ${q.i + 1}: ${lost.why.title}. See why` : `Hatch ${q.i + 1}, ${b.lastChild.textContent}`);
    });
    // The red part of the dial is where this missile falls short.
    const max = [4, 8, 16, 32, 64, 100].find(n => n * 1000 >= Math.max(far, 3000)) || 100;
    if (max !== scale) needle = dial($('.range'), { label: 'Range', unit: 'km', max: (scale = max) });
    needle.red(far / 1000);
    needle(+(d / 1000).toFixed(2), km(d));
    needle.crack(run.hull <= run.kit.hull / 2);
    hull(Math.max(0, run.hull), `${Math.max(0, run.hull)}`);
    hull.hot(run.hull < 3);
    hull.crack(run.hull <= run.kit.hull / 2);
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
    fire.classList.toggle('armed', words === `Hatch ${h.i + 1}`); // lit once it would do some good
    fire.disabled = !loaded || !!wrong[0] || m.dead || run.home !== null;
    const build = $('#refit').lastChild;
    put(
      build,
      'textContent',
      loaded ? `${part('head', h.b.head).name}, ${part('motor', h.b.motor).name.toLowerCase()}` : 'Empty',
    );
    $('#refit').disabled = !loaded;
    const way = $('#way');
    way.hidden = stage !== 2 || !loaded;
    way.firstChild.classList.toggle('up', wayTo(m) !== 'low');
    put(way.children[1], 'textContent', WAYS[wayTo(m)].name);
    put(way.lastChild, 'textContent', wayTo(m) === 'low' ? 'Under their radar' : 'Down on the roof');
    const job = !run.mission.hold && run.sites.every(q => q.dead || !q.must);
    $('#home').hidden = !way.hidden && !job && run.home === null;
    put($('#home'), 'disabled', run.home !== null || !job);
    put(
      $('#home').lastChild,
      'textContent',
      run.home !== null ? 'On our way' : job ? 'Job done' : run.mission.hold ? 'Not yet' : 'Job not done',
    );
  }
  // Once a frame: the lamps follow the newest launch, and every open hatch glows with its own missile's fire.
  let clear = 0; // seconds the last lamp stays on
  function launching(dt) {
    const l = run.launches.findLast(l => l.t > 0);
    clear = l ? 1.4 : clear - dt;
    const at = l ? l.t : clear > 0 ? LAUNCH.clear : -1;
    steps.forEach((e, i) => e.classList.toggle('lit', at >= STEPS[i][1] && at >= 0));
    for (const { h, t } of run.launches) {
      if (t <= 0) continue;
      const out = t - LAUNCH.pop,
        fire = out < 0 ? 0.15 : t < LAUNCH.light ? Math.max(0.1, 1 - out * 1.6) : Math.max(0, 0.9 - (t - LAUNCH.light)) * (0.75 + Math.random() * 0.25);
      hatches[h.i].style.setProperty('--burn', fire.toFixed(2));
    }
  }
  draw();
  return { draw, launching };
}
