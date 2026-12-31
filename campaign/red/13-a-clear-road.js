// The captain stops taking orders. The player clears a way out for their old boat, and Fonar isn't told.
export default {
  id: 'm13', title: 'A Clear Road', side: 'red', ship: 'cruiser', light: 'night', sea: 'moderate', stage: 4,
  port: [
    { who: 'engineer', say: 'The night of the {lost}, I filled in the launch paper. There was a box. "Is the sea clear?" I wrote "Assumed."' },
    { who: 'engineer', say: 'You have read it. You did not know the handwriting. Now you do.', when: 'papers' },
    { who: 'engineer', say: 'Somebody else signed it. But I wrote the word. I have the reel from that flight. I kept it.' },
    { who: 'captain', say: 'Twenty years you have carried that. Sit down. Somebody bring tea.' },
    { who: 'captain', say: '{blue} has asked to meet, at sea, one ship each. She brings her tape. We bring our reel. Then everybody knows.', when: 'tape' },
    { who: 'captain', say: '{blue} has asked to meet, at sea, one ship each. She lost her tape. We bring our reel. Then everybody knows.', when: 'cabin' },
    { who: 'radar', say: 'I will take it across, Captain. In the {boat}. They still have her, at the end of the pier. She still leaks.' },
  ],
  supply: [{ when: '!sweeper', short: 1 }, { when: 'm12-lost', hull: -1 }],
  threats: [
    { on: 'flying', from: 'orrinpair', kind: 'fast', delay: 5, count: 5, gap: 1 },
    { on: 'leg', n: 2, from: 'orrinpair', kind: 'fast', delay: 16, count: 6, gap: 1 },
    { on: 'flying', from: 'orrinpair', kind: 'skimmer', delay: 100, count: 6, gap: 1 },
    { on: 'leg', n: 3, from: 'orrinpair', kind: 'diver', delay: 12, count: 6, gap: 1 },
  ],
  stand: { radar: 'watch' },   // the radar operator is getting the boat ready, so someone else is at the scope
  brief: {
    place: 'Off Cape Orrin, after dark',
    lines: [
      { who: 'captain', say: 'The {boat} goes out tomorrow night. Two {west} posts on Cape Orrin would see her. They were not told, and they will shoot.' },
      { who: 'captain', say: 'Clear them out tonight, and the road is open.' },
      { who: 'captain', say: 'There is a third post, on Lone Rock. That one is ours. It is how Fonar watches this coast. Nobody lives there.' },
      { who: 'captain', say: 'I give no order about Lone Rock. I only mention that it is there.' },
    ],
    intel: [
      { say: 'A radar and a paired battery on Cape Orrin.', sure: true },
      { say: 'Lone Rock is our own radar. It runs by itself.', sure: true },
      { say: 'Fonar does not know about the meeting.', sure: false, truth: 'Fonar knows a boat is being readied, and has not asked why.' },
    ],
  },
  targets: [
    { id: 'orrin', kind: 'radar', name: 'Cape Orrin radar', must: true, far: true, off: 150 },
    { id: 'orrinpair', kind: 'nest', name: 'Cape Orrin battery', must: true, far: true, twin: true, tough: 2 },
    { id: 'lonerock', kind: 'radar', name: 'Lone Rock, ours', must: false, far: true, friendly: true },
  ],
  radio: [
    { on: 'start', who: 'watch', say: 'Radar room, second watch. I am new, Captain. What am I looking for?' },
    { on: 'start', who: 'captain', say: 'Anything that is not sea.' },
    { on: 'leg', n: 2, who: 'fonar', say: '{cruiser}, you are not on today\'s orders. State your business.' },
    { on: 'leg', n: 2, who: 'captain', say: 'Fishing.' },
    { on: 'leg', n: 3, who: 'radar', say: 'I found my old seat on the {boat}, Captain. Somebody has fixed the spring.' },
    { on: 'incoming', who: 'watch', say: 'Something fast, coming here! Is it always this fast?' },
    { on: 'incoming', who: 'captain', say: 'Always. On the gun, Weapons.' },
    { on: 'agreed', target: 'lonerock', who: 'watch', say: 'It has chosen our own post, Captain. Is that... Did we mean that?' },
    { on: 'target-hit', target: 'orrin', who: 'watch', say: 'Cape Orrin radar has stopped!' },
    { on: 'target-hit', target: 'orrinpair', who: 'captain', say: 'Battery is quiet. That is the road.' },
    { on: 'target-hit', target: 'lonerock', who: 'captain', say: 'Lone Rock is off the air. How careless of somebody.' },
    { on: 'turn-home', who: 'captain', say: 'Coming about. Tomorrow we do nothing at all, very carefully.' },
  ],
  debrief: {
    won: [{ who: 'captain', say: 'The road is open. Tell the {boat} to pack a lunch.' }],
    part: [{ who: 'captain', say: 'Half a road. She will go anyway. You know who is aboard.' }],
    lost: [{ who: 'captain', say: 'Nothing is cleared. She will go in the fog instead, and hope.' }],
    always: [
      { who: 'fonar', say: 'We have lost Lone Rock. We cannot see your coast. We will rely on your reports.', when: 'lonerock' },
      { who: 'fonar', say: 'Lone Rock sees you, {cruiser}. It sees everything that leaves that pier.', when: '!lonerock' },
    ],
  },
};
