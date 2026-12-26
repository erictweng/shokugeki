// Click-through checks for a built Shokugeki card, with the expected numbers worked out from the recipe file.
// Run: node tests/card.mjs examples/milk-bread-rolls.json [out dir] [screenshot dir]
// Needs Playwright (npm install, then npx playwright install chromium).
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

const recipeFile = process.argv[2] || 'examples/milk-bread-rolls.json';
const R = JSON.parse(fs.readFileSync(recipeFile, 'utf8'));
const outDir = path.resolve(process.argv[3] || 'out', R.slug);
const SHOTS = process.argv[4];
const LAYOUTS = ['editorial', 'refined', 'gallery'].filter(l => fs.existsSync(path.join(outDir, `card-${l}.html`)));
const url = l => pathToFileURL(path.join(outDir, `card-${l}.html`)).href;
const per = R.yield.count, big = per * 2;
const grams = (g, f) => `${Math.round(g * f * 10) / 10} g`;
const re = s => new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

let fails = 0;
const ok = (name, cond, got) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${got !== undefined ? '  → ' + got : ''}`); if (!cond) fails++; };
if (!LAYOUTS.length) { console.log(`FAIL  no built card in ${outDir}: run python3 build.py ${recipeFile} first`); process.exit(1); }

const browser = await chromium.launch();
const errors = [];
const p = await (await browser.newContext({ viewport: { width: 1000, height: 1300 }, deviceScaleFactor: 2 })).newPage();
p.on('pageerror', e => errors.push(e.message));
const L = LAYOUTS[0];
await p.goto(url(L) + '#live'); await p.evaluate(() => localStorage.clear()); await p.reload();
const rows = p.locator('.ing .r');
const rowText = async k => (await rows.nth(k).innerText()).replace(/\s+/g, ' ');
const shown = R.groups.flatMap(g => R.ingredients.filter(i => i.group === g.id));  // the card lists ingredients group by group
const scaled = shown.map((i, k) => ({ i, k })).filter(x => x.i.g != null);

ok(`opens at ${per} ${R.yield.unit}`, (await p.innerText('.ctl .n')) === String(per));
ok(`${R.ingredients.length} ingredient lines, no [object] text`, (await rows.count()) === R.ingredients.length && !/object HTML/.test(await p.innerText('#app')));
let bad = [];
for (const { i, k } of scaled) if (!(await rowText(k)).includes(grams(i.g, 1))) bad.push(i.id);
ok('every amount matches the recipe file', !bad.length, bad.join(', '));

// double the batch with the + button
for (let k = 0; k < per; k++) await p.click('button[aria-label=more]');
ok(`+ ×${per} → ${big}`, (await p.innerText('.ctl .n')) === String(big));
bad = [];
for (const { i, k } of scaled) if (!(await rowText(k)).includes(grams(i.g, 2))) bad.push(`${i.id}: ${await rowText(k)}`);
ok('every amount doubles', !bad.length, bad.join('; '));
const counted = R.steps.find(s => (s.short || '').includes('{n}'));
if (counted) ok(`"${counted.title}" says ${big}`, re(counted.short.split('{n}')[0] + big).test(await p.locator('ol.m li').nth(R.steps.indexOf(counted)).innerText()));
for (const g of R.groups.filter(g => new RegExp(`· ${per}\\b`).test(g.name)))
  ok(`group heading "${g.name}" follows the batch`, new RegExp(`^${big}\\b`).test((await p.locator('.ing .g').nth(R.groups.indexOf(g)).innerText()).trim()));
if (R.yield.each_g) ok('dough weight follows the batch', re(`${Math.round(R.yield.each_g * big / 10) * 10} g`).test(await p.innerText('.ing .lab')));
ok('a note says times stay the same', /original batch/.test(await p.innerText('.stats-area')));
for (let k = 0; k < big + 5; k++) await p.click('button[aria-label=fewer]');
ok('stops at 1', (await p.innerText('.ctl .n')) === '1');
for (let k = 1; k < per; k++) await p.click('button[aria-label=more]');

await rows.nth(0).click(); await p.locator('ol.m li').nth(0).click();
ok('tap ticks an ingredient and a step', (await p.locator('.ing .r.got').count()) === 1 && (await p.locator('ol.m li.done').count()) === 1);
await p.locator('.bar button', { hasText: 'Baskerville' }).click();
ok('typeface switch', /Baskerville/.test(await p.evaluate(() => getComputedStyle(document.querySelector('h1')).fontFamily)));
await p.reload();
ok('choices survive a reload', (await p.locator('.ing .r.got').count()) === 1 && /Baskerville/.test(await p.evaluate(() => getComputedStyle(document.querySelector('h1')).fontFamily)));

for (const l of LAYOUTS) {
  await p.goto(url(l) + '#live'); await p.evaluate(() => localStorage.clear()); await p.reload();
  ok(`${l}: opens in its own layout, in Didot`, (await p.evaluate(() => document.documentElement.dataset.layout)) === l && /Didot/.test(await p.evaluate(() => getComputedStyle(document.querySelector('h1')).fontFamily)));
  const overlap = await p.evaluate(() => { const ph = document.querySelector('.photo').getBoundingClientRect();
    return [...document.querySelectorAll('.stats .c, .head, .pre, .ing, .method')].filter(e => { const r = e.getBoundingClientRect(); return !(r.right <= ph.left + 1 || r.left >= ph.right - 1 || r.bottom <= ph.top + 1 || r.top >= ph.bottom - 1); }).length; });
  ok(`${l}: nothing overlaps the photo`, overlap === 0, overlap);
  if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `card-${l}-live.png`), fullPage: true });
  const ph = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
  ph.on('pageerror', e => errors.push(e.message));
  await ph.goto(url(l) + '#live');
  ok(`${l} phone: one column, no sideways scroll`, await ph.evaluate(() => document.documentElement.scrollWidth <= 391 && getComputedStyle(document.querySelector('.page')).gridTemplateColumns.split(' ').length === 1));
  await ph.close();
}
const pr = await (await browser.newContext()).newPage(); pr.on('pageerror', e => errors.push(e.message));
await pr.goto(url(L));
ok('print version: no buttons or switch bar', (await pr.locator('#app button').count()) === 0 && !(await pr.locator('.bar').isVisible()));
ok('no page errors', errors.length === 0, errors.join('; '));
await browser.close();
console.log(fails ? `${fails} FAILED` : 'ALL PASS');
process.exit(fails ? 1 : 0);
