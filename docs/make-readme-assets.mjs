// Make the README images from the example card: node docs/make-readme-assets.mjs
// Needs a built example first: python3 build.py examples/milk-bread-rolls.json --layout all
// Writes docs/live.gif (the serving counter and typeface switch), docs/phone.png; the layout strip is made with ffmpeg (see README).
import { chromium } from 'playwright';
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

const out = path.resolve('out/milk-bread-rolls');
const card = pathToFileURL(path.join(out, 'card-editorial.html')).href + '#live';
const tmp = fs.mkdtempSync(path.resolve('out/frames-'));
const browser = await chromium.launch();

// 1. The live card: change the batch, then the typeface. One frame per state, held in the GIF.
const p = await (await browser.newContext({ viewport: { width: 1000, height: 1250 }, deviceScaleFactor: 1.5 })).newPage();
await p.goto(card); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
const clip = await p.evaluate(() => { const r = document.querySelector('#app').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: 1040 }; });
const shots = [];
const shot = async (hold) => { const f = path.join(tmp, `f${String(shots.length).padStart(2, '0')}.png`); await p.screenshot({ path: f, clip }); shots.push([f, hold]); };
const tap = async (sel, text) => { await p.locator(sel, text ? { hasText: text } : {}).first().click(); await p.waitForTimeout(150); };
await shot(1.6);
await tap('.pre button', '24'); await shot(1.4);
await tap('.pre button', '36'); await shot(1.4);
await tap('.pre button', '6'); await shot(1.4);
await tap('.pre button', '12'); await shot(1.0);
for (const f of ['Bodoni', 'Baskerville', 'Cochin', 'Snell', 'Didot']) { await tap('.bar button', f); await shot(f === 'Didot' ? 1.6 : 1.1); }
// concat list with per-frame durations, then a two-pass palette GIF
const list = shots.map(([f, d]) => `file '${f}'\nduration ${d}`).join('\n') + `\nfile '${shots.at(-1)[0]}'\n`;
fs.writeFileSync(path.join(tmp, 'list.txt'), list);
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'),
  '-vf', 'scale=760:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=sierra2_4a', '-loop', '0', 'docs/live.gif']);

// 2. Phone
const ph = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
await ph.goto(card); await ph.evaluate(() => localStorage.clear()); await ph.reload(); await ph.waitForTimeout(300);
await ph.screenshot({ path: path.join(tmp, 'phone.png') });
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(tmp, 'phone.png'), '-vf', 'scale=390:-1', 'docs/phone.png']);

await browser.close();
fs.rmSync(tmp, { recursive: true, force: true });
console.log('docs/live.gif', (fs.statSync('docs/live.gif').size / 1e6).toFixed(2), 'MB; docs/phone.png');
