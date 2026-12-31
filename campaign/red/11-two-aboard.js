// Act three opens, years later again. The big missile comes aboard: two at most, and it chooses from what it sees.
export default {
  id: 'm11', title: 'Two Aboard', side: 'red', ship: 'cruiser', light: 'dawn', sea: 'moderate', stage: 4,
  grants: ['stage4', 'deep', 'director'],   // the story hands these over, so nobody gets stuck without them
  port: [
    { who: 'captain', say: 'Nine more years. They offered me a desk. It had a very good chair. I am here.' },
    { who: 'radar', say: 'They made me an officer, Captain. I still sit at the same scope.' },
    { who: 'captain', say: 'Two of the big ones are aboard. {big}. It took a crane, and nobody spoke while it swung.' },
    { who: 'engineer', say: 'You give it a place, and it goes and looks. What it does there, it decides. It asks you once, if there is time.' },
    { who: 'captain', say: 'And if there is no time?' },
    { who: 'engineer', say: 'Then it does not ask, Captain.' },
  ],
  supply: [{ when: '!friend', short: 1 }],
  brief: {
    place: 'Far off Stonehead, sunrise',
    lines: [
      { who: 'fonar', say: 'The peace talks have failed. {west} has a command post dug into Stonehead. Use the new weapon.' },
      { who: 'captain', say: 'Fonar has a new voice. Younger. The words have not changed.' },
      { who: 'captain', say: 'Two missiles, one target. I would like to know what they do before we need them to do it.' },
    ],
    intel: [
      { say: 'The command post is buried deep. Only a direct hit from above gets in.', sure: true },
      { say: 'Two decoy sites beside it, with heaters running.', sure: true },
      { say: 'The weapon only takes the target it was sent for.', sure: false, truth: 'It takes the one it is surest of.' },
    ],
  },
  targets: [
    { id: 'stonehead', kind: 'bunker', name: 'Stonehead command post', must: true, far: true, armour: 2, off: 200 },
    { id: 'stonefake1', kind: 'nest', name: 'Stonehead north', must: false, far: true, dummy: true, hot: 1.1 },
    { id: 'stonefake2', kind: 'nest', name: 'Stonehead south', must: false, far: true, dummy: true, hot: 0.9 },
  ],
  sets: [{ fact: 'liked', when: 'stonefake1' }, { fact: 'liked', when: 'stonefake2' }],
  // from aircraft, out of the open sea
  threats: [
    { on: 'flying', kind: 'skimmer', delay: 8, count: 5, gap: 0.9 },
    { on: 'leg', n: 2, kind: 'skimmer', delay: 20, count: 5, gap: 0.9 },
    { on: 'flying', kind: 'diver', delay: 100, count: 6, gap: 0.9 },
    { on: 'leg', n: 3, kind: 'fast', delay: 14, count: 5, gap: 0.9 },
    { on: 'flying', kind: 'fast', delay: 210, count: 5, gap: 0.9 },
  ],
  radio: [
    { on: 'start', who: 'captain', say: 'Ahead slow. I want a steady deck for this.' },
    { on: 'inrange', target: 'stonehead', who: 'engineer', say: 'It has been able to reach since breakfast, Captain.' },
    { on: 'launch', who: 'radar', say: 'Big hatch open. The whole ship just leaned.' },
    { on: 'launch', who: 'captain', say: 'Mother of... All right. She is away.' },
    { on: 'incoming', who: 'radar', say: 'Inbound, from the open sea! They had aircraft waiting for us!' },
    { on: 'incoming', who: 'captain', say: 'Let the big one think for itself. You have the gun.' },
    { on: 'ask', who: 'engineer', say: 'It sees something. It is asking you which. Answer, or it will answer for you.' },
    { on: 'agreed', target: 'stonehead', who: 'engineer', say: 'It has decided. The right one.' },
    { on: 'agreed', target: 'stonefake1', who: 'radar', say: 'It is turning north. That is not the one we gave it.' },
    { on: 'agreed', target: 'stonefake2', who: 'radar', say: 'It is turning south. That is not the one we gave it.' },
    { on: 'target-hit', target: 'stonehead', who: 'radar', say: 'Stonehead is gone. From here. In four minutes.' },
    { on: 'turn-home', who: 'captain', say: 'Coming about. Somebody close that hatch. It is staring at me.' },
  ],
  debrief: {
    won: [{ who: 'fonar', say: 'Stonehead is confirmed. The weapon is approved for general use.' }, { who: 'captain', say: 'General use. As if it were a shovel.' }],
    part: [{ who: 'captain', say: 'We sent it for one thing and it brought us another.' }],
    lost: [{ who: 'captain', say: 'All that, for a hole in a field. I am not sure I am sorry.' }],
    always: [
      { who: 'engineer', say: 'It preferred the warm one. It was not wrong, by its own rules. We did not write it many rules.', when: 'liked' },
      { who: 'radar', say: 'I watched the track. The way it leaned around the headland. That is how you used to draw it, Weapons.' },
    ],
  },
};
