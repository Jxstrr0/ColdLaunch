// Opens the game in a phone-size browser with the clock stopped, for play.mjs and voyage.mjs.
import { createRequire } from 'module';
import fs from 'fs';
import http from 'http';
import path from 'path';
import zlib from 'zlib';
const { chromium } = createRequire(import.meta.url)('playwright'),
  root = path.resolve(import.meta.dirname, '..'),
  TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2' };
// The same limits as the page Kelbo plays on, so anything it would block fails here first. blob: addresses can't be fetched.
const RULES =
  "default-src 'none'; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self'; worker-src 'self' blob:";
// 1000 wide or more is a computer, with a mouse and the grand picture (src/quality.js).
// front: stay on the title screen. net: a slower connection to pretend to be on. seen: told { url, size, at } as each file arrives. ask: goes after the address, such as ?look=light.
export async function openGame(w = 390, h = 760, { net, seen, ask = '', front = false } = {}) {
const srv = http
  .createServer((q, r) => {
    const at = q.url.split('?')[0],
      f = path.join(root, at === '/' ? 'index.html' : at);
    if (!fs.existsSync(f)) return r.writeHead(404).end();
    // GitHub Pages sends scripts, styles and models squeezed, and pictures and sounds as they are.
    const kind = f.split('.').pop(),
      small = /^(html|js|css|json|glb|webmanifest)$/.test(kind),
      body = fs.readFileSync(f);
    r.writeHead(200, { 'content-type': TYPES[kind] || 'application/octet-stream', 'content-security-policy': RULES, ...(small && { 'content-encoding': 'gzip' }) }).end(small ? zlib.gzipSync(body, { level: 6 }) : body);
  })
  .listen(0);
const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  }),
  p = await b.newPage({ viewport: { width: +w, height: +h }, hasTouch: +w < 1000 });
let errors = 0;
p.setDefaultTimeout(8000);
p.on('console', m => m.type() !== 'log' && !/GPU stall|GL Driver/.test(m.text()) && (errors++, console.log(m.type(), m.text().slice(0, 300))));
p.on('pageerror', e => (errors++, console.log('ERR', e.message, e.stack?.slice(0, 500))));
if (net || seen) {
  const cdp = await p.context().newCDPSession(p),
    names = {},
    t0 = Date.now();
  await cdp.send('Network.enable');
  if (net) await cdp.send('Network.emulateNetworkConditions', { offline: false, ...net });
  cdp.on('Network.requestWillBeSent', q => (names[q.requestId] = q.request.url.replace(/^http:..[^/]*/, '')));
  cdp.on('Network.loadingFinished', q => seen?.({ url: names[q.requestId], size: q.encodedDataLength, at: Date.now() - t0 }));
}
await p.addInitScript(() => (window.requestAnimationFrame = () => 1));
await p.goto(`http://localhost:${srv.address().port}/${ask}`, { waitUntil: net ? 'commit' : 'load' }); // on a slow line, the game is up long before everything has arrived
await p.waitForFunction(() => window.GAME && !document.querySelector('#boot:not(.up)'), null, { polling: 200, timeout: 60000 });
await p.waitForTimeout(300);
// Look the page over as a person would: words cut off or on top of other words, and keys you can see but not press.
// Past the title screen, to where the patrols start.
if (!front) await p.evaluate(() => GAME.go(GAME.screens.port));
const audit = () => p.evaluate(() => {
  const bad = new Set(),
    box = e => e.getBoundingClientRect(),
    name = e => `"${e.textContent.trim().slice(0, 30)}"`,
    // the part of the page this can be seen in, or null if it is hidden
    seen = e => {
      const r = { l: 0, t: 0, r: innerWidth, b: innerHeight };
      for (let a = e; a; a = a.parentElement) {
        const s = getComputedStyle(a), q = box(a);
        if (s.visibility === 'hidden' || +s.opacity < 0.1) return null;
        if (a === e || s.overflow === 'visible') continue;
        Object.assign(r, { l: Math.max(r.l, q.left), t: Math.max(r.t, q.top), r: Math.min(r.r, q.right), b: Math.min(r.b, q.bottom) });
      }
      return r;
    },
    words = [],
    all = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = all.nextNode()); ) {
    const e = n.parentElement, c = n.data.trim() && e.getClientRects().length && !e.closest('script, svg') && seen(e);
    if (!c) continue;
    const g = document.createRange(), key = e.closest('button'); // lines on one key are packed tight on purpose
    g.selectNodeContents(n);
    for (const q of g.getClientRects()) {
      if (Math.min(q.right, c.r) - Math.max(q.left, c.l) < 2 || Math.min(q.bottom, c.b) - Math.max(q.top, c.t) < 2) continue;
      if (q.left < c.l - 2 || q.right > c.r + 2) bad.add('cut off: ' + name(e));
      if (key && (q.left < box(key).left || q.right > box(key).right)) bad.add('wider than its key: ' + name(e));
      const bat = key?.querySelector('.con-bat');
      if (bat && box(bat).right > q.left + 1) bad.add('under its lever: ' + name(e));
      const x = (q.left + q.right) / 2, y = (q.top + q.bottom) / 2, top = document.elementFromPoint(x, y)?.closest('#desk, #sheet, #plan');
      if (top && !top.contains(e)) continue; // under a card
      for (const o of words)
        if (o.e !== e && (!o.key || o.key !== key) && Math.min(o.q.right, q.right) - Math.max(o.q.left, q.left) > 3 && Math.min(o.q.bottom, q.bottom) - Math.max(o.q.top, q.top) > 4) bad.add(`${name(o.e)} and ${name(e)} on top of each other`);
      words.push({ e, q, key });
    }
  }
  const card = ['#plan > *', '#sheet > *'].map(q => document.querySelector(q)?.parentElement).find(e => e && box(e).height);
  for (const b of (card || document).querySelectorAll('button')) {
    const c = b.getClientRects().length && seen(b), q = box(b), x = q.left + q.width / 2, y = q.top + q.height / 2;
    if (!c || x < c.l || x > c.r || y < c.t || y > c.b) continue;
    const hit = document.elementFromPoint(x, y);
    if (!b.contains(hit) && !b.disabled) bad.add(`${name(b)} is covered`);
  }
  return [...bad];
});
const close = async () => (await b.close(), srv.close());
// Draw a frame for a picture. Headless Chromium sometimes leaves the 3D out behind a scrolling card, so show a copy of it as
// the page's background.
const draw = () => p.evaluate(async () => {
  GAME.blind = false;
  GAME.frame(0.001);
  const c = document.querySelector('#c'),
    copy = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height }),
    g = copy.getContext('2d');
  g.filter = getComputedStyle(c).filter; // what a missile's camera does to the picture
  g.drawImage(c, 0, 0);
  document.querySelector('#window').style.background = `url(${copy.toDataURL()}) 0 0 / 100% 100%`;
  c.style.visibility = 'hidden';
  await new Promise(r => setTimeout(r, 60));
});
return { p, close, audit, draw, get errors() { return errors; } };
}
