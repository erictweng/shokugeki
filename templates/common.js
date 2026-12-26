window.addEventListener('error', e => { document.documentElement.dataset.err = e.message + ' @line ' + e.lineno; });
// Shared helpers. window.RECIPE (and window.LIBRARY for pantry-first) are injected by build.py.
const R = window.RECIPE;
const $ = (s, el = document) => el.querySelector(s);
const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(kid));
  return el;
};
const group = id => R.groups.find(g => g.id === id);
const ingsIn = gid => R.ingredients.filter(i => i.group === gid);
const stepById = id => R.steps.find(s => s.id === id);
const qty = (i, f = 1) => i.g == null ? i.qty : (Math.round(i.g * f * 10) / 10) + ' g';
const pct = i => i.g == null || i.group === 'D' ? '' : (Math.round(i.g / R.flour_total_g * 1000) / 10) + '%';
const fmtMin = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) + ' min' : ''}`;
const chipFor = gid => { const g = group(gid); return h('span', { class: 'chip', style: `background:${g.color}` }, g.id); };

// Timeline: steps run in sequence; events and fill-ins hang off a step.
function schedule() {
  let t = 0;
  const steps = R.steps.map(s => { const o = { ...s, start: t, end: t + s.min }; t += s.min; return o; });
  const at = id => steps.find(s => s.id === id);
  const events = R.events.map(e => ({ ...e, t: at(e.at_step).start + e.offset_min }));
  const fills = R.fill_ins.map(f => ({ ...f, step: at(f.during) }));
  const hands = steps.filter(s => s.kind === 'active').reduce((a, s) => a + s.min, 0);
  return { steps, events, fills, total: t, hands };
}
const clock = (base, m) => { const d = new Date(base.getTime() + m * 60000); return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); };

function header(vnum, vname) {
  return h('div', { class: 'hdr' },
    h('div', {}, h('span', { class: 'vtag' }, `V${vnum} · ${vname}`), h('h1', { style: 'margin-top:4px' }, R.name, h('small', {}, R.subtitle))),
    h('div', { class: 'meta', html: `<b>Makes ${R.yield.count} ${R.yield.unit}</b> (${R.yield.each_g} g dough each)<br>Recipe: ${R.author}` }));
}
function footer(extra = '') {
  return h('div', { class: 'foot' }, h('span', {}, 'Source: ' + R.source.replace('https://', '')), h('span', {}, extra || 'Times marked est. are estimates.'));
}

// Fit printable content to exactly one page: lay out at the printable width,
// then zoom so the height matches the printable height (shrink or grow, within limits).
function fitPage(wIn, hIn, { min = 0.6, max = 1.25 } = {}) {
  const fitM = +(location.hash.match(/fit=([\d.]+)/) || [0, 0.97])[1];
  const W = wIn * 96, H = hIn * 96 * fitM, app = document.getElementById('app');
  app.style.width = W + 'px'; app.style.zoom = 1;
  let z = 1;
  for (let i = 0; i < 6; i++) {           // width changes with zoom, so iterate
    app.style.zoom = 1; app.style.width = (W / z) + 'px';
    const hgt = app.scrollHeight;
    z = Math.max(min, Math.min(max, H / hgt));
  }
  app.style.width = (W / z) + 'px'; app.style.zoom = z;
  document.documentElement.dataset.zoom = z.toFixed(3);
  return z;
}
