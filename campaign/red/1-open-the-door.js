// Flown by hand, crude camera. The first patrol.
export default {
  id: 'm1', title: 'Open the Door', side: 'red', ship: 'boat', light: 'dawn', sea: 'moderate', stage: 1,
  port: [
    { who: 'captain', say: 'Welcome aboard the {boat}. She is small, she leaks, and she is faster than she looks.' },
    { who: 'captain', say: 'I sail. {radar} watches. You shoot. Nobody touches anybody else\'s job.' },
  ],
  brief: {
    place: 'Off Gannet Head, first light',
    lines: [
      { who: 'captain', say: 'Nine nights ago one missile sank our sister boat, the {lost}, in our own water. Her crew all reached the rafts. The boat did not come home.' },
      { who: 'fonar', say: '{west} fired it. Their radar post on Gannet Head watches this whole coast. Put it out.' },
      { who: 'captain', say: 'One pass, in and out. While it can see, we do not stay.' },
    ],
    intel: [
      { say: 'One radar post on the headland. It sends missiles at anything flying high.', sure: true },
      { say: 'It sees poorly close to the water.', sure: true },
      { say: 'No guns anywhere on this shore.', sure: false, truth: 'A gun bunker sits further in.' },
    ],
  },
  targets: [
    { id: 'gannet', kind: 'radar', name: 'Gannet Head radar', must: true },
    { id: 'gannetguns', kind: 'bunker', name: 'Shore bunker', must: false, hidden: true },
  ],
  threats: [{ on: 'launch', kind: 'drone', delay: 34 }],   // gun practice once the first missile is done: harmless
  radio: [
    { on: 'start', who: 'captain', say: 'Slow ahead. Let them think we are fishing.' },
    { on: 'start', who: 'radar', say: 'Their dish is turning. It has not stopped on us.' },
    { on: 'drone', who: 'captain', say: 'That drone is ours. Shoot it down before somebody ashore wants it back.' },
    { on: 'drone-down', who: 'captain', say: 'Very good. That was state property. Nobody saw anything.' },
    { on: 'inrange', target: 'gannet', who: 'radar', say: 'Gannet Head is in reach.' },
    { on: 'inrange', target: 'gannet', who: 'captain', say: 'Your choice, Weapons. Closer is easier. Closer is also closer.' },
    { on: 'launch', who: 'captain', say: 'Hatch open. There she goes. Keep her low.' },
    { on: 'shiphit', who: 'captain', say: 'Guns! Fonar told us there were no guns.' },
    { on: 'shiphit', who: 'radar', say: 'Concrete bunker, past the post. It was under netting.' },
    { on: 'target-hit', target: 'gannet', who: 'radar', say: 'Their dish is gone. The whole coast just went quiet.' },
    { on: 'target-hit', target: 'gannetguns', who: 'captain', say: 'Through the roof. Good. I was tired of them.' },
    { on: 'turn-home', who: 'captain', say: 'That is the end of the leg. Coming about for home.' },
  ],
  debrief: {
    won: [
      { who: 'captain', say: 'The door is open. Fonar is pleased, and that never lasts.' },
      { who: 'captain', say: 'And the bunker too. You will be asked to do that every time now.', when: 'gannetguns' },
    ],
    part: [{ who: 'captain', say: 'The bunker is gone and the radar is not. We came for the radar.' }],
    lost: [{ who: 'captain', say: 'It still sees us. So next time they will be waiting. We go anyway.' }],
    always: [{ who: 'radar', say: 'One odd thing, Captain. That dish was not watching the sea. It was watching the sky to the east. Our side.' }],
  },
};
