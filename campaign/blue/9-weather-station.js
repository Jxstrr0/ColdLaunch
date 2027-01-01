// Act three opens, years later again. The big missile comes aboard: two of them, and they take their choice from the Picture.
export default {
  id: 'w9', title: 'Weather Station', side: 'blue', ship: 'thornhaven', light: 'dawn', sea: 'moderate', stage: 4,
  grants: ['stage4', 'double', 'director'],   // the story hands these over, so nobody gets stuck without them
  port: [
    { who: 'captain', say: 'Nine more years. They offered me a very nice office with a view of a car park. So here I am.' },
    { who: 'radar', say: 'They made me an officer, ma\'am. I\'ve still got the chair.' },
    { who: 'expert', say: 'Two of the {bigblue} are aboard. You give it a place, and it goes and asks the Picture what\'s there. If there\'s time, it asks you too.' },
    { who: 'captain', say: 'You used to say that with an exclamation mark, {expert}.' },
    { who: 'expert', say: 'Yes. I used to bring a binder, too.' },
  ],
  supply: [{ when: '!towing', short: 1 }],
  brief: {
    place: 'Far off Vetrin, sunrise',
    lines: [
      { who: 'shore', say: 'The talks have failed. Last night they put one missile into our command post at Stonehead, from four minutes away. This is where it came from.' },
      { who: 'captain', say: 'It\'s buried, so it wants something heavy, straight down. There\'s a false one beside it to waste our time.' },
      { who: 'captain', say: 'And there is a third site, on the hill, that isn\'t on any chart of mine. The Picture says it\'s a launcher. I say it\'s got a windsock.' },
    ],
    intel: [
      { say: 'The launch post is buried deep. Only a direct hit from above gets in.', sure: true },
      { say: 'A decoy site close beside it, with heaters running.', sure: true },
      { say: 'A second launcher on the hill, confirmed by three sources.', sure: false, truth: 'It is a weather station.' },
    ],
  },
  targets: [
    { id: 'vetrin', kind: 'bunker', look: 'launchpost', name: 'Vetrin launch post', must: true, far: true, armour: 2, off: 200, tag: { says: 'hostile', sources: 3 } },
    { id: 'vetrinfake', kind: 'nest', name: 'Vetrin north', must: false, far: true, dummy: true, hot: 1.1, tag: { says: 'hostile', sources: 2 } },
    { id: 'weather', kind: 'hut', look: 'weather', name: 'Site on the hill', must: false, far: true, unarmed: true, ordered: 'shore', tag: { says: 'hostile', sources: 3 } },
  ],
  // from aircraft, out of the open sea
  threats: [
    { on: 'flying', kind: 'skimmer', delay: 8, count: 5, gap: 0.9 },
    { on: 'leg', n: 2, kind: 'skimmer', delay: 20, count: 5, gap: 0.9 },
    { on: 'flying', kind: 'diver', delay: 100, count: 6, gap: 0.9 },
    { on: 'leg', n: 3, kind: 'fast', delay: 14, count: 5, gap: 0.9 },
    { on: 'flying', kind: 'fast', delay: 210, count: 5, gap: 0.9 },
  ],
  radio: [
    { on: 'start', who: 'captain', say: 'Ahead slow. Let\'s have a nice flat deck for the nervous one.' },
    { on: 'leg', n: 2, who: 'radar', say: 'The site on the hill\'s broadcasting, ma\'am. Wind, sea state, and something about Thursday.' },
    { on: 'inrange', target: 'vetrin', who: 'expert', say: 'It can reach from here. It could have reached from the pier.' },
    { on: 'launch', who: 'captain', say: 'Hatch open. Is that it? I\'ve heard louder umbrellas.' },
    { on: 'incoming', who: 'radar', say: 'Inbound, from the open sea! They had aircraft waiting!' },
    { on: 'incoming', who: 'captain', say: 'The clever one can look after itself. You\'re wanted on the gun, Weapons.' },
    { on: 'ask', who: 'expert', say: 'It\'s asking. It thinks they\'re all hostile, because we told it so. Show it which.' },
    { on: 'agreed', target: 'vetrin', who: 'expert', say: 'It\'s chosen. And it\'s chosen well. Good.' },
    { on: 'agreed', target: 'vetrinfake', who: 'radar', say: 'It\'s going for the one with the heaters.' },
    { on: 'agreed', target: 'weather', who: 'radar', say: 'It\'s turning for the hill. Ma\'am, it wants the windsock!' },
    { on: 'target-hit', target: 'vetrin', who: 'radar', say: 'Vetrin\'s gone. They won\'t have heard it coming. Nobody does.' },
    { on: 'target-hit', target: 'weather', who: 'radar', say: 'The forecast\'s stopped.' },
    { on: 'turn-home', who: 'captain', say: 'Coming about. Somebody shut that hatch, please. There\'s a draught.' },
  ],
  debrief: {
    won: [{ who: 'shore', say: 'Vetrin is confirmed. The weapon is cleared for the whole fleet.' }, { who: 'captain', say: 'The whole fleet. Like a flu jab.' }],
    part: [{ who: 'captain', say: 'We sent it to do one thing and it found something it liked better.' }],
    lost: [{ who: 'captain', say: 'All that cleverness, and a hole in a hillside. I\'ve made holes for less.' }],
    always: [
      { who: 'radar', say: 'It was a weather station, ma\'am. It ran by itself. It was the only forecast both sides still listened to.', when: 'weather' },
      { who: 'shore', say: 'We have checked. It was a launcher. Three sources.', when: 'weather' },
      { who: 'radar', say: 'The windsock\'s still broadcasting, ma\'am. Fog by the end of the month. Thick, it says. No wind.', when: '!weather' },
    ],
  },
};
