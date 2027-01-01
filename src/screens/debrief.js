// Home again: how it went, what each missile ran into, and what the story makes of it.
import { people, record } from '../story.js';
import { result } from '../sim/mission.js';
import { game, save, keep, go } from '../game.js';
import * as voice from '../voice.js';
import { $, sheet, on, ashore, talk, late } from '../ui.js';
import { side } from '../charts.js';
import { whySlip } from '../ui/why.js';
import { aroundShip } from '../camera.js';
import { orbit } from '../input.js';
import * as A from '../audio.js';
import { port } from './port.js';
import { visitLab } from './lab.js';
import { nodesOf, canLearn } from '../sim/research.js';
import { lesson } from '../teach.js';
import { title } from './title.js';
import { best, kept } from '../tape.js';
const TITLE = { won: 'Job done', part: 'Half the job', lost: 'They are still there' };
const HOLD = { won: 'Still afloat', part: 'Quiet again', lost: 'She is gone' }; // when nothing had to be destroyed
let pick = null,
  end = null,
  told = null; // what the captain says about research, the first time there is something to buy
export const debrief = {
  name: 'debrief',
  enter() {
    const run = game.run;
    Object.assign(game, { paused: true, f: null });
    run.damage.home = true; // fires out, everybody back aboard
    end = record(game.replay || save.story, result(run));
    if (!game.replay) save.story = end.state;
    keep();
    const S = ended(run);
    pick = S.find(f => f.end !== 'hit') || S[0];
    told = nodesOf(save.lab).some(n => canLearn(save.lab, n.id).ok) ? lesson('research') : null;
    ashore();
    draw(run);
    voice.read(told ? [...end.lines, told] : end.lines);
    A.weather('calm', run.mission.light); // alongside again
    A.print();
  },
  camera: (dt, t) => aroundShip(2.4 + Math.sin(t * 0.12) * 0.2 + orbit.a, 84, 20),
};
// If she was lost, some may still have been on their way.
const watch = (key, f, title) => late($(`#sheet ${key}`), import('../reel.js'), q => q.play(game.run, f, { title }));
const ended = run => run.shots.filter(f => f.end);
function draw(run) {
  const S = ended(run),
    data = S.reduce((a, f) => a + (f.taught?.got || 0), 0),
    lost = run.sites.filter(m => m.must && !m.dead).map(m => m.name);
  const star = best(run),
    down = run.sites.filter(m => m.dead).map(m => m.name);
  sheet(
    `<h1 class="con-plate">${run.mission.hold ? HOLD[end.grade] : run.sunk ? 'Towed home' : TITLE[end.grade]}</h1>${star ? `<button class="con-key" id="watch">Watch your best hit<small>${star.m.name}, in slow motion</small></button>` : ''}${talk(told ? [...end.lines, told] : end.lines, people())}
    <div class="con-screen facts"><span>Destroyed</span><b>${run.sunk ? 'Nothing that counts' : down.join(', ') || 'Nothing'}</b>
      ${lost.length && !run.sunk ? `<span>Still standing</span><b class="bad">${lost.join(', ')}</b>` : ''}
      <span>Hull</span><b class="${run.hull < 3 ? 'bad' : ''}">${run.hull} of ${run.kit.hull}${run.beaten ? ', forced home' : ''}</b>
      <span>Learned from ${S.length} ${S.length === 1 ? 'missile' : 'missiles'}</span><b>${data} data</b></div>
    ${
      S.length
        ? `<div class="row shots">${S.map(f => `<button class="con-key${f === pick ? ' on' : ''}" data-n="${f.n}">${f.n}. ${f.why.short}<small>${f.m.name}</small></button>`).join('')}</div>
      ${whySlip(pick, true)}
      ${kept(run, pick) && pick !== star ? '<button class="con-key" id="again">Watch this one</button>' : ''}
      <div class="con-screen chart"><canvas id="chart" role="img" aria-label="Side view of this missile's flight"></canvas></div>`
        : `<p class="slip">${run.shots.length ? 'What you fired was still on its way.' : 'No missiles were fired.'}</p>`
    }`,
    `<button class="con-key${told ? ' teach' : ''}" id="research">Research<small>${save.lab.data} data</small></button><button class="con-key red" id="next">${game.replay ? 'Title screen' : 'Next patrol'}</button>`,
  );
  if (S.length) side($('#chart'), pick);
  on('[data-n]', d => {
    const at = $('#sheet .body').scrollTop;
    pick = S.find(f => f.n === +d.n);
    draw(run);
    $('#sheet .body').scrollTop = at;
  });
  on('#watch', () => watch('#watch', star, 'Your best hit'));
  on('#again', () => watch('#again', pick, pick.why.title));
  on('#research', () => visitLab(() => (ashore(), draw(run))));
  on('#next', () => go(game.replay ? title : port));
}
