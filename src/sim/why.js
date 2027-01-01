// Why a missile ended the way it did, and what to do differently. No drawing here.
//
// reasonFor(f, run) is asked once, the moment a flight ends, while everything is still where it was. It only reads, so it
// never changes how anything flies. Kept on the flight as f.why:
//   title   two or three words            short   the same for a key
//   why     what happened, with the numbers of this flight
//   next    what to do about it
//   beats   the kind of defence that stopped it, as the parts tables spell it: answer() turns it into a part
//   slots   or, where no part "beats" it, [slot, test] for the parts that would help
//   ghost   the line that would have worked, for the side view: 'low', 'top' or 'dive'
import { kit, sideOf, part, faults, suited, power, LINK } from '../data/weapons.js';
import { spot, land, jammed } from './land.js';
import { reach, away, knows, loud } from './flight.js';
import { WAYS } from './guidance.js';
import { canLearn } from './research.js';

const DEG = 57.3,
  CEILING = 0.6, // radians: guns hate anything steeper than this, and can hardly touch 0.85
  km = d => (d / 1000).toFixed(1) + ' km',
  m10 = d => Math.max(10, Math.round(d / 10) * 10),
  far = d => (d < 950 ? m10(d) + ' m' : km(d)),
  kmh = v => Math.round((v * 3.6) / 10) * 10 + ' km/h',
  flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  at = m => ({ x: m.L, z: spot(m)[2] }),
  a = s => (/^[AEIOU]/.test(s) ? 'an ' : 'a ') + s,
  low = s => s[0].toLowerCase() + s.slice(1),
  // Places go by the name the crew uses for them, with nothing in front: "Gannet Head radar saw you".
  the = m => m.name.replace(/, ours$/, '');
// A part as you would say it: "heavy warhead", "big fins", "kick".
const NOUN = { head: ' warhead', motor: ' motor' };
export const ours = (slot, p) => low(p.name) + (NOUN[slot] || (slot === 'fins' && !/tabs|vanes/i.test(p.name) ? ' fins' : ''));


const TOO_FAR = { title: 'Out of range', short: 'Too far' };
const ENDS = {
  // Their missile. Which radar saw it, from how far, and how low would have been low enough.
  shot(f, run) {
    const by = f.inc.find(i => i.dead)?.by || f.m,
      P = f.path,
      hid = f.is.gadget === 'decoy' || f.is.gadget === 'noise';
    // back from where radar last saw it to where it first did, stepping over moments out of sight that were too short to lose it
    let i = Math.max(0, P.findLastIndex(p => p.y > p.s));
    for (let k = i, t = P[i].t; k >= 0 && t - P[k].t < 1.2; k--) if (P[k].y > P[k].s) (i = k), (t = P[k].t);
    const p = P[i],
      high = f.stage > 1 ? f.plan.way !== 'low' : p.y - p.s > 15,
      roof = f.m.armour && (f.stage > 1 ? f.plan.way === 'top' : high),
      seen = `${the(by)} saw you ${far(flat(p, at(by)))} out, at ${m10(p.y)} m.`,
      floor = p.s > 9999 ? '' : p.y - p.s < 12 ? ' A few metres lower and it would have missed you.' : ` There, it sees nothing under ${m10(p.s)} m.`,
      tail = { why: seen + floor, beats: roof || !high ? 'Missiles' : 'Radar', ghost: roof ? null : 'low' };
    if (f.uses && hid) return { ...tail, next: `The ${low(part('gadget', f.b.gadget).name)} ${/s$/.test(part('gadget', f.b.gadget).name) ? 'were' : 'was'} still ready. Press that key as soon as they fire.`, beats: null };
    if (by.twin) return { ...tail, next: 'It can only chase one missile at a time. Send two together.', ghost: null };
    if (roof) return { ...tail, next: 'You need the height for that roof, so cover the climb, or send two and accept losing one.' };
    if (f.stage === 1)
      return { ...tail, next: by === f.m ? `Be under ${m10(p.s)} m before you are that close, and lower still as you go in.` : `Stay under ${m10(p.s)} m there, or put ${the(by)} out first.` };
    if (high) return { ...tail, next: part('motor', f.b.motor).floor ? 'That engine can\'t fly low. Come from the side their radar can\'t see.' : f.stage > 2 ? 'On the chart, choose Skim, or draw the route behind the hills.' : 'Set the key beside Fire to Skim.' };
    if (p.y > 60) return { ...tail, why: `It climbed over high ground, and ${seen}`, next: f.stage > 2 ? 'On the chart, bring the route in along the water.' : 'Fire when you are level with the inlet, so it can stay down over the water.', beats: 'Missiles' };
    return f.is.gadget === 'hug'
      ? { ...tail, next: 'You were low already. Fool their missile, or come in from behind a hill.' }
      : { ...tail, next: `An autopilot skims at about ${m10(p.y)} m. That is not low enough here.`, beats: 'Radar' };
  },
  guns(f, run) {
    const g = f.guns,
      down = away(f, g).down,
      steep = down > 0.85,
      kick = f.is.gadget === 'kick' && f.uses,
      out = { why: `${the(g)} hit you at ${kmh(f.v)}, ${steep ? 'even coming straight down' : down > CEILING ? `coming down at ${Math.round(down * DEG)}°` : 'flying nearly level'}.`, beats: 'Guns', ghost: steep || g !== f.m ? null : 'top' };
    if (kick) return { ...out, next: `The ${low(part('gadget', f.b.gadget).name)} was still ready. Press it about 400 m out, where guns start to reach you.`, beats: null };
    if (g !== f.m && f.stage > 2) return { ...out, next: 'It lay under your route. Draw the way around it, or send two together.' };
    if (g.guns > 2.5) return { ...out, next: 'Too many guns for one missile. Send two or three together, so they have to share.' };
    if (g !== f.m) return { ...out, next: `Keep 450 m away from ${the(g)}, or put it out first.` };
    if (steep) return { ...out, next: 'Steep was right. Arrive faster, or send two together.' };
    return { ...out, next: f.stage === 1 ? 'Guns can hardly aim above 50°. Climb first and come down on them, or go past much faster.' : 'Guns can hardly aim above 50°. Choose Over the top, or go past much faster.' };
  },
  light(f) {
    const need = +f.m.armour,
      will = kit(sideOf(f.b)).head.filter(p => (p.breaks || 0) >= need),
      fit = will.filter(p => !p.fits || p.fits.includes(f.b.frame));
    return {
      why: `${need > 1 ? 'It is buried deep, under a roof' : 'That concrete is'} too thick for ${a(ours('head', part('head', f.b.head)))}.`,
      next: fit.length ? `Only ${a(fit.map(p => low(p.name)).join(' or '))} warhead goes through, and only from above.` : `Only ${a(ours('head', will[0]))} goes through, and the ${part('frame', f.b.frame).name} can't carry one.`,
      slots: ['head', p => (p.breaks || 0) >= need],
      ghost: 'top',
    };
  },
  flat: f => ({
    why: `You hit the wall at ${Math.max(0, Math.round(f.angle))}°. The walls are thick, but the roof is not.`,
    next: f.stage === 1 ? 'Climb past 200 m, and press Dive when its key says 50° down.' : f.plan.way === 'top' ? 'It needs more room to turn down. Bigger fins turn harder.' : 'Choose Over the top, and it drops on the roof.',
    slots: f.stage > 1 && f.plan.way === 'top' ? ['fins', p => p.turn > part('fins', f.b.fins).turn] : null,
    ghost: 'top',
  }),
  ground(f, run) {
    if (!f.cmd && closest(f).side < away(f, f.m).flat - 60) return { title: TITLES.missed[0], short: TITLES.missed[1], ...ENDS.missed(f, run) };
    const T = away(f, f.m),
      g = land(f.m, f.x, f.z),
      hill = g > 22,
      on = g < 0 ? 'the water' : hill ? 'a hillside' : 'the ground';
    if (f.fuel <= 0 && !f.dive && T.flat > 250) return ENDS.slow(f, run);
    if (f.dive && (f.stage === 1 || f.taken)) {
      const rough = !knows(f) && T.flat > 40;
      return {
        why: `Your dive hit ${on} ${far(T.flat)} short of it.`,
        next: hill ? 'Something stood in the way. Get past the hill, then press Dive.' : rough ? 'That camera only knows roughly where to aim until you are close. Press Dive later, about 300 m out.' : 'Press Dive a little later, or from a little higher.',
        slots: rough && !hill ? ['eye', p => p.clear] : null,
        ghost: 'dive',
      };
    }
    const self = f.stage > 1 && !f.taken;
    return {
      why: `It flew into ${on}, ${far(T.flat)} short of it.`,
      next: !self ? (hill ? 'Follow the water in, or climb over the hill and come back down behind it.' : 'Let go and it holds its height. 15 m up is low enough.') : f.stage > 2 ? 'On the chart, bring the route in along the water, or choose Level.' : 'Nudge it up over the hills, or fire when you are level with the inlet.',
      beats: !self && !hill ? 'Radar' : null, // the one that keeps its own height down low
      ghost: self || hill ? null : 'dive',
    };
  },
  slow(f, run) {
    const T = away(f, f.m),
      R = reach(f.b),
      D = toFly(f),
      long = run.hatches[f.hatch]?.long, // the only ones with room for a longer motor
      name = part('frame', f.b.frame).name,
      burn = ['motor', p => p.burn > part('motor', f.b.motor).burn && !p.push];
    if (f.fuel > 0) return { why: `It climbed until it had no speed left, ${far(T.flat)} out.`, next: 'Climb in steps, and keep the speed needle out of the red.' };
    if (D > R * 0.85) return { why: `It ran out of fuel and fell ${far(T.flat)} short. It had ${km(D)} to fly, and this ${name} flies about ${km(R)}.`, next: f.stage > 2 ? 'Draw a shorter route, or fire when the ship is closer.' : `Wait until the ship is closer${long ? '' : ', or use a long hatch'}.`, slots: long && burn };
    return { why: `It ran out of fuel and fell ${far(T.flat)} short. Climbing and hard turns used up the rest.`, next: `This one flies about ${km(R)} if you keep it straight and level.`, slots: long && burn };
  },
  missed(f, run) {
    if (f.cut && f.stage < 3) return ENDS.jammed(f, run);
    if (f.stage < 3 && toFly(f) > reach(f.b) * 1.1) return { ...TOO_FAR, why: `It had ${km(toFly(f))} to fly, and this ${part('frame', f.b.frame).name} flies about ${km(reach(f.b))}.`, next: 'Wait until the ship is closer. The range dial turns red where it falls short.' };
    const near = closest(f),
      by = near.side > near.up * 1.5 ? `${far(near.side)} to the ${near.left ? 'right' : 'left'} of it` : `${far(near.up)} over it`,
      turn = ['fins', p => p.turn > part('fins', f.b.fins).turn];
    if (f.stage > 2) return { why: `It saw ${the(f.m)} too late to turn, and passed ${by}.`, next: 'On the chart, have it start looking from further out.', slots: turn };
    if (!f.dive) return { why: `You passed ${by}, and never pressed Dive.`, next: 'Coming in low, press Dive about 300 m out. From high up, press it when its key says 50° down.', ghost: 'dive' };
    return { why: `The dive came too late, and passed ${by}.`, next: 'Press Dive sooner. It needs room to turn.', slots: turn, ghost: 'dive' };
  },
  wide(f) {
    const m = f.m,
      T = away(f, m),
      c = Math.cos(f.yaw),
      s = Math.sin(f.yaw),
      [tx, , tz] = spot(m),
      side = (f.z - tz) * c - (f.x - tx) * s, // to its right, as it flew
      long = (f.x - tx) * c + (f.z - tz) * s,
      by = `${far(T.flat)} ${Math.abs(side) > Math.abs(long) ? (side > 0 ? 'to the right' : 'to the left') : long > 0 ? 'past it' : 'short'}`;
    if (f.stage === 2) return { why: `It came down ${by}. An autopilot is always a little off.`, next: 'Watch it, and drag the cross onto the target before it dives.', beats: 'Near misses' };
    return { why: `It came down ${by}.${m.way > 2 && !m.dead ? ` The target was moving at ${kmh(m.way)}.` : ''}`, next: 'Send two together, or make close good enough.', beats: m.armour ? null : 'Near misses' };
  },
  jammed(f, run) {
    const by = jammer(f);
    if (f.stage < 3 && !by) return { ...TOO_FAR, why: `It flew past ${km(LINK)}, where your hands and your picture can't reach.`, next: 'Fire from closer, or have it lined up before it gets that far.' };
    const who = by ? the(by) : 'Their jamming',
      kill = by && by !== f.m && !by.friendly ? `, or put ${the(by)} out first` : '';
    if (f.stage < 3) return { why: `${who} cut your picture and your hands. It flew on by itself.`, next: `Line it up before the noise starts${kill}.`, beats: 'Jamming' };
    return { title: 'Lost in the noise', short: 'Jammed', why: `${who} threw it off its course, and its eye saw nothing.`, next: `Draw the route in from a side where the jamming is thin${kill}.`, beats: 'Jamming' };
  },
  fooled: f => ({
    why: `${the(f.m)} was a fake.${f.is.eye === 'ear' ? ' It transmits louder than the real thing.' : ''}`,
    next: `Only ${a(low(answers(f, 'Decoys')[0].name))} can always tell.${f.stage > 2 ? ' Or mark the real one more closely, and have it look from closer in.' : ''}`,
    beats: 'Decoys',
  }),
  empty(f, run) {
    const s = f.sent || f.m,
      dest = f.plan?.dest || at(s),
      off = flat(dest, at(s)),
      eye = part('eye', f.b.eye),
      moved = (s.way || 0) * f.t;
    if (s.dead) return { why: `${the(s)} was already destroyed when it got there.`, next: 'Send the next one at something else.' };
    if (eye.hears && !loud(s)) return { why: `Its ${low(eye.name)} only hears what transmits, and ${the(s)} is silent.`, next: 'Give it a camera for this one.', slots: ['eye', p => p.clear] };
    if (moved > 250 && off > 250) return { why: `${the(s)} sailed ${far(moved)} while it was on its way, and was ${far(off)} from your mark.`, next: `Mark the place about ${far(moved)} further along its course.` };
    if (off > eye.see * 0.7) return { why: `${the(s)} was ${far(off)} from the place you marked.`, next: 'Reports can be that far off. Have it start looking earlier, and send two at different marks.', slots: ['eye', p => p.see > eye.see] };
    return { why: `It passed the place, but never saw ${the(s)}. Its eye reaches ${far(eye.see)}.`, next: run.mission.open ? 'Have it start looking earlier, or send two a little way apart.' : 'Hills may have hidden it. Come in along the water, or choose Level to look from higher up.', slots: ['eye', p => p.see > eye.see] };
  },
  hurt(f) {
    const punch = part('head', f.b.head).punch,
      n = Math.ceil(f.m.hp / punch);
    return { why: `A good hit, but ${the(f.m)} takes more than one.`, next: `${n === 1 ? 'One more' : n + ' more'} like that will do it${punch < 2 ? ', or something heavier' : ''}.` };
  },
  hit: f => ({
    why: f.sent && f.m !== f.sent ? `It went for ${the(f.m)}, not ${the(f.sent)}.` : f.angle > 40 ? `Straight through the top at ${Math.round(f.angle)}°.` : `In fast and flat, at ${kmh(f.v)}.`,
    next: '',
  }),
};
// What each ending is called, and the same again in a word or two.
export const TITLES = {
  shot: ['Shot down', 'Shot down'],
  guns: ['Cut up by the guns', 'Guns got it'],
  light: ['It bounced off', 'Bounced off'],
  flat: ['The wall held', 'Hit the wall'],
  ground: ['Came down short', 'Fell short'],
  slow: ['Ran out of speed', 'Out of speed'],
  missed: ['Flew past it', 'Flew past'],
  wide: ['Landed wide', 'Landed wide'],
  jammed: ['Lost the link', 'Lost link'],
  fooled: ['Hit a decoy', 'Decoy'],
  empty: ['Found nothing there', 'Found nothing'],
  hurt: ['Hit, but still standing', 'Damaged'],
  hit: ['Target destroyed', 'Hit'],
};
export function reasonFor(f, run) {
  const [title, short] = TITLES[f.end],
    r = { title, short, ...ENDS[f.end](f, run) };
  // It flies itself, and picked something you didn't send it at: that comes before whatever happened to it there.
  if (f.stage > 2 && f.sent && f.m !== f.sent && !/^(hit|shot|guns|empty)$/.test(f.end) && !f.pack?.pick)
    Object.assign(r, { why: `It saw ${the(f.m)} first and went for that.`, next: f.stage > 3 ? 'Answer when it asks, or have it start looking closer in.' : 'On the chart, have it start looking closer in.' });
  return r;
}
// How far it had to go, by the route it was given.
function toFly(f) {
  const l = f.plan?.points?.length ? [f.from, ...f.plan.points, f.plan.dest] : [f.from, at(f.m)];
  return l.reduce((s, p, i) => s + (i ? flat(p, l[i - 1]) : 0), 0);
}
// How near it came to the target, sideways and in height, and on which side the target was.
function closest(f) {
  const [x, y, z] = spot(f.m);
  let best = null;
  f.path.forEach((p, i) => {
    const q = f.path[i + 1] || p,
      d = Math.hypot(p.x - x, p.z - z);
    if (!best || d < best.side) best = { side: d, up: Math.abs(p.y - y), left: (q.x - p.x) * (z - p.z) - (q.z - p.z) * (x - p.x) < 0 };
  });
  return best;
}
// Whose jamming it flew into last.
function jammer(f) {
  const J = (f.m.place || []).filter(s => s.jams && !s.dead);
  for (const p of [...f.path].reverse()) for (const s of J) if (jammed([s], p.x, p.z)) return s;
  return null;
}

// ---- Parts that would have helped ----
const answers = (f, beats) => Object.values(kit(sideOf(f.b))).flat().filter(p => p.beats === beats);
// The best part to try next time, or null: { p, slot, own, cost, over }. over is how many kilograms too heavy it would make this
// build. Only ones this missile can carry, and that data alone can buy.
export function answer(f, lab) {
  const { beats, slots } = f.why || {},
    K = kit(sideOf(f.b)),
    list = beats ? Object.keys(K).flatMap(slot => K[slot].filter(p => p.beats === beats).map(p => [slot, p])) : slots ? K[slots[0]].filter(slots[1]).map(p => [slots[0], p]) : [];
  return (
    list
      .filter(([slot, p]) => slot !== 'frame' && slot !== 'brain' && f.b[slot] !== p.id && (!p.fits || p.fits.includes(f.b.frame)))
      .map(([slot, p]) => {
        const c = canLearn(lab, p.id),
          b = { ...f.b, [slot]: p.id };
        return { p, slot, own: !!c.own, ok: c.own || c.ok, cost: c.cost, locked: c.locked, over: Math.max(0, parseInt(faults(b)[0]) || 0) };
      })
      .filter(q => q.own || !q.locked)
      .sort((x, y) => !!x.over - !!y.over || y.own - x.own || x.cost - y.cost)[0] || null
  );
}
// The same in words.
export function answerSay(q, lab) {
  if (!q) return '';
  const { p, slot, own, cost, over } = q;
  return (own ? `You have the ${ours(slot, p)}.` : `The ${ours(slot, p)} would help (${cost} data, you have ${lab.data}).`) + (over ? ` It makes this one ${over} kg too heavy, so something else has to come off.` : '');
}
