// The captain stops trusting the Picture, and switches it off the only way left. It answers by labelling her hostile.
export default {
  id: 'w11', title: 'Switching Off', side: 'blue', ship: 'thornhaven', light: 'night', sea: 'moderate', stage: 4,
  port: [
    { who: 'expert', say: 'The night the {lost} went down, somebody had to fill in a form. There\'s a box on it. "Who launched?" They wrote "{west}. Confirmed."' },
    { who: 'captain', say: 'Confirmed by whom?' },
    { who: 'expert', say: '{shore}. And {shore} again. It was their own guess, sent round the building and back. That was before there was a Picture. It\'s what gave them the idea.' },
    { who: 'expert', say: 'They had your report by then, ma\'am. They pinned it to the back. I\'ve seen it. I\'ve known for six years, and I kept fixing the thing.' },
    { who: 'captain', say: 'Well, you\'ve said it now. Sit down, {expert}. Somebody find a biscuit.' },
    { who: 'captain', say: 'I\'ve asked Captain {captain} to meet me, at sea, one ship each. I don\'t want the Picture watching. It gets ideas.' },
  ],
  supply: [{ when: '!ownhit', short: 1 }, { when: 'w10-lost', hull: -1 }],
  brief: {
    place: 'Off Pell Rock, after dark',
    lines: [
      { who: 'captain', say: 'The Picture for this whole coast goes through one relay, on Pell Rock. Nobody lives there. A battery guards it, and nobody lives there either.' },
      { who: 'captain', say: 'They\'re ours. I know exactly what I\'m asking. It\'s my order and it\'ll have my name on it. Yours needn\'t be anywhere.' },
      { who: 'captain', say: 'There\'s a records hut right beside the relay. The form is in it, and so is my report. I\'d like that hut to be there in the morning.' },
    ],
    intel: [
      { say: 'A relay mast on Pell Rock. An automatic battery in the next bay.', sure: true },
      { say: 'The records hut stands close beside the relay. Draw it finely.', sure: true },
      { say: 'The battery will never fire on one of our own ships.', sure: false, truth: 'It fires on whatever the Picture calls hostile.' },
    ],
  },
  targets: [
    { id: 'relay', kind: 'radar', side: 'blue', look: 'relay', name: 'Pell Rock relay', must: true, far: true, off: 120, tag: { says: 'friendly', sources: 9 } },
    { id: 'relaypair', kind: 'nest', side: 'blue', name: 'Pell Rock battery', must: true, far: true, twin: true, tough: 2, tag: { says: 'friendly', sources: 9 } },
    { id: 'records', kind: 'hut', side: 'blue', look: 'records', name: 'Records hut', must: false, far: true, friendly: true, tag: { says: 'friendly', sources: 9 } },
  ],
  sets: [{ fact: 'form', when: 'relaypair !records' }],
  threats: [
    { on: 'flying', from: 'relaypair', kind: 'fast', delay: 5, count: 5, gap: 1 },
    { on: 'leg', n: 2, from: 'relaypair', kind: 'fast', delay: 16, count: 6, gap: 1 },
    { on: 'flying', from: 'relaypair', kind: 'skimmer', delay: 100, count: 5, gap: 1 },
    { on: 'leg', n: 3, from: 'relaypair', kind: 'diver', delay: 12, count: 6, gap: 1 },
  ],
  radio: [
    { on: 'start', who: 'captain', say: 'Lamps out. I\'ve always wanted to be a burglar.' },
    { on: 'flying', who: 'expert', say: 'The Picture saw that leave our deck, ma\'am. It\'s changed our label. We\'re hostile.' },
    { on: 'flying', who: 'captain', say: 'How many sources?' },
    { on: 'flying', who: 'expert', say: 'One. Us. We reported it.' },
    { on: 'leg', n: 2, who: 'shore', say: 'Unidentified hostile off Pell Rock, this is {shore}. State your name.' },
    { on: 'leg', n: 2, who: 'captain', say: 'You\'ve known me for twenty years, {shore}. Look out of a window.' },
    { on: 'incoming', who: 'radar', say: 'Inbound! They\'re ours, ma\'am! They\'re coming from our own battery!' },
    { on: 'incoming', who: 'captain', say: 'Then we know how good they are. On the gun, Weapons.' },
    { on: 'leg', n: 3, who: 'radar', say: 'I\'ve got four volunteers and the rubber boat, ma\'am. If that battery ever stops.' },
    { on: 'target-hit', target: 'relay', who: 'radar', say: 'The Picture\'s gone! It\'s just... black. Hang on. I\'ll find a pencil.' },
    { on: 'target-hit', target: 'relaypair', who: 'captain', say: 'That\'s the battery. We\'re friendly again. Nobody has to tell us so.' },
    { on: 'target-hit', target: 'records', who: 'expert', say: 'That was the hut. That was all of it.' },
    { on: 'turn-home', who: 'captain', say: 'Coming about. I expect there\'ll be a letter.' },
  ],
  debrief: {
    won: [{ who: 'captain', say: 'It\'s off. The whole coast. {blueradar} is drawing ships on a tablecloth, and so far every one of them has been right.' }],
    part: [{ who: 'captain', say: 'Half of it is off. It\'s still watching with one eye. We\'ll have to be quick.' }],
    lost: [{ who: 'captain', say: 'It\'s all still on, and it thinks we\'re the enemy. We\'ll go anyway. I\'ve already told him I\'d bring the tea.' }],
    always: [
      { who: 'radar', say: 'The rubber boat\'s back. One form, one report, one very surprised seagull. It\'s got a signature on it, ma\'am. It just says "{shore}".', when: 'form' },
      { who: 'radar', say: 'The hut\'s still standing, but we couldn\'t land. Not with that battery awake.', when: '!form !records' },
      { who: 'captain', say: 'So the form\'s ash, and my report with it. Then I\'ll have to go and say it to his face.', when: 'records' },
    ],
  },
};
