// The Skerries, from the other side. Our own jammer stands between two Eastern posts, and its noise spoils our missiles too.
export default {
  id: 'w7', title: 'Snow Day', side: 'blue', ship: 'thornhaven', light: 'dusk', sea: 'heavy', stage: 3,
  port: [
    { who: 'captain', say: 'I wrote to {shore} about the binder. They\'ve thanked me for my interest. I knew I\'d missed them.' },
    { who: 'radar', say: 'Their big cruiser\'s out tonight, ma\'am. The {cruiser}. And I know that fist on the key. It\'s the one that never answers.' },
    { who: 'captain', say: 'Bigger boat, same captain. Well, good for him.' },
  ],
  supply: [{ when: '!tug', long: 1 }, { when: 'w6-lost', hull: -1 }],
  brief: {
    place: 'The Skerries, dusk',
    lines: [
      { who: 'shore', say: 'Our jammer on Tarn Hill keeps the whole Eastern coast blind. They have landed a radar on one side of it and a battery on the other. Remove both.' },
      { who: 'captain', say: 'The jammer is ours, but snow falls on everybody. Send a missile past that hill and it\'ll lose its way. So don\'t go past the hill.' },
      { who: 'captain', say: 'And the {cruiser} is somewhere to the south, moving. You needn\'t. But you may.' },
    ],
    intel: [
      { say: 'Tarn Hill jams everything within a mile, in every direction. Ours included.', sure: true },
      { say: 'The battery is two launchers working as a pair.', sure: true },
      { say: 'The {cruiser} is at anchor behind Ostra.', sure: false, truth: 'She left hours ago, and she is looking for you.' },
    ],
  },
  targets: [
    { id: 'tarnours', kind: 'radar', side: 'blue', name: 'Tarn Hill, ours', must: false, far: true, friendly: true, jams: true, tag: { says: 'friendly', sources: 4 } },
    { id: 'ostra', kind: 'radar', name: 'Ostra radar', must: true, far: true, tag: { says: 'hostile', sources: 2 } },
    { id: 'ostrapair', kind: 'nest', name: 'Ostra paired battery', must: true, far: true, twin: true, tag: { says: 'hostile', sources: 2 } },
    { id: 'redship', kind: 'ship', side: 'red', model: 'cruiser', name: '{cruiser}', must: false, far: true, moves: true, tag: { says: 'hostile', sources: 3 } },
  ],
  threats: [
    { on: 'leg', n: 2, from: 'redship', kind: 'skimmer', delay: 14, count: 4, gap: 1 },
    { on: 'leg', n: 3, from: 'ostrapair', kind: 'diver', delay: 14, count: 4, gap: 1 },
  ],
  radio: [
    { on: 'start', who: 'radar', say: 'It\'s all snow, ma\'am. Our snow. I did ask if they could turn it down.' },
    { on: 'leg', n: 2, who: 'captain', say: 'Hello again, {boat}. Bigger boat. Same captain, I think.' },
    { on: 'leg', n: 2, who: 'radar', say: 'One click, ma\'am. From that one, it\'s practically a speech.' },
    { on: 'leg', n: 3, who: 'captain', say: 'We watched your new missile fly, Captain. It turns like the one I heard that night.', when: 'tape' },
    { on: 'leg', n: 3, who: 'captain', say: 'I had a tape for you once, Captain. I\'m told it was untidy.', when: 'owncabin' },
    { on: 'inrange', target: 'ostra', who: 'expert', say: 'In reach! Go wide of the hill. Wider than that. Wider.' },
    { on: 'incoming', who: 'radar', say: 'Inbound! It came out of the snow!' },
    { on: 'target-hit', target: 'ostra', who: 'radar', say: 'Their radar\'s gone. They\'re as blind as we are now. Fair\'s fair.' },
    { on: 'target-hit', target: 'ostrapair', who: 'captain', say: 'That\'s the pair. They could only watch one thing at a time. I know the feeling.' },
    { on: 'target-hit', target: 'redship', who: 'radar', say: 'The {cruiser}\'s hit aft. She\'s still under way. Slower.' },
    { on: 'target-hit', target: 'tarnours', who: 'radar', say: 'The snow\'s gone! Ma\'am, I can see everything! Oh. That was ours, wasn\'t it?' },
    { on: 'target-hit', target: 'tarnours', who: 'captain', say: 'It was, rather. I\'ll think of something to put in the log.' },
    { on: 'turn-home', who: 'captain', say: 'That\'s enough winter for one day. Coming about.' },
  ],
  debrief: {
    won: [{ who: 'captain', say: 'Both sides of the hill are clear. {shore} says well done, and means it, so do mark the date.' }],
    part: [{ who: 'captain', say: 'Half the hill is still theirs. They\'ll be closer next time, and crosser.' }],
    lost: [{ who: 'captain', say: 'Two posts, still there. And a cruiser that knows our name.' }],
    always: [
      { who: 'expert', say: 'I\'ve been reading how it learns. It isn\'t only what we type in. Anything you fire at, Weapons, it marks as hostile. So does every ship on the network, from then on.' },
      { who: 'captain', say: 'So Weapons has been teaching it.' },
      { who: 'expert', say: 'I hadn\'t thought of it like that.' },
    ],
  },
};
