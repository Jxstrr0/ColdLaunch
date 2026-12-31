// Red and blue ships close together. The missile knows shapes, not flags.
export default {
  id: 'm12', title: 'Crowded Water', side: 'red', ship: 'cruiser', light: 'dusk', sea: 'rough', stage: 4,
  grants: ['sam2'],
  port: [
    { who: 'captain', say: 'New launchers aft. They reach far out, before anything gets near us. Fonar must want this hull back.' },
    { who: 'engineer', say: 'Fonar asked for one change. The weapon will ask you for less time than before.' },
    { who: 'captain', say: 'Whose idea was that?' },
    { who: 'engineer', say: 'Someone who has never been asked anything.' },
  ],
  supply: [{ when: 'm11-lost', hull: -1 }],
  brief: {
    place: 'The Harl Narrows, dusk',
    lines: [
      { who: 'fonar', say: 'Two {west} destroyers are chasing one of our minesweepers through the Narrows. Stop them.' },
      { who: 'captain', say: 'Three ships, one narrow piece of water. Ours is in the middle of it.' },
      { who: 'captain', say: 'You know what the big one does when it has a choice. Perhaps do not give it one.' },
      { who: 'captain', say: 'And nobody aboard has forgotten the Kolodets.', when: 'friend' },
    ],
    intel: [
      { say: 'Two destroyers, moving fast. Our minesweeper is close ahead of them.', sure: true },
      { say: 'If you send it far from ours, it will not see ours.', sure: true },
      { say: 'The weapon knows our ships from theirs.', sure: false, truth: 'It knows shapes. It does not know flags.' },
    ],
  },
  targets: [
    { id: 'harl1', kind: 'ship', name: 'First destroyer', must: true, far: true, moves: true, tough: 2 },
    { id: 'harl2', kind: 'ship', name: 'Second destroyer', must: true, far: true, moves: true, tough: 2 },
    { id: 'sweeper', kind: 'ship', name: 'Our minesweeper', must: false, far: true, moves: true, friendly: true },
  ],
  threats: [
    { on: 'flying', from: 'harl2', kind: 'skimmer', delay: 6, count: 5, gap: 1 },
    { on: 'leg', n: 2, from: 'harl1', kind: 'fast', delay: 14, count: 5, gap: 1 },
    { on: 'flying', from: 'harl2', kind: 'diver', delay: 95, count: 6, gap: 1 },
    { on: 'leg', n: 3, from: 'harl1', kind: 'fast', delay: 10, count: 6, gap: 1 },
  ],
  radio: [
    { on: 'start', who: 'radar', say: 'Three of them, bunched up tight. Ours is the small one. I think.' },
    { on: 'leg', n: 2, who: 'fonar', say: 'You have a weapon for this, {cruiser}. Use it.' },
    { on: 'leg', n: 2, who: 'captain', say: 'We have several weapons for this. Weapons will choose. That is the name of the job.' },
    { on: 'ask', who: 'radar', say: 'It is asking! Three shapes, and it wants to know which!' },
    { on: 'agreed', target: 'harl1', who: 'radar', say: 'It has taken the first destroyer. Good. Good.' },
    { on: 'agreed', target: 'harl2', who: 'radar', say: 'It has taken the second destroyer.' },
    { on: 'agreed', target: 'sweeper', who: 'radar', say: 'No. No, it has picked ours! Weapons, overrule it!' },
    { on: 'incoming', who: 'radar', say: 'They have seen us! Inbound, fast ones!' },
    { on: 'target-hit', target: 'harl1', who: 'radar', say: 'First one is stopped. Rafts away.' },
    { on: 'target-hit', target: 'harl2', who: 'captain', say: 'Second one has had enough. She is turning back.' },
    { on: 'target-hit', target: 'sweeper', who: 'captain', say: 'That was ours. Get me her captain on the radio. Get me anybody.' },
    { on: 'turn-home', who: 'captain', say: 'Coming about.' },
  ],
  debrief: {
    won: [{ who: 'captain', say: 'Both destroyers are out of it.' }],
    part: [{ who: 'captain', say: 'Not clean. Nothing in that water was going to be clean.' }],
    lost: [{ who: 'captain', say: 'We did not stop them. We only watched, with very expensive glasses.' }],
    always: [
      { who: 'radar', say: 'The sweeper\'s crew are all in the rafts, Captain. They are asking who hit them. What do I say?', when: 'sweeper' },
      { who: 'captain', say: 'You say it was us. You say it first, before Fonar tells them otherwise.', when: 'sweeper' },
      { who: 'radar', say: 'The sweeper is still afloat. She flashed us a lamp. It says: "Whoever that was, thank you."', when: '!sweeper' },
      { who: 'engineer', say: 'I need to tell you both something. Not on the radio. Not yet.' },
    ],
  },
};
