// The night Renwick first speaks to the Eastern boat, from her own bridge. Concrete wants a heavy warhead from above, and
// the listening mast beside it is worth more if it is left talking.
export default {
  id: 'w2', title: 'Open Channel', side: 'blue', ship: 'escort', light: 'night', sea: 'moderate', stage: 1,
  port: [
    { who: 'captain', say: 'Their missile boat is out tonight, across the strait, looking for a launcher that isn\'t there. I intend to have a word.' },
    { who: 'radar', say: 'With the boat, ma\'am? On the open channel?' },
    { who: 'captain', say: 'I\'ve been practising the grammar.' },
  ],
  supply: [{ when: 'barn', short: 1 }, { when: 'w1-lost', hull: -1 }],
  brief: {
    place: 'Kosta Point, after midnight',
    lines: [
      { who: 'shore', say: 'The bunker on Kosta Point runs every gun on that coast. We would be grateful if it stopped.' },
      { who: 'captain', say: 'With Cape Velnik dark, we should get quite close before anybody minds.', when: 'velnik' },
      { who: 'captain', say: 'Cape Velnik still has its eyes open, so expect shells early. That one is on all of us.', when: '!velnik' },
      { who: 'captain', say: 'Thick walls, thin roof. Go up, then come straight down. There\'s a mast next door, chatting to itself. {blueradar} would like to listen.' },
    ],
    intel: [
      { say: 'The bunker\'s walls stop a light warhead. So does any flat approach.', sure: true },
      { say: 'Its guns cannot aim straight up.', sure: true },
      { say: 'The mast only passes on orders to the guns.', sure: false, truth: 'It is asking every post on the coast to look for something.' },
    ],
  },
  targets: [
    { id: 'kosta', kind: 'bunker', name: 'Kosta Point bunker', must: true, changes: [{ when: '!velnik', alert: true }] },
    { id: 'kostamast', kind: 'radar', look: 'mast', name: 'Kosta mast', must: false },
  ],
  sets: [{ fact: 'listened', when: '!kostamast' }],
  radio: [
    { on: 'start', who: 'captain', say: 'Lamps out. Nobody trip over anything important.' },
    { on: 'start', who: 'radar', say: 'The mast\'s awake, ma\'am. It\'s saying the same thing over and over. Give me a bit of time with it.' },
    { on: 'leg', n: 2, who: 'captain', say: 'Eastern missile boat, this is Commander {blue}, {west}. We did not sink your {lost}.' },
    { on: 'leg', n: 2, who: 'captain', say: 'Something flew over us that night, going west. Then it turned around. Ask your own people.' },
    { on: 'leg', n: 3, who: 'radar', say: 'No answer. Somebody pressed the key, though, ma\'am. Pressed it, and then let it go again.' },
    { on: 'leg', n: 3, who: 'captain', say: 'Then somebody\'s listening. That\'s more than I get from {shore}.' },
    { on: 'inrange', target: 'kosta', who: 'captain', say: 'Kosta Point is in reach. Up first, then down hard.' },
    { on: 'target-hit', target: 'kosta', who: 'captain', say: 'Straight through the roof. Somebody saved money on that roof.' },
    { on: 'target-hit', target: 'kostamast', who: 'radar', say: 'Mast\'s down. Oh. I was nearly at the end of the sentence.' },
    { on: 'turn-home', who: 'captain', say: 'That\'ll do. Coming about. Quietly, please.' },
  ],
  debrief: {
    won: [{ who: 'shore', say: 'Kosta Point confirmed. We also note that you spoke to the enemy. Kindly don\'t.' }, { who: 'captain', say: 'I\'ve told them the microphone sticks.' }],
    part: [{ who: 'captain', say: 'The mast is down and the bunker isn\'t. We\'ve shot the one thing that was talking to us.' }],
    lost: [{ who: 'captain', say: 'Nothing to show for it but a nice speech. It was a nice speech, though.' }],
    always: [
      { who: 'radar', say: 'I got all of it, ma\'am. "Second item not recovered. Search the shallows." They\'ve lost something else. They\'ve lost another one.', when: '!kostamast' },
      { who: 'radar', say: 'I only got half of it, ma\'am. "Second item not recovered. Search the..." And then we blew it up.', when: 'kostamast' },
    ],
  },
};
