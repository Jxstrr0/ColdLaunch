// The first Western patrol. Flown by hand, crude camera. Gannet Head has just been hit, and this is the answer.
export default {
  id: 'w1', title: 'Return Call', side: 'blue', ship: 'escort', light: 'dawn', sea: 'moderate', stage: 1,
  port: [
    { who: 'captain', say: 'Welcome aboard the {escort}. She\'s small and she\'s tidy, and there is tea at four, whatever else is happening at four.' },
    { who: 'captain', say: 'I drive. {blueradar} looks. You shoot. If we all stick to that, nobody has to be brave.' },
  ],
  brief: {
    place: 'Off Cape Velnik, first light',
    lines: [
      { who: 'captain', say: 'Ten nights ago an Eastern boat, the {lost}, went down in her own water. They say we did it. Yesterday they flattened our radar on Gannet Head.' },
      { who: 'shore', say: '{escort}, this is {shore}. We sank nobody. Kindly return the compliment. Their coast radar on Cape Velnik.' },
      { who: 'captain', say: 'So we are all very cross about something one of us didn\'t do. In and out, Weapons. Keep it low, and keep it neat.' },
    ],
    intel: [
      { say: 'One radar post on the cape. It sends missiles at anything flying high.', sure: true },
      { say: 'It sees poorly close to the water.', sure: true },
      { say: 'South of the cape there is only a farm.', sure: false, truth: 'One of the barns has a gun in it.' },
    ],
  },
  targets: [
    { id: 'velnik', kind: 'radar', name: 'Cape Velnik radar', must: true },
    { id: 'barn', kind: 'bunker', look: 'barn', name: 'Gun in a barn', must: false, hidden: true },
  ],
  threats: [{ on: 'launch', kind: 'drone', delay: 34 }],   // gun practice once the first missile is done: harmless
  radio: [
    { on: 'start', who: 'captain', say: 'Slow ahead. Good morning, everybody. Hats on.' },
    { on: 'start', who: 'radar', say: 'Their dish is turning, ma\'am. I don\'t think it\'s had its coffee yet either.' },
    { on: 'drone', who: 'captain', say: 'That drone is ours, for practice. Do shoot it down. They\'ve sent a form to fill in if you don\'t.' },
    { on: 'drone-down', who: 'captain', say: 'Lovely. There is a different form for that.' },
    { on: 'inrange', target: 'velnik', who: 'radar', say: 'Cape Velnik\'s in reach.' },
    { on: 'inrange', target: 'velnik', who: 'captain', say: 'In your own time, Weapons. Nearer is easier. Nearer is also nearer.' },
    { on: 'launch', who: 'captain', say: 'Hatch open. Off you go, then. Keep it low.' },
    { on: 'shiphit', who: 'radar', say: 'Ma\'am, that barn just fired at us.' },
    { on: 'shiphit', who: 'captain', say: 'Then it isn\'t a barn, {blueradar}.' },
    { on: 'target-hit', target: 'velnik', who: 'radar', say: 'Their dish has stopped. So has everybody\'s breakfast.' },
    { on: 'target-hit', target: 'barn', who: 'captain', say: 'Well done. I\'d started to take that barn personally.' },
    { on: 'turn-home', who: 'captain', say: 'That\'s the end of the leg. Coming about for home.' },
  ],
  debrief: {
    won: [
      { who: 'captain', say: 'One radar each. In a sensible world we\'d shake hands now and stop.' },
      { who: 'captain', say: 'And one barn. I shall have to explain the barn.', when: 'barn' },
    ],
    part: [{ who: 'captain', say: 'We came for a radar and we got a barn. {shore} will want that in writing.' }],
    lost: [{ who: 'captain', say: 'It can still see us. Never mind. We know where it lives.' }],
    always: [{ who: 'radar', say: 'Ma\'am, I was on watch the night their boat went down. Something flew over us. Low, quick, going west. Then it turned round and went back.' }, { who: 'captain', say: 'I know. I reported it that same night. Twice. {shore} thanked me for my interest.' }],
  },
};
