// The first enemy ships. Four contacts, two of them fake, and not enough missiles to be careless.
export default {
  id: 'm7', title: 'Decoy Fleet', side: 'red', ship: 'cruiser', light: 'overcast', sea: 'rough', stage: 3,
  port: [
    { who: 'captain', say: 'They promised us more long ones for this. Then they kept some back for testing. Testing what, nobody says.' },
    { who: 'engineer', say: 'They are needed elsewhere, Captain.' },
    { who: 'captain', say: 'Everything is.' },
  ],
  supply: [{ when: 'farrowguns', short: 1 }, { when: 'm6-lost', long: -1 }],
  brief: {
    place: 'Marl Roads, grey afternoon',
    lines: [
      { who: 'fonar', say: 'Four {west} warships are at anchor in Marl Roads. Sink all four.' },
      { who: 'captain', say: 'With Farrow Island dark, they do not know we are here.', when: 'farrow' },
      { who: 'captain', say: 'Farrow Island still sees us. Somebody over there is already making coffee.', when: '!farrow' },
      { who: 'captain', say: 'Four big ships, at anchor, in a row, in the open. I was given a bicycle like that once. It was also not real.' },
      { who: 'captain', say: 'We stay out here, past their guns. Our missiles will find the way in. You find whatever comes back.' },
    ],
    intel: [
      { say: 'Four contacts at anchor in Marl Roads.', sure: true },
      { say: 'A real warship runs its radar and its engines. Watch before you spend.', sure: true },
      { say: 'All four are warships.', sure: false, truth: 'Two are barges dressed up with sheet metal.' },
    ],
  },
  targets: [
    { id: 'marl1', kind: 'ship', name: 'Contact one', must: false, far: true, dummy: true },
    { id: 'marl2', kind: 'ship', name: 'Contact two', must: true, far: true, changes: [{ when: '!farrow', alert: true }] },
    { id: 'marl3', kind: 'ship', name: 'Contact three', must: true, far: true },
    { id: 'marl4', kind: 'ship', name: 'Contact four', must: false, far: true, dummy: true },
  ],
  sets: [{ fact: 'fooled', when: 'marl1' }, { fact: 'fooled', when: 'marl4' }],
  threats: [{ on: 'leg', n: 2, from: 'marl2', kind: 'skimmer', delay: 14 }, { on: 'leg', n: 2, from: 'marl3', kind: 'skimmer', delay: 18 }],
  radio: [
    { on: 'start', who: 'radar', say: 'Four contacts, all the right size. Give me a minute with them.' },
    { on: 'leg', n: 2, who: 'radar', say: 'Two and three have radars turning. One and four are just sitting there.' },
    { on: 'leg', n: 2, who: 'captain', say: 'Either they are asleep, or they are furniture. Your choice, Weapons.' },
    { on: 'target-hit', target: 'marl1', who: 'radar', say: 'Contact one is hit. It is floating off in sheets. Captain, that was a barge.' },
    { on: 'target-hit', target: 'marl4', who: 'radar', say: 'Contact four folded up like a tin. There was no ship in it.' },
    { on: 'target-hit', target: 'marl2', who: 'radar', say: 'Two is hit, and settling. Their boats are away already. Good order.' },
    { on: 'target-hit', target: 'marl3', who: 'captain', say: 'Three is done. She is burning, and her crew are in the boats. Leave the boats be.' },
    { on: 'incoming', who: 'radar', say: 'They are shooting back! Two, low, from the harbour side!' },
    { on: 'turn-home', who: 'captain', say: 'Enough. Coming about before the rest of them wake up.' },
  ],
  debrief: {
    won: [
      { who: 'fonar', say: 'We count four ships sunk.' },
      { who: 'captain', say: 'Two ships. The other two were for the scrap man.', when: 'fooled' },
      { who: 'captain', say: 'Two ships, and two barges nobody was fooled by. Neatly done, Weapons.', when: '!fooled' },
    ],
    part: [
      { who: 'captain', say: 'We sank the furniture. The two real ones have left, and I expect they are laughing.', when: '!marl2 !marl3' },
      { who: 'captain', say: 'Of the two real ones, we got one. The other will tell everybody about us.', when: 'marl2' },
      { who: 'captain', say: 'Of the two real ones, we got one. The other will tell everybody about us.', when: 'marl3' },
    ],
    lost: [{ who: 'captain', say: 'Four sitting targets, and they are all still sitting.' }],
    always: [{ who: 'engineer', say: 'The weapon could not tell a ship from a barge. That is useful to know. Very useful.' }],
  },
};
