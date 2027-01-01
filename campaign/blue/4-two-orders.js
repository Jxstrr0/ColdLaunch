// The night of the recording cabin, seen from the other side. Everybody wants the tape gone, including our own shore command.
export default {
  id: 'w4', title: 'Two Orders', side: 'blue', ship: 'escort', light: 'storm', sea: 'heavy', stage: 2,
  port: [
    { who: 'captain', say: 'I built a cabin on Corran Point two winters ago. It sits there by itself and records everything that flies over this sea.' },
    { who: 'radar', say: 'Including that night, ma\'am?' },
    { who: 'captain', say: 'Especially that night. So it\'s interesting, isn\'t it, how many people have begun to hate that cabin.' },
  ],
  supply: [{ when: 'number', short: 1 }, { when: 'w3-lost', hull: -1 }],
  brief: {
    place: 'Corran Point, in a rising storm',
    lines: [
      { who: 'captain', say: 'The East is coming for it tonight. They\'ve put guns ashore behind the ridge, and there\'s a spotting ship calling out the range.' },
      { who: 'shore', say: 'The cabin must not fall into their hands. Destroy it, and the tapes with it. Then deal with the guns.' },
      { who: 'captain', say: 'They want it burned because it proves they did it. {shore} wants it burned because... do you know, they didn\'t say.' },
      { who: 'captain', say: 'The guns and the spotter, please. I give no order about my own cabin. You\'ve just had one from somebody else.' },
    ],
    intel: [
      { say: 'Eastern guns behind the ridge, and a spotting ship close in.', sure: true },
      { say: 'Their missile boat is out there too. It is the one that never answers.', sure: true },
      { say: 'The East wants to capture the tapes.', sure: false, truth: 'They were ordered to burn them, just as you were.' },
    ],
  },
  targets: [
    { id: 'ridgeguns', kind: 'nest', look: 'coastgun', name: 'Guns behind the ridge', must: true, changes: [{ when: '!guards', extraguns: true }] },
    { id: 'spotter', kind: 'ship', side: 'red', model: 'patrol', name: 'Spotting ship', must: true },
    { id: 'owncabin', kind: 'hut', name: 'Our recording cabin', must: false, friendly: true, ordered: 'shore' },
    { id: 'ryabina', kind: 'ship', side: 'red', model: 'boat', name: 'Eastern missile boat', must: false, unarmed: true },
  ],
  sets: [{ fact: 'tape', when: '!owncabin' }, { fact: 'proof', when: '!owncabin' }, { fact: 'proof', when: 'number' }],
  threats: [{ on: 'leg', n: 2, from: 'spotter', kind: 'skimmer', delay: 14 }, { on: 'leg', n: 2, from: 'ridgeguns', kind: 'diver', delay: 16 }],
  radio: [
    { on: 'start', who: 'captain', say: 'Filthy night. Good. Nobody sees well in this, and we only need to see a little better.' },
    { on: 'leg', n: 2, who: 'captain', say: 'Eastern boat, {blue} again. You are about to destroy the only thing that proves I told you the truth.' },
    { on: 'leg', n: 2, who: 'shore', say: '{escort}, kindly stop talking to them and fire on the cabin.' },
    { on: 'leg', n: 3, who: 'radar', say: 'Their boat has slowed right down, ma\'am. It\'s just sitting there. I think it\'s thinking.' },
    { on: 'leg', n: 3, who: 'captain', say: 'Then that\'s two of us. Three, counting you, Weapons.' },
    { on: 'incoming', who: 'radar', say: 'Two inbound! One high, one low!' },
    { on: 'target-hit', target: 'ridgeguns', who: 'radar', say: 'The ridge has gone quiet.' },
    { on: 'target-hit', target: 'spotter', who: 'captain', say: 'That\'s their spotter. Now they\'re only shooting at weather.' },
    { on: 'target-hit', target: 'owncabin', who: 'shore', say: 'Thank you, {escort}. That\'s much tidier.' },
    { on: 'target-hit', target: 'owncabin', who: 'captain', say: 'I put that roof on myself, you know. In the rain.' },
    { on: 'target-hit', target: 'ryabina', who: 'radar', say: 'Their boat\'s hit aft. Still floating. Limping off home.' },
    { on: 'turn-home', who: 'captain', say: 'Coming about, straight into it. Hang on to your cups.' },
  ],
  debrief: {
    won: [{ who: 'captain', say: 'Guns gone, spotter gone, and we\'re still a ship. That was properly done, Weapons.' }],
    part: [{ who: 'captain', say: 'Half a job in a whole storm. I\'ll take it.' }],
    lost: [{ who: 'captain', say: 'Well. The weather won. It usually does, if you give it long enough.' }],
    always: [
      { who: 'radar', say: 'That boat never fired on us, ma\'am. Not once. I\'m only saying.', when: 'ryabina' },
      { who: 'radar', say: 'Their boat flashed a lamp as it turned away. Just once. It might have been lightning.', when: '!ryabina' },
    ],
  },
};
