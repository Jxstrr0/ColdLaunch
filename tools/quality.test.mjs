// Checks the automatic picture quality against pretend phones.  node tools/quality.test.mjs
// Each phone is how long its graphics chip needs for the full picture, in milliseconds, and how often its screen refreshes.
let bad = 0;
const ok = (what, yes, more = '') => (console.log(yes ? 'ok   ' : 'FAIL ', what, more), yes || bad++);
async function phone(ms, { hz = 60, secs = 60, hitch = 0 } = {}) {
  const Q = await import(`../src/quality.js?${Math.random()}`),
    went = [];
  Q.onLook(l => went.push(l.name));
  for (let t = 0, n = 0; t < secs; n++) {
    const need = 0.003 + ((typeof ms === 'function' ? ms(t) : ms) / 1000) * (0.15 + 0.85 * Q.look.dots ** 2),
      beat = 1 / (typeof hz === 'function' ? hz(t) : hz),
      dt = hitch && n % hitch === 0 ? 0.12 : Math.ceil(need / beat - 0.001) * beat;
    Q.watch(dt);
    t += dt;
  }
  return { end: Q.look.name, went, fps: Math.round(1 / Q.took) };
}
const say = r => `${r.went.join(' > ')}, ${r.fps} a second`;
let r = await phone(8);
ok('a good phone keeps the full picture', r.went.length === 1, say(r));
r = await phone(8, { hitch: 25 });
ok('hitches alone change nothing', r.went.length === 1, say(r));
r = await phone(8, { hz: 30 });
ok('a phone saving its battery at 30 a second gets the full picture back', r.end === 'full' && r.went.length <= 4, say(r));
r = await phone(8, { hz: t => (t < 30 ? 30 : 60), secs: 90 });
ok('and stays there when it speeds up', r.end === 'full' && r.went.length <= 4, say(r));
r = await phone(22);
ok('a middling phone finds 60 a second', r.fps === 60 && r.end !== 'light', say(r));
r = await phone(36);
ok('a slow phone eases off until it is quick', r.fps === 60, say(r));
r = await phone(120, { secs: 40 });
ok('a very slow phone ends on light', r.end === 'light', say(r));
r = await phone(t => (t < 60 ? 45 : 8), { secs: 300 });
ok('it recovers after a hot spell', r.end === 'full', say(r));
r = await phone(22, { secs: 900 });
ok('it does not flick back and forth', r.went.length < 7, say(r));
r = await phone(6, { hz: 120 });
ok('a 120 a second screen is left alone', r.went.length === 1, say(r));
console.log(bad ? `${bad} failed` : 'All good');
process.exit(bad ? 1 : 0);
