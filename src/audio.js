// All sound is made here from noise and simple waves: nothing to download.
let ac, out, noise, roar, wind;
export let on = true;
export function wake() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    ac = new A();
    out = ac.createGain();
    out.gain.value = on ? 0.7 : 0;
    const c = ac.createDynamicsCompressor();
    out.connect(c);
    c.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type, f, q) => {
      const s = ac.createBufferSource(),
        F = ac.createBiquadFilter(),
        g = ac.createGain();
      s.buffer = noise;
      s.loop = true;
      F.type = type;
      F.frequency.value = f;
      F.Q.value = q;
      g.gain.value = 0;
      s.connect(F);
      F.connect(g);
      g.connect(out);
      s.start();
      return { F, g };
    };
    roar = loop('lowpass', 420, 0.7);
    wind = loop('bandpass', 900, 0.6);
  }
  if (ac.state !== 'running') ac.resume();
}
const ok = () => ac && ac.state === 'running' && on;
export function setOn(v) {
  on = v;
  if (ac) out.gain.setTargetAtTime(v ? 0.7 : 0, ac.currentTime, 0.03);
}
export function air(r, w) {
  if (!ac) return;
  const t = ac.currentTime;
  roar.g.gain.setTargetAtTime(r * 0.5, t, 0.08);
  roar.F.frequency.setTargetAtTime(300 + r * 500, t, 0.1);
  wind.g.gain.setTargetAtTime(w * 0.22, t, 0.1);
  wind.F.frequency.setTargetAtTime(500 + w * 1100, t, 0.1);
}
function burst(type, f, q, v, dur, to = f, when = 0) {
  const t = ac.currentTime + when,
    s = ac.createBufferSource(),
    F = ac.createBiquadFilter(),
    g = ac.createGain();
  s.buffer = noise;
  F.type = type;
  F.Q.value = q;
  F.frequency.setValueAtTime(f, t);
  F.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(F);
  F.connect(g);
  g.connect(out);
  s.start(t, Math.random());
  s.stop(t + dur);
}
function tone(type, f, v, dur, to = f, when = 0) {
  const t = ac.currentTime + when,
    o = ac.createOscillator(),
    g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g);
  g.connect(out);
  o.start(t);
  o.stop(t + dur);
}
const S =
  f =>
  (...a) =>
    ok() && f(...a);
export const tick = S(() => burst('bandpass', 1500, 5, 0.2, 0.04)),
  seen = S(() => tone('square', 880, 0.05, 0.07)),
  locked = S(() => {
    tone('square', 1250, 0.06, 0.07);
    tone('square', 1250, 0.06, 0.07, 1250, 0.11);
  });
export const boom = S((v = 1) => {
    burst('lowpass', 2200, 0.5, 1.3 * v, 1.5, 70);
    tone('sine', 85, v, 1.1, 24);
  }),
  far = S(() => {
    burst('lowpass', 300, 0.5, 0.8, 1, 60);
    tone('sine', 60, 0.5, 0.6, 28);
  });
export const gun = S(() => burst('lowpass', 1500, 0.8, 0.35, 0.1, 260)),
  clang = S(() => {
    [420, 1130, 1870].forEach(f => tone('triangle', f, 0.3, 0.7, f * 0.97));
    burst('highpass', 2200, 0.6, 0.7, 0.2);
  }),
  whoosh = S(() => burst('bandpass', 500, 0.7, 1.2, 1.1, 2400)),
  pop = S(() => burst('lowpass', 3000, 0.5, 0.8, 0.2, 300));
export const good = S(() =>
  [392, 523, 659, 784].forEach((f, i) => tone('triangle', f, 0.16, 0.45, f, i * 0.11)),
);
// A key click before someone speaks. From off the ship it comes through with hiss.
export const squelch = S(net => {
  burst('bandpass', 1900, 3, 0.16, net ? 0.28 : 0.06);
  if (net) tone('square', 1040, 0.02, 0.06, 1040, 0.2);
});
// The ship's own gun, a shell landing on something, and the alarm when a missile is coming.
export const cannon = S(() => {
    burst('lowpass', 2600, 0.7, 0.5, 0.11, 180);
    tone('sine', 120, 0.35, 0.09, 45);
  }),
  tink = S(() => tone('triangle', 2100, 0.18, 0.12, 1500)),
  alarm = S(() => [0, 0.28, 0.56].forEach(w => tone('square', 620, 0.07, 0.2, 470, w)));
