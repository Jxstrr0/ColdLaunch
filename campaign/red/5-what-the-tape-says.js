// The choice is made with the weapons: Fonar orders the listening cabin destroyed, and you can simply not do it.
export default {
  id: 'm5', title: 'What the Tape Says', side: 'red', ship: 'boat', light: 'storm', sea: 'heavy', stage: 2,
  port: [
    { who: 'fonar', say: 'You will hand over the casing when you return. You will not photograph it.', when: 'casing' },
    { who: 'radar', say: 'I have photographed it.', when: 'casing' },
    { who: 'captain', say: 'Fonar has a sudden interest in a wooden cabin. I find that interesting too.' },
  ],
  supply: [{ when: 'casing', short: 1 }, { when: 'm4-lost', hull: -1 }],
  brief: {
    place: 'Corran Point, in a rising storm',
    lines: [
      { who: 'fonar', say: 'Corran Point is a listening station. Destroy its radar, its guns and the recording cabin. The cabin above all.' },
      { who: 'captain', say: 'The cabin runs by itself. Nobody is in it. It listens, and it keeps tapes.' },
      { who: 'captain', say: 'The radar and the guns I need gone, or we do not get home. The cabin is between you and Fonar.' },
    ],
    intel: [
      { say: 'Radar on the point. Guns behind the ridge. An unarmed cabin beside them.', sure: true },
      { say: 'The cabin records everything that flies over this sea.', sure: true },
      { say: 'The cabin guides {west}\'s missiles.', sure: false, truth: 'It only listens.' },
    ],
  },
  targets: [
    { id: 'corran', kind: 'radar', name: 'Corran Point radar', must: true },
    { id: 'corranguns', kind: 'nest', look: 'coastgun', name: 'Corran ridge guns', must: true },
    { id: 'cabin', kind: 'hut', name: 'Recording cabin', must: false, ordered: 'fonar' },
  ],
  threats: [{ on: 'leg', n: 2, from: 'corran', kind: 'skimmer', delay: 14 }, { on: 'leg', n: 2, from: 'corran', kind: 'diver', delay: 16 }],
  radio: [
    { on: 'start', who: 'captain', say: 'Storm is coming up behind us. It may be the only friend we have today.' },
    { on: 'leg', n: 2, who: 'blue', say: 'Eastern boat, {blue} again. You are about to destroy the only thing that proves I told you the truth.' },
    { on: 'leg', n: 2, who: 'fonar', say: 'Ryabina, do not listen to the open channel. Fire on the cabin.' },
    { on: 'leg', n: 2, who: 'captain', say: 'I sail. You shoot. I said it on the first day.' },
    { on: 'incoming', who: 'radar', say: 'Two coming in! One high, one low!' },
    { on: 'target-hit', target: 'corran', who: 'radar', say: 'Their radar is down. We are a ghost again.' },
    { on: 'target-hit', target: 'corranguns', who: 'captain', say: 'Ridge is quiet. That is our way home.' },
    { on: 'target-hit', target: 'cabin', who: 'fonar', say: 'Good. That is the end of it.' },
    { on: 'target-hit', target: 'cabin', who: 'radar', say: 'The open channel has gone silent, Captain.' },
    { on: 'turn-home', who: 'captain', say: 'Coming about, into the weather. Hold on.' },
  ],
  sets: [{ fact: 'tape', when: '!cabin' }, { fact: 'evidence', when: '!cabin' }, { fact: 'evidence', when: 'casing' }],
  debrief: {
    won: [{ who: 'captain', say: 'Radar down, guns down, and we are still a boat. Well done, Weapons.' }],
    part: [{ who: 'captain', say: 'Half the job, and a hard run home. I have had worse days. Not many.' }],
    lost: [{ who: 'captain', say: 'The storm got us out, not us. Thank it when you see it.' }],
  },
};
