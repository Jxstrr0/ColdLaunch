// How act two closes. The first one whose `when` fits is used.
const cases = [
  { who: 'shore', say: 'Two long cases are waiting for you on the quay. {expert} has the instructions.' },
  { who: 'expert', say: '{bigblue}. It\'s very quiet, and nobody sees it coming. You don\'t tell it what to hit. It asks the Picture.' },
  { who: 'captain', say: 'And who taught the Picture?' },
  { who: 'expert', say: 'Well. You did, Weapons. Every shot you ever took.' },
  { who: 'expert', say: 'The eye in its nose is older. They found it in some mud, years ago, and copied it. There\'s no name on the file.', when: '!number' },
  { who: 'radar', say: 'I\'ve seen the eye in its nose before, ma\'am. It was under the good tarpaulin. I\'ve still got the number.', when: 'number' },
];
export const act2 = [
  { id: 'lamp', when: '!tug !towing', title: 'One Lamp', lines: [
    { who: 'radar', say: 'There was a lamp, ma\'am, just before the rain closed in. From the {cruiser}. Slow, like somebody who doesn\'t do it often.' },
    { who: 'captain', say: 'What did it say?' },
    { who: 'radar', say: '"Thank you. Nobody will believe either of us."' },
    { who: 'captain', say: 'Eleven years. And that\'s his opening line.' },
    ...cases,
  ] },
  { id: 'late', when: '!towing', title: 'Learning', lines: [
    { who: 'captain', say: 'We sank a crane because a screen was sure, and then we let a cruiser go because we weren\'t. I know which one I\'ll be asked about.' },
    { who: 'radar', say: 'They got the last raft, ma\'am. The {cruiser} did. I counted them up the ladder.' },
    { who: 'captain', say: 'Good. That\'s a better entry than any of ours.' },
    ...cases,
  ] },
  { id: 'half', when: '!tug', title: 'A Clear Shot', lines: [
    { who: 'captain', say: 'We spared a crane one week, and the next we shot the ship that stopped to tow it. I can\'t make that add up.' },
    { who: 'shore', say: 'It adds up splendidly. The {cruiser} is out of the war for a year.' },
    { who: 'radar', say: 'The key went down, ma\'am. Right after we hit her. Just once, and then up.' },
    ...cases,
  ] },
  { id: 'confirmed', title: 'Top of the Chart', lines: [
    { who: 'shore', say: 'Every contact you were given, {thornhaven}. Every single one. You are an example to the fleet.' },
    { who: 'captain', say: 'Yes. That\'s rather what worries me.' },
    ...cases,
  ] },
];
