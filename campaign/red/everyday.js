// Lines for things that happen on every patrol. Used in turn once a mission's own lines have been said.
// near: only while missiles are flown by hand (stages 1 and 2). far: only once they fly themselves from over the horizon
// (stage 3 on), when the player's hands are on the gun and hits are something the radar reports.
const v = (say, only) => ({ who: 'captain', say, ...only }), d = (say, only) => ({ who: 'radar', say, ...only });
// regular: only the usual radar operator says it, never someone standing in for her. (The stand-in has no recording of it.)
const near = { near: true }, far = { far: true }, regular = { regular: true };
// hand, self: about a missile you are flying by hand, or one that flies itself, whatever the mission.
const hand = { hand: true }, self = { self: true };
// quiet: not recorded, so it is only shown.
const quiet = { quiet: true };
export const everyday = {
  inrange: [d('Target is in reach.'), d('We can reach it from here.', regular)],
  launch: [v('Hatch open. Away.'), d('Clean launch.'), v('Next one. Go.'), d('She is lit. Flying well.', regular), v('It knows the way. You watch our own sky.', far)],
  seen: [d('They see it. Get it down.', { ...hand, ...regular }), v('Lower, Weapons. Lower.', hand), d('They have seen it. It is dodging by itself.', { ...self, ...regular }), d('They see it. Too late for them, I think.', self)],
  sam: [d('They have fired at it!'), d('One going up, after ours.', regular)],
  guns: [d('Guns on it!', regular), v('They are throwing everything at it.')],
  'target-hit': [d('Hit. It is gone.'), v('Good. One less.'), d('Track ends on the target. That is a hit.', { ...far, ...regular }), v('A hit, and we never heard a thing.', far)],
  ask: [d('It sees something. It wants to know which.')],
  agreed: [d('It has made up its mind.')],
  miss: [v('Lost it. What stopped it?', near), d('No hit. Signal is gone.'), d('Track ended short. Something stopped it.', { ...far, ...regular }), v('Then we learn, and send another.')],
  shiphit: [v('We are hit! Still floating.'), d('Hit aft. Pumps are running.'), v('She has had worse. Keep working.')],
  'hull-low': [v('She will not take much more. Finish it.')],
  incoming: [d('Missile, coming at us!'), d('Another one, inbound!', regular), d('Inbound! Get on the gun!'), d('They have worked out where we are. Inbound!', { ...far, ...regular })],
  stopped: [v('Autocannon got it. Breathe.'), d('Splash. Nothing left of it.'), v('That one was close enough to read.')],
  cover: [d('Interceptor away.'), v('Good. Meet them far out.')],
  'cover-miss': [d('It went past! Still coming!'), v('Missed. Now it is the gun!')],
  'cover-out': [d('That was our last interceptor.')],
  struck: [v('It got through! Hold on!'), d('Missile hit! Pumps, now!'), v('She took that badly. Not another one.')],
  drone: [d('Practice drone is up. It cannot hurt us.', regular), v('A target, Weapons. Warm up the gun.')],
  'drone-down': [v('Good shooting. The next one shoots back.'), d('Drone is down.', regular)],
  'gun-hot': [v('Barrels are glowing. Let them cool!'), d('Gun is too hot. Short bursts.', regular)],
  'gun-empty': [v('The gun is dry. Now we are only a boat.'), d('No shells left. None.')],
  'last-missile': [d('That is the last one in the hatches.', regular), v('Last one. Make it a good one.')],
  'turn-home': [v('End of the run. Coming about.')],
  'hatch-out': [v('A hatch is jammed. The crew is on it.', quiet), d('One hatch is not answering. They are going to look.', { ...quiet, ...regular })],
  'gun-out': [v('That gun is out. Use what we have left.', quiet), d('Gun is not turning. Repair crew is on its way.', { ...quiet, ...regular })],
  'radar-out': [d('My scope is dead. Give them a minute.', quiet), d('Nothing on the scope at all. We are on our eyes now.', { ...quiet, ...regular })],
  fixed: [v('That is working again. Good crew.', quiet), d('Repaired. It will hold for now.', { ...quiet, ...regular })],
  lost: [v('That is all she has. Everybody off. Rafts away, now.', quiet)],
  crippled: [v('She cannot take more. We go home.')],
};
// Home under tow, after losing her. Said instead of the mission's own "lost" lines, which know nothing of what was hit on
// the way. The missions take these two in turn.
export const sunk = [
  [v('They towed her in with the pumps still running. Everybody walked off. I counted twice.', quiet), d('I counted too, Captain. Same number.', { ...quiet, ...regular }), v('Whatever we broke out there, they will mend it before the yard mends us.', quiet)],
  [v('The yard says she can be saved. The yard says that about everything.', quiet), d('The report says the patrol failed. It has no box for anything else.', { ...quiet, ...regular })],
];
