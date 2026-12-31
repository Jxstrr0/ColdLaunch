// The first mission. All words here are placeholders until the story campaign rewrites them.
//
// targets: must = the job; the rest are extra. Along the coast (z), up its inlet (L), and what defends it:
//   radar.r how far it sees, most how many missiles it sends at one of yours, guns how fierce, armour needs a heavy warhead
//   from above, shells how likely its shore battery is to hit the ship up close.
// route: where the captain sails, in metres. The coast is on the high-x side.
// radio: lines said when something happens. See EVENTS in sim/mission.js for every "on".
export default {
  id: 'first',
  title: 'Open the Door',
  side: 'red',
  ship: 'boat',
  route: [
    [-1500, -900],
    [-600, -250],
    [-200, 300],
    [-200, 950],
    [-700, 1600],
    [-1600, 2000],
  ],
  brief: {
    place: 'First light, off the northern inlets',
    lines: [
      { who: 'captain', say: 'We go in along the coast, then straight back out. I sail her. The missiles are yours.' },
      { who: 'captain', say: 'Put out that radar post. If you have any left, there is a bunker one inlet further on.' },
    ],
    intel: [
      { say: 'The post sees anything high. Low over the water, it is nearly blind.', sure: true },
      { say: 'The bunker has thick walls, a thin roof, and two guns.', sure: true },
      { say: 'The post has no guns of its own.', sure: false },
    ],
  },
  targets: [
    { id: 'radar', kind: 'radar', name: 'Radar post', must: true, z: 0, L: 1900, seed: 1, radar: { r: 1700 }, guns: 0.3, shells: 0.22 },
    { id: 'bunker', kind: 'bunker', name: 'Bunker', z: 1300, L: 2050, seed: 2.7, guns: 1, armour: true, shells: 0.3 },
  ],
  radio: [
    { on: 'start', who: 'captain', say: 'Clear of the breakwater. Weapons, she is yours when you want her.' },
    { on: 'inrange', target: 'radar', who: 'radar', say: 'Radar post is in reach of the big ones.' },
    { on: 'inrange', target: 'bunker', who: 'radar', say: 'Bunker is in reach.' },
    { on: 'leg', n: 2, who: 'captain', say: 'Turning along the coast. This is as close as I go.' },
    { on: 'leg', n: 4, who: 'captain', say: 'That is far enough. Coming away.' },
    { on: 'launch', who: 'deck', say: 'Hatch open. Missile away.', once: true },
    { on: 'seen', who: 'radar', say: 'They have it on radar. Get it down.', once: true },
    { on: 'sam', who: 'radar', say: 'They are sending one up at it!' },
    { on: 'guns', target: 'radar', who: 'radar', say: 'Guns at the radar post. Nobody told us about guns.', once: true },
    { on: 'target-hit', target: 'radar', who: 'captain', say: 'The post is off the air. Good shooting.' },
    { on: 'target-hit', target: 'bunker', who: 'captain', say: 'Straight through the roof. I saw that from here.' },
    { on: 'miss', who: 'radar', say: 'Lost it. Try something else.' },
    { on: 'shiphit', who: 'deck', say: 'We are hit! Still sailing.' },
    { on: 'hull-low', who: 'captain', say: 'She will not take much more of this.', once: true },
    { on: 'last-missile', who: 'deck', say: 'That was the last one. Hatches empty.' },
    { on: 'turn-home', who: 'captain', say: 'We are done here. Turning for home.' },
  ],
  debrief: {
    won: 'The post is gone and the door is open. The next boats in will not be seen coming.',
    part: '',
    lost: 'The post is still turning. They will be watching for us now.',
  },
};
