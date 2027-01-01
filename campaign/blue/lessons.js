// How to play, told by the Western crew. The same ids as red/lessons.js, which explains them.
const line = who => say => ({ who, say }), v = line('captain'), d = line('radar'), z = line('expert');
export const lessons = {
  fire: v('I drive, you shoot. Cape Velnik is in reach. Press Fire.'),
  dive: v('Nearly there. Now press Dive.'),
  gun: v('Press Gun. Hold to fire, and aim a little ahead of it.'),
  home: v('That\'s what we came for. We can head home, or stay for more.'),
  parts: v('Build each one as you like. Weight costs reach.'),
  auto: v('The new autopilot is aboard. Pick a hatch and fit it here.'),
  research: v('Even a lost missile teaches us something. Spend it on Research.'),
  crew: v('The crew will shoot at it. Or press Gun, and do it yourself.'),
  way: d('It can go in low, or over the top. Pick with the key beside Fire.'),
  route: z('Tap to add a turn. Drag to move it. Do keep out of their radar.'),
  wait: v('Nobody has to watch it. Press Speed up.'),
  cover: d('Press Gun, and tap it on the scope. An interceptor will go up to meet it.'),
  why: { ...d('That one never arrived. Press the hatch marked Why, and I\'ll tell you.'), quiet: true },
  guns: { ...v('Their guns can\'t aim straight up. Climb, then dive steeply. That roof needs a hard nose.'), quiet: true },
  pack: z('Send two. One looks, the other stays low.'),
};
