// The last one flown fully by hand. Far out, behind a hill. The other side speaks for the first time.
export default {
  id: 'm3', title: 'Past the Ridge', side: 'red', ship: 'missileboat', light: 'night', sea: 'moderate', stage: 1,
  port: [
    { who: 'captain', say: 'Fonar has found the launcher again. It has moved behind a hill, where nobody can see it.' },
    { who: 'radar', say: 'That is convenient.' },
    { who: 'captain', say: 'Eat your soup.' },
  ],
  supply: [{ when: 'mast', long: 1 }, { when: 'm2-lost', hull: -1 }],
  brief: {
    place: 'Sallow Inlet, after midnight',
    lines: [
      { who: 'fonar', say: 'The launcher is behind Sallow Ridge, with its own radar and guns. This ends it.' },
      { who: 'captain', say: 'It is a long way in. Do not fire early just because it is dark and you are bored.' },
      { who: 'captain', say: 'We failed at Harrow Point, so its guns moved here. There will be more fire than we were promised.', when: '!harrow' },
    ],
    intel: [
      { say: 'A ridge stands between us and the site. Their radar cannot see through it either.', sure: true },
      { say: 'Radar and guns together, close in.', sure: true },
      { say: 'This is the launcher that sank the {lost}.', sure: false, truth: 'It was built to shoot aircraft, and points at the sky.' },
    ],
  },
  targets: [
    { id: 'sallow', kind: 'nest', name: 'Sallow Ridge site', must: true, changes: [{ when: '!harrow', extraguns: true }] },
  ],
  radio: [
    { on: 'start', who: 'captain', say: 'Lights out. If you must swear, swear quietly.' },
    { on: 'start', who: 'radar', say: 'Someone is talking on the open channel. In our language. Good grammar, too.' },
    { on: 'leg', leg: 2, who: 'blue', say: 'Eastern missile boat, this is Commander {blue}, {west}. We did not sink your {lost}.' },
    { on: 'leg', leg: 2, who: 'blue', say: 'Something flew over us that night, going west. Then it turned around. Ask your own people.' },
    { on: 'leg', leg: 2, who: 'captain', say: 'Nobody answers that. {radar}, write it down.' },
    { on: 'inrange', target: 'sallow', who: 'radar', say: 'The ridge is in reach. Past it, I am guessing.' },
    { on: 'target-hit', target: 'sallow', who: 'radar', say: 'Site is burning. Captain, those rails were for shooting at aircraft. They could never hit a ship.' },
    { on: 'turn-home', who: 'captain', say: 'Home. And nobody discusses the radio until we are tied up.' },
  ],
  debrief: {
    won: [{ who: 'fonar', say: 'The {lost} is avenged. The matter is closed.' }, { who: 'captain', say: 'Twice now they have shown me the launcher. Two different places.' }],
    lost: [{ who: 'fonar', say: 'The site still stands. We will remember who was sent.' }, { who: 'captain', say: 'Let them. I have questions of my own to remember.' }],
    part: [],
    always: [{ who: 'radar', say: 'She said it turned around. And the mast said "heading west". They agree with each other, Captain.', when: 'mast' }, { who: 'radar', say: 'A missile that turns around by itself. We do not have one of those. Do we?' }],
  },
};
