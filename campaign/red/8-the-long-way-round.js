// The Western commander from act one, now with a proper ship, jams everything. The route matters more than the missile.
export default {
  id: 'm8', title: 'The Long Way Round', side: 'red', ship: 'cruiser', light: 'dusk', sea: 'heavy', stage: 3,
  port: [
    { who: 'radar', say: 'There is a new ship on their side, the {blueship}. I know the voice on the radio.' },
    { who: 'captain', say: 'So do I. She was honest with us once.', when: 'tape' },
    { who: 'captain', say: 'So do I. We burned her cabin down. She will remember that.', when: 'cabin' },
  ],
  supply: [{ when: '!fooled', long: 1 }, { when: 'm7-lost', hull: -1 }],
  brief: {
    place: 'The Skerries, dusk',
    lines: [
      { who: 'fonar', say: 'A jammer on Tarn Hill is blinding our ships. Remove it, and the paired battery that guards it.' },
      { who: 'captain', say: 'Fly straight at a jammer and the missile goes stupid. So go wide, and come in from behind the hill.' },
      { who: 'captain', say: 'The {blueship} is out there too. She moves. Wherever the chart says she is, she is not.' },
    ],
    intel: [
      { say: 'The jammer is strongest from the sea side, and weak behind the hill.', sure: true },
      { say: 'Two batteries, side by side. Together they can follow only so many at once.', sure: true },
      { say: 'The {blueship} is anchored south of the hill.', sure: false, truth: 'She left hours ago.' },
    ],
  },
  targets: [
    { id: 'tarn', kind: 'radar', name: 'Tarn Hill jammer', must: true, far: true, jams: true },
    { id: 'pair', kind: 'nest', name: 'Paired battery', must: true, far: true, twin: true },
    { id: 'blueship', kind: 'ship', name: '{blueship}', must: false, far: true, moves: true },
  ],
  threats: [
    { on: 'leg', n: 2, from: 'pair', kind: 'skimmer', delay: 14, count: 4, gap: 1 },
    { on: 'leg', n: 3, from: 'pair', kind: 'diver', delay: 14, count: 4, gap: 1 },
  ],
  radio: [
    { on: 'start', who: 'radar', say: 'The scope is snow, Captain. All of it. They have the jammer up full.' },
    { on: 'leg', n: 2, who: 'blue', say: 'Hello again, {boat}. Bigger boat. Same captain, I think.' },
    { on: 'leg', n: 2, who: 'captain', say: 'Nobody answers that either.' },
    { on: 'leg', n: 3, who: 'blue', say: 'We watched your new missile fly, Captain. It turns like the one I heard that night.', when: 'tape' },
    { on: 'leg', n: 3, who: 'blue', say: 'I had a tape for you once. You should have left the cabin alone.', when: 'cabin' },
    { on: 'inrange', target: 'tarn', who: 'engineer', say: 'In reach. Do not send it through the jamming. Go around.' },
    { on: 'target-hit', target: 'tarn', who: 'radar', say: 'The snow is gone! I can see all the way to the coast.' },
    { on: 'target-hit', target: 'pair', who: 'captain', say: 'Both batteries down. They could not watch everything at once. Who can?' },
    { on: 'target-hit', target: 'blueship', who: 'radar', say: 'The {blueship} is hit aft. She is still afloat, and turning away under tow.' },
    { on: 'incoming', who: 'radar', say: 'Inbound! I only saw it when it cleared the jamming!' },
    { on: 'turn-home', who: 'captain', say: 'Long way out, long way home. Coming about.' },
  ],
  debrief: {
    won: [{ who: 'captain', say: 'The jammer is off and the hill is quiet. That was a route worth keeping.' }, { who: 'engineer', say: 'It has been kept.' }],
    part: [{ who: 'captain', say: 'The hill is not quiet yet. They will move what remains closer to us.' }],
    lost: [{ who: 'captain', say: 'Still snow on the scope. We will be sailing half blind from now on.' }],
    always: [
      { who: 'captain', say: 'She called us by the {boat}\'s name. She has been following us for eleven years. I am almost flattered.' },
      { who: 'radar', say: 'Her ship will be months in the yard. We will not hear that voice for a while.', when: 'blueship' },
    ],
  },
};
