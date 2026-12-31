// How to play, told by the crew. Each line is said once ever, the first time it matters. src/teach.js decides when.
// They have no recordings, so they are marked quiet.
const line = who => say => ({ who, say, quiet: true }), v = line('captain'), d = line('radar'), z = line('engineer');
export const lessons = {
  fire: v('I sail, you shoot. Gannet Head is in reach. Press Fire.'),
  dive: v('Nearly there. Now press Dive.'),
  gun: v('Practice drone. Press Gun, hold to fire, and aim a little ahead.'),
  home: v('That is what we came for. We can head home, or stay for more.'),
  parts: v('Build each one as you like. Weight costs reach.'),
  auto: v('The new autopilot is aboard. Pick a missile and fit it here.'),
  research: v('Even a lost missile teaches us something. Spend it on Research.'),
  crew: v('Missile coming in. The crew will shoot, or press Gun and do it yourself.'),
  way: d('It can go in low, or over the top. Pick with the key beside Fire.'),
  route: z('Tap to add a turn. Drag to move it. Keep out of their radar, please.'),
  wait: v('Nobody has to watch it. Press Speed up.'),
  cover: d('Missile coming in. Open Gun and tap it on the scope, and an interceptor goes up.'),
  pack: z('Send two. One looks, the other stays low.'),
};
