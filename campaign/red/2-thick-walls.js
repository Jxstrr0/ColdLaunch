// Flown by hand. Wants a heavy warhead and a steep dive.
export default {
  id: 'm2', title: 'Thick Walls', side: 'red', ship: 'boat', light: 'dusk', sea: 'rough', stage: 1,
  port: [
    { who: 'radar', say: 'I asked for the {lost}\'s radar log. Fonar says it went down with her.' },
    { who: 'captain', say: 'Logs are sent ashore every hour, {radar}.' },
    { who: 'radar', say: 'Yes, Captain. That is why I asked.' },
  ],
  supply: [
    { when: 'gannetguns', short: 1 },   // a quiet shore let the supply boat in
    { when: 'm1-lost', hull: -1 },      // no time for the full repair
  ],
  brief: {
    place: 'Harrow Point, last light',
    lines: [
      { who: 'fonar', say: 'The bunker at Harrow Point commands the launcher that sank the {lost}. Break it.' },
      { who: 'captain', say: 'With Gannet Head blind, we can get close before they know it.', when: 'gannet' },
      { who: 'captain', say: 'Gannet Head still sees, so Harrow Point knows we are coming. Expect shells early.', when: '!gannet' },
      { who: 'captain', say: 'The walls are as thick as I am tall. The roof was built by someone cheaper.' },
    ],
    intel: [
      { say: 'The bunker\'s walls stop a light warhead. So does any flat approach.', sure: true },
      { say: 'Its guns cannot aim straight up.', sure: true },
      { say: 'The launcher is parked beside it.', sure: false, truth: 'There is no launcher, and there never was.' },
    ],
  },
  targets: [
    { id: 'harrow', kind: 'bunker', name: 'Harrow Point bunker', must: true, changes: [{ when: '!gannet', alert: true }] },
    { id: 'mast', kind: 'radar', look: 'mast', name: 'Harrow mast', must: false },
  ],
  radio: [
    { on: 'start', who: 'captain', say: 'Rough one. Hold on to something that is bolted down.' },
    { on: 'start', who: 'radar', say: 'Second radar, a mast north of the bunker. Small, but it is awake.' },
    { on: 'inrange', target: 'harrow', who: 'captain', say: 'Harrow Point is in reach. Up high, then down hard.' },
    { on: 'target-hit', target: 'harrow', who: 'captain', say: 'Roof is in. That was the cheap part.' },
    { on: 'target-hit', target: 'harrow', who: 'radar', say: 'Captain, I see no launcher. No tracks, no shed. Nothing here could reach the {lost}.' },
    { on: 'target-hit', target: 'mast', who: 'radar', say: 'The mast is down. It was sending something out every minute. I kept a copy.' },
    { on: 'turn-home', who: 'captain', say: 'Coming about. Mind the soup.' },
  ],
  debrief: {
    won: [{ who: 'fonar', say: 'Harrow Point confirmed. Your report mentions a missing launcher. Remove that line.' }, { who: 'captain', say: 'I told them the typewriter is broken.' }],
    part: [{ who: 'captain', say: 'The mast is down and the bunker is still laughing at us. Heavier warhead, steeper dive.' }],
    lost: [{ who: 'captain', say: 'Nothing to show for it but wet boots. They will move more guns up now.' }],
    always: [{ who: 'radar', say: 'What the mast was sending was a warning, Captain. In plain language. "Unknown missile, heading west." From the night we lost the {lost}.', when: 'mast' }],
  },
};
