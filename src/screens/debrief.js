// Home again: how it went, what each missile ran into, and what the story makes of it.
import { PEOPLE, record, ending } from '../story.js';
import { result } from '../sim/mission.js';
import { game, save, keep, go } from '../game.js';
import * as voice from '../voice.js';
import { $, sheet, on, ashore, talk } from '../ui.js';
import { WHY, side, verdict } from '../charts.js';
import { aroundShip } from '../camera.js';
import { orbit } from '../input.js';
import * as A from '../audio.js';
import { port, actEnd } from './port.js';
import { visitLab } from './lab.js';
const TITLE = { won: 'Job done', part: 'Half the job', lost: 'They are still there' };
let pick = null,
  end = null;
export const debrief = {
  name: 'debrief',
  enter() {
    const run = game.run;
    Object.assign(game, { paused: true, f: null });
    end = record(save.story, result(run));
    save.story = end.state;
    keep();
    pick = run.shots.find(f => f.end !== 'hit') || run.shots[0];
    ashore();
    draw(run);
    voice.read(end.lines);
    A.weather('calm', run.mission.light); // alongside again
    A.print();
  },
  camera: (dt, t) => aroundShip(2.4 + Math.sin(t * 0.12) * 0.2 + orbit.a, 84, 20),
};
function draw(run) {
  const S = run.shots,
    data = S.reduce((a, f) => a + (f.taught?.got || 0), 0),
    lost = run.sites.filter(m => m.must && !m.dead).map(m => m.name);
  const down = run.sites.filter(m => m.dead).map(m => m.name);
  sheet(
    `<h1 class="con-plate">${TITLE[end.grade]}</h1>${talk(end.lines, PEOPLE)}
    <div class="con-screen facts"><span>Destroyed</span><b>${down.join(', ') || 'Nothing'}</b>
      ${lost.length ? `<span>Still standing</span><b class="bad">${lost.join(', ')}</b>` : ''}
      <span>Hull</span><b class="${run.hull < 3 ? 'bad' : ''}">${Math.max(0, run.hull)} of ${run.kit.hull}${run.hull > 0 ? '' : ', forced home'}</b>
      <span>Learned from ${S.length} ${S.length === 1 ? 'missile' : 'missiles'}</span><b>${data} data</b></div>
    ${
      S.length
        ? `<div class="row shots">${S.map(f => `<button class="con-key${f === pick ? ' on' : ''}" data-n="${f.n}">${f.n}. ${f.end === 'hit' ? 'Hit' : 'Lost'}<small>${f.m.name}</small></button>`).join('')}</div>
      <p><b>${WHY[pick.end][0]}.</b> ${verdict(pick)}</p>
      <div class="con-screen chart"><canvas id="chart" role="img" aria-label="Side view of this missile's flight"></canvas></div>`
        : '<p>No missiles were fired.</p>'
    }`,
    `<button class="con-key" id="research">Research<small>${save.lab.data} data</small></button><button class="con-key red" id="next">Next patrol</button>`,
  );
  if (S.length) side($('#chart'), pick);
  on('[data-n]', d => {
    const at = $('#sheet .body').scrollTop;
    pick = S[d.n - 1];
    draw(run);
    $('#sheet .body').scrollTop = at;
  });
  on('#research', () => visitLab(() => (ashore(), draw(run))));
  on('#next', () => go(ending(save.story) ? actEnd : port));
}
