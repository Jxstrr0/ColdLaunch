// The Picture is sure about three contacts. One of them is the Kolodets, which has never hurt anybody. The label started as
// our own first guess, and came back to us as somebody else's.
export default {
  id: 'w6', title: 'Two Sources', side: 'blue', ship: 'thornhaven', light: 'overcast', sea: 'rough', stage: 3,
  port: [
    { who: 'expert', say: 'They\'ve asked me to say how pleased they are. You\'re the top ship this month for confirmed contacts!' },
    { who: 'captain', say: 'Is there a cup?' },
    { who: 'expert', say: 'There\'s a chart.' },
  ],
  supply: [{ when: 'jetty', short: 1 }, { when: 'w5-lost', long: -1 }],
  brief: {
    place: 'The Tarl Bank, grey afternoon',
    lines: [
      { who: 'shore', say: 'Three Eastern warships over the Tarl Bank. All three are hostile, and all three are confirmed. Sink them.' },
      { who: 'expert', say: 'Two sources on every one of them. It doesn\'t get better than that.' },
      { who: 'captain', say: 'Two of them are racing about like warships. The third is doing about the speed of a wedding. Listen before you spend, Weapons.' },
    ],
    intel: [
      { say: 'Two Eastern frigates with good guns. Send two missiles together, or none.', sure: true },
      { say: 'A third contact, large and slow.', sure: true },
      { say: 'Three warships, confirmed by two sources.', sure: false, truth: 'The third is the Kolodets, a salvage ship.' },
    ],
  },
  targets: [
    { id: 'tarl1', kind: 'ship', side: 'red', model: 'patrol', name: 'Contact one', must: true, far: true, moves: true, tag: { says: 'hostile', sources: 2 } },
    { id: 'tarl2', kind: 'ship', side: 'red', model: 'patrol', name: 'Contact two', must: true, far: true, moves: true, tag: { says: 'hostile', sources: 2 }, changes: [{ when: '!barge2', alert: true }] },
    { id: 'tug', kind: 'ship', side: 'red', model: 'salvage', name: 'Contact three', must: false, far: true, unarmed: true, moves: 2, ordered: 'shore', tag: { says: 'hostile', sources: 2 } },
  ],
  threats: [{ on: 'leg', n: 2, from: 'tarl1', kind: 'skimmer', delay: 14, count: 2 }, { on: 'leg', n: 3, from: 'tarl2', kind: 'skimmer', delay: 12, count: 2 }],
  radio: [
    { on: 'start', who: 'radar', say: 'Three contacts, all red, all confirmed. That was quick. I\'d only just typed them in.' },
    { on: 'leg', n: 2, who: 'kolodets', say: 'To the large grey ship. Good afternoon. We are a crane with a boat under it. We are lifting a buoy.' },
    { on: 'leg', n: 2, who: 'radar', say: 'That\'s coming from contact three, ma\'am. I can hear a winch.' },
    { on: 'leg', n: 2, who: 'expert', say: 'It can\'t be. It\'s confirmed. Two sources!' },
    { on: 'leg', n: 3, who: 'captain', say: 'Which two, {expert}?' },
    { on: 'leg', n: 3, who: 'expert', say: 'I\'d, um. I\'d have to look in the binder.' },
    { on: 'leg', n: 3, who: 'shore', say: 'Contact three is still showing, {thornhaven}. Please finish up.' },
    { on: 'incoming', who: 'radar', say: 'Inbound! Two of them, low!' },
    { on: 'target-hit', target: 'tarl1', who: 'radar', say: 'Contact one\'s stopped. Boats away.' },
    { on: 'target-hit', target: 'tarl2', who: 'captain', say: 'Contact two is out of it. Their crew are off. Nicely done.' },
    { on: 'target-hit', target: 'tug', who: 'kolodets', say: 'Grey ship! Grey ship, we told you! We are a crane! We are getting into the boats!' },
    { on: 'target-hit', target: 'tug', who: 'captain', say: 'Oh, no. All stop. Get the nets over the side. Get everybody you can.' },
    { on: 'turn-home', who: 'captain', say: 'Coming about. {expert}, bring me the binder.' },
  ],
  debrief: {
    won: [{ who: 'captain', say: 'Both frigates. That was the job, whatever the chart says.' }],
    part: [
      { who: 'captain', say: 'We had two warships and a crane to choose from. I\'d rather we hadn\'t picked the crane.', when: 'tug' },
      { who: 'captain', say: 'One of two. The other one has gone home to tell everybody what colour we are.', when: '!tug' },
    ],
    lost: [{ who: 'captain', say: 'Nothing hit, nothing gained. I\'ve had worse afternoons, and today nearly was one.' }],
    always: [
      { who: 'kolodets', say: 'Thank you for not shooting, grey ship. The buoy is up. It was not even our buoy.', when: '!tug' },
      { who: 'captain', say: 'Every one of the Kolodets\'s people is out of the water. Their cook asked me why. I had nothing to tell him.', when: 'tug' },
      { who: 'expert', say: 'I looked it up. The first source was us. {blueradar}\'s first guess, at ten past six. It went ashore, and at twelve minutes past it came back as the second source.' },
      { who: 'captain', say: 'So we agreed with ourselves.' },
    ],
  },
};
