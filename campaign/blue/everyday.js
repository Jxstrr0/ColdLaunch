// Lines for things that happen on every patrol. Used in turn once a mission's own lines have been said.
// The marks mean the same as in red/everyday.js: near, far, hand, self. None of these are recorded.
const v = (say, only) => ({ who: 'captain', say, ...only }), d = (say, only) => ({ who: 'radar', say, ...only });
const near = { near: true }, far = { far: true }, hand = { hand: true }, self = { self: true };
export const everyday = {
  inrange: [d('That one\'s in reach now.'), d('We can get that one from here.')],
  launch: [v('Hatch open. And away.'), d('Clean launch.'), v('Next one, please.'), d('It\'s lit. Flying nicely.'), v('It knows the way. You mind our own sky.', far)],
  seen: [d('They\'ve seen it. Get it down a bit.', hand), v('Lower, Weapons. Lower than that.', hand), d('They\'ve seen it. It\'s dodging by itself.', self), d('They\'ve seen it. Bit late, I think.', self)],
  sam: [d('They\'ve fired at it!'), d('There\'s one going up after ours.')],
  guns: [d('Guns are on it!'), v('My word, they are cross.')],
  'target-hit': [d('That\'s a hit. It\'s gone.'), v('Good. One fewer.'), d('Track ends on the target. That\'s a hit.', far), v('A hit, and not a sound. How odd.', far)],
  ask: [d('It can see something. It wants to know which.')],
  agreed: [d('It\'s made up its mind.')],
  miss: [v('Lost it. Now, what did that?', near), d('No hit. The picture\'s gone.'), d('Track stops short. Something got it.', far), v('Never mind. Send another.')],
  shiphit: [v('We\'re hit! Still floating. Carry on.'), d('Hit aft, ma\'am. Pumps are on.'), v('She\'s had worse from a pier.')],
  'hull-low': [v('She won\'t take much more. Finish up, please.')],
  incoming: [d('Missile, coming at us!'), d('Another one inbound!'), d('Inbound! Somebody get on the gun!'), d('They\'ve worked out where we are! Inbound!', far)],
  stopped: [v('Autocannon got it. Breathe out.'), d('Got it! Nothing left.'), v('I could read the writing on that one.')],
  cover: [d('Interceptor away.'), v('Good. Meet them well out.')],
  'cover-miss': [d('It went past! It\'s still coming!'), v('Missed. Gun, please!')],
  'cover-out': [d('That was our last interceptor, ma\'am.')],
  struck: [v('It got through! Hold on!'), d('We\'re hit! Pumps, quick!'), v('She didn\'t like that. No more of those.')],
  drone: [d('Practice drone\'s up. It can\'t hurt us.'), v('Target practice, Weapons. Warm up the gun.')],
  'drone-down': [v('Good shooting. The next one will mind more.'), d('Drone\'s down.')],
  'gun-hot': [v('The barrels are glowing. Let them cool!'), d('Gun\'s too hot. Short bursts!')],
  'gun-empty': [v('The gun\'s dry. Now we\'re just scenery.'), d('No shells left, ma\'am. Not one.')],
  'last-missile': [d('That\'s the last one in the hatches.'), v('Last one. Do make it count.')],
  'turn-home': [v('End of the run. Coming about.')],
  'hatch-out': [v('There\'s a hatch jammed. They\'re on it.'), d('One hatch isn\'t answering. They\'re having a look.')],
  'gun-out': [v('That gun\'s out. Use the other one.'), d('The gun won\'t turn. Repair crew\'s going up.')],
  'radar-out': [d('My scope\'s dead. Give them a minute.'), d('Nothing on the scope. I\'ll use the window.')],
  fixed: [v('That\'s working again. Good people.'), d('Mended. Don\'t lean on it.')],
  lost: [v('That\'s all she has. Everybody off, please. Now.')],
  crippled: [v('She can\'t take any more. We\'re going home.')],
};
// Home under tow, after losing her. Said instead of the mission's own "lost" lines. The missions take these two in turn.
export const sunk = [
  [v('They towed her in with the pumps still going. Everybody walked off. I counted, and then I counted again.'), d('I got the same number, ma\'am.'), v('Whatever we broke out there, they\'ll have it mended before the yard has mended us.')],
  [v('The yard says she can be saved. The yard has never once said anything else.'), d('There\'s a form for losing a ship, ma\'am. It\'s eleven pages. It doesn\'t ask if we\'re all right.')],
];
