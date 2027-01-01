// How to play, told by the crew. Each line is said once ever, the first time it matters. src/teach.js decides when.
const line = who => say => ({ who, say }), v = line('captain'), d = line('radar'), z = line('engineer');
export const lessons = {
  fire: v('I sail, you shoot. Gannet Head is in reach. Press Fire.'),
  dive: v('Nearly there. Now press Dive.'),
  gun: v('Press Gun. Hold to fire, and aim a little ahead of it.'),
  home: v('That is what we came for. We can head home, or stay for more.'),
  parts: v('Build each one as you like. Weight costs reach.'),
  auto: v('The new autopilot is aboard. Pick a hatch and fit it here.'),
  research: v('Even a lost missile teaches us something. Spend it on Research.'),
  crew: v('The crew will shoot at it. Or press Gun, and do it yourself.'),
  way: d('It can go in low, or over the top. Pick with the key beside Fire.'),
  route: z('Tap to add a turn. Drag to move it. Keep out of their radar, please.'),
  wait: v('Nobody has to watch it. Press Speed up.'),
  cover: d('Press Gun, and tap it on the scope. An interceptor will go up to meet it.'),
  why: { ...d('That one did not arrive. Press the hatch marked Why, and I will tell you.'), quiet: true },
  guns: { ...v('Their guns cannot aim straight up. Climb, then dive steeply. That roof needs a heavy warhead.'), quiet: true },
  pack: z('Send two. One looks, the other stays low.'),
};
