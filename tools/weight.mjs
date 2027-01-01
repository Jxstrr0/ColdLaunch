// How heavy the game is: what it downloads, what it holds in graphics memory, and what each kind of scene asks for.
// node tools/weight.mjs [load | scenes | all] [missions, such as 1,3,w5,far,salvo] [look: light, easy, high or full]
// There is no phone here. Triangles, draws, bytes and memory are exact. "paint" is the time a processor takes to draw the
// scene without a graphics chip, so only compare one scene with another, or before with after. "first" is
// the first frame, and "new paints" is how many shaders it had to stop for: ideally none after the start.
//
// Aims for a phone: playable within 2 MB as it is sent (squeezed, as GitHub Pages does it), a scene under 250,000 triangles and 120 draws, pictures under 130 MB.
import { openGame } from './page.mjs';
const [, , what = 'all', which = '1,3,far,salvo', look = 'full'] = process.argv,
  kb = n => Math.round(n / 1024) + ' kB';

if (what !== 'scenes') {
  // A middling phone connection: 12 Mbit/s with 70 ms there and back.
  const got = [],
    began = Date.now(),
    tab = await openGame(390, 760, { net: { latency: 70, downloadThroughput: 1.5e6, uploadThroughput: 5e5 }, seen: q => got.push(q) }),
    ready = Date.now() - began;
  await tab.p.waitForTimeout(6000);
  const sum = l => l.reduce((a, q) => a + q.size, 0),
    first = got.filter(q => q.at < ready);
  if (process.env.ALL) console.log(first.map(f => JSON.stringify(f)).join("\n"));
  console.log(`playable after ${(ready / 1000).toFixed(1)} s: ${first.length} files, ${kb(sum(first))}. By 6 s later: ${got.length} files, ${kb(sum(got))}`);
  for (const q of got.sort((a, b) => b.size - a.size).slice(0, 12)) console.log(`  ${kb(q.size).padStart(8)}  at ${(q.at / 1000).toFixed(1)} s  ${q.url}`);
  await tab.close();
}

// Runs in the page: sails to a mission, or to a cruiser in a storm for "far" ("salvo" empties all her hatches), and hands back a way to measure a frame.
async function board(m) {
  const [C, M, D, W, show, F] = await Promise.all(['camera', 'sim/mission', 'screens/bridge', 'world/index', 'show', 'sim/flight'].map(n => import(`/src/${n}.js`))),
    G = GAME.game;
  GAME.hold = GAME.blind = true;
  if (m === 'far' || m === 'salvo') {
    const mi = {
        id: 'far', side: 'red', ship: 'cruiser', stage: 3, light: 'storm', sea: 'heavy', route: [[-6000, -400], [-6000, 2600]], radio: [],
        targets: [
          { id: 'a', kind: 'radar', name: 'Station', must: true, z: 0, L: 2300, seed: 1.9, radar: { r: 3200 }, most: 3, guns: 0.8, off: 100 },
          { id: 'b', kind: 'bunker', name: 'Depot', z: 1300, L: 2300, seed: 3.3, armour: 2, guns: 0.7, off: 40 },
        ],
      },
      b = { frame: 'topolka', motor: 'long', head: 'light', fins: 'small', eye: 'match', gadget: 'decoy', brain: 'route' },
      short = { ...b, frame: 'rubanok', motor: 'std', brain: 'auto', eye: 'sharp' };
    G.run = M.startRun(mi, Array.from({ length: 12 }, (_, i) => ({ ...(i < 4 ? short : b) })), { fit: ['director', 'sam1'] });
    Object.assign(G, { heard: {}, f: null, target: null, hatch: 4 });
    await W.setShip('cruiser');
    await W.loadMissile('topolka');
    W.setWeather({ light: 'storm', sea: 'heavy' }, 0);
    show.open(G.run);
  } else {
    const west = m[0] === 'w';
    if (west) (await import('/src/game.js')).play('blue');
    GAME.save.story.at = m.replace('w', '') - 1;
    const was = G.run;
    GAME.go(GAME.screens.port);
    for (let i = 0; i < 9 && G.run === was; i++) {
      document.querySelector('#next')?.click(); // past the card that opens an act
      await new Promise(done => setTimeout(done, 400));
    }
  }
  await (await import('/src/world/coast.js')).full();
  await W.loadMissile();
  await new Promise(done => setTimeout(done, 1000)); // models are handed over a picture at a time
  G.paused = false;
  GAME.go(D.bridge);
  const held = () => {
    const tex = new Set(),
      geo = new Set();
    W.scene.traverse(o => {
      if (o.geometry) geo.add(o.geometry);
      for (const t of [o.material].flat()) if (t) for (const v of [...Object.values(t), ...Object.values(t.uniforms || {}).map(u => u?.value)]) if (v?.isTexture) tex.add(v);
    });
    let a = 0,
      b = 0;
    for (const t of tex) a += (t.image?.width || 0) * (t.image?.height || 0) * (t.format === 1028 ? 1 : 4) * (t.generateMipmaps ? 4 / 3 : 1);
    for (const g of geo) for (const q of [...Object.values(g.attributes), g.index]) b += q?.array?.byteLength || 0;
    return { 'pictures MB': Math.round(a / 1e6), 'shapes MB': +(b / 1e6).toFixed(1) };
  };
  const frame = (name, n = 4) => {
    const { info } = C.R,
      ms = [],
      think = [],
      paints = info.programs.length;
    info.autoReset = false;
    for (let i = 0; i < n; i++) {
      let t = performance.now();
      GAME.frame(1 / 60);
      think.push(performance.now() - t);
      GAME.blind = false;
      info.reset();
      t = performance.now();
      GAME.frame(0.0001);
      C.R.getContext().readPixels(0, 0, 1, 1, 6408, 5121, new Uint8Array(4)); // wait until it is really drawn
      ms.push(performance.now() - t);
      GAME.blind = true;
    }
    const { calls, triangles } = info.render;
    return [name, { triangles, draws: calls, 'new paints': info.programs.length - paints, first: Math.round(ms[0]), paint: Math.round(Math.min(...ms)), think: +Math.min(...think).toFixed(1), ...held() }];
  };
  const step = s => {
    for (let t = 0; t < s; t += 1 / 30) GAME.frame(1 / 30);
  };
  const out = [],
    { run } = G,
    goal = run.sites.find(q => q.must) || run.sites[0],
    h = run.hatches.find(q => (run.kit.long > 100 ? q.i === 4 : q.long));
  step(3);
  out.push(frame('at sea'));
  if (m === 'salvo') {
    // every second of it, and the heaviest of those
    for (const q of run.hatches) M.fire(run, q.i, goal);
    const all = [];
    for (let t = 1; t < 28; t++) step(1), all.push(frame(`salvo, ${t} s`, 1));
    for (const k of ['triangles', 'draws']) out.push(all.reduce((a, b) => (b[1][k] > a[1][k] ? b : a)));
    return out;
  }
  for (let t = 0; M.range(run, goal) > F.reach(h.b) * 0.8 && t < 400; t++) step(1);
  G.hatch = h.i;
  M.fire(run, h.i, goal);
  M.fire(run, h.i + 1, goal);
  step(2.4);
  out.push(frame('launch'));
  for (let t = 0; !run.flights[0] && t < 9; t += 0.1) step(0.1);
  const f = (G.f = run.flights[0]);
  if (!f) return out; // it couldn't fire from there
  document.querySelector('[data-tab=fly]')?.click();
  for (let t = 0; !f.end && Math.hypot(f.x - goal.L, f.z - goal.z) > 900 && t < 200; t += 0.1) (f.hp = 99), step(0.1);
  out.push(frame('near the coast'));
  W.blast(f.x + 60 * Math.cos(f.yaw), 20, f.z + 60 * Math.sin(f.yaw), 1.9);
  step(0.4);
  out.push(frame('explosion'));
  return out;
}
if (what !== 'load')
  for (const m of which.split(',')) {
    const tab = await openGame(390, 760, { ask: `?look=${look}` });
    console.log(`\nMission ${m}`);
    console.table(Object.fromEntries(await tab.p.evaluate(board, m)));
    await tab.close();
  }
