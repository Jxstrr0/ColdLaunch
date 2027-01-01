// Act two opens, years later, on the Thornhaven. Routes drawn before launch, and the shared Picture, which is right about
// everything today. That is how it gets you.
export default {
  id: 'w5', title: 'The Picture', side: 'blue', ship: 'thornhaven', light: 'dawn', sea: 'moderate', stage: 3,
  grants: ['stage3', 'sam1'],   // the story hands this over, so nobody gets stuck without it
  port: [
    { who: 'captain', say: 'Eleven years, Weapons. You haven\'t changed. I have, but one is too polite to say so. This is the {thornhaven}. Everything works, which I find suspicious.' },
    { who: 'radar', say: 'They still say the tape was a fake, ma\'am. Ours and theirs both. It\'s the only thing they\'ve ever agreed on.', when: 'tape' },
    { who: 'radar', say: 'I asked about that number again. They\'ve started a file. It\'s about me.', when: 'number !tape' },
    { who: 'radar', say: 'I\'ve got a chair of my own now, ma\'am. It swivels.', when: '!proof' },
    { who: 'expert', say: '{expertFull}, systems. You\'re going to love this. Every ship and every radar post sends in what it sees, and it all goes into one Picture.' },
    { who: 'expert', say: 'And every contact gets a label. Friendly, hostile, unknown. Two sources agree, and it\'s confirmed. Nobody has to guess any more!' },
    { who: 'captain', say: 'I was rather good at guessing.' },
  ],
  brief: {
    place: 'Open sea, far off the Drovna coast',
    lines: [
      { who: 'shore', say: 'The East has put launchers on river barges, and moves them every night. Two were used on Farrow Island. We\'d like them stopped.' },
      { who: 'captain', say: 'They\'re past the horizon and they don\'t sit still. You\'ll be drawing a line to where they\'re going to be.' },
      { who: 'expert', say: 'The Picture has both of them. Confirmed, two sources each. You can just trust it!' },
    ],
    intel: [
      { say: 'Two launch barges, creeping south along the coast.', sure: true },
      { say: 'A fuel jetty they come back to. Guns beside it.', sure: true },
      { say: 'The Picture shows where everything is now.', sure: false, truth: 'It shows where everything was, a few minutes ago.' },
    ],
  },
  targets: [
    { id: 'barge1', kind: 'ship', side: 'red', model: 'launchbarge', name: 'First launch barge', must: true, far: true, moves: true, tag: { says: 'hostile', sources: 2 } },
    { id: 'barge2', kind: 'ship', side: 'red', model: 'launchbarge', name: 'Second launch barge', must: true, far: true, moves: true, tag: { says: 'hostile', sources: 2 } },
    { id: 'jetty', kind: 'bunker', look: 'jetty', name: 'Drovna fuel jetty', must: false, far: true, tag: { says: 'hostile', sources: 3 } },
  ],
  radio: [
    { on: 'start', who: 'captain', say: 'Ahead easy. Listen to that. She purrs. The {escort} used to mutter.' },
    { on: 'start', who: 'radar', say: 'I can\'t see a thing from here, ma\'am. But the Picture can. It\'s a bit like being told about a film.' },
    { on: 'inrange', target: 'barge1', who: 'expert', say: 'It can reach from here. Draw the way in, and lead it a little.' },
    { on: 'launch', who: 'captain', say: 'Hatch open. There it goes. Hardly a whisper.' },
    { on: 'launch', who: 'expert', say: 'Now you can put the kettle on. Honestly. That\'s the whole idea.' },
    { on: 'miss', who: 'radar', say: 'It got there, and there was only water. They\'d moved on. Aim further ahead.' },
    { on: 'incoming', who: 'radar', say: 'Inbound! The Picture had it before I did!' },
    { on: 'target-hit', target: 'barge1', who: 'radar', say: 'First barge has stopped. It\'s gone from the Picture. Just blinked out.' },
    { on: 'target-hit', target: 'barge2', who: 'captain', say: 'And the second. I never even saw the smoke.' },
    { on: 'target-hit', target: 'jetty', who: 'radar', say: 'Jetty\'s burning. You can see that one from here, ma\'am. Look at the cloud.' },
    { on: 'turn-home', who: 'captain', say: 'Coming about. Who\'d like to tell me why I miss the noise?' },
  ],
  debrief: {
    won: [{ who: 'shore', say: 'Both barges confirmed. The Picture is performing beautifully.' }, { who: 'captain', say: 'So did Weapons. I expect that got left out.' }],
    part: [{ who: 'captain', say: 'Not all of it, then. Still, it knew where they were. It just didn\'t know where they\'d be.' }],
    lost: [{ who: 'captain', say: 'All that seeing, and we hit the sea. I\'ve done that with my eyes shut.' }],
    always: [{ who: 'expert', say: 'It was right about every single contact. Every one. You\'ll stop checking by the end of the week. Everybody does.' }],
  },
};
