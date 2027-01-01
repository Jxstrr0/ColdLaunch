// The act's last battle. A stopped ship is a gift, or a question. What the player does here is what the Picture will do later.
export default {
  id: 'w8', title: 'A Tow Line', side: 'blue', ship: 'thornhaven', light: 'storm', sea: 'heavy', stage: 3,
  port: [
    { who: 'captain', say: 'We\'ve been told to go and find them. I do like an order with no address on it.' },
    { who: 'expert', say: 'The Picture will find them for us.' },
    { who: 'captain', say: 'Then {blueradar} will look at what it finds. Won\'t you? With the actual eyes.' },
  ],
  supply: [{ when: 'ostra ostrapair', long: 1 }, { when: 'w7-lost', hull: -1 }, { when: 'tarnours', short: -1 }],   // somebody ashore was cross about the jammer
  brief: {
    place: 'Open water, with a storm coming on',
    lines: [
      { who: 'shore', say: 'The {cruiser} and two escorts. The cruiser has stopped. A ship that stops is getting ready to launch. Finish her while she\'s still.' },
      { who: 'expert', say: 'It\'s confirmed. "Stopped to launch." Three sources.' },
      { who: 'captain', say: 'Ships stop for all sorts of reasons. I stopped once for a hat. The escorts will shoot at us, so those I do want gone.' },
    ],
    intel: [
      { say: 'Two escorts, circling, with their radars on us.', sure: true },
      { say: 'The {cruiser} is stopped, with something small beside her.', sure: true },
      { say: 'The {cruiser} has stopped to launch.', sure: false, truth: 'She has stopped to help somebody.' },
    ],
  },
  targets: [
    { id: 'esc1', kind: 'ship', side: 'red', model: 'patrol', name: 'First escort', must: true, far: true, moves: true, tag: { says: 'hostile', sources: 2 } },
    { id: 'esc2', kind: 'ship', side: 'red', model: 'patrol', name: 'Second escort', must: true, far: true, moves: true, tag: { says: 'hostile', sources: 2 } },
    { id: 'towing', kind: 'ship', side: 'red', model: 'cruiser', name: '{cruiser}', must: false, far: true, unarmed: true, tough: 2, ordered: 'shore', tag: { says: 'hostile', sources: 3 } },
  ],
  threats: [
    { on: 'leg', n: 2, from: 'esc1', kind: 'skimmer', delay: 14, count: 3, gap: 1 },
    { on: 'leg', n: 2, from: 'esc2', kind: 'diver', delay: 24, count: 3, gap: 1 },
    { on: 'leg', n: 3, from: 'esc2', kind: 'skimmer', delay: 14, count: 3, gap: 1 },
  ],
  radio: [
    { on: 'start', who: 'radar', say: 'Two escorts going round and round, and the cruiser dead still in the middle. In this sea. That can\'t be fun.' },
    { on: 'leg', n: 2, who: 'radar', say: 'She\'s got a line across to something. Ma\'am, she\'s not launching. She\'s towing. It\'s the crane.', when: '!tug' },
    { on: 'leg', n: 2, who: 'radar', say: 'She\'s got boats in the water, ma\'am. She\'s looking for the last of the Kolodets\'s rafts. The ones we missed.', when: 'tug' },
    { on: 'leg', n: 2, who: 'shore', say: 'She is confirmed launching. You have a clear shot, {thornhaven}. You won\'t get another.' },
    { on: 'leg', n: 3, who: 'radar', say: 'She\'s seen us. She\'s known for ten minutes. She hasn\'t fired once.' },
    { on: 'leg', n: 3, who: 'captain', say: 'I can\'t see what the Picture sees, Weapons. I can only see a ship with its hands full.' },
    { on: 'incoming', who: 'radar', say: 'Inbound from the escorts! More than one!' },
    { on: 'incoming', who: 'captain', say: 'All guns, please. Weapons, carry on with what you\'re doing.' },
    { on: 'target-hit', target: 'esc1', who: 'radar', say: 'First escort\'s out of it. Rafts away.' },
    { on: 'target-hit', target: 'esc2', who: 'captain', say: 'That\'s the other one. Good. Now it\'s just us and him.' },
    { on: 'target-hit', target: 'towing', who: 'shore', say: 'Direct hit. Oh, very good indeed.' },
    { on: 'target-hit', target: 'towing', who: 'radar', say: 'She never even turned her guns, ma\'am. She\'s still got the line out.' },
    { on: 'turn-home', who: 'captain', say: 'The storm can have the rest of it. Coming about.' },
  ],
  debrief: {
    won: [{ who: 'captain', say: 'Both escorts are out of it, and we\'re all here. Somebody put the kettle on.' }],
    part: [
      { who: 'captain', say: 'They kept an escort, and we kept our paint, mostly. Call it even.', when: '!towing' },
      { who: 'captain', say: 'We hit the one that wasn\'t shooting. I shall have to look at that for a while.', when: 'towing' },
    ],
    lost: [{ who: 'captain', say: 'We went all that way to get rained on.' }],
    always: [
      { who: 'captain', say: 'They got the {cruiser} home, in the end. Two tugs and a lot of swearing. {shore} has sent us a case of something. I\'ve put it over the side.', when: 'towing' },
      { who: 'shore', say: 'You had a confirmed target, stopped, in range. We would like a full page on why it is still afloat.', when: '!towing' },
      { who: 'captain', say: 'They\'ll have four words. "I looked, and didn\'t."', when: '!towing' },
    ],
  },
};
