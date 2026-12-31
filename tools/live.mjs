// Real clock, real touches: does a drag steer, does letting go hold the height, does dive work?
export default async ({ p, shot }) => {
  const st = () => p.evaluate(() => ({ view: GAME.view, y: Math.round(GAME.f.y), z: Math.round(GAME.f.z), t: +GAME.f.t.toFixed(1), end: GAME.f.end, held: GAME.inp.held })), wait = v => p.waitForFunction(v => GAME.view === v, v, { polling: 200, timeout: 45000 });
  const c = await p.context().newCDPSession(p), touch = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  console.log('start', await st()); await touch('touchStart', 200, 450); await touch('touchMove', 200, 500); await p.waitForTimeout(3000); await shot('down'); console.log('dragged down', await st()); await touch('touchEnd'); await p.waitForTimeout(1500); console.log('let go', await st()); await p.tap('#dive').catch(e => console.log('dive tap', e.message.slice(0, 90))); await p.waitForTimeout(300); console.log('dive', await p.evaluate(() => GAME.f.dive)); await wait('why'); console.log('over', await st());
  await p.tap('#bk'); await p.tap('[data-s=head]'); await p.tap('[data-s=motor]'); await p.tap('#go'); await p.waitForTimeout(5000); console.log('fired', await st()); await shot('live');
};
