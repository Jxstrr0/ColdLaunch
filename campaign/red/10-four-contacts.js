// The act's last battle. One contact is a friend who was reported as an enemy. The player can hear it, if they listen.
export default {
  id: 'm10', title: 'Four Contacts', side: 'red', ship: 'cruiser', light: 'storm', sea: 'heavy', stage: 3,
  port: [
    { who: 'captain', say: 'They are coming out to find us. For once, somebody else has to do the travelling.' },
    { who: 'engineer', say: 'Then we shall have good recordings.' },
    { who: 'captain', say: 'One day I will ask what the reels are for. Not today. Today I am busy.' },
  ],
  supply: [{ when: 'papers', short: 1 }, { when: 'm9-lost', hull: -1 }],
  brief: {
    place: 'Open water, with a storm coming on',
    lines: [
      { who: 'fonar', say: 'Four enemy contacts between you and home. Nothing of ours is out there. Sink everything.' },
      { who: 'captain', say: 'The {blueship} leads them. No hill to hide behind this time, for either of us.', when: '!blueship' },
      { who: 'captain', say: 'Their best ship is still in the yard, thanks to you. That leaves these.', when: 'blueship' },
      { who: 'captain', say: 'Fonar says everything. Fonar is in an office. Look before you spend.' },
    ],
    intel: [
      { say: 'We still use the old boat\'s callsign, Ryabina.', sure: true },
      { say: 'Two warships and a command ship, moving together.', sure: true },
      { say: 'A fourth contact, alone and slow, to the south.', sure: true },
      { say: 'Nothing of ours is in the area.', sure: false, truth: 'The fourth contact is the Kolodets.' },
    ],
  },
  targets: [
    { id: 'lead', kind: 'ship', name: 'Contact one', must: true, far: true, moves: true, changes: [{ when: 'tarn', jams: false }, { when: '!tarn', jams: true }] },
    { id: 'left', kind: 'ship', name: 'Contact two', must: true, far: true, moves: true },
    { id: 'right', kind: 'ship', name: 'Contact three', must: true, far: true, moves: true },
    { id: 'friend', kind: 'ship', name: 'Contact four', must: false, far: true, friendly: true, ordered: 'fonar' },
  ],
  threats: [
    { on: 'leg', n: 2, from: 'lead', kind: 'skimmer', delay: 14, count: 3, gap: 1 },
    { on: 'leg', n: 2, from: 'left', kind: 'diver', delay: 24, count: 3, gap: 1 },
    { on: 'leg', n: 3, from: 'right', kind: 'skimmer', delay: 14, count: 3, gap: 1 },
  ],
  radio: [
    { on: 'start', who: 'radar', say: 'Four contacts. Three of them keep station like a parade. The fourth cannot hold a straight line.' },
    { on: 'leg', n: 2, who: 'kolodets', say: 'Ryabina, Kolodets here. Engine is out and our lights are off. Is that you on the horizon?', when: 'tarn' },
    { on: 'leg', n: 2, who: 'kolodets', say: '...yabina, ...lodets... engine... lights off... is that...', when: '!tarn' },
    { on: 'leg', n: 2, who: 'radar', say: 'Too much jamming to place it. But I know that winch.', when: '!tarn' },
    { on: 'leg', n: 3, who: 'fonar', say: 'Contact four is still showing. Sink it, Ryabina.' },
    { on: 'leg', n: 3, who: 'captain', say: 'You heard Fonar. You also have ears.' },
    { on: 'incoming', who: 'radar', say: 'Inbound! More than one! They are taking turns!' },
    { on: 'incoming', who: 'captain', say: 'All guns! Weapons, you keep working. We will keep you floating.' },
    { on: 'target-hit', target: 'lead', who: 'radar', say: 'Their command ship is dead in the water. Boats are going down the side.' },
    { on: 'target-hit', target: 'left', who: 'captain', say: 'Two is out of it. Turning away, low in the water.' },
    { on: 'target-hit', target: 'right', who: 'radar', say: 'Three has stopped shooting. Rafts in the water.' },
    { on: 'target-hit', target: 'friend', who: 'kolodets', say: 'Ryabina! Ryabina, stop! This is Kolodets! We are taking to the boats!' },
    { on: 'target-hit', target: 'friend', who: 'captain', say: 'All stop. Lower everything that floats. Get them out of the water.' },
    { on: 'turn-home', who: 'captain', say: 'The storm is here. Coming about.' },
  ],
  debrief: {
    won: [{ who: 'captain', say: 'They came out to find us, and they found us. The way home is open.' }],
    part: [
      { who: 'captain', say: 'Some of them are still out there. So are we. Call it a draw, and do not tell Fonar.', when: '!friend' },
      { who: 'captain', say: 'Some of them are still out there. That is not what I will remember about today.', when: 'friend' },
    ],
    lost: [{ who: 'captain', say: 'We ran through them in the rain. It was not a battle. It was weather.' }],
    always: [
      { who: 'captain', say: 'All of the Kolodets\'s people are aboard, wet and alive. Her captain shook my hand. I would rather have been hit.', when: 'friend' },
      { who: 'kolodets', say: 'Thank you for the tow, Ryabina. Fonar has us listed as sunk. Should we call and tell them?', when: '!friend' },
    ],
  },
};
