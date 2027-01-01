// The end, and the same night the East ends on. Nothing here has to be destroyed. The job is to keep the ship afloat while two
// captains talk, and the choice is what you shoot at, if anything. hold: true means there is nothing that has to go.
export default {
  id: 'w12', title: 'The Same Night', side: 'blue', ship: 'thornhaven', light: 'fog', sea: 'calm', stage: 4, hold: true, moored: 'boat',
  port: [
    { who: 'captain', say: 'If this is going to end, it\'s going to end with a tablecloth. {blueradar}, have you quite finished drawing on it?' },
    { who: 'radar', say: 'It\'s in pencil, ma\'am. It\'ll wash.' },
    { who: 'captain', say: 'Weapons. Tonight I don\'t need you to hit anything. I need you not to be hit. It\'s harder, and nobody gives you a chart for it.' },
  ],
  supply: [{ when: 'w11-lost', hull: -1 }],
  brief: {
    place: 'Open sea, fog, no wind',
    lines: [
      { who: 'captain', say: 'We\'re stopped, and there\'s a small boat alongside. The {boat}. She leaks. She\'s brought a reel, and I\'ve brought the tape.', when: 'tape' },
      { who: 'captain', say: 'We\'re stopped, and there\'s a small boat alongside. The {boat}. She leaks. She\'s brought a reel, and I\'ve brought biscuits.', when: '!tape' },
      { who: 'shore', say: '{thornhaven}, the {cruiser} is west of you and confirmed launching. Fire the {bigblue}. Two of our missile boats are on their way to you.' },
      { who: 'captain', say: 'To help us?' },
      { who: 'shore', say: 'To you.' },
    ],
    intel: [
      { say: 'The {cruiser} is out to the west, waiting for her people.', sure: true },
      { say: 'Two of our own missile boats, coming fast from the north. They do not answer.', sure: true },
      { say: 'Our own boats are coming to help.', sure: false, truth: 'They were told to stop the meeting.' },
    ],
  },
  targets: [
    { id: 'mine1', kind: 'ship', side: 'blue', model: 'hunter', name: 'First missile boat, ours', must: false, far: true, moves: true, friendly: true, tag: { says: 'friendly', sources: 4 } },
    { id: 'mine2', kind: 'ship', side: 'blue', model: 'hunter', name: 'Second missile boat, ours', must: false, far: true, moves: true, friendly: true, tag: { says: 'friendly', sources: 4 } },
    { id: 'starlast', kind: 'ship', side: 'red', model: 'cruiser', name: '{cruiser}', must: false, far: true, unarmed: true, ordered: 'shore', tag: { says: 'hostile', sources: 7 } },
  ],
  sets: [{ fact: 'ownboats', when: 'mine1' }, { fact: 'ownboats', when: 'mine2' }],
  // The missiles our own boats fire carry a copy of the Picture, so they have learned from the player. A player who once fired
  // on a stopped ship with her hands full taught them to do it too, and gets one more wave.
  // The waves come in pairs, a few seconds apart, so the crew alone can't take them all and the gun is worth having.
  threats: [
    { on: 'leg', n: 2, from: 'mine1', kind: 'skimmer', delay: 18, count: 7, gap: 0.8 },
    { on: 'leg', n: 2, from: 'mine2', kind: 'diver', delay: 22, count: 6, gap: 0.8 },
    { on: 'leg', n: 3, from: 'starlast', kind: 'passer', delay: 12 },   // the big Eastern one. It goes over
    { on: 'leg', n: 4, from: 'mine2', kind: 'fast', delay: 12, count: 5, gap: 0.8 },
    { on: 'leg', n: 4, from: 'mine1', kind: 'fast', delay: 16, count: 7, gap: 0.8, when: 'towing' },
    { on: 'leg', n: 4, from: 'mine1', kind: 'skimmer', delay: 30, count: 4, gap: 0.8, when: '!relay' },
  ],
  radio: [
    { on: 'start', who: 'radar', say: 'Fog all the way up, ma\'am. I\'ve got our friend alongside, the cruiser out west, and two fast ones to the north.' },
    { on: 'start', who: 'captain', say: 'Their radar officer takes three sugars, and has just called our ladder a disgrace. I like her enormously.' },
    { on: 'leg', n: 2, who: 'shore', say: '{thornhaven}, move away from that boat, or you will be treated as hostile.' },
    { on: 'leg', n: 2, who: 'captain', say: 'I\'m pouring, {shore}. You\'ll have to wait.' },
    { on: 'incoming', who: 'radar', say: 'Inbound! From our own boats! Ma\'am, they\'re actually doing it!' },
    { on: 'incoming', who: 'captain', say: 'They\'re ours, Weapons, and they\'ve been told a story. Stop what they throw. I\'d rather not throw it back.' },
    { on: 'passer', who: 'radar', say: 'Something big, from the west! Very fast! It\'s coming straight over the... Get down!' },
    { on: 'passer', who: 'captain', say: 'It looked at us. Did you feel that? It looked, and somebody told it no.' },
    { on: 'passer-down', who: 'radar', say: 'We got it! Ma\'am, I don\'t think it was going to hit us. It was already turning away.' },
    { on: 'leg', n: 4, who: 'east', say: 'Commander. This is {captain}. Twenty years you talk to me, and I do not answer.' },
    { on: 'leg', n: 4, who: 'east', say: 'I apologize. You talk very well. I had nothing to add.' },
    { on: 'leg', n: 4, who: 'captain', say: 'Captain. How lovely. Could you possibly hold on a moment? We\'re being shot at.' },
    { on: 'leg', n: 5, who: 'expert', say: 'They\'re turning away! It thinks we\'re a ship with a tow. It\'s never seen you fire on one. You taught it that!', when: '!towing' },
    { on: 'leg', n: 5, who: 'expert', say: 'They won\'t turn away. A stopped ship with a boat beside it. It learned that one from us, ma\'am.', when: 'towing' },
    { on: 'leg', n: 5, who: 'shore', say: 'The {cruiser} is confirmed launching. Seven sources. Fire, {thornhaven}. Fire.' },
    { on: 'leg', n: 5, who: 'captain', say: 'Seven sources, Weapons. And then there\'s you. I know which I\'d ask.' },
    { on: 'ask', who: 'expert', say: 'It\'s asking you, Weapons. It\'s the last thing between it and them. Tell it something true.' },
    { on: 'agreed', target: 'starlast', who: 'radar', say: 'It\'s heading west. It\'s going for the {cruiser}.' },
    { on: 'agreed', target: 'mine1', who: 'radar', say: 'It\'s going north, for our own boat!' },
    { on: 'agreed', target: 'mine2', who: 'radar', say: 'It\'s going north, for our own boat!' },
    { on: 'target-hit', target: 'mine1', who: 'captain', say: 'That\'s one of ours stopped. They\'re getting off. I can hear them. I know some of those voices.' },
    { on: 'target-hit', target: 'mine2', who: 'radar', say: 'Second boat\'s stopped, ma\'am. Rafts away.' },
    { on: 'target-hit', target: 'starlast', who: 'radar', say: 'The {cruiser}\'s hit. Ma\'am, she wasn\'t launching. Her hatches are shut. Every one of them.' },
    { on: 'turn-home', who: 'captain', say: 'It\'s gone quiet. Has it gone quiet? Well. More tea, anybody?' },
  ],
  debrief: {
    won: [{ who: 'captain', say: 'The fog\'s lifting. We\'re still here. Let\'s go and see who else is.' }],
    part: [{ who: 'captain', say: 'The fog\'s lifting. Now we get to see what we did.' }],
    lost: [{ who: 'captain', say: 'Everybody\'s off her. Everybody. I was last, and I checked the kitchen.' }],
    always: [
      { who: 'expert', say: 'The {bigblue} never left its hatch. It\'s still asking. I think I\'ll just switch it off.', when: '!w12-big' },
      { who: 'expert', say: 'It\'s gone. It asked, and it got an answer, and it went. That\'s all it ever does.', when: 'w12-big' },
    ],
  },
};
