// The autopilot arrives, and the first ships to shoot at. The tender is unarmed, and what hangs from its crane matters.
export default {
  id: 'w3', title: 'Something in the Mud', side: 'blue', ship: 'escort', light: 'overcast', sea: 'rough', stage: 2,
  grants: ['stage2', 'heavy'],   // the story hands these over, so nobody gets stuck without them
  port: [
    { who: 'captain', say: 'New guidance. It flies itself, near enough, and you tell it when it\'s being silly. Two in the air at once, if you like.' },
    { who: 'radar', say: 'I\'ve found what they were looking for. It\'s ours. I mean, it\'s theirs. But it\'s in our mud.', when: 'listened' },
    { who: 'radar', say: 'A fisherman found what they were looking for, ma\'am. He tied a buoy to it and went home for his dinner.', when: '!listened' },
  ],
  supply: [{ when: 'kosta', long: 1 }, { when: 'w2-lost', hull: -1 }],
  brief: {
    place: 'Teal Flats, a grey morning',
    lines: [
      { who: 'captain', say: 'There is a missile lying in the shallows on our side of the line. Eastern. It came down the same night the {lost} did, and it didn\'t go off.' },
      { who: 'captain', say: 'They\'ve come to fetch it. Two patrol ships standing guard, and a tender with a crane. I want to see what\'s on that hook.' },
      { who: 'shore', say: 'Sink all three, please. Nobody needs to see what is on the hook.' },
      { who: 'captain', say: 'The tender isn\'t armed, and it\'s a long way for a crane to fall. I merely mention it.' },
    ],
    intel: [
      { say: 'Two patrol ships at anchor, one at each end of the flats.', sure: true },
      { say: 'The tender has a crane and no guns.', sure: true },
      { say: 'It is a spent practice round, of no interest.', sure: false, truth: 'It is fuelled and painted grey, and the number has been covered up.' },
    ],
  },
  targets: [
    { id: 'guardn', kind: 'ship', side: 'red', model: 'patrol', name: 'North patrol ship', must: true },
    { id: 'guards', kind: 'ship', side: 'red', model: 'patrol', name: 'South patrol ship', must: true, changes: [{ when: '!kosta', alert: true }] },
    { id: 'tender', kind: 'ship', side: 'red', model: 'tender', name: 'Tender with a crane', must: false, unarmed: true, ordered: 'shore' },
  ],
  sets: [{ fact: 'number', when: 'guardn guards !tender' }],
  threats: [{ on: 'leg', n: 2, from: 'guardn', kind: 'skimmer', delay: 12 }],
  radio: [
    { on: 'start', who: 'radar', say: 'Three of them on the flats, ma\'am. The middle one has something long and grey on the hook.' },
    { on: 'start', who: 'captain', say: 'Gently does it. We\'d like the big fish, not the fisherman.' },
    { on: 'launch', self: true, who: 'radar', say: 'It\'s flying itself! Look at it go. Give it a nudge if it wanders off.' },
    { on: 'leg', n: 2, who: 'shore', say: '{escort}, the tender is still afloat. Is there a difficulty?' },
    { on: 'leg', n: 2, who: 'captain', say: 'Terrible line, {shore}. You\'re all crackle.' },
    { on: 'incoming', who: 'radar', say: 'Missile, low, coming straight at us!' },
    { on: 'incoming', who: 'captain', say: 'Autocannon, if you wouldn\'t mind. Quickly.' },
    { on: 'target-hit', target: 'guardn', who: 'radar', say: 'North ship\'s hit and settling. Boats are away. They\'re very orderly about it.' },
    { on: 'target-hit', target: 'guards', who: 'captain', say: 'South ship is finished. Leave the boats alone, please, everyone.' },
    { on: 'target-hit', target: 'tender', who: 'radar', say: 'The crane\'s gone over. Whatever was on the hook is back in the mud, ma\'am. In pieces.' },
    { on: 'turn-home', who: 'captain', say: 'Time\'s up. Coming about.' },
  ],
  debrief: {
    won: [
      { who: 'captain', say: 'The tender put it down on a sandbank and left, as good as gold. We\'ve got the whole thing on deck, under the good tarpaulin.', when: '!tender' },
      { who: 'shore', say: 'All three. Splendid. A van will come for the pieces.', when: 'tender' },
    ],
    part: [{ who: 'captain', say: 'They kept what was left of their guard, and we kept our distance. {shore}\'s divers went in after dark and got it anyway.' }],
    lost: [{ who: 'captain', say: 'They\'d have had it home by lunch, only the cable snapped. {shore}\'s divers have it now. Nobody has thought to tell me why.' }],
    always: [
      { who: 'radar', say: 'Somebody had painted over the number. And then somebody else very carefully scraped it clean. That was me, ma\'am. I wrote it down.', when: 'number' },
      { who: 'captain', say: '{shore} sent a van this morning, and took it away. I asked for a receipt. The driver laughed.', when: 'number' },
      { who: 'radar', say: 'I\'d have liked to see it, ma\'am. Just for a minute.', when: '!number' },
    ],
  },
};
