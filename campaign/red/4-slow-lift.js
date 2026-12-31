// The new missile arrives: it flies itself and you correct it, so two can be in the air at once.
export default {
  id: 'm4', title: 'Slow Lift', side: 'red', ship: 'boat', light: 'overcast', sea: 'heavy', stage: 2,
  grants: ['stage2', 'heavy'],   // the story hands these over, so nobody gets stuck without them
  port: [
    { who: 'captain', say: 'New missiles. They find their own way, more or less. You only need to correct them.' },
    { who: 'radar', say: 'The people who brought them would not say where they work. And somebody has painted over the serial numbers.' },
    { who: 'captain', say: 'Two can fly at once now. So you may be wrong twice as fast.' },
  ],
  supply: [{ when: 'sallow', long: 1 }, { when: 'm3-lost', hull: -1 }],
  brief: {
    place: 'Over the wreck of the {lost}',
    lines: [
      { who: 'captain', say: 'The salvage ship Kolodets is lifting what is left of the {lost}. She cannot move while the cable is down.' },
      { who: 'captain', say: 'Two posts can see her, one on each side of the bay. If either is still there when she lifts, she has to cut the cable.' },
      { who: 'fonar', say: 'We did not order any salvage.' },
      { who: 'captain', say: 'The radio is very poor today.' },
    ],
    intel: [
      { say: 'On the radio, the {boat} is called Ryabina.', sure: true },
      { say: 'Radar on Lantern Rock, to the north. Bunker with guns at Cutler\'s Reach, to the south.', sure: true },
      { say: 'They will shell the Kolodets first, not us.', sure: false, truth: 'They shell the ship that is shooting. That is you.' },
    ],
  },
  targets: [
    { id: 'lantern', kind: 'radar', name: 'Lantern Rock radar', must: true },
    { id: 'cutler', kind: 'bunker', name: 'Cutler\'s Reach bunker', must: true, changes: [{ when: '!sallow', extraguns: true }] },
  ],
  threats: [{ on: 'leg', n: 2, from: 'lantern', kind: 'skimmer', delay: 10 }],
  radio: [
    { on: 'start', who: 'kolodets', say: 'Ryabina, this is Kolodets. Cable is down. We are now the slowest thing on this sea.' },
    { on: 'start', who: 'captain', say: 'Ryabina hears you. Take your time. Not too much of it.' },
    { on: 'leg', n: 2, who: 'fonar', say: 'Kolodets, Fonar. Stop work and return to port. That is an order.' },
    { on: 'leg', n: 2, who: 'kolodets', say: 'Say again, Fonar? The winch is very loud.' },
    { on: 'launch', self: true, who: 'radar', say: 'She is flying herself. Look at that. Nudge her if she wanders.' },
    { on: 'incoming', who: 'radar', say: 'Missile, coming at us! Low, over the swell!' },
    { on: 'incoming', who: 'captain', say: 'Autocannon, wake up!' },
    { on: 'target-hit', target: 'lantern', who: 'radar', say: 'Lantern Rock is dark.' },
    { on: 'target-hit', target: 'cutler', who: 'kolodets', say: 'Shells have stopped on the south side. Bless you, Ryabina.' },
    { on: 'turn-home', who: 'captain', say: 'That is all the time we could buy. Kolodets, are you up?' },
  ],
  sets: [{ fact: 'casing', when: 'lantern cutler' }],
  debrief: {
    won: [{ who: 'kolodets', say: 'We have your boat\'s stern on deck, and something that is not hers. A piece of motor casing.' }, { who: 'radar', say: 'Its number is painted over, Captain. Same grey paint. Same brush, I think.' }],
    part: [{ who: 'kolodets', say: 'We had to cut the cable. I am sorry. It was nearly up.' }, { who: 'captain', say: 'You are all still floating. That will do for today.' }],
    lost: [{ who: 'kolodets', say: 'Too hot, Ryabina. We cut the cable and ran.' }, { who: 'captain', say: 'Then whatever is down there stays down there. Somebody ashore will sleep well.' }],
  },
};
