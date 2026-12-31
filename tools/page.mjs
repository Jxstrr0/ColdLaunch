// Opens the game in a phone-size browser with the clock stopped, for play.mjs and voyage.mjs.
import { createRequire } from 'module';
import fs from 'fs';
import http from 'http';
import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright'),
  root = path.resolve(import.meta.dirname, '..'),
  TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2' };
// net: a slower connection to pretend to be on. seen: told { url, size, at } as each file arrives. ask: goes after the address, such as ?look=light.
export async function openGame(w = 390, h = 760, { net, seen, ask = '' } = {}) {
const srv = http
  .createServer((q, r) => {
    const at = q.url.split('?')[0],
      f = path.join(root, at === '/' ? 'index.html' : at);
    if (!fs.existsSync(f)) return r.writeHead(404).end();
    r.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream' }).end(fs.readFileSync(f));
  })
  .listen(0);
const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  }),
  p = await b.newPage({ viewport: { width: +w, height: +h }, hasTouch: true });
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
await p.goto(`http://localhost:${srv.address().port}/${ask}`);
await p.waitForFunction(() => window.GAME && !document.querySelector('#boot'), null, { polling: 200, timeout: 60000 });
await p.waitForTimeout(300);
const close = async () => (await b.close(), srv.close());
return { p, close, get errors() { return errors; } };
}
