// Lines for things that happen on every patrol. Used in turn once a mission's own lines have been said.
const v = say => ({ who: 'captain', say }), d = say => ({ who: 'radar', say });
export const everyday = {
  inrange: [d('Target is in reach.'), d('We can reach it from here.')],
  launch: [v('Hatch open. Away.'), d('Clean launch.'), v('Next one. Go.'), d('She is lit. Flying well.')],
  seen: [d('They see it. Get it down.'), d('Their dish has stopped on us.'), v('Lower, Weapons. Lower.')],
  sam: [d('They have fired at it!'), d('One going up, after ours.')],
  guns: [d('Guns on it!'), v('They are throwing everything at it.')],
  'target-hit': [d('Hit. It is gone.'), v('Good. One less.')],
  ask: [d('It sees something. It wants to know which.')],
  agreed: [d('It has made up its mind.')],
  miss: [v('Lost it. What stopped it?'), d('No hit. Signal is gone.'), v('Then we learn, and send another.')],
  shiphit: [v('We are hit! Still floating.'), d('Hit aft. Pumps are running.'), v('She has had worse. Keep working.')],
  'hull-low': [v('She will not take much more. Finish it.')],
  incoming: [d('Missile, coming at us!'), d('Another one, inbound!')],
  stopped: [v('Autocannon got it. Breathe.'), d('Splash. Nothing left of it.')],
  'last-missile': [d('That is the last one in the hatches.'), v('Last one. Make it a good one.')],
  'turn-home': [v('End of the run. Coming about.')],
};
