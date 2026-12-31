// The end. The order from the first night, given again. The choice is made with the hatch: fire and overrule, or keep it shut.
export default {
  id: 'm14', title: 'The Same Night', side: 'red', ship: 'cruiser', light: 'fog', sea: 'calm', stage: 4,
  port: [
    { who: 'captain', say: 'The {boat} left an hour ago with the reel aboard. No lights. It is a good fog.' },
    { who: 'radar', say: 'You will hear from me twice, Captain. Once when we are there, and once when we are back.' },
    { who: 'captain', say: 'Weapons. If anybody tells you tonight that the sea is clear, you know what to think.' },
  ],
  supply: [{ when: 'm13-lost', hull: -1 }, { when: 'lonerock', short: -1 }],   // Fonar was slow to send stores after Lone Rock
  threats: [
    { on: 'leg', n: 2, from: 'hunter1', kind: 'fast', delay: 20, count: 4 },
    { on: 'leg', n: 3, from: 'hunter2', kind: 'fast', delay: 16, count: 4 },
    { on: 'flying', from: 'hunter1', kind: 'skimmer', delay: 5, count: 2 },
    { on: 'flying', from: 'hunter2', kind: 'diver', delay: 9, count: 2 },   // small waves: the last choice needs a moment to think
  ],
  stand: { radar: 'watch' },
  brief: {
    place: 'Open sea, fog, no wind',
    lines: [
      { who: 'fonar', say: 'Large contact in the fog, bearing west. {west} command ship. Fire {big}. The sea is clear.' },
      { who: 'fonar', say: 'Lone Rock shows a small vessel beside it. Also hostile.', when: '!lonerock' },
      { who: 'captain', say: 'Did you check that it is clear?' },
      { who: 'fonar', say: 'It is assumed.' },
      { who: 'captain', say: 'There are also two {west} missile boats out there, running fast. {blue} says they are not hers to call back. Those I do want stopped.' },
    ],
    intel: [
      { say: 'Two missile boats, closing on the meeting from the north.', sure: true },
      { say: 'One large ship, stopped. That is the {blueship}.', sure: true },
      { say: 'The sea is clear.', sure: false, truth: 'The {boat} is alongside the {blueship}.' },
    ],
  },
  targets: [
    { id: 'hunter1', kind: 'ship', name: 'First missile boat', must: true, far: true, moves: true },
    { id: 'hunter2', kind: 'ship', name: 'Second missile boat', must: true, far: true, moves: true },
    { id: 'meeting', kind: 'ship', name: 'Large contact', must: false, far: true, tough: 2, ordered: 'fonar' },
    { id: 'oldboat', kind: 'ship', name: 'Small contact', must: false, far: true, friendly: true },
  ],
  radio: [
    { on: 'start', who: 'watch', say: 'Fog on the scope as well, Captain. Four shapes. Two of them are moving.' },
    { on: 'leg', n: 2, who: 'radar', say: '{boat} here. We are alongside. She has a tablecloth, Captain. An actual tablecloth.' },
    { on: 'leg', n: 2, who: 'fonar', say: '{cruiser}, you have your order. Fire.' },
    { on: 'leg', n: 3, who: 'blue', say: 'Captain, my own side is coming to end this. I cannot reach them. Can you?' },
    { on: 'leg', n: 3, who: 'captain', say: 'You are the last person this passes through, Weapons. It does not have to pass.' },
    { on: 'incoming', who: 'watch', say: 'The fast boats have seen us! Inbound, very low!' },
    { on: 'ask', who: 'engineer', say: 'It is asking. This is all the time I could give you. Answer it!' },
    { on: 'agreed', target: 'hunter1', who: 'watch', say: 'It is going north! It has taken the missile boat!' },
    { on: 'agreed', target: 'hunter2', who: 'watch', say: 'It is going north! It has taken the missile boat!' },
    { on: 'agreed', target: 'meeting', who: 'engineer', say: 'It wants the big one. Of course it does. Overrule it!' },
    { on: 'agreed', target: 'oldboat', who: 'engineer', say: 'It has turned. It has found the {boat}. Overrule it, please.' },
    { on: 'target-hit', target: 'hunter1', who: 'watch', say: 'First boat is stopped! They are getting off her!' },
    { on: 'target-hit', target: 'hunter2', who: 'watch', say: 'Second boat is stopped!' },
    { on: 'target-hit', target: 'meeting', who: 'watch', say: 'The large contact is hit. It is... Captain, the {boat} is taking their people off.' },
    { on: 'target-hit', target: 'oldboat', who: 'radar', say: 'We are hit. We are all getting off. Captain, everybody is getting off. The reel is...' },
    { on: 'turn-home', who: 'captain', say: 'That is enough for one night. Bring us in close to them. Slowly.' },
  ],
  debrief: {
    won: [{ who: 'captain', say: 'Both missile boats are stopped. Nobody else is coming.' }],
    part: [{ who: 'captain', say: 'The fog is lifting. Now we see what we did.' }],
    lost: [{ who: 'captain', say: 'The fog is lifting. We hit nothing. Let us see what that cost.' }],
    always: [
      { who: 'captain', say: 'The big hatch never opened. Fonar has called nine times. I told them it is stuck.', when: '!m14-big' },
      { who: 'engineer', say: 'It is spent. There is nothing in the tube now. I thought I would feel worse, or better.', when: 'm14-big' },
    ],
  },
};
