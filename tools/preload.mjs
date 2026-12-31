// Lists every script the game starts with in index.html, so a phone fetches them all at once instead of finding them one
// after another. Run it after adding or removing a file in src. A stale list only makes the start a little slower.
// node tools/preload.mjs
import fs from 'fs';
import path from 'path';
const root = path.resolve(import.meta.dirname, '..'),
  page = path.join(root, 'index.html'),
  found = new Set();
(function follow(f) {
  if (found.has(f)) return;
  found.add(f);
  for (const [, to] of fs.readFileSync(f, 'utf8').matchAll(/^\s*(?:import|export)\s(?:[^'"`;]*?\sfrom\s+)?['"](\.[^'"]+\.js)['"]/gm)) follow(path.resolve(path.dirname(f), to));
})(path.join(root, 'src/main.js'));
const list = [...found].map(f => `    <link rel="modulepreload" href="./${path.relative(root, f)}" />\n`).join(''),
  was = fs.readFileSync(page, 'utf8'),
  now = was.replace(/( *<!-- scripts -->\n)[\s\S]*?( *<!-- \/scripts -->)/, (_, a, b) => a + list + b);
fs.writeFileSync(page, now);
console.log(`${found.size} scripts${now === was ? ', no change' : ''}`);
