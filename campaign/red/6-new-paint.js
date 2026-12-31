// Act two opens, years later, on the cruiser. The first missile whose route is drawn before it flies.
export default {
  id: 'm6', title: 'New Paint', side: 'red', ship: 'cruiser', light: 'dawn', sea: 'moderate', stage: 3,
  grants: ['stage3', 'sam1'],   // the story hands this over, so nobody gets stuck without it
  port: [
    { who: 'captain', say: 'Eleven years, Weapons. My knees counted every one. This is the {cruiser}. She has more hatches than the {boat} had crew.' },
    { who: 'radar', say: 'We sent the tape and the casing up the line. They sent back medals, and a paper to sign saying we never had either.', when: 'tape casing' },
    { who: 'radar', say: 'We sent them the tape. It was judged a forgery, by a man who did not play it.', when: 'tape !casing' },
    { who: 'radar', say: 'We sent them the casing. It was lost in a building with one room.', when: 'casing !tape' },
    { who: 'radar', say: 'Nobody ashore says the {lost}\'s name any more. I looked for her in the fleet list. The page is new.', when: '!tape !casing' },
    { who: 'captain', say: 'We have a guest. {engineer}, from the bureau that has no name. Came with the missiles, and counts them like children.' },
    { who: 'captain', say: 'And small missiles on the foredeck, that only shoot at other missiles. Finally, somebody thought of us.' },
    { who: 'engineer', say: 'You no longer fly it, Weapons. You draw the way there, and it goes. Draw carefully. We keep every route.' },
  ],
  brief: {
    place: 'Open sea, far west of Farrow Island',
    lines: [
      { who: 'fonar', say: 'The quiet is over. {west} is building a fence of radars across the sea. Farrow Island is the first post.' },
      { who: 'captain', say: 'It is past the horizon. You will hit something none of us can see. I do not love that.' },
      { who: 'captain', say: 'Go around, not over. The straight line is the one they are watching.' },
    ],
    intel: [
      { say: 'One large radar on the island\'s high ground.', sure: true },
      { say: 'A battery covers the short way in.', sure: true },
      { say: 'The position on the chart is exact.', sure: false, truth: 'It is a few hundred metres out.' },
    ],
  },
  targets: [
    { id: 'farrow', kind: 'radar', name: 'Farrow Island radar', must: true, far: true, off: 300 },
    { id: 'farrowguns', kind: 'bunker', name: 'Farrow battery', must: false, far: true },
  ],
  radio: [
    { on: 'start', who: 'captain', say: 'All ahead. Listen to her. The {boat} used to rattle. This one hums.' },
    { on: 'start', who: 'radar', say: 'Nothing on the scope but sea, Captain. The island is out there somewhere.' },
    { on: 'inrange', target: 'farrow', who: 'engineer', say: 'It can reach from here. Draw the way in.' },
    { on: 'launch', who: 'captain', say: 'Hatch open. Look at the size of it.' },
    { on: 'launch', who: 'engineer', say: 'Now we wait. That is the difficult part, at first.' },
    { on: 'miss', who: 'radar', say: 'It arrived, and there was nothing there. The chart is wrong, not you.' },
    { on: 'target-hit', target: 'farrow', who: 'radar', say: 'Their big radar has stopped. We were never even in sight of it.' },
    { on: 'target-hit', target: 'farrowguns', who: 'captain', say: 'Battery too. From here it is only a light on the cloud.' },
    { on: 'turn-home', who: 'captain', say: 'Coming about. Nobody shot at us once. I should be happier.' },
  ],
  debrief: {
    won: [{ who: 'fonar', say: 'First post down. {engineer} reports the weapon performed as drawn.' }, { who: 'captain', say: 'As drawn. Not as aimed. I noticed the word.' }],
    part: [{ who: 'captain', say: 'The battery is gone and the radar is not. The fence still has its first post.' }],
    lost: [{ who: 'captain', say: 'All that reach, and we hit the sea. The fence goes up another post.' }],
    always: [{ who: 'radar', say: '{engineer} copied your route onto a reel, Captain. Every turn of it. The reel was locked away before anybody checked the target.' }],
  },
};
