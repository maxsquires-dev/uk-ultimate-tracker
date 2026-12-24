/* UK Ultimate Tracker — static site. Data comes from data/*.json, built by pipeline/export_site.py.
   Each view loads only the files it needs; everything already loaded is cached for the session. */
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const VIEW = $('#view');
const CACHE = new Map();
const VER = ((document.currentScript && document.currentScript.src.match(/[?&]v=(\w+)/)) || [])[1] || '';
const getJSON = (p) => { if (!CACHE.has(p)) CACHE.set(p, fetch('data/' + p + (VER ? '?v=' + VER : '')).then((r) => { if (!r.ok) throw new Error(p + ' ' + r.status); return r.json(); })); return CACHE.get(p); };
let IDX = null;
const index = () => IDX || (IDX = getJSON('index.json').then((d) => { (d.players || []).forEach((p) => { if (p.nu) NU.add(p.k); }); return d; }));
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const COL = () => ['--c0', '--c1', '--c2', '--c3', '--c4', '--c5', '--c6', '--c7'].map(css);
const MEDAL = (p) => p === 1 ? css('--gold') : p === 2 ? css('--silver') : p === 3 ? css('--bronze') : null;
// career numbers (career.py): fewer than 3 rated seasons = provisional, shown with an asterisk
const prov = (v, n) => v == null ? '—' : Math.round(v) + (n < 3 ? '*' : '');
const careerTiles = (p) => { const c = p.career || {}; const cv = (n) => n < 3 ? ` · only ${n} season${n === 1 ? '' : 's'}: treat with caution` : '';
  return [['Career peak', prov(c.cp, c.cn), `best 3 seasons${c.y0 ? ' since ' + c.y0 : ''}${cv(c.cn)}`, ['Average of their best 3 season ratings, any era. Seasons before 2022 are rated from EUCF/WUCC finishes, national-team selection and goals + assists where recorded.']],
    ['Career average', prov(c.ca, c.cn), `${c.cn || 0} rated season${c.cn === 1 ? '' : 's'}${cv(c.cn)}`, ['All their season ratings averaged, pulled towards 45 until there are enough seasons.']],
    ['Plays with', prov(c.pw, c.pwn), c.pw == null ? 'no big-event rosters' : `teammates’ rating, best 3 seasons${cv(c.pwn)}`, ['Average season rating of their teammates at EUCF, WUCC, UKU Nationals, Elite Invite and in national squads.']]]; };
const CAREER_NOTE = 'Season rating = this season only. Career peak = average of their best 3 seasons, any era (seasons before 2022 rated from EUCF/WUCC finishes, national-team selection and goals + assists where recorded). Career average = all their seasons, pulled towards 45 until there are enough. Plays with = average rating of their teammates at big events and in national squads, best 3 seasons. * = fewer than 3 seasons, so treat with caution.';
const f0 = (v) => v == null ? '—' : d3.format('.0f')(v);
const f1 = (v) => v == null ? '—' : d3.format('.1f')(v);
const trj = (t, a, b) => t == null ? '—' : h('span', { 'data-tip': JSON.stringify(['Trajectory: ' + (t > 0 ? '+' : '') + d3.format('.1f')(t) + ' Quality points per season', `Team part ${a > 0 ? '+' : ''}${a ?? '—'} · individual part ${b > 0 ? '+' : ''}${b ?? '—'}`]), class: 'hasinfo' }, (t > 0 ? '+' : '') + d3.format('.1f')(t));
const pct = (v) => v == null ? '—' : d3.format('.0%')(v);
const sgn = (v) => v == null ? '—' : d3.format('+.0f')(v);
const sgn1 = (v) => v == null ? '—' : d3.format('+.1f')(v);
const nth = (n) => (n % 100 >= 11 && n % 100 <= 13) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th');
const ord = (n) => n == null ? '—' : n + nth(n);
const enc = encodeURIComponent;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'html') e.innerHTML = v; else e.setAttribute(k, v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return e;
}
let WN = null; const whatsNew = () => WN || (WN = getJSON('whats_new.json').catch(() => ({ updates: [] })));
let WN_LATEST = null;   // the latest update's items, loaded once at start, so card() can tag what is new on the current page
const isNew = (title) => { if (!WN_LATEST || typeof title !== 'string') return false; const view = location.hash.replace(/^#\//, '').split('/')[0] || ''; return WN_LATEST.items.some((it) => it.page === view && it.card && title.startsWith(it.card)); };
const NEW_TAG = () => h('span', { class: 'newtag', 'data-tip': JSON.stringify(['Added in the latest update', WN_LATEST ? WN_LATEST.date : '']) }, 'NEW');
const card = (title, note, ...kids) => h('section', { class: 'card' }, title ? (() => { const it = typeof title === 'string' ? infoTip(title) : {}; return h('h2', it.class ? { 'data-tip': it['data-tip'], class: 'hasinfo' } : null, title, it.class ? h('span', { class: 'ii' }, ' ⓘ') : null, isNew(title) ? NEW_TAG() : null); })() : null, note ? h('p', { class: 'note' }, note) : null, ...kids);
const tiles = (items) => h('div', { class: 'tiles' }, items.map(([k, v, s, extra]) => { const it = typeof k === 'string' ? infoTip(k, extra) : {}; return h('div', { class: 'tile' + (it.class ? ' hasinfo' : ''), 'data-tip': it['data-tip'] || null }, h('div', { class: 'k' }, k, it.class ? h('span', { class: 'ii' }, ' ⓘ') : null), h('div', { class: 'v' }, v ?? '—'), s ? h('div', { class: 's' }, s) : null); }));
const legend = (items) => h('div', { class: 'legend' }, items.map(([t, c, kind]) => h('span', null, h('i', { style: `background:${c};${kind === 'line' ? 'height:2px;vertical-align:3px;width:14px' : ''}${kind === 'dot' ? ';border-radius:50%' : ''}` }), t)));
const NU = new Set();   // players with no UK season (marked *)
const star = (k, n) => NU.has(k) ? n + ' *' : n;
const playerLink = (k, n) => h('a', { href: '#/p/' + enc(k), title: NU.has(k) ? 'No UK season: seen with UK teams only at international events' : null }, star(k, n));
const teamLink = (id, n) => id ? h('a', { href: '#/t/' + enc(id) }, n) : n;
// team badge: the club's own logo when one has been added to site/logos, otherwise a monogram
const initials = (n) => String(n).replace(/\(.*?\)/g, '').replace(/\b(ultimate|open|women|mixed|club|ufc|the|of|masters)\b/gi, '').split(/[\s-]+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 3).toUpperCase() || String(n)[0];
function badge(t, size = 28) {
  if (t && t.lg) return h('img', { class: 'badge', src: t.lg, alt: '', width: size, height: size, loading: 'lazy', style: `width:${size}px;height:${size}px` });
  return h('span', { class: 'badge mono', 'aria-hidden': 'true', style: `width:${size}px;height:${size}px;font-size:${Math.round(size * 0.38)}px` }, initials(t ? t.n || t.team : '?'));
}

function table(head, rows, opts = {}) {
  const num = new Set(opts.num || []);
  return h('div', { class: 'tbox', style: opts.max ? `max-height:${opts.max}` : '' }, h('table', { class: 't' },
    h('thead', null, h('tr', null, head.map((c, i) => { const it = infoTip(c instanceof Node ? c.textContent : c); return h('th', { class: [num.has(i) ? 'n' : '', it.class || ''].join(' ').trim() || null, 'data-tip': it['data-tip'] || null }, c, it.class ? h('span', { class: 'ii' }, ' ⓘ') : null); }))),
    h('tbody', null, rows.map((r) => h('tr', { class: r.go || r.onclick ? 'click' : null, onclick: r.onclick || (r.go ? () => { location.hash = r.go; } : null) },
      r.cells.map((c, i) => h('td', { class: num.has(i) ? 'n' : null }, c == null ? '—' : c)))))));
}

// tooltip
const CLICK = 'Click to see the players';
const TIP = $('#tip');
function tip(ev, lines) { TIP.replaceChildren(...lines.map((l, i) => i === 0 ? h('b', null, l) : h('div', null, l))); TIP.hidden = false; const w = TIP.offsetWidth, x = Math.min(ev.clientX + 12, innerWidth - w - 8); TIP.style.left = x + 'px'; TIP.style.top = (ev.clientY + 14) + 'px'; }
const untip = () => { TIP.hidden = true; };
// ---------- what each score means (hover any heading, tile label or ⓘ) ----------
const EXPLAIN = {
  'quality': ['Quality (finish-based)', 'A player-season score from 0 to 100, from four parts:', '• Team (50%): how strong their main team was that season (best finish at Nationals, EUCF, Elite Invite or WUCC, scaled so the top UK team = 100), scaled by how much of the team’s big-event season they played.', '• GB selection (20%): GB squads, worth less each season after the squad.', '• Production (20%): share of the team’s goals and assists, as a percentile, where stat sheets exist.', '• Role (10%): how much of the team’s season they played.', 'Missing parts are left out and the rest re-weighted.'],
  'results quality': ['Results quality (game-rated)', 'The same recipe as Quality, but the team part comes from the results-based team rating: game scores (EUCS 2024+, WUCC) and finishing orders (UKU Nationals, Tours, Regionals, EUCF), on a 0–100 scale where the UK average is 50.', 'Teams without a rating that season fall back to the finish-based team level.', 'Compare the two: a big gap means the team’s best finish and its game record tell different stories.'],
  'level': ['Level (team side)', 'Where the player is trusted to play: 80% team credit (team strength × share of the season played) + 20% role.'],
  'impact': ['Impact (individual)', 'What the player adds, against teammates: 60% production (goals + assists share percentile) + 40% team impact (how the team’s results change with them in or out, where there is enough data).'],
  'team level': ['Team level', 'Strength of the team that season from its best finish (Nationals, EUCF, Elite Invite, WUCC; Div 2 below Div 1), scaled so the top UK team in the division = 100.'],
  'team credit': ['Team credit', 'Team level × how much of the team’s big-event season the player played (40% just for being on the team, up to 100% for playing all of it).'],
  'gb selection': ['GB selection', 'Points for GB squads: senior and World Games highest, then U24, U20, U17, beach and masters. Worth less each season after the squad.'],
  'production': ['Production', 'Share of the team’s goals and assists at events with stat sheets (EUCF, WUCC, UKU Nationals 2026 and others), shrunk towards average for small samples, as a percentile within the division.'],
  'role': ['Role', 'How much of the team’s season they played: share of the team’s big events they were at, and share of games where known.'],
  'change 25→26': ['Change 25→26', 'Quality in 2026 minus quality in 2025. Hover the profile tile for what drove it.'],
  'standing': ['Standing (career)', 'How established a player is, from every season we have: a weighted average of their season Quality, newest season counting most (1, 0.8, 0.6, 0.45, 0.35…), pulled towards 45 until there is enough evidence.', 'One great season at 86 gives about 61; five seasons at 86 give about 76. Years missing from the data are skipped, not counted against the player. Sits next to Quality: Quality = how good this season, Standing = how proven.'],
  'trajectory': ['Trajectory (2022–26)', 'Points of Quality gained or lost per season: the slope of a straight line through every season we have. Needs 3+ seasons.', 'Split into two parts that add up to it: Team part = the team they play for got stronger or weaker (often a club move); Individual part = their own GB selection, production and role.'],
  'trajectory (team part)': ['Trajectory: team part', 'The part of the trajectory that comes from the team: the strength of the team they play for and how much of its season they play. A move to a stronger club shows up here.'],
  'trajectory (individual part)': ['Trajectory: individual part', 'The part that comes from the player themselves: GB selection, production (goals + assists share) and role.'],
  'squad standing': ['Squad standing', 'Average Standing (career score) of the players on that roster at the time.'],
  'roster quality': ['Roster quality', 'Average player Quality of the players at that event (2022+ scores).'],
  'top-15 individual quality': ['Top-15 quality', 'Average Quality of the team’s 15 best players that season.'],
  'confidence': ['Confidence', 'How much data sits behind the score: High = 15+ stat games and all four parts; Medium = some stats or three parts; Low = little data.'],
  'team strength from results': ['Team strength from results', 'UK-only team rating from game scores and finishing orders. 1000 = UK average for that division and season; ±150 is a typical spread. Dashed lines/ranges = uncertainty.'],
  'rating': ['Team rating', 'Results-based team rating: 1000 = UK average that season, ±150 a typical spread.'],
  'gb players': ['GB players', 'Players on the roster who were in a GB squad in recent seasons.'],
  'average retention': ['Average retention', 'Share of the previous season’s squad who came back, averaged over seasons.'],
  'players used': ['Players used', 'Everyone who played for the team at least once in the data.'],
  'experience': ['Experience', 'Average number of earlier seasons each player had on this squad.'],
  'carried over': ['Carried over', 'Share of a GB squad who were in the previous edition.'],
};
const explainFor = (label) => { const t = String(label || '').toLowerCase().replace(/\s*\(.*\)$/, '').replace(/[▲▼ⓘ]/g, '').trim(); return EXPLAIN[t] || EXPLAIN[String(label || '').toLowerCase().trim()] || null; };
document.addEventListener('mousemove', (ev) => { const el = ev.target.closest && ev.target.closest('[data-tip]'); if (!el) { if (TIP.dataset.from === 'html') { untip(); TIP.dataset.from = ''; } return; } TIP.dataset.from = 'html'; tip(ev, JSON.parse(el.dataset.tip)); });
const infoTip = (label, extra) => { const e = explainFor(label); return e ? { 'data-tip': JSON.stringify(extra ? [...e, ...extra] : e), class: 'hasinfo' } : {}; };
const onTip = (sel, fn) => sel.on('mousemove', (ev, d) => tip(ev, fn(d))).on('mouseleave', untip);

// ---------- chart helpers ----------
function svgBox(W, H) { const box = h('div', { class: 'chart' }); const svg = d3.select(box).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('class', W >= 600 ? 'wide' : null); return { box, svg }; }
function axes(svg, x, y, W, H, m, o = {}) {
  svg.append('g').attr('transform', `translate(0,${H - m.b})`).call((o.xAxis || d3.axisBottom(x)).tickSize(0).tickPadding(8)).call((g) => { g.select('.domain').attr('stroke', css('--axis')); });
  svg.append('g').attr('transform', `translate(${m.l},0)`).call((o.yAxis || d3.axisLeft(y).ticks(o.yTicks || 5)).tickSize(-(W - m.l - m.r)).tickPadding(6))
    .call((g) => { g.select('.domain').remove(); g.selectAll('line').attr('stroke', css('--grid')); });
}
/** series: [{name, color, pts:[{x,y,tip}] }]; x categorical (years) */
function lineChart(series, o = {}) {
  const W = o.W || 560, H = o.H || 260, m = Object.assign({ l: 40, r: o.labels ? 130 : 14, t: 12, b: 26 }, o.m || {});
  const { box, svg: SVG } = svgBox(W, H); const svg = SVG;
  const xs = o.xs || [...new Set(series.flatMap((s) => s.pts.map((p) => p.x)))].sort((a, b) => a - b);
  const x = d3.scalePoint(xs, [m.l, W - m.r]).padding(0.3);
  const ys = series.flatMap((s) => s.pts.map((p) => p.y)).filter((v) => v != null);
  const y = (o.yScale || d3.scaleLinear)(o.yDomain || [Math.min(0, d3.min(ys) ?? 0), (d3.max(ys) ?? 1) * 1.08], [H - m.b, m.t]);
  if (!o.yScale && !o.yDomain) y.nice(); else y.clamp(true);
  axes(svg, x, y, W, H, m, { yAxis: o.yFmt ? d3.axisLeft(y).ticks(5).tickFormat(o.yFmt) : o.yAxis, xAxis: d3.axisBottom(x).tickValues(xs.length > 12 ? xs.filter((v, i) => i % 2 === 0) : xs).tickFormat(o.xFmt || ((v) => v)) });
  const ends = []; const groups = [];
  const focus = (i) => { const on = groups.some((g, j) => g.classed('dim') === false && g.classed('focus') && j === i) ; groups.forEach((g, j) => { g.classed('focus', !on && j === i).attr('opacity', on || j === i ? 1 : 0.15); }); };
  series.forEach((s, si) => {
    const pts = s.pts.filter((p) => p.y != null && xs.includes(p.x));
    const linePts = s.bridge ? s.pts.slice().sort((a, b) => a.x - b.x) : xs.map((v) => s.pts.find((p) => p.x === v) || { x: v, y: null });   // a missing season breaks the line instead of bridging it
    const svg = o.focus ? (() => { const g = SVG.append('g').style('cursor', 'pointer').on('click', (ev) => { if (ev.target.tagName !== 'circle' || !(d3.select(ev.target).datum() || {}).onclick) focus(si); }); groups.push(g); return g; })() : SVG;
    if (s.line !== false) svg.append('path').datum(linePts).attr('fill', 'none').attr('stroke', s.color).attr('stroke-width', s.w || 2).attr('stroke-dasharray', s.dash || null).attr('d', d3.line((p) => x(p.x), (p) => y(p.y)).defined((p) => p.y != null));
    onTip(svg.append('g').selectAll('circle').data(pts).join('circle').attr('cx', (p) => x(p.x)).attr('cy', (p) => y(p.y)).attr('r', (p) => p.r || (s.dots === false ? 0 : 3.5)).attr('fill', (p) => p.fill || s.color).attr('stroke', s.color).attr('stroke-width', (p) => p.fill ? 1.5 : 0)
      .style('cursor', (p) => p.go || p.onclick ? 'pointer' : null).on('click', (ev, p) => { if (p.onclick) p.onclick(ev); else if (p.go) location.hash = p.go; }), (p) => [...(p.tip || [s.name, `${p.x}: ${o.yFmt ? o.yFmt(p.y) : f1(p.y)}`]), ...(p.onclick ? [CLICK] : [])]);
    if (o.labels && pts.length) ends.push({ y: y(pts[pts.length - 1].y), t: s.name, c: s.color, i: si });
  });
  ends.sort((a, b) => a.y - b.y); for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 13) ends[i].y = ends[i - 1].y + 13;
  ends.forEach((e) => SVG.append('text').attr('x', W - m.r + 8).attr('y', e.y + 4).style('fill', e.c).style('cursor', o.focus ? 'pointer' : null).on('click', () => o.focus && focus(e.i)).text(e.t.length > 20 ? e.t.slice(0, 19) + '…' : e.t));
  if (o.focus) box.append(h('p', { class: 'note' }, 'Click a team’s line or name to see only its journey; click again to show all.'));
  if (o.legend !== false && !o.labels && series.length > 1) box.append(legend(series.map((s) => [s.name, s.color, 'line'])));
  return box;
}
/** stacked or grouped bars. cats: x values; keys: [{key,name,color}]; data: [{x, [key]: value}] */
function barChart(data, keys, o = {}) {
  const W = o.W || 560, H = o.H || 240, m = Object.assign({ l: 40, r: 10, t: 12, b: 26 }, o.m || {});
  const { box, svg } = svgBox(W, H);
  const x = d3.scaleBand(data.map((d) => d.x), [m.l, W - m.r]).padding(0.3);
  const lo = o.diverge ? d3.max(data, (d) => d3.sum(keys.filter((k) => k.neg), (k) => d[k.key] || 0)) : 0;
  const hi = (o.grouped ? d3.max(data, (d) => d3.max(keys, (k) => d[k.key] || 0)) : d3.max(data, (d) => d3.sum(keys.filter((k) => !k.neg), (k) => d[k.key] || 0))) || 1;
  const y = d3.scaleLinear([-(lo || 0), hi], [H - m.b, m.t]).nice();
  axes(svg, x, y, W, H, m, { yAxis: o.yFmt ? d3.axisLeft(y).ticks(5).tickFormat(o.yFmt) : null });
  const gx = o.grouped ? d3.scaleBand(keys.map((k) => k.key), [0, x.bandwidth()]).padding(0.1) : null;
  data.forEach((d) => {
    let up = 0, dn = 0;
    keys.forEach((k) => { const v = d[k.key] || 0; if (!v) return;
      if (gx) { onTip(svg.append('rect').datum(d).attr('x', x(d.x) + gx(k.key)).attr('width', gx.bandwidth()).attr('y', y(v)).attr('height', y(0) - y(v)).attr('fill', k.color).attr('rx', 2), () => [d.x, `${k.name}: ${o.yFmt ? o.yFmt(v) : v}`]); return; }
      const y0 = k.neg ? -dn : up, y1 = k.neg ? -(dn += v) : (up += v);
      onTip(svg.append('rect').datum(d).attr('x', x(d.x)).attr('width', x.bandwidth()).attr('y', y(Math.max(y0, y1))).attr('height', Math.abs(y(y0) - y(y1))).attr('fill', k.color).attr('rx', 2).style('cursor', o.onClick ? 'pointer' : null).on('click', (ev) => { if (o.onClick) o.onClick(d, k, ev); }), () => [String(d.x), `${k.name}: ${o.vFmt ? o.vFmt(v) : v}`, ...(d.tip ? [d.tip] : []), ...(o.onClick ? [CLICK] : [])]); });
  });
  if (keys.length > 1) box.append(legend(keys.map((k) => [k.name, k.color])));
  return box;
}
/** dot with a range bar: rows [{label, v, lo?, hi?, color, tip}]; o.xDomain, o.ref (reference line), o.fmt */
function dotRange(rows, o = {}) {
  const W = o.W || 560, rh = 24, labW = o.labW || 170, H = rows.length * rh + 14, fmt = o.fmt || f1;
  const { box, svg } = svgBox(W, H); const x = d3.scaleLinear(o.xDomain || d3.extent(rows.flatMap((r) => [r.lo ?? r.v, r.hi ?? r.v])), [labW + 10, W - 40]);
  svg.append('g').attr('transform', `translate(0,${H - 12})`).call(d3.axisBottom(x).ticks(6)).call((g) => g.select('.domain').remove());
  if (o.ref != null) svg.append('line').attr('x1', x(o.ref)).attr('x2', x(o.ref)).attr('y1', 2).attr('y2', H - 14).attr('stroke', css('--axis')).attr('stroke-dasharray', '3 3');
  rows.forEach((r, i) => { const y = i * rh + rh / 2; const g = svg.append('g');
    g.append('text').attr('x', labW).attr('y', y + 4).attr('text-anchor', 'end').style('fill', css('--fg')).text(r.label);
    if (r.lo != null && r.hi != null) g.append('rect').attr('x', x(r.lo)).attr('y', y - 5).attr('width', Math.max(1, x(r.hi) - x(r.lo))).attr('height', 10).attr('rx', 5).attr('fill', r.color || COL()[0]).attr('fill-opacity', 0.25);
    onTip(g.append('circle').attr('cx', x(r.v)).attr('cy', y).attr('r', 5.5).attr('fill', r.color || COL()[0]).attr('stroke', css('--panel')).attr('stroke-width', 1.5), () => r.tip || [r.label, fmt(r.v)]);
    if (r.v2 != null) { onTip(g.append('circle').attr('cx', x(r.v2)).attr('cy', y).attr('r', 5.5).attr('fill', o.second || '#9aa39a').attr('stroke', css('--panel')).attr('stroke-width', 1.5), () => r.tip || [r.label, fmt(r.v2)]);
      g.append('text').attr('x', x(Math.min(r.v, r.v2)) - 9).attr('y', y + 4).attr('text-anchor', 'end').style('fill', css('--muted')).text(fmt(Math.min(r.v, r.v2)));
      g.append('text').attr('x', x(Math.max(r.v, r.v2)) + 9).attr('y', y + 4).text(fmt(Math.max(r.v, r.v2))); return; }
    g.append('text').attr('x', x(r.hi != null ? Math.max(r.hi, r.v) : r.v) + 9).attr('y', y + 4).text(fmt(r.v)); });
  return box;
}
/** horizontal bars: rows [{label, v, color, tip, go}] */
function hbars(rows, o = {}) {
  const W = o.W || 560, rh = 22, labW = o.labW || 170, H = rows.length * rh + 10, mx = d3.max(rows, (r) => Math.abs(r.v)) || 1, mn = d3.min(rows, (r) => r.v) || 0;
  const { box, svg } = svgBox(W, H);
  const x0 = o.xDomain ? o.xDomain[0] : 0, x = d3.scaleLinear(o.xDomain || [Math.min(0, mn), mx], [labW + 6, W - 40]);
  rows.forEach((r, i) => { const g = svg.append('g').attr('transform', `translate(0,${i * rh + 4})`).style('cursor', r.go || r.onclick ? 'pointer' : null).on('click', (ev) => { if (r.onclick) r.onclick(ev); else if (r.go) location.hash = r.go; });
    g.append('text').attr('x', labW).attr('y', 13).attr('text-anchor', 'end').style('fill', css('--fg')).text(r.label.length > (o.maxLab || 28) ? r.label.slice(0, (o.maxLab || 28) - 1) + '…' : r.label);
    onTip(g.append('rect').attr('x', Math.min(x(x0), x(r.v))).attr('y', 3).attr('width', Math.max(2, Math.abs(x(r.v) - x(x0)))).attr('height', 13).attr('rx', 3).attr('fill', r.color || COL()[0]), () => [...(r.tip || [r.label, String(r.v)]), ...(r.onclick ? [CLICK] : [])]);
    g.append('text').attr('x', r.v >= 0 ? x(r.v) + 4 : x(x0) + 4).attr('y', 13).attr('text-anchor', 'start').text(o.fmt ? o.fmt(r.v) : r.v); });
  return box;
}
/** donut: items [{label, v, color?, tip?, onclick?}] with a clickable legend; small slices fold into "Other" */
function hbarsStack(rows, o = {}) {
  const W = o.W || 1000, labW = o.labW || 300, rh = 26, H = rows.length * rh + 6;
  const { box, svg } = svgBox(W, H); const x = d3.scaleLinear([0, 1], [labW, W - 10]);
  rows.forEach((r, i) => { const y = i * rh + 3; let acc = 0;
    svg.append('text').attr('x', labW - 8).attr('y', y + rh / 2 + 2).attr('text-anchor', 'end').style('fill', css('--fg')).style('font-size', '12px').text(r.label);
    r.parts.forEach((p) => { if (!p.v) return; const x0 = x(acc), x1 = x(acc + p.v); acc += p.v;
      const rect = svg.append('rect').attr('x', x0).attr('y', y).attr('width', Math.max(0, x1 - x0 - 1)).attr('height', rh - 6).attr('fill', p.color).style('cursor', p.onclick ? 'pointer' : null).on('click', (ev) => p.onclick && p.onclick(ev));
      if (x1 - x0 > 30) svg.append('text').attr('x', (x0 + x1) / 2).attr('y', y + rh / 2 + 1).attr('text-anchor', 'middle').style('font-size', '10.5px').style('fill', '#fff').style('pointer-events', 'none').text(p.label != null ? p.label : d3.format('.0%')(p.v));
      onTip(rect, () => [...(p.tip || [r.label, `${p.lab ?? ''}${p.n != null ? ': ' + p.n : ''} (${d3.format('.0%')(p.v)})`]), ...(p.onclick ? [CLICK] : [])]); }); });
  return box;
}
function donut(items, o = {}) {
  const C = COL(), max = o.max || 8, W = o.W || 520, R = o.R || 92, H = Math.max(2 * R + 20, 0);
  let L = items.slice().sort((a, b) => b.v - a.v);
  if (L.length > max) { const rest = L.slice(max - 1); L = L.slice(0, max - 1).concat([{ label: `Other (${rest.length})`, v: d3.sum(rest, (d) => d.v), color: css('--axis'), tip: ['Other', rest.map((d) => d.label + ' ' + d.v).join(', ')], onclick: o.otherClick ? (ev) => o.otherClick(ev, rest) : null }]); }
  L.forEach((d, i) => { d.color = d.color || C[i % 8]; });
  const tot = d3.sum(L, (d) => d.v) || 1, rowH = 20, legH = L.length * rowH;
  const { box, svg } = svgBox(W, Math.max(H, legH + 10));
  const g = svg.append('g').attr('transform', `translate(${R + 10},${Math.max(H, legH + 10) / 2})`);
  const arcs = d3.pie().sort(null).value((d) => d.v)(L), arc = d3.arc().innerRadius(R * 0.58).outerRadius(R).padAngle(0.012).cornerRadius(2);
  arcs.forEach((a) => { const d = a.data; const el = g.append('path').attr('d', arc(a)).attr('fill', d.color).style('cursor', d.onclick ? 'pointer' : null).on('click', (ev) => d.onclick && d.onclick(ev));
    onTip(el, () => [...(d.tip || [d.label]), `${d.v} · ${Math.round(100 * d.v / tot)}%`, ...(d.onclick ? [CLICK] : [])]); });
  g.append('text').attr('text-anchor', 'middle').attr('y', 6).style('font-size', '20px').style('font-weight', 600).style('fill', css('--fg')).text(o.centre ?? tot);
  if (o.centreLab) g.append('text').attr('text-anchor', 'middle').attr('y', 24).style('fill', css('--muted')).text(o.centreLab);
  const lx = 2 * R + 34, ly = Math.max(H, legH + 10) / 2 - legH / 2;
  L.forEach((d, i) => { const r = svg.append('g').attr('transform', `translate(${lx},${ly + i * rowH})`).style('cursor', d.onclick ? 'pointer' : null).on('click', (ev) => d.onclick && d.onclick(ev));
    r.append('rect').attr('width', 12).attr('height', 12).attr('y', 2).attr('rx', 3).attr('fill', d.color);
    r.append('text').attr('x', 18).attr('y', 12).style('fill', css('--fg')).text(`${d.label.length > 30 ? d.label.slice(0, 29) + '…' : d.label}  ${d.v} (${Math.round(100 * d.v / tot)}%)`); });
  return box;
}
/** heat grid: rows [{label}], cols [labels], cell(r, c) -> {v, share, tip, onclick} */
function heatGrid(rows, cols, cell, o = {}) {
  const labW = o.labW || 70, cw = o.cw || 92, rh = 26, W = labW + cols.length * cw + 4, H = 24 + rows.length * rh, base = o.color || COL()[0];
  const { box, svg } = svgBox(W, H);
  cols.forEach((c, j) => svg.append('text').attr('x', labW + j * cw + cw / 2).attr('y', 14).attr('text-anchor', 'middle').style('fill', css('--muted')).text(c));
  rows.forEach((r, i) => { const y = 22 + i * rh;
    svg.append('text').attr('x', labW - 8).attr('y', y + 16).attr('text-anchor', 'end').style('fill', css('--fg')).text(r.label);
    cols.forEach((c, j) => { const d = cell(r, c) || {}; const g = svg.append('g').style('cursor', d.onclick && d.v ? 'pointer' : null).on('click', (ev) => d.onclick && d.v && d.onclick(ev));
      const rect = g.append('rect').attr('x', labW + j * cw + 2).attr('y', y).attr('width', cw - 4).attr('height', rh - 4).attr('rx', 4).attr('fill', d.v ? `color-mix(in srgb, ${base} ${Math.round(15 + 85 * Math.min(1, d.share || 0))}%, transparent)` : css('--grid'));
      if (d.v) g.append('text').attr('x', labW + j * cw + cw / 2).attr('y', y + 15).attr('text-anchor', 'middle').style('fill', (d.share || 0) > 0.5 ? '#fff' : css('--fg')).style('pointer-events', 'none').text(o.fmt ? o.fmt(d) : d.v);
      onTip(rect, () => [...(d.tip || [r.label + ' · ' + c, String(d.v || 0)]), ...(d.onclick && d.v ? [CLICK] : [])]); }); });
  return box;
}
/** two-column flow: links [{a, b, v, tip?, onclick?}] from left nodes to right nodes; colour by left node */
function flow2(links, o = {}) {
  const C = COL(), W = o.W || 1000, gap = 8, labW = o.labW || 170, nw = 12;
  const L = [...new Set(links.map((l) => l.a))], Rn = [...new Set(links.map((l) => l.b))];
  const sumBy = (k, n) => d3.sum(links.filter((l) => l[k] === n), (l) => l.v);
  const order = (ns, k) => ns.sort((x, y) => (o.order ? o.order.indexOf(x) - o.order.indexOf(y) : 0) || sumBy(k, y) - sumBy(k, x));
  order(L, 'a'); order(Rn, 'b');
  const tot = d3.sum(links, (l) => l.v) || 1, H0 = o.H || Math.max(220, 26 * Math.max(L.length, Rn.length)), k = (H0 - gap * (Math.max(L.length, Rn.length) - 1)) / tot;
  const col = o.color || ((n) => C[L.indexOf(n) % 8]);
  const pos = (ns, key) => { let y = 4; return Object.fromEntries(ns.map((n) => { const h = sumBy(key, n) * k, r = [n, { y, h, oy: y }]; y += h + gap; return r; })); };
  const PL = pos(L, 'a'), PR = pos(Rn, 'b'), H = Math.max(...Object.values(PL).map((p) => p.y + p.h), ...Object.values(PR).map((p) => p.y + p.h)) + 6;
  const x0 = labW + nw, x1 = W - labW - nw;
  const { box, svg } = svgBox(W, H);
  links.slice().sort((p, q) => L.indexOf(p.a) - L.indexOf(q.a) || Rn.indexOf(p.b) - Rn.indexOf(q.b)).forEach((l) => {
    const t = l.v * k, ya = PL[l.a].oy + t / 2, yb = PR[l.b].oy + t / 2; PL[l.a].oy += t; PR[l.b].oy += t;
    const pth = svg.append('path').attr('d', d3.linkHorizontal()({ source: [x0, ya], target: [x1, yb] })).attr('fill', 'none').attr('stroke', col(l.a)).attr('stroke-width', Math.max(1.5, t)).attr('stroke-opacity', 0.45).style('cursor', l.onclick ? 'pointer' : null).on('click', (ev) => l.onclick && l.onclick(ev));
    onTip(pth, () => [...(l.tip || [`${l.a} → ${l.b}`]), `${l.v} player${l.v === 1 ? '' : 's'}`, ...(l.onclick ? [CLICK] : [])]); });
  const node = (P, x, anchor, tx, key) => Object.entries(P).forEach(([n, p]) => { svg.append('rect').attr('x', x).attr('y', p.y).attr('width', nw).attr('height', Math.max(2, p.h)).attr('rx', 2).attr('fill', key === 'a' ? col(n) : css('--axis'));
    svg.append('text').attr('x', tx).attr('y', p.y + p.h / 2 + 4).attr('text-anchor', anchor).style('fill', css('--fg')).text(`${n.length > 24 ? n.slice(0, 23) + '…' : n} (${sumBy(key, n)})`); });
  node(PL, labW, 'end', labW - 6, 'a'); node(PR, x1, 'start', x1 + nw + 6, 'b');
  return box;
}
/** medal grid: rows [{label, go, cells:{year:{place, tip, n}}}], years */
function medalGrid(rows, years, o = {}) {
  const labW = o.labW || 190, W = Math.max(o.W || 760, labW + years.length * 34), cw = (W - labW - (o.sumW || 0)) / Math.max(1, years.length), rh = 26, H = 20 + rh * rows.length;
  const { box, svg } = svgBox(W, H);
  years.forEach((y, j) => svg.append('text').attr('x', labW + j * cw + cw / 2).attr('y', 12).attr('text-anchor', 'middle').text(years.length > 12 ? "'" + String(y).slice(2) : y));
  rows.forEach((r, i) => { const g = svg.append('g').attr('transform', `translate(0,${18 + i * rh})`);
    if (i % 2 === 0) g.append('rect').attr('width', W).attr('height', rh).attr('fill', css('--bg')).attr('opacity', 0.7);
    const t = g.append('text').attr('x', labW - 8).attr('y', rh / 2 + 4).attr('text-anchor', 'end').style('fill', r.go ? css('--c0') : css('--fg')).text(r.label);
    if (r.go) t.style('cursor', 'pointer').on('click', () => { location.hash = r.go; });
    years.forEach((y, j) => { const c = r.cells[y]; if (!c) return; const col = MEDAL(c.place);
      const cg = g.append('g').attr('transform', `translate(${labW + j * cw + cw / 2},${rh / 2})`).style('cursor', c.go || c.onclick ? 'pointer' : 'default').on('click', (ev) => { if (c.onclick) c.onclick(ev); else if (c.go) location.hash = c.go; });
      onTip(cg, () => [...(c.tip || [r.label + ' ' + y, c.place ? ord(c.place) : 'no placing']), ...(c.onclick ? [CLICK] : [])]);
      cg.append('circle').attr('r', 10).attr('fill', col || css('--panel')).attr('stroke', c.sel ? css('--fg') : col ? 'none' : css('--axis')).attr('stroke-width', c.sel ? 2.5 : 1);
      cg.append('text').attr('y', 4).attr('text-anchor', 'middle').style('fill', col ? '#1b1b1b' : css('--muted')).style('font-weight', col ? 700 : 400).style('font-size', '10px').text(c.place || '•');
      if (c.n > 1) cg.append('text').attr('x', 13).attr('y', -4).style('font-size', '9px').text('×' + c.n); });
    if (r.sum) r.sum.forEach((v, k) => g.append('text').attr('x', W - (o.sumW || 0) + 10 + k * ((o.sumW - 10) / r.sum.length) + 14).attr('y', rh / 2 + 4).attr('text-anchor', 'middle').style('fill', css('--fg')).text(v || '–'));
  });
  if (o.sumHead) o.sumHead.forEach((t, k) => svg.append('text').attr('x', W - o.sumW + 10 + k * ((o.sumW - 10) / o.sumHead.length) + 14).attr('y', 12).attr('text-anchor', 'middle').text(t));
  box.append(legend([['Gold', MEDAL(1), 'dot'], ['Silver', MEDAL(2), 'dot'], ['Bronze', MEDAL(3), 'dot'], ['Other finish (number)', css('--axis'), 'dot']]));
  return box;
}
/** rows × columns presence grid (who played when) */
function presenceGrid(rows, cols, o = {}) {
  const nameW = 190, W = Math.max(o.W || 1000, nameW + cols.length * 40), cw = (W - nameW - 8) / cols.length, rh = 18, H = 22 + rh * rows.length;
  const { box, svg } = svgBox(W, H);
  cols.forEach((c, j) => svg.append('text').attr('x', nameW + 8 + j * cw + cw / 2).attr('y', 13).attr('text-anchor', 'middle').text(c));
  rows.forEach((r, i) => { const gy = 20 + i * rh;
    const t = svg.append('text').attr('x', nameW).attr('y', gy + 12).attr('text-anchor', 'end').style('fill', r.go ? css('--c0') : css('--fg')).text(r.label.length > 26 ? r.label.slice(0, 25) + '…' : r.label);
    if (r.go) t.style('cursor', 'pointer').on('click', () => { location.hash = r.go; });
    cols.forEach((c, j) => { const v = r.cells[c]; if (!v) return;
      onTip(svg.append('rect').attr('x', nameW + 8 + j * cw + 2).attr('y', gy + 2).attr('width', cw - 4).attr('height', rh - 4).attr('rx', 3).attr('fill', v.color).attr('opacity', v.op ?? 1), () => v.tip || [r.label, String(c)]); }); });
  return box;
}

// ---------- search ----------
const Q = $('#q'), QR = $('#qres');
let qSel = -1;
Q.addEventListener('input', async () => {
  const s = Q.value.trim().toLowerCase(); if (s.length < 2) { QR.hidden = true; return; }
  const I = await index();
  const ps = I.players.filter((p) => p.n.toLowerCase().includes(s)).slice(0, 12).map((p) => ['#/p/' + enc(p.k), p.n, (p.t || '') + (p.h ? ' · before 2022' : '')]);
  const ts = I.teams.filter((t) => t.n.toLowerCase().includes(s)).sort((a, b) => (!!a.h - !!b.h) || (b.nr || 0) - (a.nr || 0)).slice(0, 6).map((t) => ['#/t/' + enc(t.id), t.n, t.d + ' team', t]);
  const gs = I.gb.filter((g) => g.n.toLowerCase().includes(s)).slice(0, 4).map((g) => ['#/g/' + enc(g.id), g.n, 'GB squad']);
  const cs = (I.clubs || []).filter((c) => c.s > 1 && c.n.toLowerCase().includes(s)).slice(0, 3).map((c) => ['#/c/' + enc(c.id), c.n, `${c.ind ? 'team' : 'club'} · ${c.s} side${c.s === 1 ? '' : 's'}`, { n: c.n }]);
  const all = [...cs, ...ts, ...gs, ...ps]; qSel = -1;
  QR.replaceChildren(...(all.length ? all.map(([href, n, sub, t]) => h('a', { href, class: t ? 'withbadge' : null, onclick: () => { QR.hidden = true; Q.value = ''; } }, t ? badge(t, 22) : null, h('span', null, n, h('small', null, sub)))) : [h('div', { class: 'note', style: 'padding:8px' }, 'No match')]));
  QR.hidden = false;
});
Q.addEventListener('keydown', (e) => { const a = [...QR.querySelectorAll('a')]; if (!a.length) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); qSel = (qSel + (e.key === 'ArrowDown' ? 1 : -1) + a.length) % a.length; a.forEach((x, i) => x.classList.toggle('sel', i === qSel)); }
  if (e.key === 'Enter') { (a[qSel] || a[0]).click(); location.hash = (a[qSel] || a[0]).getAttribute('href'); }
  if (e.key === 'Escape') QR.hidden = true; });
document.addEventListener('click', (e) => { if (!e.target.closest('.search')) QR.hidden = true; });

// ---------- router ----------
const ROUTES = {};
async function route() {
  untip();
  if (!WN_LATEST) { const w = await whatsNew(); WN_LATEST = (w.updates || [])[0] || { items: [], date: '' }; }
  const [_, view = '', ...rest] = location.hash.replace(/^#/, '').split('/');
  const arg = rest.length ? decodeURIComponent(rest.join('/')) : null;
  document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('on', a.getAttribute('href').split('/')[1] === ({ p: 'players', tree: 'players', t: 'teams', c: 'teams', u: 'uni', g: 'gb', gc: 'gb', pathway: 'gb', programme: 'gb', e: 'events' }[view] || view)));
  const fn = ROUTES[view] || ROUTES[''];
  VIEW.replaceChildren(h('p', { class: 'loading' }, 'Loading…'));
  try { const out = await fn(arg); VIEW.replaceChildren(...[out].flat().filter(Boolean)); } catch (e) { console.error(e); VIEW.replaceChildren(card('Something went wrong', String(e.message || e))); }
  if (!arg || view !== (route.last || [])[0]) window.scrollTo(0, 0);
  route.last = [view, arg];
}
// back button: keeps its own trail of pages visited in this tab, so it only shows when there is somewhere to go back to
const TRAIL = [location.hash || '#/'];
const BACK = h('button', { class: 'back', hidden: true, 'aria-label': 'Back to the previous page', onclick: () => history.back() }, '← Back');
document.body.append(BACK);
whatsNew().then((w) => { const u = (w.updates || [])[0]; if (!u) return; const pages = new Set(u.items.map((it) => ({ u: 'uni', c: 'teams', p: 'players', t: 'teams', g: 'gb' })[it.page] || it.page));
  document.querySelectorAll('#nav a').forEach((a) => { const v = a.getAttribute('href').split('/')[1]; if (pages.has(v)) a.append(h('span', { class: 'navnew', title: 'New in the latest update' })); }); });
window.addEventListener('hashchange', () => {
  const now = location.hash || '#/';
  if (TRAIL.length > 1 && TRAIL[TRAIL.length - 2] === now) TRAIL.pop(); else if (TRAIL[TRAIL.length - 1] !== now) TRAIL.push(now);
  BACK.hidden = TRAIL.length < 2; route();
});
// ---------- password screen ----------
// gate.json (written only on the public GitHub Pages copy) holds a salted SHA-256 of the site password.
// No gate.json (local copies, the Claude preview) means no password screen. It keeps casual visitors out; it is not encryption.
async function gate() {
  let g = null;
  try { const r = await fetch('gate.json' + (VER ? '?v=' + VER : ''), { cache: 'no-store' }); if (r.ok) g = await r.json(); } catch (e) {}
  if (!g || !g.hash) return;
  const KEY = 'ukut-gate';
  try { if (localStorage.getItem(KEY) === g.hash) return; } catch (e) {}
  const digest = async (pw) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(g.salt + pw)))].map((b) => b.toString(16).padStart(2, '0')).join('');
  document.body.classList.add('gated');
  await new Promise((done) => {
    const inp = h('input', { type: 'password', autocomplete: 'current-password', 'aria-label': 'Password', placeholder: 'Password', required: true });
    const msg = h('p', { class: 'gate-msg', 'aria-live': 'polite' });
    const keep = h('input', { type: 'checkbox', checked: true });
    const form = h('form', { class: 'gate-box', onsubmit: async (e) => { e.preventDefault();
      if (await digest(inp.value) === g.hash) { try { if (keep.checked) localStorage.setItem(KEY, g.hash); } catch (er) {} wrap.remove(); document.body.classList.remove('gated'); done(); }
      else { msg.textContent = 'That password isn’t right.'; inp.select(); } } },
      h('div', { class: 'gate-flag', 'aria-hidden': 'true' }), h('h1', null, 'UK Ultimate Tracker'), h('p', { class: 'note' }, g.note || 'Players, teams, GB squads and results from UK club ultimate. Enter the password to continue.'),
      inp, h('label', { class: 'note gate-keep' }, keep, ' Remember me on this device'), h('button', { class: 'btn primary', type: 'submit' }, 'Enter'), msg);
    const wrap = h('div', { class: 'gate' }, form); document.body.append(wrap); inp.focus();
  });
}
document.addEventListener('DOMContentLoaded', () => gate().then(route));
index().then((I) => { $('#built').textContent = 'Data built ' + I.built + ' · ' + I.players.length.toLocaleString() + ' players'; });

// ---------- shared: player profiles ----------
async function profile(k) { const I = await index(); const e = I.players.find((p) => p.k === k); if (!e) return null; const b = await getJSON('p/' + String(e.b).padStart(2, '0') + '.json'); return b[k] || null; }
// ---------- FMP / MMP (matching) filter ----------
// m codes from the build: F = women's division seen (hard rule), M = open + mixed seen, Mo = open only, f/m = first-name guess, '' = unknown
const MPL = { F: 'FMP', f: 'FMP (name guess)', M: 'MMP', Mo: 'MMP (open only)', m: 'MMP (name guess)', '': 'unknown' };
const mpSide = (m) => m === 'F' || m === 'f' ? 'F' : m === 'M' || m === 'Mo' || m === 'm' ? 'M' : '';
let MP = ''; try { MP = localStorage.getItem('mp') || ''; } catch (e) {}
let MPMAP = null;
const mpMap = async () => MPMAP || (MPMAP = new Map((await index()).players.map((p) => [p.k, p.m || ''])));
const mpPass = (k) => !MP || mpSide(MPMAP ? MPMAP.get(k) || '' : '') === MP;
const MPCTL = h('div', { class: 'mpctl', title: 'Show only female-matching or male-matching players across the site' }, [['', 'All'], ['F', 'FMP'], ['M', 'MMP']].map(([v, l]) => h('button', { class: 'chip' + (MP === v ? ' on' : ''), onclick: () => { MP = v; try { localStorage.setItem('mp', v); } catch (e) {} MPCTL.querySelectorAll('.chip').forEach((c, j) => c.classList.toggle('on', ['', 'F', 'M'][j] === v)); route(); } }, l)));
document.querySelector('header.top').insertBefore(MPCTL, document.querySelector('header.top .search'));
const mpNote = () => MP ? h('p', { class: 'note mpnote' }, `Showing ${MP === 'F' ? 'FMP' : 'MMP'} players only. `, h('a', { href: '#', onclick: (e) => { e.preventDefault(); MPCTL.querySelectorAll('.chip')[0].click(); } }, 'Show everyone')) : null;
const CMP = (() => { let s = []; try { s = JSON.parse(localStorage.getItem('cmp') || '[]'); } catch (e) {} return { list: () => s, has: (k) => s.includes(k), toggle(k) { s = s.includes(k) ? s.filter((x) => x !== k) : [...s, k].slice(-5); try { localStorage.setItem('cmp', JSON.stringify(s)); } catch (e) {} }, clear() { s = []; try { localStorage.setItem('cmp', '[]'); } catch (e) {} } }; })();
const CTX_COL = (tt) => tt === 'University' ? '#8e5bb5' : tt === 'Recreational' ? '#9aa39a' : /Overseas|Other national/i.test(tt) ? COL()[3] : /GB|national/i.test(tt) ? COL()[1] : /Training/i.test(tt) ? COL()[2] : /Pickup for a masters/i.test(tt) ? COL()[5] : /Masters/i.test(tt) ? COL()[6] : /Secondary|second/i.test(tt) ? COL()[5] : COL()[0];

// ---------- home ----------
ROUTES[''] = async () => {
  const I = await index();
  const cur = I.players.filter((p) => !p.h);
  return [h('h1', null, 'UK club ultimate, 2010–2026'),
    h('p', { class: 'sub' }, `${cur.length.toLocaleString()} players with rosters from 2022 onwards, ${(I.players.length - cur.length).toLocaleString()} more from earlier history, ${I.teams.length} teams, ${I.gb.length} GB squad lines and ${I.comps.length} competitions.`),
    await (async () => { const w = await whatsNew(); const u = (w.updates || [])[0]; if (!u) return null;
      const dt = new Date(u.date + 'T12:00:00'); const dl = isNaN(dt) ? u.date : dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
      return card(`What’s new · ${dl}`, u.title, h('ul', { class: 'wnlist' }, ...u.items.map((it) => h('li', null, h('a', { href: it.href }, it.card || it.page), ' — ', it.text))),
        (w.updates || []).length > 1 ? h('details', { class: 'fmeta' }, h('summary', null, 'Earlier updates'), ...(w.updates || []).slice(1).map((v) => h('div', null, h('b', null, `${v.date} · ${v.title}`), h('ul', { class: 'wnlist' }, ...v.items.map((it) => h('li', null, h('a', { href: it.href }, it.card || it.page), ' — ', it.text)))))) : null); })(),
    h('div', { class: 'home-links' },
      [['#/players', 'Players', 'Search, open a player’s career, compare players'], ['#/teams', 'Teams', 'One club at a time: honours, results, roster changes, who played when'], ['#/gb', 'GB squads', 'Every GB squad since 2010 and how players came through'], ['#/rec', 'Recreational', 'Sessions, leagues, hats, beginners and local events: what’s on, where, and who keeps coming'],
       ['#/events', 'Events', 'Who finished where at each competition, every year'], ['#/trends', 'Trends', 'What’s changing across UK club ultimate'], ['#/moves', 'Moves', 'Where players move, when, and what comes before a move'], ['#/connections', 'Connections', 'Which teams share players, across divisions and seasons']]
        .map(([href, b, s]) => h('a', { href }, h('b', null, b), h('span', null, s)))),
    (() => { const st = { n: 15, s: 'q' }; const tb = h('div'), C = COL();
      const yoy = (p) => (p.qs || []).slice(1).map((x, i) => [x[0], x[1] - p.qs[i][1]]);
      const jump = (p) => d3.max(yoy(p), (d) => d[1]) ?? -999;
      const spark = (p) => { const q = p.qs || []; if (q.length < 2) return h('span', { class: 'muted' }, q.length ? 'one season' : '—');
        const W = 110, H = 26, x = d3.scaleLinear([2022, 2026], [4, W - 4]), y = d3.scaleLinear([0, 100], [H - 3, 3]);
        const { box, svg } = svgBox(W, H); box.classList.add('spark');
        svg.append('path').attr('d', d3.line().x((d) => x(d[0])).y((d) => y(d[1]))(q)).attr('fill', 'none').attr('stroke', C[0]).attr('stroke-width', 1.8);
        q.forEach((d, i) => svg.append('circle').attr('cx', x(d[0])).attr('cy', y(d[1])).attr('r', i === q.length - 1 ? 2.8 : 1.8).attr('fill', C[0]));
        box.setAttribute('data-tip', JSON.stringify([p.n + ': Quality by season', ...q.map((d, i) => `${d[0]}: ${d[1]}` + (i ? `  (${d[1] - q[i - 1][1] >= 0 ? '+' : ''}${d[1] - q[i - 1][1]} on ${q[i - 1][0]})` : '')), p.tr != null ? `Trajectory ${p.tr > 0 ? '+' : ''}${d3.format('.1f')(p.tr)}/season (team ${p.trt > 0 ? '+' : ''}${p.trt}, individual ${p.tri > 0 ? '+' : ''}${p.tri})` : 'Trajectory needs 3+ seasons']));
        box.classList.add('hasinfo'); return box; };
      const SORTS = { q: ['Quality (this season)', (a, b) => (b.q ?? -1) - (a.q ?? -1)], st: ['Standing (career)', (a, b) => (b.st ?? -1) - (a.st ?? -1)], tr: ['Trajectory (rising fastest)', (a, b) => (b.tr ?? -999) - (a.tr ?? -999)], j: ['Biggest one-year jump', (a, b) => jump(b) - jump(a)] };
      const draw = () => { const L = cur.slice().sort(SORTS[st.s][1]).slice(0, st.n);
        tb.replaceChildren(h('div', { class: 'tscroll' }, table(['#', 'Player', 'Team', 'Division', 'Quality', 'Standing', 'Trajectory', 'Quality over time', 'Biggest jump'], L.map((p, i) => { const j = jump(p), jy = (yoy(p).find((d) => d[1] === j) || [])[0];
          return { go: '#/p/' + enc(p.k), cells: [i + 1, star(p.k, p.n), p.t, p.d, f0(p.q), f0(p.st), trj(p.tr, p.trt, p.tri), spark(p), j > -999 ? `${j >= 0 ? '+' : ''}${j} (${jy})` : '—'] }; }), { num: [0, 4, 5, 6, 8] }))); };
      const ctl = h('div', { class: 'controls' },
        h('select', { onchange: (e) => { st.s = e.target.value; draw(); } }, Object.entries(SORTS).map(([k, [l]]) => h('option', { value: k }, 'Rank by: ' + l))),
        h('select', { onchange: (e) => { st.n = +e.target.value; draw(); } }, [15, 25, 50, 100, 250, 100000].map((n) => h('option', { value: n }, n === 100000 ? 'All players' : 'Top ' + n))));
      draw();
      return card('Top players right now', 'Quality = how good this season; Standing = how proven over every season we have; Trajectory = points gained or lost per season (3+ seasons). Hover the little line for each year’s score and the change from the year before. Click a name for the full profile.', ctl, tb); })()];
};


// 2027 outlook (provisional): quality with selection read as of 2027, other parts carried from 2026
async function outlookCard() {
  const D = await getJSON('outlook2027.json').catch(() => null); if (!D) return null;
  const st = { m: 'All', n: 25, only: false }, tb = h('div');
  const draw = () => { let L = D.players.filter((p) => (st.m === 'All' || p.match === st.m) && (!st.only || !p.status.startsWith('Maintained')));
    L = L.slice().sort((a, b) => b.q27 - a.q27).slice(0, st.n);
    tb.replaceChildren(h('div', { class: 'tscroll' }, table(['#', 'Player', 'Team (2026)', '2026', '2027 outlook', 'Change', 'Status'], L.map((p, i) => ({ go: '#/p/' + enc(p.k), cells: [i + 1, star(p.k, p.n), p.team, f0(p.q26), f0(p.q27), (p.delta > 0 ? '+' : '') + p.delta.toFixed(1), p.status.startsWith('Maintained') ? (p.sel26 !== p.sel27 ? 'GB status fading' : 'Maintained') : p.status.replace(/the 2027 GB (\w+) Senior /, 'GB $1 ').replace('On GB', 'GB')] })), { num: [0, 3, 4, 5] }))); };
  const sel = (opts, f) => h('select', { onchange: (e) => { f(e.target.value); draw(); } }, opts.map(([v, l]) => h('option', { value: v }, l)));
  draw();
  return card('2027 outlook (provisional)', 'Same Quality recipe, but GB selection is read as of 2027: the 2027 GB Mixed, Women and Open Senior squads (EUC 2027) count in full, their training squads count 25% of that, and older GB status fades by a year. Team level, production and role are carried from 2026 because 2027 rosters and results do not exist yet, so for most players this is a holding position, not a forecast. Further years in a selected senior GB squad add 3% each (max 10%) to the selection part. 2028 is not included.',
    h('div', { class: 'controls' }, sel([['All', 'All players'], ['MMP', 'MMPs'], ['FMP', 'FMPs']], (v) => { st.m = v; }), sel([['25', 'Top 25'], ['50', 'Top 50'], ['100', 'Top 100'], ['100000', 'Everyone']], (v) => { st.n = +v; }), sel([['all', 'Everyone'], ['gb', 'Only players with a 2027 GB squad place']], (v) => { st.only = v === 'gb'; })), tb);
}

// ---------- players list + compare ----------
ROUTES.players = async () => {
  const I = await index(); await mpMap();
  const wrap = h('div');
  const st = { q: '', d: '', t: '', s: 'q', hist: false };
  const teamsAll = [...new Set(I.players.filter((p) => !p.h).flatMap((p) => (p.t || '').split(' + ')))].filter(Boolean).sort();
  const list = h('div'), cmpBox = h('div');
  const draw = () => {
    let L = I.players.filter((p) => mpPass(p.k) && (st.hist || !p.h) && (!st.q || p.n.toLowerCase().includes(st.q)) && (!st.d || p.d === st.d) && (!st.t || (p.t || '').split(' + ').includes(st.t)));
    L = L.slice().sort(st.s === 'q' ? (a, b) => (b.q ?? -1) - (a.q ?? -1) : ['cp', 'ca', 'pw'].includes(st.s) ? (a, b) => (b[st.s] ?? -1) - (a[st.s] ?? -1) : st.s === 'st' ? (a, b) => (b.st ?? -1) - (a.st ?? -1) : st.s === 'tr' ? (a, b) => (b.tr ?? -999) - (a.tr ?? -999) : st.s === 'g' ? (a, b) => (b.g ?? -999) - (a.g ?? -999) : st.s === 'gb' ? (a, b) => b.gb - a.gb : (a, b) => a.n.localeCompare(b.n));
    list.replaceChildren(h('p', { class: 'note' }, `${L.length.toLocaleString()} players` + (L.length > 300 ? ' (first 300 shown)' : '')),
      table(['', 'Player', 'Team (latest)', 'Division', 'Matching', 'Season rating', 'Career peak', 'Career average', 'Plays with', 'Trajectory', 'GB squads', 'Latest season'], L.slice(0, 300).map((p) => ({ go: '#/p/' + enc(p.k), cells: [
        h('input', { type: 'checkbox', title: 'Compare', checked: CMP.has(p.k) || null, onclick: (e) => { e.stopPropagation(); CMP.toggle(p.k); drawCmp(); } }), star(p.k, p.n) + (p.h ? ' ·' : ''), p.t, p.d, MPL[p.m || ''], f0(p.q), prov(p.cp, p.cn), prov(p.ca, p.cn), prov(p.pw, p.pwn), trj(p.tr, p.trt, p.tri), p.gb || '—', p.y] })), { num: [5, 6, 7, 8, 9, 10, 11], max: '42rem' }),
      h('p', { class: 'note' }, CAREER_NOTE));
  };
  const drawCmp = async () => {
    const ks = CMP.list();
    if (!ks.length) { cmpBox.replaceChildren(); return; }
    const ps = (await Promise.all(ks.map(profile))).filter(Boolean);
    const C = COL();
    const series = ps.map((p, i) => ({ name: p.n, color: C[i % 8], pts: p.seasons.map((s) => ({ x: s.year, y: s.quality, tip: [p.n + ' ' + s.year, (s.teams || '') + ' · quality ' + f0(s.quality)] })) }));
    const rows = [['Latest team', (p) => p.info?.latest_teams], ['Division', (p) => p.info?.division], ['Season rating', (p) => f0(p.info?.quality)], ['Career peak', (p) => prov(p.career?.cp, p.career?.cn)], ['Career average', (p) => prov(p.career?.ca, p.career?.cn)], ['Plays with', (p) => prov(p.career?.pw, p.career?.pwn)], ['Level (team side)', (p) => f0(p.info?.level)], ['Impact (individual)', (p) => f0(p.info?.impact)],
      ['Standing', (p) => f0(p.info?.standing)], ['Trajectory (team / individual)', (p) => p.info?.traj == null ? '—' : `${sgn1(p.info.traj)}/season (${sgn1(p.info.traj_team)} / ${sgn1(p.info.traj_ind)})`], ['Change 25→26', (p) => p.info?.growth == null ? '—' : sgn(p.info.growth)], ['GB squads', (p) => p.gb.length], ['Seasons in data', (p) => p.seasons.length], ['Club games / goals / assists', (p) => { const c = p.stats.find((s) => s.scope === 'Club'); return c ? `${c.games_incl_estimate ?? c.games} / ${c.goals ?? '—'} / ${c.assists ?? '—'}` : '—'; }],
      ['Clubs', (p) => [...new Set(p.apps.filter((a) => /Club/.test(a.team_type)).map((a) => a.team))].join(', ')]];
    cmpBox.replaceChildren(card('Comparing ' + ps.length + ' players', 'Tick players in the list to add them (up to 5).',
      h('div', { class: 'controls' }, ps.map((p, i) => h('span', { class: 'pill x', style: `border-color:${C[i % 8]}`, onclick: () => { CMP.toggle(p.k); drawCmp(); draw(); } }, p.n + ' ✕')), h('button', { onclick: () => { CMP.clear(); drawCmp(); draw(); } }, 'Clear')),
      h('div', { class: 'grid2' }, lineChart(series, { yDomain: [0, 100], H: 240, xs: [2022, 2023, 2024, 2025, 2026] }),
        table(['', ...ps.map((p) => playerLink(p.k, p.n))], rows.map(([l, f]) => ({ cells: [l, ...ps.map(f)] }))))));
  };
  const ctl = h('div', { class: 'controls' },
    h('input', { type: 'search', placeholder: 'Filter by name', oninput: (e) => { st.q = e.target.value.trim().toLowerCase(); draw(); } }),
    h('select', { onchange: (e) => { st.d = e.target.value; draw(); } }, ['', 'Open', 'Women', 'Mixed'].map((d) => h('option', { value: d }, d || 'All divisions'))),
    h('select', { onchange: (e) => { st.t = e.target.value; draw(); } }, h('option', { value: '' }, 'All teams'), teamsAll.map((t) => h('option', { value: t }, t))),
    h('select', { onchange: (e) => { st.s = e.target.value; draw(); } }, [['q', 'Sort: season rating'], ['cp', 'Sort: career peak'], ['ca', 'Sort: career average'], ['pw', 'Sort: plays with'], ['tr', 'Sort: trajectory'], ['g', 'Sort: change 25→26'], ['gb', 'Sort: most GB squads'], ['n', 'Sort: name']].map(([v, l]) => h('option', { value: v }, l))),
    h('label', { class: 'note' }, h('input', { type: 'checkbox', onchange: (e) => { st.hist = e.target.checked; draw(); } }), ' include players only seen before 2022 (·)'));
  draw(); drawCmp();
  const mpCard = (() => { const cur = I.players.filter((p) => !p.h && p.q != null), C = COL();
    const side = (p) => mpSide(p.m || ''), G = [['F', 'FMP', C[1]], ['M', 'MMP', C[0]]];
    const row = (lab, f) => ({ cells: [lab, ...G.map(([v]) => f(cur.filter((p) => side(p) === v)))] });
    const rows = [row('Players (2022+ with a score)', (L) => L.length), row('Hard rule', (L) => L.filter((p) => ['F', 'M', 'Mo'].includes(p.m)).length), row('Name guess only', (L) => L.filter((p) => ['f', 'm'].includes(p.m)).length),
      row('Average quality', (L) => f0(d3.mean(L, (p) => p.q))), row('Average results quality', (L) => f0(d3.mean(L, (p) => p.qr))), row('Average standing', (L) => f0(d3.mean(L, (p) => p.st))), row('Average trajectory (3+ seasons)', (L) => { const v = d3.mean(L.filter((p) => p.tr != null), (p) => p.tr); return v == null ? '—' : sgn(Math.round(v * 10) / 10) + '/season'; }), row('Quality 70+', (L) => L.filter((p) => p.q >= 70).length), row('Played GB', (L) => L.filter((p) => p.gb).length + ' (' + pct(L.length ? L.filter((p) => p.gb).length / L.length : 0) + ')'),
      ...['Open', 'Women', 'Mixed'].map((d) => row('Latest division: ' + d, (L) => L.filter((p) => p.d === d).length))];
    const unk = cur.filter((p) => !side(p)).length;
    const ds = [[0, 20], [20, 40], [40, 60], [60, 80], [80, 101]].map(([a, b]) => ({ label: a + '–' + Math.min(100, b), F: cur.filter((p) => side(p) === 'F' && p.q >= a && p.q < b).length, M: cur.filter((p) => side(p) === 'M' && p.q >= a && p.q < b).length }));
    return card('FMP vs MMP', `Female-matching vs male-matching players. Hard rule: any women's-division appearance = FMP; open and mixed = MMP; open only = MMP (open only). The rest are a first-name guess, marked as such. ${unk} players can't be placed. Use the FMP / MMP switch in the header to filter every page.`,
      h('div', { class: 'grid2' }, table(['', 'FMP', 'MMP'], rows, { num: [1, 2] }), h('div', null, h('p', { class: 'note' }, 'Players by quality band'), barChart(ds.map((d) => ({ x: d.label, F: d.F, M: d.M })), [{ key: 'F', name: 'FMP', color: C[1] }, { key: 'M', name: 'MMP', color: C[0] }], { W: 460, H: 220 })))); })();
  wrap.append(h('h1', null, 'Players'), h('p', { class: 'sub' }, 'Every player in the data. Click a name for their full profile, or tick players to compare them.'), ...[mpNote()].filter(Boolean), cmpBox, card(null, null, ctl, list), await outlookCard(), mpCard);
  return wrap;
};

// ---------- player profile ----------
ROUTES.p = async (k) => {
  const p = await profile(k); if (!p) { const I = await index(), w = k.replace(/^h:/, '').toLowerCase().split(/\s+/).filter(Boolean);
    const m = I.players.filter((x) => w.every((t) => (x.n + ' ' + x.k).toLowerCase().includes(t))).slice(0, 12);
    return card('Player not found', m.length ? null : k, m.length ? h('div', null, h('p', null, 'No profile under “' + k + '”. Did you mean:'), h('ul', null, m.map((x) => h('li', null, h('a', { href: '#/p/' + encodeURIComponent(x.k) }, x.n), x.t ? ' · ' + x.t : '')))) : null); }
  const C = COL(), i = p.info || {};
  await index();
  const out = [h('h1', null, star(k, p.n)), ...(NU.has(k) ? [h('p', { class: 'mpnote' }, '* No UK season: we have not seen this player at a UK tour, regionals or nationals, only with UK teams at international events (often as a pick-up for one tournament). They are rated, but are not really part of the UK club scene.')] : []), h('p', { class: 'sub' }, [i.latest_teams, i.division, i.latest_season ? 'latest season ' + i.latest_season : null, p.history.length && !p.seasons.length ? 'seen before 2022 only' : null].filter(Boolean).join(' · '),
    ' ', h('button', { onclick: (e) => { CMP.toggle(p.k); e.target.textContent = CMP.has(p.k) ? 'In comparison ✓' : 'Add to comparison'; } }, CMP.has(p.k) ? 'In comparison ✓' : 'Add to comparison'), ' ', h('a', { href: '#/players' }, 'Compare →'))];
  const lastS = p.seasons[p.seasons.length - 1] || {};
  const brk = (s, rs) => [`This player (${s.year || ''}): team ${f0(rs ? s.team_rating_level : s.team_level)}${s.team_credit != null && !rs ? ' → team credit ' + f0(s.team_credit) : ''} · national team ${s.selection ?? 0}${s.selection_level ? ' (' + s.selection_level + ')' : ''} · production ${s.production == null ? 'no stats' : f0(s.production)} · role ${s.role == null ? '—' : f0(s.role)}`];
  out.push(h('p', { class: 'sub' }, 'Matching: ' + MPL[p.m || ''] + (p.m === 'F' ? ' — played in a women\'s division' : p.m === 'M' ? ' — played open and mixed' : p.m === 'Mo' ? ' — open division only so far' : p.m === 'f' || p.m === 'm' ? ' — guessed from the first name only; tell Max if wrong' : ' — no division evidence and no name match')));
  { const I1 = await index(), cbi = new Map((I1.clubs || []).map((c) => [c.id, c])), tc = new Map(I1.teams.filter((t) => t.c).map((t) => [t.n, t.c]));
    const seen = new Map(); [...p.apps.map((a) => [a.team, a.year]), ...p.history.map((x) => [x.team, x.year])].forEach(([tm, y]) => { const cid = tc.get(tm); if (!cid || !cbi.get(cid) || cbi.get(cid).s < 2) return; const e = seen.get(cid) || { ts: new Set(), ys: new Set() }; e.ts.add(tm); e.ys.add(+y); seen.set(cid, e); });
    if (seen.size) out.push(h('p', { class: 'sub' }, 'Club' + (seen.size > 1 ? 's' : '') + ': ', ...[...seen].sort((a, b) => d3.max(b[1].ys) - d3.max(a[1].ys)).flatMap(([cid, e], j) => { const ys = [...e.ys].sort(); return [j ? ' · ' : '', h('a', { href: '#/c/' + enc(cid) }, cbi.get(cid).n), ` → ${[...e.ts].join(', ')} (${ys[0] === ys[ys.length - 1] ? ys[0] : ys[0] + '–' + ys[ys.length - 1]})`]; }))); }
  if (!p.info && p.career && p.career.cp != null) out.push(tiles(careerTiles(p)));
  if (!p.info) out.push(h('p', { class: 'mpnote' }, 'Seen only at university, club sessions or hats so far: no Quality score (university and recreational play are not rated). Their activity is below.'));
  if (p.bg && !(p.self && p.self.length)) out.push(h('div', { class: 'selfrep' }, h('div', { class: 'k' }, 'Background (self-reported)'), h('p', { class: 'note' }, 'What the player said about their own experience, shortened. Not checked against rosters and not used in any rating.'),
    h('p', { class: 'selfline' }, h('b', null, p.bg.year + ': '), '“' + p.bg.text + '”')));
  if (p.self && p.self.length) out.push(h('div', { class: 'selfrep' }, h('div', { class: 'k' }, 'Self-reported experience'), h('p', { class: 'note' }, 'In their own words, not checked against rosters and not used in Quality or rankings.'),
    ...p.self.map((x) => h('p', { class: 'selfline' }, h('b', null, 'Self-reported on ' + x.source + ': '), '“' + x.text + '”'))));
  if (p.info) out.push(tiles([['Season rating', f0(i.quality), i.profile, brk(lastS, false)], ...careerTiles(p), ['Level (team side)', f0(i.level), 'where they’re trusted to play'], ['Impact (individual)', f0(i.impact), 'what they add there'],
    ['Trajectory', i.traj == null ? '—' : sgn1(i.traj) + '/season', i.traj == null ? `needs 3+ seasons (has ${p.seasons.length})` : `team ${sgn1(i.traj_team)} · individual ${sgn1(i.traj_ind)} (${i.traj_from}–${i.traj_to})`],
    ['Change 25→26', i.growth == null ? '—' : sgn(i.growth), i.growth_drivers || ''], ['GB squads', p.gb.length, p.gb.length ? p.gb.map((g) => g.year).filter((v, j, a) => a.indexOf(v) === j).join(', ') : 'none in the data'], ['Seasons', p.seasons.length + (p.history.length ? ' + ' + new Set(p.history.map((x) => x.year)).size + ' earlier' : ''), 'with rosters']]));
  // trajectory
  if (p.seasons.length) {
    const yrs = [2022, 2023, 2024, 2025, 2026];
    out.push(card('Trajectory', 'Season rating each season (finish-based, solid), Results quality (team part from game results, dashed) and Standing (career score to that season), with Level (the team they play for and how much they play) and Impact (what they add, measured against teammates). Hover a point for the breakdown.',
      lineChart([['Season rating', C[0], 3, 'quality'], ['Results quality', C[5], 2, 'quality_r'], ['Standing', C[3], 2.5, 'standing'], ['Level', C[1], 2, 'level'], ['Impact', C[2], 2, 'impact']].map(([nm, c, w, key]) => ({ name: nm, color: c, w, dash: key === 'quality_r' ? '5 3' : null, pts: p.seasons.filter((s) => s[key] != null).map((s) => ({ x: s.year, y: s[key], tip: [nm + ' ' + s.year, (s.teams || '') + ' · ' + f0(s[key]) + (s.selection_level ? ' · ' + s.selection_level : ''), ...(key.startsWith('quality') ? brk(s, key === 'quality_r') : [])] })) })), { yDomain: [0, 100], xs: yrs, W: 1000, H: 260 })));
  }
  // career grid
  const rowsMap = new Map();
  const add = (team, year, kind, tipLine, go) => { const key = team; if (!rowsMap.has(key)) rowsMap.set(key, { label: team, cells: {}, kind, go, first: year }); const r = rowsMap.get(key); r.first = Math.min(r.first, year); (r.cells[year] = r.cells[year] || { color: CTX_COL(kind), tips: [] }).tips.push(tipLine); };
  const ourTeams = new Set([...p.apps.map((a) => a.team), ...(await index()).teams.map((t) => t.n)]);
  const histName = (t) => { const s = t.replace(/^(London|Birmingham|Bristol|Glasgow|Durham|Royal Leamington Spa|South London|Epsom|Edinburgh|Reading|Cambridge|Oxford|Manchester|Leeds|Sheffield|Brighton|Southampton|Nottingham) /, ''); const b = s.replace(/ Ultimate$/, ''); if (ourTeams.has(t)) return t; if (ourTeams.has(s)) return s; if (b && ourTeams.has(b)) return b; return t; };
  p.history.filter((x) => !/^GB/.test(x.division)).forEach((x) => add((() => { const n = histName(x.team); if (!/master/i.test(x.age || '')) return n; const b = x.team.replace(/^(London|Birmingham|Bristol|Glasgow|Durham|Royal Leamington Spa|South London|Epsom|Edinburgh|Reading|Cambridge|Oxford|Manchester|Leeds|Sheffield|Brighton|Southampton|Nottingham) /, ''); return [n, b, b.replace(/ Ultimate$/, '')].map((c) => c + ' Masters').find((c) => ourTeams.has(c)) || n; })(), x.year, 'Club', (x.events || '') + (x.goals !== '' && x.goals != null ? ` · ${x.goals}G ${x.assists}A` : '')));
  p.apps.forEach((a) => add(a.team, a.year, a.team_type || '', `${a.event}${a.place ? ' · ' + ord(a.place) : ''}${a.games ? ` · ${a.games} games, ${a.goals ?? 0}G ${a.assists ?? 0}A` : ''}${/inferred/.test(a.team_type) ? ' (assumed from squad)' : ''}`));
  p.gb.forEach((g) => { const r = rowsMap.get(g.team); if (!(r && r.cells[g.year])) add(g.team, g.year, 'GB', `${g.team} ${g.year}${g.place ? ' · ' + ord(g.place) : ''}`, '#/g/' + enc(g.line)); else if (!r.go) r.go = '#/g/' + enc(g.line); });   // every GB squad-season, even when the squad already has a row
  (p.extra || []).forEach((x) => add(x.uni ? (x.team || x.uni) : x.tier === 'recreational' ? (x.event.replace(/\s+(20\d\d).*$/, '') || x.team) : x.team || x.event, x.year, x.uni ? 'University' : 'Recreational',
    `${x.event}${x.team && !x.uni ? ' · ' + x.team : ''}${x.captain ? ' · captain' : ''}${x.number ? ' · #' + x.number : ''}${x.status && x.status !== 'player' ? ' · ' + x.status : ''}`, x.uni ? '#/u/' + enc(x.uni) : null));
  const years = [...new Set([...rowsMap.values()].flatMap((r) => Object.keys(r.cells).map(Number)))].sort((a, b) => a - b);
  const rws = [...rowsMap.values()].sort((a, b) => a.first - b.first).map((r) => ({ label: r.label, go: r.go, cells: Object.fromEntries(Object.entries(r.cells).map(([y, c]) => [y, { color: c.color, tip: [r.label + ' · ' + y, ...c.tips.slice(0, 8)] }])) }));
  out.push(card('Career', 'Every team in the data, by season. Hover a square for the events.', presenceGrid(rws, years), legend([['Club', C[0]], ['GB squad', C[1]], ['Training player', C[2]], ['Overseas / other nation', C[3]], ['Secondary team or masters pickup', C[5]], ['Masters side', C[6]], ...((p.extra || []).some((x) => x.uni) ? [['University', '#8e5bb5']] : []), ...((p.extra || []).some((x) => !x.uni) ? [['Sessions, hats, beginners', '#9aa39a']] : [])])));
  const URD = (p.extra || []).some((x) => x.uni) ? await getJSON('uni_rank.json').catch(() => null) : null, UR = URD && URD.people.find((x) => x.k === p.k), URN = URD && URD.n;
  if ((p.extra || []).length) { const X = p.extra.slice().reverse(); const U = X.filter((x) => x.uni), R = X.filter((x) => !x.uni);
    out.push(h('div', { class: 'grid2' },
      U.length ? card('University', `${new Set(U.map((x) => x.season)).size} season${new Set(U.map((x) => x.season)).size > 1 ? 's' : ''} on ${[...new Set(U.map((x) => x.uni))].map((u) => u === 'kcl' ? 'KCL' : u[0].toUpperCase() + u.slice(1)).join(', ')} squads, from the university’s own posts.${UR ? ` University ranking: ${f0(UR.st)} (#${UR.r} of ${URN} university players; a separate scale from club Quality).` : ''}`,
        UR ? table(['Season', 'Uni score', 'Team', 'Best results'], UR.seasons.slice().reverse().map((x) => ({ cells: [x.s, f0(x.q), x.team, x.why] })), { num: [1] }) : null,
        table(['Season', 'Event', 'Team', ''], U.map((x) => ({ go: '#/u/' + enc(x.uni), cells: [x.season, x.event, x.team, [x.captain ? 'C' : '', x.number ? '#' + x.number : ''].filter(Boolean).join(' ')] })), { max: '24rem' })) : null,
      R.length ? card('Sessions, hats and beginners events', 'Club sessions (allocations), hat tournaments and beginners events we hold names for. Not counted in Quality.',
        table(['Year', 'Event', 'Team', 'Status'], R.map((x) => ({ cells: [x.year, x.event, x.team || '—', x.status || 'played'] })), { max: '24rem' })) : null)); }
  // GB
  if (p.gb.length) out.push(card('GB squads', null, table(['Year', 'Squad', 'Finish', 'Club then', 'GB squad no.'], p.gb.map((g) => ({ go: '#/g/' + enc(g.line), cells: [g.year, g.team, ord(g.place), g.club || '—', ord(g.caps)] })), { num: [0, 4] })));
  // stats + events
  const ev = p.apps.slice().sort((a, b) => b.year - a.year || String(b.event).localeCompare(String(a.event)));
  if (p.apps.length || p.stats.length) out.push(h('div', { class: 'grid2' },
    card('Stats', 'Games include an estimate where an event published no stats.', p.stats.length ? table(['Scope', 'Events', 'Games', 'Goals', 'Assists', 'Pts / game'], p.stats.map((s) => ({ cells: [s.scope, s.events, s.games_incl_estimate ?? s.games, s.goals, s.assists, f1(s.points_per_game)] })), { num: [1, 2, 3, 4, 5] }) : h('p', { class: 'note' }, 'No stats.')),
    card('Moves', 'Changes of club between seasons.', p.moves.length ? table(['Season', 'From', 'To', 'Type'], p.moves.map((m) => ({ cells: [`${m.from_year}→${m.to_year}`, m.from_team, m.to_team, m.category.replace(/^[A-Z]\. /, '')] }))) : h('p', { class: 'note' }, 'No club moves in the data.'))));
  if (ev.length) out.push(card('Every event', ev.length + ' appearances from 2022' + (p.history.length ? '; earlier seasons are in the career grid above' : ''), table(['Season', 'Event', 'Team', 'Finish', 'Games', 'Goals', 'Assists', 'Type'], ev.map((a) => ({ cells: [a.year, a.event, a.pu ? h('span', null, a.team, h('span', { class: 'note' }, ' · pick-up')) : a.team, ord(a.place), a.games, a.goals, a.assists, a.pu ? 'Pick-up (one tournament)' : a.team_type] })), { num: [0, 3, 4, 5, 6], max: '24rem' })));
  out.push(card('Teammate tree', 'Everyone in the data linked to ' + p.n + ' through teammates, ring by ring: teammates, teammates of teammates, and so on.',
    h('p', null, h('a', { class: 'btn', href: '#/tree/' + enc(p.k) }, 'Open ' + p.n + '’s teammate tree →'))));
  if (p.mates.length) out.push(card('Closest teammates', 'Ranked by events played together. Click a name to open them.', hbars(p.mates.slice(0, 20).map((m) => ({ label: m.n, v: m.e, go: '#/p/' + enc(m.k), tip: [m.n, m.e + ' events together · ' + m.y.join(', '), m.t] })), { fmt: (v) => v + ' events', W: 1000 })));
  if (i.other_nations || i.training_2025 || i.training_2026) out.push(card('Notes', null, h('p', null, [i.other_nations && 'Other nations: ' + i.other_nations, i.training_2025 && 'Training player 2025: ' + i.training_2025, i.training_2026 && 'Training player 2026: ' + i.training_2026].filter(Boolean).join(' · '))));
  return out;
};

// ---------- teammate tree ----------
// Radial tree: the player in the middle, then a ring per degree of separation. Each person hangs off the teammate
// that gives the most certain chain back to the centre. Link certainty: both on a published roster = 100%,
// one only assumed from the squad (no roster published) = 70%, only linked as a training player = 50%;
// a chain's confidence is the product of its links.
const LINK_CONF = { 3: 1, 2: 0.7, 1: 0.5 };
const LINK_WORD = { 3: 'both on a published roster', 2: 'squad assumed (no roster published)', 1: 'training player link' };
let GRAPH = null;
async function graph() {
  if (GRAPH) return GRAPH;
  const g = await getJSON('graph.json'); const n = g.keys.length; const adj = Array.from({ length: n }, () => []);
  for (let i = 0; i < g.e.length; i += 6) { const [a, b, l, c, t, y] = g.e.slice(i, i + 6); adj[a].push([b, l, c, t, y]); adj[b].push([a, l, c, t, y]); }
  return (GRAPH = { keys: g.keys, teams: g.teams, adj, idx: new Map(g.keys.map((k, i) => [k, i])) });
}
function spread(G, root) {
  const n = G.keys.length, depth = new Int16Array(n).fill(-1), conf = new Float32Array(n), par = new Int32Array(n).fill(-1), via = new Array(n);
  depth[root] = 0; conf[root] = 1; let layer = [root], d = 0;
  while (layer.length) {
    const best = new Map();
    for (const u of layer) for (const [v, l, c, t, y] of G.adj[u]) {
      if (depth[v] !== -1) continue; const cf = conf[u] * LINK_CONF[l]; const b = best.get(v);
      if (!b || cf > b[0] || (cf === b[0] && c > b[2])) best.set(v, [cf, u, c, l, t, y]);
    }
    d++; layer = [];
    for (const [v, [cf, u, c, l, t, y]] of best) { depth[v] = d; conf[v] = cf; par[v] = u; via[v] = { l, c, t: G.teams[t], y: 2000 + y }; layer.push(v); }
  }
  return { depth, conf, par, via };
}
ROUTES.tree = async (k) => {
  const [G, I] = await Promise.all([graph(), index()]); const C = COL();
  const pk = new Map(I.players.map((p) => [p.k, p]));
  const root = G.idx.get(k); const P = pk.get(k);
  if (root == null) return [h('h1', null, (P && P.n) || k), card('No teammate links', 'This player has no teammates in the data yet.')];
  const S = spread(G, root);
  const name = (i) => (pk.get(G.keys[i]) || {}).n || G.keys[i].replace(/^h:/, '');
  const divCol = (i) => { const d = (pk.get(G.keys[i]) || {}).d || ''; return /Women/.test(d) ? C[3] : /Mixed/.test(d) ? C[2] : /Open/.test(d) ? C[0] : C[7]; };
  const kidsOf = new Map(); let maxD = 0, reach = 0; const byDeg = [];
  for (let i = 0; i < G.keys.length; i++) if (S.depth[i] > 0) { reach++; maxD = Math.max(maxD, S.depth[i]); byDeg[S.depth[i]] = (byDeg[S.depth[i]] || 0) + 1; (kidsOf.get(S.par[i]) || kidsOf.set(S.par[i], []).get(S.par[i])).push(i); }
  const strength = (i) => S.via[i] ? S.via[i].c : 0;
  for (const v of kidsOf.values()) v.sort((a, b) => S.conf[b] - S.conf[a] || strength(b) - strength(a));
  const direct = (kidsOf.get(root) || []).slice().sort((a, b) => strength(b) - strength(a) || name(a).localeCompare(name(b)));
  const chain = (i) => { const c = []; while (i !== -1) { c.push(i); i = S.par[i]; } return c; };
  let show = 1, sel = null; const open = new Set();
  const box = h('div', { class: 'treebox' }); const panel = h('div', { class: 'tpanel' });
  const W = 1000, R = W / 2 - 70;
  const svg = d3.select(box).append('svg').attr('viewBox', `${-W / 2} ${-W / 2} ${W} ${W}`).attr('class', 'tree');
  const bg = svg.append('rect').attr('x', -W / 2).attr('y', -W / 2).attr('width', W).attr('height', W).attr('fill', 'transparent');
  const gz = svg.append('g'); let K = 1, nodes = [], byI = new Map(), xy = () => [0, 0], dots, links, labs, hl;
  const labelFont = () => Math.max(6, Math.min(11, (show === 1 ? 0.8 : 0.5) * R * 2 * Math.PI / Math.max(1, (kidsOf.get(root) || []).length) * 0.85));
  function draw() {
    gz.selectAll('*').remove();
    const build = (i, d) => ({ i, children: (d < show || open.has(i)) ? (kidsOf.get(i) || []).map((j) => build(j, d + 1)) : [] });
    const hr = d3.hierarchy(build(root, 0));
    // equal slice of the circle per teammate (grouped by the team they share, strongest first), each branch fanning out inside its parent's slice
    const order = (i) => S.via[i] ? S.via[i].t : '';
    hr.children && hr.children.sort((a, b) => order(a.data.i).localeCompare(order(b.data.i)) || strength(b.data.i) - strength(a.data.i));
    const place = (nd, a0, a1) => { nd.x = (a0 + a1) / 2; const c = nd.children || [];
      // an opened branch fans out wider than its own slice so its names are readable
      if (open.has(nd.data.i) && nd.depth >= show) { const span = Math.min(Math.PI * 0.9, Math.max(a1 - a0, c.length * 0.045)); a0 = nd.x - span / 2; a1 = nd.x + span / 2; }
      c.forEach((ch, j) => place(ch, a0 + (a1 - a0) * j / c.length, a0 + (a1 - a0) * (j + 1) / c.length)); };
    place(hr, 0, 2 * Math.PI);
    const depthShown = Math.max(show, ...[...open].map((i) => S.depth[i] + ((kidsOf.get(i) || []).length ? 1 : 0)));
    const ring = (d) => d === 0 ? 0 : depthShown === 1 ? R * 0.8 : R * (0.5 + 0.5 * (d - 1) / Math.max(1, depthShown - 1));
    hr.each((nd) => { nd.y = ring(nd.depth); });
    xy = (nd) => [nd.y * Math.cos(nd.x - Math.PI / 2), nd.y * Math.sin(nd.x - Math.PI / 2)];
    nodes = hr.descendants(); byI = new Map(nodes.map((nd) => [nd.data.i, nd]));
    for (let d = 1; d <= depthShown; d++) { gz.append('circle').attr('r', ring(d)).attr('class', 'ring'); gz.append('text').attr('class', 'ringlab').attr('y', -ring(d) - 4).attr('text-anchor', 'middle').text(ord(d) + ' degree'); }
    links = gz.append('g').attr('class', 'links').selectAll('path').data(hr.links()).join('path')
      .attr('d', d3.linkRadial().angle((d) => d.x).radius((d) => d.y))
      .attr('stroke-width', (l) => (l.target.depth === 1 ? 0.8 : 0.5) + Math.log2(1 + strength(l.target.data.i)) * 0.6)
      .attr('stroke-dasharray', (l) => S.via[l.target.data.i].l < 3 ? '3 2' : null);
    hl = gz.append('g').attr('class', 'pathhl');
    dots = gz.append('g').selectAll('circle').data(nodes).join('circle').attr('class', 'tnode')
      .attr('cx', (nd) => xy(nd)[0]).attr('cy', (nd) => xy(nd)[1])
      .attr('fill', (nd) => nd.depth === 0 ? css('--fg') : divCol(nd.data.i))
      .attr('fill-opacity', (nd) => nd.depth === 0 ? 1 : 0.35 + 0.65 * S.conf[nd.data.i]);
    const ring1 = nodes.filter((nd) => nd.depth === 1);
    const topN = new Set(ring1.slice().sort((a, b) => strength(b.data.i) - strength(a.data.i)).slice(0, show === 1 ? 260 : 60).map((nd) => nd.data.i));
    labs = gz.append('g').attr('class', 'tlabs').selectAll('text').data(nodes.filter((nd) => nd.depth >= 1)).join('text')
      .attr('class', (nd) => nd.depth === 1 && (topN.has(nd.data.i) || ring1.length <= 60) ? 'lab1 top' : 'lab' + Math.min(nd.depth, 3))
      .attr('dy', '0.32em').text((nd) => name(nd.data.i))
      .style('cursor', 'pointer').on('click', (ev, nd) => { ev.stopPropagation(); pick(nd.data.i); }).on('dblclick', (ev, nd) => { location.hash = '#/p/' + enc(G.keys[nd.data.i]); });
    gz.append('text').attr('class', 'rootlab').attr('text-anchor', 'middle').text(name(root));
    dots.on('mousemove', (ev, nd) => { if (nd.depth === 0) return tip(ev, [name(root), reach.toLocaleString() + ' people within ' + maxD + ' steps']); const v = S.via[nd.data.i];
        tip(ev, [name(nd.data.i), `${ord(nd.depth)} degree · ${pct(S.conf[nd.data.i])} confidence`, `via ${name(S.par[nd.data.i])} · ${v.t} ${v.y}${v.c > 1 ? ` · ${v.c} seasons together` : ''}`, 'Click for details · double-click to open profile']); if (sel == null) emphasise(nd.data.i, true); })
      .on('mouseleave', () => { untip(); if (sel == null) emphasise(null); })
      .on('click', (ev, nd) => { ev.stopPropagation(); if (nd.depth > 0) pick(nd.data.i); })
      .on('dblclick', (ev, nd) => { ev.stopPropagation(); location.hash = '#/p/' + enc(G.keys[nd.data.i]); });
    rescale(); emphasise(sel);
  }
  function rescale() {
    dots.attr('r', (nd) => (nd.depth === 0 ? 10 : nd.depth === 1 ? 2.6 + Math.min(4, Math.sqrt(strength(nd.data.i))) : 2.4) / Math.sqrt(K));
    const f = labelFont() / Math.max(1, K * 0.85);
    labs.style('font-size', f + 'px')
      .attr('transform', (nd) => { const a = nd.x * 180 / Math.PI - 90; const [x, y] = xy(nd); return `translate(${x},${y}) rotate(${nd.x > Math.PI ? a + 180 : a})`; })
      .attr('x', (nd) => (nd.x > Math.PI ? -1 : 1) * (7 / Math.sqrt(K))).attr('text-anchor', (nd) => nd.x > Math.PI ? 'end' : 'start');
    box.classList.toggle('z1', K >= 1.8); box.classList.toggle('z2', K >= 4); box.classList.toggle('z3', K >= 8);
    gz.select('.rootlab').style('font-size', 18 / Math.max(1, K * 0.8) + 'px').attr('y', 28 / Math.sqrt(K));
    gz.selectAll('.ringlab').style('font-size', 11 / K + 'px');
  }
  // emphasis: the chosen person, the chain back to the centre and their own branch stand out; the rest fades
  function emphasise(i, hover) {
    const on = new Set();
    if (i != null && byI.has(i)) { chain(i).forEach((j) => on.add(j)); byI.get(i).descendants().forEach((nd) => on.add(nd.data.i)); }
    const dim = i != null;
    box.classList.toggle('focus', dim);
    dots.classed('on', (nd) => on.has(nd.data.i)); labs.classed('on', (nd) => on.has(nd.data.i)); links.classed('on', (l) => on.has(l.target.data.i) && on.has(l.source.data.i));
    hl.selectAll('*').remove(); dots.classed('nb', false);
    // chords from the chosen person to every teammate of theirs that is on screen
    if (i != null && !hover && byI.has(i)) { const a = xy(byI.get(i)); const nb = new Set();
      for (const [j, l, c] of G.adj[i]) { const nd = byI.get(j); if (!nd || j === S.par[i]) continue; nb.add(j); const b = xy(nd);
        hl.append('path').attr('class', 'chord').attr('d', `M${a[0]},${a[1]} Q${(a[0] + b[0]) * 0.25},${(a[1] + b[1]) * 0.25} ${b[0]},${b[1]}`).style('stroke-width', (0.6 + Math.log2(1 + c) * 0.7) / Math.sqrt(K)).style('stroke-dasharray', l < 3 ? '3 2' : null); }
      dots.classed('nb', (nd) => nb.has(nd.data.i)); labs.classed('nb', (nd) => nb.has(nd.data.i)); }
  }
  function pick(i) {
    sel = i; open.clear(); chain(i).forEach((j) => open.add(j)); draw(); emphasise(i); describe(i);
  }
  function clear() { sel = null; const had = open.size; open.clear(); if (had) draw(); emphasise(null); home(); }
  bg.on('click', clear);
  const zoom = d3.zoom().scaleExtent([0.6, 16]).on('zoom', (ev) => { gz.attr('transform', ev.transform); K = ev.transform.k; rescale(); if (sel != null) emphasise(sel); });
  svg.call(zoom).on('dblclick.zoom', null);
  const flyTo = (i) => { const nd = byI.get(i); if (!nd) return; if (nd.depth <= 1) return svg.transition().duration(500).call(zoom.transform, d3.zoomIdentity); const [x, y] = xy(nd); const k2 = Math.max(K, nd.depth >= 2 ? 3 : 1.8); svg.transition().duration(650).call(zoom.transform, d3.zoomIdentity.scale(k2).translate(-x, -y)); };
  // side panel
  const mateRow = (j, extra) => h('li', { onmouseenter: () => sel == null && emphasise(j, true), onmouseleave: () => sel == null && emphasise(null) },
    h('a', { href: 'javascript:void 0', onclick: () => { pick(j); flyTo(j); } }, name(j)), h('span', { class: 'muted' }, ' · ' + extra));
  function home() {
    panel.replaceChildren(h('h3', null, 'Direct teammates'), h('p', { class: 'note' }, `${direct.length} people. Bigger dot = more seasons together. Click a name to see their branch, double-click a dot to open a profile.`),
      h('ol', { class: 'mates' }, direct.slice(0, 40).map((j) => mateRow(j, `${S.via[j].c} season${S.via[j].c > 1 ? 's' : ''} · latest ${S.via[j].t} ${S.via[j].y}`))),
      ...(direct.length > 40 ? [h('p', { class: 'note' }, `+ ${direct.length - 40} more on the ring`)] : []));
  }
  function describe(i) {
    const c = chain(i).reverse(); const steps = [];
    for (let j = 1; j < c.length; j++) { const v = S.via[c[j]]; steps.push(h('li', null, h('b', null, name(c[j - 1])), ' and ', h('b', null, name(c[j]))
      , h('div', { class: 'muted' }, `${v.t} ${v.y}${v.c > 1 ? ` + ${v.c - 1} more season${v.c > 2 ? 's' : ''} together` : ''} · ${LINK_WORD[v.l]}`))); }
    const e = pk.get(G.keys[i]) || {}; const kids = kidsOf.get(i) || [];
    panel.replaceChildren(...[
      h('div', { class: 'tp-head' }, h('h3', null, name(i)), h('button', { class: 'x', 'aria-label': 'Close', onclick: clear }, '×')),
      h('p', { class: 'note' }, [e.t, e.d, e.y ? 'last seen ' + e.y : null].filter(Boolean).join(' · ')),
      h('p', { class: 'tp-actions' }, h('a', { class: 'btn primary', href: '#/p/' + enc(G.keys[i]) }, 'Open profile →'), ' ', h('a', { class: 'btn', href: '#/tree/' + enc(G.keys[i]) }, 'Their tree')),
      h('p', null, h('b', null, ord(S.depth[i]) + ' degree'), ' · chain confidence ', h('b', null, pct(S.conf[i]))),
      h('h4', null, 'How they connect'), h('ol', { class: 'chain' }, steps),
      h('h4', null, `Played with (${G.adj[i].length})`), h('p', { class: 'note' }, 'Orange lines on the tree. Click a name to jump to them.'),
      h('ol', { class: 'mates' }, G.adj[i].slice().sort((a, b) => b[2] - a[2] || name(a[0]).localeCompare(name(b[0]))).slice(0, 30).map(([j, l, c, t, y]) => mateRow(j, `${c} season${c > 1 ? 's' : ''} · latest ${G.teams[t]} ${2000 + y}${l < 3 ? ' (assumed)' : ''}`))),
      G.adj[i].length > 30 ? h('p', { class: 'note' }, `+ ${G.adj[i].length - 30} more — see their tree`) : null,
      kids.length ? [h('h4', null, `Placed under ${name(i)} on this tree (${kids.length})`), h('ol', { class: 'mates' }, kids.slice(0, 25).map((j) => mateRow(j, `${S.via[j].t} ${S.via[j].y}`))), kids.length > 25 ? h('p', { class: 'note' }, `+ ${kids.length - 25} more`) : null] : null].flat().filter(Boolean));
  }
  // controls
  const segBox = h('div', { class: 'seg', role: 'group', 'aria-label': 'How far out to show' });
  function seg() { segBox.replaceChildren(...[[1, 'Teammates'], [2, '+ their teammates'], [maxD, 'Everyone']].filter(([d], j, a) => j === 0 || d > a[j - 1][0]).map(([d, t]) => h('button', { class: show === d ? 'on' : null, onclick: () => { show = d; seg(); draw(); svg.call(zoom.transform, d3.zoomIdentity); } }, t))); }
  const opts = []; for (let i = 0; i < G.keys.length; i++) if (S.depth[i] > 0) opts.push(i); opts.sort((a, b) => name(a).localeCompare(name(b)));
  const dl = h('datalist', { id: 'tree-people' }, opts.map((i) => h('option', { value: name(i) })));
  const find = h('input', { type: 'search', list: 'tree-people', placeholder: 'How is someone connected? Type a name', style: 'min-width:min(100%,300px)',
    onchange: (e) => { const i = opts.find((j) => name(j).toLowerCase() === e.target.value.trim().toLowerCase()); if (i == null) return; pick(i); setTimeout(() => flyTo(i), 50); } });
  seg(); draw(); home();
  const conf1 = direct.filter((j) => S.via[j].l === 3).length;
  return [h('h1', null, name(root) + ' — teammate tree'),
    h('p', { class: 'sub' }, h('a', { href: '#/p/' + enc(k) }, '← back to profile'), ' · scroll or pinch to zoom, drag to move · click a name or dot for their branch, double-click to open their profile'),
    tiles([['Within reach', reach.toLocaleString(), 'of ' + (G.keys.length - 1).toLocaleString() + ' players with links'], ...byDeg.slice(1, 5).map((v, d) => [ord(d + 1) + ' degree', v.toLocaleString(), d === 0 ? conf1 + ' on a shared published roster' : null])]),
    h('div', { class: 'controls' }, segBox, find, dl, h('button', { onclick: () => { svg.transition().duration(500).call(zoom.transform, d3.zoomIdentity); clear(); } }, 'Reset')),
    h('div', { class: 'treewrap' }, box, panel),
    legend([['Open', C[0], 'dot'], ['Mixed', C[2], 'dot'], ['Women', C[3], 'dot'], ['GB / other', C[7], 'dot']]),
    h('p', { class: 'note' }, 'Solid line: both players on a published roster for the same team at the same event (or the same team-season before 2022). Dashed: at least one of them is only assumed to have played, because that event published no roster (70%), or the link is through a training-player listing (50%). Thicker lines = more seasons together. A chain’s confidence is its links multiplied together; each person sits under the teammate that gives the most certain route back to the centre.')];
};

// ---------- teams ----------
const KORDER = ['WUCC', 'EUCF', 'Elite Invite', 'E2CF', 'UKU Nationals', 'Masters (worlds)', 'Masters (EMUCC)', 'UKU Masters', 'Spring Tour', 'Summer Tour', 'Windmill', "Tom's Tourney", 'Vienna Spring Break', 'Bad Skid', 'UKU Nationals Div 2', 'UKU Regionals / Qualifier', 'UKU Tour', 'Invite', 'Beach club', 'Indoor club', 'UKU Beach Nationals', 'UKU Indoor Nationals', 'UKU Indoor Masters', 'UKU Indoor Qualifier'];
const MAJOR = new Set(['WUCC', 'EUCF', 'Elite Invite', 'UKU Nationals', 'Masters (worlds)']);
ROUTES.teams = async () => {
  const I = await index();
  const st = { q: '', d: '', h: true, club: true, f: '', a: '' }; const list = h('div'); const cnt = h('p', { class: 'note' });
  const divs = [...new Set(I.teams.map((t) => t.d))].sort((a, b) => (['Open', 'Women', 'Mixed'].indexOf(a) + 1 || 9) - (['Open', 'Women', 'Mixed'].indexOf(b) + 1 || 9) || a.localeCompare(b));
  const yrs = (t) => (t.first ?? t.y0) === (t.last ?? t.y1) ? String(t.first ?? t.y0) : `${t.first ?? t.y0}–${t.last ?? t.y1}`;
  const teamTable = (L) => table(['Team', 'Division', 'Rosters', 'Players used', 'Results', 'Titles', 'Seen'], L.map((t) => ({ go: '#/t/' + enc(t.id), cells: [h('span', { class: 'withbadge' }, badge(t, 20), t.n), t.d, t.h ? 'results only' : `${t.y0}–${t.y1}`, t.p ?? '—', t.nr ?? '—', t.ti || '—', yrs(t)] })), { num: [3, 4, 5], max: '44rem' });
  const clubsById = new Map((I.clubs || []).map((c) => [c.id, c]));
  const draw = () => { const L = I.teams.filter((t) => !t.ov && (st.h || !t.h) && (!st.d || t.d === st.d) && (!st.f || (t.fm || ['Grass']).includes(st.f)) && (!st.a || (t.ag || 'Adult') === st.a)).sort((a, b) => (b.last ?? b.y1) - (a.last ?? a.y1) || (b.nr || 0) - (a.nr || 0) || a.n.localeCompare(b.n));
    if (!st.club) { const M = L.filter((t) => !st.q || t.n.toLowerCase().includes(st.q));
      cnt.textContent = `${M.length} UK teams (${M.filter((t) => !t.h).length} with rosters, ${M.filter((t) => t.h).length} with results only). Overseas clubs that play UK events (e.g. Irish teams) are left out; their results stay on the event pages.`;
      list.replaceChildren(teamTable(M)); return; }
    const by = d3.group(L, (t) => t.c || 't:' + t.id);
    const G = [...by].map(([cid, ts]) => ({ c: clubsById.get(cid), ts })).filter((g) => !st.q || (g.c && g.c.n.toLowerCase().includes(st.q)) || g.ts.some((t) => t.n.toLowerCase().includes(st.q)))
      .sort((a, b) => (b.c ? b.c.p : 0) - (a.c ? a.c.p : 0) || d3.max(b.ts, (t) => t.last ?? t.y1) - d3.max(a.ts, (t) => t.last ?? t.y1) || (a.c ? a.c.n : a.ts[0].n).localeCompare(b.c ? b.c.n : b.ts[0].n));
    cnt.textContent = `${G.length} clubs, ${L.length} teams. Clubs are grouped by name only (Reading Ultimate holds Reading Open, Reading Ultimate 2, Reading Masters…); open one to see its teams, or go to the club view for the tree, players and results. Overseas clubs are left out.`;
    list.replaceChildren(h('div', { class: 'clublist' }, G.map(({ c, ts }) => {
      if (!c || (c.s <= 1 && ts.length === 1)) { const t = ts[0]; return h('a', { class: 'clubrow single', href: '#/t/' + enc(t.id) }, badge(t, 22), h('span', { class: 'cn' }, t.n), h('span', { class: 'cm' }, t.d + ' · ' + yrs(t) + (t.p ? ' · ' + t.p + ' players' : ''))); }
      const d = h('details', { class: 'clubrow' }, h('summary', null, badge(ts.find((t) => t.lg) || { n: c.n }, 22), h('span', { class: 'cn' }, c.n), h('span', { class: 'cm' }, `${c.s} teams · ${c.f.join(', ').toLowerCase()} · ${c.y0}–${c.y1} · ${c.p} players`),
        c.chk ? h('span', { class: 'cm warn', title: 'A name link Max still needs to confirm' }, ' · to check') : null, h('a', { class: 'btn', href: '#/c/' + enc(c.id), onclick: (e) => e.stopPropagation() }, 'Club view →')), teamTable(ts));
      if (st.q && !c.n.toLowerCase().includes(st.q)) d.open = true; return d; }))); };
  draw();
  return [h('h1', null, 'Teams'), h('p', { class: 'sub' }, 'Clubs and the teams under them. Pick a team for its honours, results, roster changes and who played when; pick a club view for everything under that banner.'),
    card(null, null, h('div', { class: 'controls' }, h('input', { type: 'search', placeholder: 'Filter clubs or teams', oninput: (e) => { st.q = e.target.value.trim().toLowerCase(); draw(); } }),
      h('select', { onchange: (e) => { st.d = e.target.value; draw(); } }, ['', ...divs].map((d) => h('option', { value: d }, d || 'All divisions'))),
      h('select', { onchange: (e) => { st.f = e.target.value; draw(); } }, [['', 'All formats'], ['Grass', 'Grass'], ['Indoor', 'Indoor'], ['Beach', 'Beach']].map(([v, l]) => h('option', { value: v }, l))),
      h('select', { onchange: (e) => { st.a = e.target.value; draw(); } }, [['', 'All age groups'], ['Adult', 'Adult'], ['Masters', 'Masters'], ['Grand Masters', 'Grand Masters'], ['Great Grand Masters', 'Great Grand Masters'], ['Youth', 'Youth']].map(([v, l]) => h('option', { value: v }, l))),
      h('div', { class: 'seg' }, ...[['Grouped by club', true], ['All teams', false]].map(([l, v]) => h('button', { class: v === st.club ? 'on' : null, onclick: (e) => { st.club = v; e.target.parentNode.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === e.target)); draw(); } }, l))),
      h('label', { class: 'note' }, h('input', { type: 'checkbox', checked: true, onchange: (e) => { st.h = e.target.checked; draw(); } }), ' include teams we only have results for')), cnt, list)];
};

function honours(results, o = {}) {
  const ev = results.filter((r) => r.place);
  if (!ev.length) return h('p', { class: 'note' }, 'No placings recorded.');
  const kinds = [...new Set(ev.map((r) => r.kind))].sort((a, b) => (KORDER.indexOf(a) + 1 || 99) - (KORDER.indexOf(b) + 1 || 99));
  const years = [...new Set(ev.map((r) => r.year))].sort((a, b) => a - b);
  const rows = kinds.map((k) => { const es = ev.filter((r) => r.kind === k); const cells = {};
    years.forEach((y) => { const ye = es.filter((r) => r.year === y).sort((a, b) => a.place - b.place); if (ye.length) cells[y] = { place: ye[0].place, n: ye.length, tip: [k + ' ' + y, ...ye.map((r) => `${r.event}: ${ord(r.place)}${r.field ? ' of ' + r.field : ''}`), ...(o.teamOf && _games && ye.some((r) => _games[r.event] && _games[r.event].teams[(r.division || o.div) + '|' + (r.team || o.teamOf)]) ? ['click: game by game'] : [])], go: (o.teamOf && _games && (() => { const r = ye.find((r) => _games[r.event] && _games[r.event].teams[(r.division || o.div) + '|' + (r.team || o.teamOf)]); return r ? teLink(r.event, r.division || o.div, r.team || o.teamOf) : null; })()) || o.compGo ? '#/e/' + enc(o.compGo(k)) : null }; });
    return { label: k, cells, sum: [es.filter((r) => r.place === 1).length, es.filter((r) => r.place <= 3).length, new Set(es.map((r) => r.year)).size] }; });
  return medalGrid(rows, years, { sumW: 170, sumHead: ['Titles', 'Podiums', 'Seasons'], labW: 180 });
}

// ---------- squad flow: a team's seasons as columns, each bar stacked by intake year, bands carrying each intake on ----------
// rows: [{k, n, ys:[seasons on the roster], ev:{year: events}}]; players missing a season and coming back run underneath; leavers end in grey-to-black blocks
function squadFlow(rows, seasons, o = {}) {
  const I = o.index; const pInfo = new Map((I ? I.players : []).map((p) => [p.k, p]));
  const PAL = ['#2b56a8', '#e07b24', '#2a9d6a', '#8e5bb5', '#c2417a', '#1c9aa8', '#b8860b', '#6b7f2a', '#a0522d', '#5f6fd0'];
  const intakes = [...new Set(rows.map((r) => r.ys[0]))].sort(); const ICOL = Object.fromEntries(intakes.map((y, i) => [y, PAL[i % PAL.length]]));
  const ilab = (y) => y === seasons[0] ? `${y} roster` : `${y} intake`;
  const last = seasons[seasons.length - 1];
  const grp = (f) => { const m = new Map(); rows.forEach((r) => f(r).forEach((key) => { if (!m.has(key.id)) m.set(key.id, Object.assign(key, { ps: [] })); m.get(key.id).ps.push(r); })); return [...m.values()]; };
  const SI = Object.fromEntries(seasons.map((y, i) => [y, i]));   // gaps are by column, so 2016 → 2019 with nothing between isn't a gap
  const links = grp((r) => r.ys.slice(1).map((b, j) => ({ id: r.ys[0] + '|' + r.ys[j] + '|' + b, e: r.ys[0], a: r.ys[j], b, gap: SI[b] - SI[r.ys[j]] > 1 })));
  const destOf = o.dest || (() => null), DEST = o.destLegend || [];   // o.dest(r) -> a destination label for a leaver, coloured by o.destLegend [[label, color]]
  const DC = Object.fromEntries(DEST.map(([l, c]) => [l, c]));
  const stops = grp((r) => { const l = r.ys[r.ys.length - 1]; if (l === last) return []; const d = destOf(r); return [{ id: r.ys[0] + '|' + l + '|' + (d || ''), e: r.ys[0], s: l, dest: d }]; });
  const tot = Object.fromEntries(seasons.map((s) => [s, rows.filter((r) => r.ys.includes(s)).length]));
  const W = 1000, nw = 16, colH = 260, k = colH / (d3.max(Object.values(tot)) || 1), top = 40, SW = 18;
  const X = (i) => 50 + i * ((W - 150 - nw) / Math.max(1, seasons.length - 1));
  const node = Object.fromEntries(seasons.map((s, i) => [s, { x: X(i), y: top + (colH - tot[s] * k) / 2 }]));
  links.forEach((l) => { l.t = l.ps.length * k; }); stops.forEach((t) => { t.t = t.ps.length * k; });
  const segs = [];
  seasons.forEach((s) => { let y = node[s].y;
    intakes.forEach((e) => { const ps = rows.filter((r) => r.ys[0] === e && r.ys.includes(s)); if (!ps.length) return;
      segs.push({ s, e, ps, x: node[s].x, y, h: ps.length * k });
      let yi = y; links.filter((l) => l.b === s && l.e === e).sort((p, q) => p.gap - q.gap || q.a - p.a).forEach((l) => { l.y1 = yi; yi += l.t; });
      let yo = y; links.filter((l) => l.a === s && l.e === e).sort((p, q) => p.gap - q.gap || p.b - q.b).forEach((l) => { l.y0 = yo; yo += l.t; });
      stops.filter((t) => t.s === s && t.e === e).sort((p, q) => DEST.findIndex(([l]) => l === p.dest) - DEST.findIndex(([l]) => l === q.dest)).forEach((t) => { t.y = yo; yo += t.t; });
      y += ps.length * k; }); });
  const curve = d3.line().curve(d3.curveBumpX);
  const lane = top + colH + 24;
  // players who skip a season: a short stub out of the season they left and a short stub into the season they came back, not a long loop
  links.forEach((l) => { const xa = node[l.a].x + nw, xb = node[l.b].x, ya = l.y0 + l.t / 2, yb = l.y1 + l.t / 2;
    l.d = l.gap ? curve([[xa, ya], [xa + 26, ya + 22]]) + curve([[xb - 26, yb + 22], [xb, yb]]) : curve([[xa, ya], [xb, yb]]); });
  const { box, svg } = svgBox(W, lane + 14);
  const gid = 'sfgrad' + Math.random().toString(36).slice(2, 7);
  const gr = svg.append('defs').append('linearGradient').attr('id', gid); gr.append('stop').attr('offset', 0).attr('stop-color', '#9aa0a6'); gr.append('stop').attr('offset', 1).attr('stop-color', '#111');
  seasons.forEach((s) => { svg.append('text').attr('x', node[s].x + nw / 2).attr('y', 16).attr('text-anchor', 'middle').style('font-weight', 600).style('fill', css('--fg')).text(s);
    svg.append('text').attr('x', node[s].x + nw / 2).attr('y', 30).attr('text-anchor', 'middle').style('fill', css('--muted')).style('font-size', '11px').text(tot[s] + ' players'); });
  if (links.some((l) => l.gap)) svg.append('text').attr('x', 4).attr('y', top + colH + 18).style('fill', css('--muted')).style('font-size', '11px').text('Short dashed stubs: players who missed a season and came back (out where they left, in where they returned)');
  const nm = (rs) => rs.map((r) => r.n);
  const drill = (ev, title, note, rs) => showDrill(anchorOf(ev), { title, note, sum: [['Players', rs.length]], head: ['Player', 'Seasons here', 'Joined', 'Events per season', 'Latest club'], num: [],
    rows: rs.slice().sort((a, b) => b.ys.length - a.ys.length || a.n.localeCompare(b.n)).map((r) => { const e = pInfo.get(r.k) || {};
      return { cells: [playerLink(r.k, r.n), r.ys.join(', '), r.ys[0] === seasons[0] ? `${seasons[0]} or earlier` : r.ys[0], r.ys.map((y) => `${y}: ${(r.ev || {})[y] ?? '—'}`).join(' · '), e.y ? `${e.t || '—'} (${e.y})` : '—'], sv: [r.n, r.ys.length, r.ys[0]] }; }) });
  const gT = svg.append('g'), gL = svg.append('g'), gN = svg.append('g'), gX = svg.append('g');
  const st = gT.selectAll('rect').data(stops).join('rect').attr('x', (t) => node[t.s].x + nw).attr('y', (t) => t.y).attr('width', SW).attr('height', (t) => Math.max(1, t.t)).attr('fill', (t) => t.dest && DC[t.dest] ? DC[t.dest] : `url(#${gid})`).attr('stroke', css('--panel')).attr('stroke-width', 0.5).style('cursor', 'pointer')
    .on('click', (ev, t) => drill(ev, `Left after ${t.s} (${ilab(t.e)})${t.dest ? ': ' + t.dest : ''}`, `Players whose last season on this roster was ${t.s}.`, t.ps));
  onTip(st, (t) => [`${t.ps.length} left after ${t.s}`, ilab(t.e), t.dest || '', ...(t.ps.length <= 6 ? nm(t.ps) : []), CLICK].filter(Boolean));
  seasons.forEach((s) => { const ts = stops.filter((t) => t.s === s); if (!ts.length) return; const n = d3.sum(ts, (t) => t.ps.length), y0 = d3.min(ts, (t) => t.y), y1 = d3.max(ts, (t) => t.y + t.t);
    gX.append('text').attr('x', node[s].x + nw + SW + 5).attr('y', (y0 + y1) / 2 + 4).style('fill', css('--fg')).style('font-size', '11px').style('font-weight', 600).style('paint-order', 'stroke').style('stroke', css('--panel')).style('stroke-width', '4px').style('stroke-linejoin', 'round').text(`${n} left`); });
  const fl = gL.selectAll('path').data(links).join('path').attr('d', (l) => l.d).attr('fill', 'none').attr('stroke', (l) => ICOL[l.e]).attr('stroke-width', (l) => Math.max(1.5, l.t)).attr('stroke-opacity', (l) => l.gap ? 0.75 : 0.5).attr('stroke-dasharray', (l) => l.gap ? '3 2' : null).attr('stroke-linecap', 'butt').style('cursor', 'pointer')
    .on('click', (ev, l) => drill(ev, `${l.a} → ${l.b} (${ilab(l.e)})`, l.gap ? `On the roster in ${l.a}, not in ${seasons.slice(SI[l.a] + 1, SI[l.b]).join(', ')}, back in ${l.b}.` : `On the roster in ${l.a} and back in ${l.b}.`, l.ps));
  onTip(fl, (l) => [`${l.a} → ${l.b}${l.gap ? ' (missed a season)' : ''}`, `${l.ps.length} from the ${ilab(l.e)}`, ...(l.ps.length <= 6 ? nm(l.ps) : []), CLICK]);
  const sg = gN.selectAll('rect').data(segs).join('rect').attr('x', (g) => g.x).attr('y', (g) => g.y).attr('width', nw).attr('height', (g) => Math.max(1, g.h)).attr('fill', (g) => ICOL[g.e]).attr('stroke', css('--panel')).attr('stroke-width', 0.6).style('cursor', 'pointer')
    .on('click', (ev, g) => drill(ev, `${g.s} roster: ${ilab(g.e)}`, g.e === g.s && g.s !== seasons[0] ? `New to the roster in ${g.s}.` : `Players from the ${ilab(g.e)} still here in ${g.s}.`, g.ps));
  onTip(sg, (g) => [`${g.s}: ${g.ps.length} from the ${ilab(g.e)}`, g.e === g.s && g.s !== seasons[0] ? 'new this season' : '', CLICK].filter(Boolean));
  box.append(legend(intakes.map((y) => [y === seasons[0] ? `${y} roster (incl. earlier)` : `Joined ${y}`, ICOL[y]]).concat(DEST.length ? DEST.map(([l, c]) => ['Left: ' + l, c]) : [['Left the roster', '#444']])));
  return box;
}
// EUCS ranking as a reference: the European Ultimate Federation's own game-by-game rating (ranking.ultimatefederation.eu). Not used in our scores.
function eucsCard(L, all, team, division) {
  const C = COL(), last = L[L.length - 1], best = L.filter((r) => r.rank).sort((a, b) => a.rank - b.rank)[0];
  const others = d3.groups((all || []).filter((r) => r.division === division && r.team !== team && r.rank), (r) => r.team);
  const mx = Math.max(10, d3.max([...L, ...(all || []).filter((r) => r.division === division)], (r) => r.rank || 0) || 10);
  const series = others.map(([t, v]) => ({ name: t, color: css('--axis'), w: 1, pts: v.sort((a, b) => a.season - b.season).map((r) => ({ x: r.season, y: r.rank, r: 2.5, tip: [t + ' · ' + r.season, `${ord(r.rank)} of ${r.of} in Europe`] })) }))
    .concat([{ name: team, color: C[0], w: 3, pts: L.filter((r) => r.rank).map((r) => ({ x: r.season, y: r.rank, r: 6, tip: [team + ' · ' + r.season, `${ord(r.rank)} of ${r.of} in Europe`, `rating ${d3.format('.0f')(r.rating)} · record ${r.record} · ${r.tournaments} tournaments`] })) }]);
  return card('EUCS ranking (reference)', `Where ${team} sits in the EUF’s European ranking each season (higher = better), against the other UK ${division} teams in grey. For reference only: not used in our scores. The latest season can be a mid-season ranking.`,
    tiles([['Latest', last && last.rank ? ord(last.rank) : '—', last ? `of ${last.of} in Europe, ${last.season}` : ''], ['Best', best ? ord(best.rank) : '—', best ? String(best.season) : ''], ['Rating', last && last.rating != null ? d3.format('.0f')(last.rating) : '—', last ? 'record ' + last.record : ''],
      ['Among UK teams', last && last.rank ? ord(1 + (all || []).filter((r) => r.division === division && r.season === last.season && r.rank && r.rank < last.rank && r.team !== team).length) : '—', last ? `UK ${division}, ${last.season}` : '']]),
    lineChart(series, { W: 1000, H: 240, yDomain: [mx, 1], yFmt: (v) => Number.isInteger(v) ? ord(v) : '', xs: [...new Set((all || []).concat(L).map((r) => r.season))].sort(), legend: false }),
    h('p', { class: 'note' }, h('a', { href: 'https://ranking.ultimatefederation.eu/', target: '_blank', rel: 'noopener' }, 'Open the EUCS ranking ↗')));
}
function ratingCard(t, TS) {
  const C = COL(), L = (t.rating || []).filter((r) => r.comparable), last = L[L.length - 1], best = L.slice().sort((a, b) => a.uk_rank - b.uk_rank)[0];
  const ev = (r) => [r.games ? `${r.games} scored games` : '', r.implied ? `${r.implied} placing comparisons` : ''].filter(Boolean).join(' + ');
  return card('Team strength from results', `A UK-only rating built from game scores where we have them (EUCS games 2024+, WUCC) and from finishing orders where we don’t (UKU Nationals, Tours, Regionals, EUCF). 1000 = an average UK ${t.division} team that season; the dashed lines show the uncertainty, which is wider when there are only placings. Not yet used in player scores.`,
    tiles([['Latest', last ? d3.format('.0f')(last.rating) : '—', last ? `${last.season}: ${ord(last.uk_rank)} of ${last.uk_n} UK ${t.division} teams` : ''], ['Best season', best ? `${ord(best.uk_rank)} in ${best.season}` : '—', best ? 'rating ' + d3.format('.0f')(best.rating) : ''], ['Evidence', last ? ev(last) || '—' : '—', 'latest season']]),
    lineChart([...Object.entries(TS || {}).filter(([k]) => k.startsWith(t.division + '|') && k !== t.division + '|' + t.team && d3.max(k && TS[k], (p) => p[1]) > 1100).map(([k, v]) => ({ name: k.split('|')[1], color: css('--grid'), w: 1, pts: v.filter((p) => L.some((r) => r.season === p[0])).map(([y, r]) => ({ x: y, y: r, r: 0, tip: [k.split('|')[1] + ' · ' + y, 'rating ' + r] })) })), { name: 'Low', color: css('--axis'), dash: '3 3', w: 1, pts: L.map((r) => ({ x: r.season, y: r.low, r: 0 })) }, { name: 'High', color: css('--axis'), dash: '3 3', w: 1, pts: L.map((r) => ({ x: r.season, y: r.high, r: 0 })) },
      { name: t.team, color: C[0], w: 2.5, pts: L.map((r) => ({ x: r.season, y: r.rating, r: r.games ? 5 : 3.5, tip: [`${t.team} · ${r.season}`, `rating ${d3.format('.0f')(r.rating)} (${d3.format('.0f')(r.low)}–${d3.format('.0f')(r.high)})`, `${ord(r.uk_rank)} of ${r.uk_n} UK ${t.division} teams`, ev(r)] })) }], { W: 1000, H: 260, legend: false, xs: L.map((r) => r.season), yDomain: [Math.min(d3.min(L, (r) => r.low) - 40, 850), Math.max(d3.max(L, (r) => r.high) + 40, 1300)] }),
    h('p', { class: 'note' }, 'Grey lines: other strong UK ' + t.division + ' teams, for comparison.'),
    (t.rating || []).some((r) => !r.comparable) ? h('p', { class: 'note' }, `Not rated in ${(t.rating || []).filter((r) => !r.comparable).map((r) => r.season).join(', ')}: that season’s results only link this team to teams with no scored games, so its rating couldn’t be compared with the rest of the UK.`) : null);
}
const teamDrill = (ev, title, L, t) => showDrill(anchorOf(ev), { title, head: ['Player', 'Seasons here', 'First', 'Last'], num: [1, 2, 3], rows: L.map((r) => ({ cells: [playerLink(r.k, r.n), r.ys.length, r.ys[0], r.ys[r.ys.length - 1]], sv: [r.n, r.ys.length, r.ys[0], r.ys[r.ys.length - 1]] })) });
// ---------- clubs (display only: Quality and team ratings never use these groupings) ----------
const FMT_COL = (f) => f === 'Beach' ? css('--c5') : f === 'Indoor' ? css('--c6') : css('--c2');
const sideGroup = (s) => s.yo ? 'Youth' : /aster/.test(s.d + ' ' + s.n) ? 'Masters' : ['Open', 'Mixed', 'Women'].includes(s.d) ? s.d : 'Other';
const sideLabel = (s) => s.lab || s.n + (s.f !== 'Grass' ? ` (${s.f.toLowerCase()})` : '') + (/aster/.test(s.d) && !/aster/.test(s.n) ? ` (${s.d})` : '');
async function clubOfTeam(teamName) { const I = await index(); const t = I.teams.find((x) => x.n === teamName && x.c); return t ? (I.clubs || []).find((c) => c.id === t.c) : null; }
function clubTree(c) {
  const fm = ['Grass', 'Beach', 'Indoor'].filter((f) => c.sides.some((s) => s.f === f));
  const root = { name: c.n, kind: 'club', children: fm.map((f) => ({ name: f, kind: 'fmt', f, children: ['Open', 'Mixed', 'Women', 'Masters', 'Youth', 'Other'].filter((g) => c.sides.some((s) => s.f === f && sideGroup(s) === g)).map((g) => ({ name: g, kind: 'grp', f,
    children: c.sides.map((s, i) => ({ s, i })).filter(({ s }) => s.f === f && sideGroup(s) === g).map(({ s, i }) => ({ name: sideLabel(s).replace(/ \((beach|indoor)\)$/, ''), kind: 'side', s, i })) })) })) };
  const H = d3.hierarchy(root); const leaves = H.leaves().length; const rowH = 22, W = 1000, Hh = Math.max(120, leaves * rowH + 20);
  d3.tree().size([Hh - 20, W - 420])(H);
  const { box, svg } = svgBox(W, Hh); const g = svg.append('g').attr('transform', 'translate(110,10)');
  g.selectAll('path').data(H.links()).join('path').attr('fill', 'none').attr('stroke', css('--axis')).attr('stroke-width', 1.2)
    .attr('d', d3.linkHorizontal().x((d) => d.y).y((d) => d.x));
  const n = g.selectAll('g.n').data(H.descendants()).join('g').attr('transform', (d) => `translate(${d.y},${d.x})`);
  n.append('circle').attr('r', (d) => d.data.kind === 'club' ? 7 : d.data.kind === 'side' ? 4.5 : 5.5).attr('fill', (d) => d.data.kind === 'club' ? css('--fg') : FMT_COL(d.data.f || (d.data.s && d.data.s.f)))
    .attr('stroke', (d) => d.data.s && d.data.s.chk ? css('--c3') : 'none').attr('stroke-width', 2);
  n.append('text').attr('x', (d) => d.children ? -10 : 9).attr('y', 4).attr('text-anchor', (d) => d.children ? 'end' : 'start')
    .style('font-weight', (d) => d.data.kind === 'side' ? 400 : 700).style('fill', (d) => d.data.kind === 'side' && d.data.s.id ? css('--c0') : css('--fg'))
    .style('cursor', (d) => d.data.kind === 'side' && d.data.s.id ? 'pointer' : null)
    .text((d) => d.data.kind === 'side' ? `${d.data.name}  ·  ${d.data.s.y0 === d.data.s.y1 ? d.data.s.y0 : d.data.s.y0 + '–' + d.data.s.y1}` + (d.data.s.chk ? '  (name link to check)' : '') : d.data.name)
    .on('click', (ev, d) => { if (d.data.kind === 'side' && d.data.s.id) location.hash = '#/t/' + enc(d.data.s.id); });
  n.filter((d) => d.data.kind === 'side').each(function (d) { onTip(d3.select(this), () => [sideLabel(d.data.s), `${d.data.s.d} · ${d.data.s.f} · seasons ${d.data.s.ys.join(', ')}`, ...(d.data.s.id ? ['Click for the team page'] : ['No team page (squad lists only)'])]); });
  box.append(legend([['Grass', FMT_COL('Grass'), 'dot'], ['Beach', FMT_COL('Beach'), 'dot'], ['Indoor', FMT_COL('Indoor'), 'dot']]));
  return box;
}
const relLine = (lab, rel) => h('p', { class: 'note' }, lab, ...rel.flatMap(([rid, rn], j) => [j ? ', ' : '', h('a', { href: '#/c/' + enc(rid) }, rn)]), ' — ', [...new Set(rel.map((r) => (r[2] || '').replace(/ \(Max, [^)]*\)$/, '')).filter(Boolean))].join('; '));
// Club page: players flowing between the club's teams season to season (each player counted once per season, on their highest team)
function clubTeamFlow(c, P, seasons, S, showBox) {
  const PAL = ['#2b56a8', '#e07b24', '#2a9d6a', '#8e5bb5', '#c2417a', '#1c9aa8', '#b8860b', '#6b7f2a', '#a0522d', '#5f6fd0'];
  const prim = (p, y) => { const ss = (p.ys[y] || []).filter((i) => S[i].f === 'Grass'); return (p.pk || []).includes(+y) || !ss.length ? null : Math.min(...ss); };
  const used = [...new Set(seasons.flatMap((y) => P.map((p) => prim(p, y)).filter((v) => v != null)))].sort((a, b) => a - b);
  const COL = Object.fromEntries(used.map((i, j) => [i, PAL[j % PAL.length]]));
  const W = 1000, nw = 14, colH = 300, top = 34, gap = 10, stub = 46;
  const X = (j) => 60 + j * ((W - 140 - nw) / Math.max(1, seasons.length - 1));
  const cols = seasons.map((y) => { const ns = used.map((i) => ({ i, y, ps: P.filter((p) => prim(p, y) === i) })).filter((n) => n.ps.length); return { y, ns, tot: d3.sum(ns, (n) => n.ps.length) }; });
  const k = (colH - gap * (d3.max(cols, (c0) => c0.ns.length) - 1)) / (d3.max(cols, (c0) => c0.tot) || 1);
  cols.forEach((col, j) => { let yy = top; col.ns.forEach((n) => { n.x = X(j); n.y = yy; n.h = n.ps.length * k; n.oy = yy; n.iy = yy; yy += n.h + gap; }); });
  const H = top + colH + 60;
  const { box, svg } = svgBox(W, H);
  const band = (x0, a0, a1, x1, b0, b1) => { const m = (x0 + x1) / 2; return `M${x0},${a0}C${m},${a0} ${m},${b0} ${x1},${b0}L${x1},${b1}C${m},${b1} ${m},${a1} ${x0},${a1}Z`; };
  const show = (title, ps) => showBox.replaceChildren(h('p', null, h('b', null, title + ` (${ps.length})`), ': ', ...ps.sort((a, b) => a.n.localeCompare(b.n)).flatMap((p, j) => [j ? ', ' : '', playerLink(p.k, p.n)])));
  cols.forEach((col, j) => {
    svg.append('text').attr('x', X(j) + nw / 2).attr('y', 14).attr('text-anchor', 'middle').style('font-weight', 700).text(col.y);
    svg.append('text').attr('x', X(j) + nw / 2).attr('y', 27).attr('text-anchor', 'middle').style('fill', css('--muted')).style('font-size', '11px').text(col.tot + ' players');
    const nxt = cols[j + 1], prv = cols[j - 1];
    col.ns.forEach((n) => {
      // outgoing: to each team next season, then a grey stub for players who left the club
      if (nxt) { nxt.ns.forEach((m) => { const ps = n.ps.filter((p) => prim(p, nxt.y) === m.i); if (!ps.length) return; const t = ps.length * k;
          const path = svg.append('path').attr('d', band(n.x + nw, n.oy, n.oy + t, m.x, m.iy, m.iy + t)).attr('fill', COL[n.i]).attr('opacity', n.i === m.i ? 0.32 : 0.62).style('cursor', 'pointer')
            .on('click', () => show(`${sideLabel(S[n.i])} ${col.y} → ${sideLabel(S[m.i])} ${nxt.y}`, ps));
          onTip(path, () => [`${sideLabel(S[n.i])} ${col.y} → ${sideLabel(S[m.i])} ${nxt.y}`, `${ps.length} player${ps.length === 1 ? '' : 's'}${n.i === m.i ? ' stayed on the team' : ' moved team inside the club'}`, CLICK]);
          n.oy += t; m.iy += t; });
        const gone = n.ps.filter((p) => prim(p, nxt.y) == null); if (gone.length) { const t = gone.length * k;
          const g = svg.append('path').attr('d', band(n.x + nw, n.oy, n.oy + t, n.x + nw + stub, n.oy + 6, n.oy + 6 + t)).attr('fill', '#555').attr('opacity', 0.45).style('cursor', 'pointer').on('click', () => show(`${sideLabel(S[n.i])} ${col.y}: not with the club in ${nxt.y}`, gone));
          onTip(g, () => [`${sideLabel(S[n.i])} ${col.y}`, `${gone.length} not on any of the club's teams in ${nxt.y} (left, took a season out, or only picked up)`, CLICK]); n.oy += t; } }
      if (prv) { const fresh = n.ps.filter((p) => prim(p, prv.y) == null); if (fresh.length) { const t = fresh.length * k; const y0 = n.y + n.h - t;
          const g = svg.append('path').attr('d', band(n.x - stub, y0 - 6, y0 - 6 + t, n.x, y0, y0 + t)).attr('fill', COL[n.i]).attr('opacity', 0.25).style('cursor', 'pointer').on('click', () => show(`New to ${sideLabel(S[n.i])} from outside the club in ${col.y}`, fresh));
          onTip(g, () => [`${sideLabel(S[n.i])} ${col.y}`, `${fresh.length} new to the club (or back after a gap)`, CLICK]); } }
      const r = svg.append('rect').attr('x', n.x).attr('y', n.y).attr('width', nw).attr('height', Math.max(1, n.h)).attr('fill', COL[n.i]).style('cursor', S[n.i].id ? 'pointer' : null).on('click', () => { if (S[n.i].id) location.hash = '#/t/' + enc(S[n.i].id); });
      onTip(r, () => [sideLabel(S[n.i]) + ' · ' + col.y, `${n.ps.length} players`, S[n.i].id ? 'Click for the team page and its own squad flow' : '']);
      if (n.h >= 11) svg.append('text').attr('x', j === cols.length - 1 ? n.x + nw + 4 : n.x - 4).attr('y', n.y + n.h / 2 + 4).attr('text-anchor', j === cols.length - 1 ? 'start' : 'end').style('font-size', '10px').style('fill', css('--muted')).text(n.ps.length);
    }); });
  box.append(legend([...used.map((i) => [sideLabel(S[i]), COL[i]]), ['Not with the club next season', '#555']]));
  return box;
}
ROUTES.c = async (id) => {
  await games();
  const I = await index(); const ix = (I.clubs || []).find((x) => x.id === id); if (!ix) throw new Error('Club not found');
  const c = (await getJSON('c/' + String(ix.b).padStart(2, '0') + '.json'))[id]; await mpMap(); const C = COL();
  const S = c.sides, P = MP ? c.players.filter((p) => mpPass(p.k)) : c.players;
  const _nc = d3.rollup(S, (v) => v.length, (s) => s.n + '|' + s.f);
  S.forEach((s) => { s.lab = s.n + (s.f !== 'Grass' ? ` (${s.f.toLowerCase()})` : '') + ((_nc.get(s.n + '|' + s.f) > 1 || (/aster/.test(s.d) && !/aster/.test(s.n))) ? ` (${s.d})` : ''); });
  const years = Object.keys(c.seasons).map(Number).sort((a, b) => a - b);
  const out = [h('div', { class: 'teamhead' }, badge({ n: c.n, lg: (I.teams.find((t) => t.c === id && t.lg) || {}).lg }, 56), h('h1', null, c.n)), mpNote(),
    ix.ind ? h('p', { class: 'mpnote' }, ix.ind === 'uni' ? 'University team: listed as a team, not a club.' : 'Team, not a club: we have not seen it play outdoor club events or joined it to a club, so it is listed as a team in its own right (indoor, beach and recreational teams are often players from several clubs). Tell Max if it belongs to a club.') : null,
    h('p', { class: 'sub' }, `${ix.ind === 'uni' ? 'University team' : ix.ind ? 'Team' : 'Club'} · ${S.length} ${ix.ind ? 'side' : 'team'}${S.length === 1 ? '' : 's'} · ${ix.f.join(', ').toLowerCase()} · ${years[0]}–${years[years.length - 1]} · ${P.length} players in the data`),
    h('p', { class: 'note' }, 'A club is the banner over its teams: each team enters events on its own, and the team pages, Quality and team ratings stay exactly as they are. Teams are grouped by name only' + (c.check ? '; the ones marked with a red ring are a name link Max still needs to confirm.' : '.'))];
  if (c.rel) out.push(relLine('Related clubs: ', c.rel));
  if (c.check) out.push(h('p', { class: 'mpnote' }, 'To confirm: ' + c.check.join(', ') + ' grouped here (or kept apart) from the name alone.'));
  const pk = P.filter((p) => p.pk), last = years[years.length - 1], lastS = c.seasons[last] || {};
  out.push(tiles([['Teams', S.length, ix.f.join(' · ')], ['Players', P.length, `${P.filter((p) => Object.keys(p.ys).length >= 3).length} with 3+ seasons at the club`], ['Players ' + last, lastS.p ?? '—', lastS.pk ? `incl. ${lastS.pk} one-event pickup${lastS.pk === 1 ? '' : 's'}` : ''],
    ['Moves between its teams', c.inner.length, 'next season on a different grass team of the club'], ['Pickup player-seasons', d3.sum(P, (p) => (p.pk || []).length), 'one event for the club, their main club elsewhere']]));
  out.push(card('The club tree', 'Every team that has played under this club’s name, by format (grass, beach, indoor) and division. Click a team for its own page.', clubTree(c)));
  // season grid: best placing per team each season; ring = the club's strongest grass team that season (team level)
  const rows = S.map((s, i) => { const cells = {};
    s.ys.forEach((y) => { const rs = c.results.filter((r) => r.s === i && r.y === y); const best = rs.filter((r) => r.p).sort((a, b) => a.p - b.p)[0]; const top = (c.seasons[y] || {}).top === i;
      const gj = rs.map((r) => _games && _games[r.e] && _games[r.e].teams[r.d + '|' + r.t] ? teLink(r.e, r.d, r.t) : null).filter(Boolean);   // game-by-game where we hold it (EUCF, WUCC, tours, Nationals): the best-placed such event
      cells[y] = { place: best ? best.p : null, sel: top, go: gj[0] || (s.id ? '#/t/' + enc(s.id) : null), tip: [sideLabel(s) + ' · ' + y, ...(rs.length ? rs.map((r) => `${r.e}: ${r.p ? ord(r.p) : 'played'}${r.fl ? ' of ' + r.fl : ''}`) : ['On a roster, no placing in the data']), ...(top ? ['Strongest team in the club this season (team level ' + c.seasons[y].lv[i] + ')'] : []), ...(gj.length ? ['click: that tournament game by game'] : [])] }; });
    return { label: sideLabel(s).length > 30 ? sideLabel(s).slice(0, 29) + '…' : sideLabel(s), go: s.id ? '#/t/' + enc(s.id) : null, cells }; });
  out.push(card('Every team, season by season', 'Best finish each season (hover for every event). The ringed circle is the club’s strongest grass team that season by team level. A dot means the team was on a roster but has no placing in the data. Click a cell for that tournament game by game where we hold it (EUCF, WUCC, European tours, Nationals), otherwise the team page.', medalGrid(rows, years, { W: 1000, labW: 230 })));
  // indoor and beach strength over time (same measure as the Beach & Indoor page; display only)
  { const IB = await getJSON('ib.json').catch(() => null);
    if (IB) for (const F of ['Indoor', 'Beach']) { const FD = IB[F]; const k = FD && FD.clubs.find((x) => x.id === id); if (!k || !Object.keys(k.mx).length) continue;
      const y0 = Object.keys(k.mx).sort()[0], xs = [...new Set(FD.clubs.flatMap((x) => Object.keys(x.mx)))].sort().filter((y) => y >= y0);
      const DV = [['Mixed', 'Mixed'], ['Open', 'Open'], ['Women', 'Women’s']];
      const series = [{ name: 'Best team (any division)', color: C[7], w: 3, pts: xs.filter((y) => k.mx[y] != null).map((y) => ({ x: y, y: k.mx[y], tip: [`${c.n} ${F.toLowerCase()} ${y}`, 'best team ' + f0(k.mx[y])] })) },
        ...DV.map(([d, l], i) => ({ name: l, color: C[i], pts: xs.filter((y) => (k.best[y] || {})[d] != null).map((y) => ({ x: y, y: k.best[y][d], tip: [`${c.n} ${F.toLowerCase()} ${l} ${y}`, f0(k.best[y][d])] })) }))].filter((s) => s.pts.length);
      const gap = F === 'Indoor' && xs.some((y) => +y < 2018) ? ' Seasons with no full indoor standings in the data (2011–13, 2015, 2018–21) are left out, so the axis jumps there.' : '';
      out.push(card(`${F} strength over time`, `The club’s best ${F.toLowerCase()} team each season by division (0–100), measured the same way as on the Beach & Indoor page: ${F === 'Indoor' ? 'nationals finishers by place, then qualifier-only teams by how far down their qualifier they finished (an estimate)' : 'nationals finish as a share of the field'}. The thick line is the best team in any division.` + gap + (Object.keys(k.mx).length === 1 ? ' Only one season so far.' : ''),
        lineChart(series, { W: 1000, H: 240, yDomain: [0, 100], legend: true, xs })));
    } }
  { const sc = await spiritCard('club:' + id, c.n); if (sc) out.push(sc); }
  // players
  const st = { y: '', s: '', pk: false, q: '' }, box = h('div'), cnt = h('p', { class: 'note' });
  const ys = (p) => Object.keys(p.ys).map(Number);
  const draw = () => { let L = P.filter((p) => (!st.y || p.ys[st.y]) && (st.s === '' || Object.entries(p.ys).some(([y, ss]) => (!st.y || y === st.y) && ss.includes(+st.s))) && (!st.pk || (p.pk || []).some((y) => !st.y || String(y) === st.y)) && (!st.q || p.n.toLowerCase().includes(st.q)));
    cnt.textContent = `${L.length} players` + (st.y ? ` in ${st.y}` : '') + '. “Pickup” = one event for this club that season, not on its published squad or kit list, with their main club elsewhere that season or on a composite side (e.g. Deep Space & Friends). Seasons before 2022 come from European/world-event squad lists and club lists (e.g. Reading kit numbers), so they’re patchier.';
    box.replaceChildren(table(['Player', 'Seasons', 'Years', st.y ? 'Team(s) ' + st.y : 'Teams played for', 'Pickup'], L.map((p) => { const yy = ys(p); const tset = st.y ? p.ys[st.y] : [...new Set(Object.values(p.ys).flat())];
      return { go: '#/p/' + enc(p.k), cells: [p.n, yy.length, yy.length ? (yy[0] === yy[yy.length - 1] ? yy[0] : yy[0] + '–' + yy[yy.length - 1]) : '—', tset.map((i) => sideLabel(S[i])).join(', ') || '—', (p.pk || []).filter((y) => !st.y || String(y) === st.y).join(', ') || ''] }; }), { num: [1], max: '34rem' })); };
  draw();
  out.push(card('Players', 'Everyone who has played for any of the club’s teams. Filter by season or team; tick “pickups only” for players who joined for a single event.',
    h('div', { class: 'controls' }, h('input', { type: 'search', placeholder: 'Filter players', oninput: (e) => { st.q = e.target.value.trim().toLowerCase(); draw(); } }),
      h('select', { onchange: (e) => { st.y = e.target.value; draw(); } }, ['', ...years.slice().reverse().map(String)].map((y) => h('option', { value: y }, y || 'All seasons'))),
      h('select', { onchange: (e) => { st.s = e.target.value; draw(); } }, [h('option', { value: '' }, 'All teams'), ...S.map((s, i) => h('option', { value: i }, sideLabel(s)))]),
      h('label', { class: 'note' }, h('input', { type: 'checkbox', onchange: (e) => { st.pk = e.target.checked; draw(); } }), ' pickups only')), cnt, box));
  // movement inside the club
  if (c.inner.length) {
    const pn = new Map(P.map((p) => [p.k, p.n]));
    const pairs = d3.rollups(c.inner.filter((m) => pn.has(m[0])), (v) => v, (m) => m[2].map((i) => sideLabel(S[i])).join(' + ') + ' → ' + m[3].map((i) => sideLabel(S[i])).join(' + ')).sort((a, b) => b[1].length - a[1].length);
    out.push(card('Moving between the club’s teams', 'Players whose grass team changed from one season to the next while staying in the club (for example from the second team to the first). These are not counted as leaving the club anywhere on the site.',
      table(['Move', 'Players', 'Who (season of the move)'], pairs.map(([k, v]) => ({ cells: [k, v.length, h('span', null, ...v.flatMap((m, j) => [j ? ', ' : '', playerLink(m[0], pn.get(m[0])), ' ' + m[1]]))] })), { num: [1], max: '26rem' })));
  }
  // club retention: who stays at the club (any of its teams) from season to season, and the squad flow at club level
  { const core = P.map((p) => ({ k: p.k, n: p.n, ys: Object.keys(p.ys).map(Number).filter((y) => !(p.pk || []).includes(y)).sort((a, b) => a - b) })).filter((r) => r.ys.length);
    const seen = years.filter((y) => core.some((r) => r.ys.includes(y)));
    if (seen.length >= 2) {
      const pairs = seen.slice(1).map((y, i) => { const a = seen[i], on = core.filter((r) => r.ys.includes(a)), back = on.filter((r) => r.ys.includes(y));
        const same = on.filter((r) => { const pa = P.find((q) => q.k === r.k); const A = new Set(pa.ys[a] || []); return (pa.ys[y] || []).some((ix) => A.has(ix)); });
        return { a, y, on: on.length, back: back.length, same: same.length }; });
      const IX = await index(), flowBox = h('div'), fromSel = h('select', { onchange: () => drawFlow() }, seen.slice(0, -1).map((y) => h('option', { value: y }, 'From ' + y)));
      let st0 = seen.length - 1; while (st0 > 0 && seen[st0] - seen[st0 - 1] <= 2 && seen.length - st0 < 8) st0--; fromSel.value = seen[st0];
      const drawFlow = () => { const yrs = seen.filter((y) => y >= +fromSel.value); flowBox.replaceChildren(squadFlow(core.map((r) => ({ ...r, ys: r.ys.filter((y) => yrs.includes(y)) })).filter((r) => r.ys.length), yrs, { index: IX })); };
      drawFlow();
      const FD = await getJSON('findings.json').catch(() => null); const lg = FD && FD.base && FD.base.retention ? FD.base.retention : null; const lastP = pairs[pairs.length - 1];
      if (lg && lastP) out.push(tiles([[`Back at the club, ${lastP.a} → ${lastP.y}`, pct(lastP.back / lastP.on), `${lastP.back} of ${lastP.on} players (any team of the club)`], ['Back on the same team', pct(lastP.same / lastP.on), 'stricter, team-level view'], ['League, all clubs', pct(lg.All), `club players from ${FD.base.lists_from} seen again anywhere`], ...['Open', 'Mixed', 'Women'].filter((d) => lg[d] != null && S.some((s) => s.d === d)).map((d) => [`League, ${d}`, pct(lg[d]), 'same season, that division'])]));
      out.push(card('Club retention: who stays at the club', 'Retention counted at club level: a player who moves from the second team to the first (or to the masters side) has stayed. The dashed line is the stricter team-level view (back on the same team). One-event pickups are left out. Seasons before 2022 come from European/world-event squads and any club lists we hold, so treat them as rough.',
        lineChart([{ name: 'Back at the club (any team)', color: C[0], w: 2.5, pts: pairs.map((d) => ({ x: d.y, y: d.on ? d.back / d.on : null, tip: [`${d.a} → ${d.y}`, `${d.back} of ${d.on} back at ${c.n}`] })) },
          { name: 'Back on the same team', color: C[7], w: 2, dash: '5 3', pts: pairs.map((d) => ({ x: d.y, y: d.on ? d.same / d.on : null, tip: [`${d.a} → ${d.y}`, `${d.same} of ${d.on} back on the same team`] })) }], { W: 1000, H: 240, yDomain: [0, 1], yFmt: d3.format('.0%'), legend: true })));
      { const gs = seen.filter((y) => P.some((p) => (p.ys[y] || []).some((i) => S[i].f === 'Grass'))); const nTeams = new Set(P.flatMap((p) => Object.values(p.ys).flat()).filter((i) => S[i].f === 'Grass')).size;
        if (gs.length >= 2 && nTeams >= 2) { const tfBox = h('div'), tfShow = h('div', { class: 'note' }, 'Click a band for the players.');
          const tfSel = h('select', { onchange: () => tfDraw() }, gs.slice(0, -1).map((y) => h('option', { value: y }, 'From ' + y)));
          tfSel.value = gs[Math.max(0, gs.length - 5)];
          const tfDraw = () => tfBox.replaceChildren(clubTeamFlow(c, P, gs.filter((y) => y >= +tfSel.value).map(String), S, tfShow)); tfDraw();
          out.push(card('Flow between the club’s teams', 'Each column is a season; each block is one of the club’s grass teams (each player counted once a season, on the first of the club’s teams they played for, in the order of the club tree). Bands show where that team’s players were the next season: same team (pale), another team in the club (bold), or not with the club (grey stub). Pale stubs coming in are players new to the club. Click a team block to open that team and its own squad flow.',
            h('div', { class: 'controls' }, tfSel), tfBox, tfShow)); } }
      out.push(card('Club squad flow', 'Everyone who played for any of the club’s teams each season, split by the year they first joined the club. Bands carry each intake into the next season, short dashed stubs are players who missed a season and came back, and the grey-to-black blocks are players who left the club. Click any part for the players.',
        h('div', { class: 'controls' }, fromSel, h('span', { class: 'note' }, ' starts at the most recent run of seasons without big gaps')), flowBox));
    } }
  // players per season by format
  const fm = ix.f; if (years.length > 1) out.push(card('Players each season', 'Distinct players on any of the club’s teams each season, split by format. Pickups included. Before 2022 the data only has squads at European/world events plus any club lists we’ve been given (Reading’s kit-number lists 2017–21), so early seasons are patchy.',
    barChart(years.map((y) => Object.assign({ x: y }, ...fm.map((f) => ({ [f]: P.filter((p) => (p.ys[y] || []).some((i) => S[i].f === f)).length })))), fm.map((f) => ({ key: f, name: f, color: FMT_COL(f) })), { W: 1000, H: 220 })));
  // results
  const rbox = h('div'), rst = { f: '' };
  const rdraw = () => rbox.replaceChildren(table(['Season', 'Event', 'Team', 'Division', 'Format', 'Finish'], c.results.filter((r) => !rst.f || r.f === rst.f).slice().reverse().map((r) => ({ go: r.s != null && S[r.s].id ? '#/t/' + enc(S[r.s].id) : null, cells: [r.y, r.e, r.t, r.d, r.f, r.p ? ord(r.p) + (r.fl ? ' / ' + r.fl : '') : '—'] })), { num: [0], max: '30rem' }));
  rdraw();
  out.push(card('All results', null, fm.length > 1 ? h('div', { class: 'controls' }, h('select', { onchange: (e) => { rst.f = e.target.value; rdraw(); } }, ['', ...fm].map((f) => h('option', { value: f }, f || 'All formats')))) : null, rbox));
  return out;
};
ROUTES.t = async (id) => {
  await games();
  const ix0 = (await index()).teams.find((x) => x.id === id); if (!ix0) throw new Error('Team not found');
  const t0 = (await getJSON('t/' + String(ix0.b).padStart(2, '0') + '.json'))[id]; const C = COL(); await mpMap();
  const t = MP ? { ...t0, grid: (t0.grid || []).filter((g) => mpPass(g.k)) } : t0;
  const S = (t.seasons || []).slice().sort((a, b) => a.year - b.year), res = t.results || [];
  const majors = res.filter((r) => r.place === 1 && MAJOR.has(r.kind));
  const ret = S.filter((s) => s.retention != null);
  const slug = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const ix = (await index()).teams.find((x) => x.id === id) || { n: t.team };
  const I0 = await index(); const _club = ix0.c ? (I0.clubs || []).find((x) => x.id === ix0.c) : null; const _sibs = _club ? I0.teams.filter((x) => x.c === _club.id && x.id !== id) : [];
  const out = [h('div', { class: 'teamhead' }, badge(ix, 56), h('h1', null, t.team)), mpNote(), _club && _club.rel ? relLine('Related: ', _club.rel) : null, _club && _club.s > 1 ? h('p', { class: 'note' }, 'Part of ', h('a', { href: '#/c/' + enc(_club.id) }, h('b', null, _club.n + ' (club view →)')), _sibs.length ? ' · other teams: ' : '', ..._sibs.slice(0, 12).flatMap((x, i) => [i ? ', ' : '', h('a', { href: '#/t/' + enc(x.id) }, x.n + (x.d !== t.division ? ' (' + x.d + ')' : ''))]), _sibs.length > 12 ? ` and ${_sibs.length - 12} more` : '') : null, h('p', { class: 'sub' }, `${t.division} · ` + (t.history_only ? ((t.results || []).length ? `results ${t.first_year}–${t.last_year}` : `squad lists ${t.first_year}–${t.last_year}`) + ((t.grid || []).length ? ' (earlier seasons only)' : ' (no rosters in the data yet)') : `rosters ${t.first_year}–${t.last_year}, results from ${d3.min(res, (r) => r.year) ?? t.first_year}`)),
    tiles([['Seasons with rosters', t.history_only ? '—' : new Set((t.grid || []).flatMap((r) => Object.keys(r.cells))).size], ['Players used', MP ? (t.grid || []).length : t.players_used ?? '—', MP ? (MP === 'F' ? 'FMP' : 'MMP') + ' players on the rosters' : 'everyone who played at least once'], ['Average retention', ret.length ? pct(d3.mean(ret, (s) => s.retention)) : '—', 'of last season’s core roster back'],
      ['Major titles', majors.length, majors.length ? d3.rollups(majors, (v) => v.length, (r) => r.kind).map(([k, n]) => n + '× ' + k).join(', ') : 'Nationals, EUCF, WUCC, Elite Invite, masters worlds'], ['Podiums', res.filter((r) => r.place && r.place <= 3).length, 'all competitions in the data']]),
    card('Honours by competition', 'Every finish we have, by competition and season. Gold, silver and bronze mark medals; a number is the place. Hover for the events; click a cell for that tournament game by game where we hold it, otherwise the competition.', honours(res, { compGo: (k) => slug(k), teamOf: t.team, div: t.division }))];
  if (t.rating && t.rating.some((r) => r.comparable)) out.push(ratingCard(t, (await getJSON('trends.json')).ratings_ts));
  if (t.eucs && t.eucs.length) out.push(eucsCard(t.eucs, (await getJSON('trends.json')).eucs_uk, t.team, t.division));
  if (t.history_only && !(t.grid || []).length) return out;
  if (t.history_only) { out.push(whoPlayed(t, C)); return out; }
  // results
  const evPts = S.flatMap((s) => (s.events || []).map((e) => ({ x: s.year, y: e.pct, tip: [e.event, `${ord(e.place)}${e.field ? ' of ' + e.field : ''} · percentile ${f0(e.pct)}`], fill: MEDAL(e.place) || C[0], r: 4 })));
  out.push(card('Results each season', 'Each dot is an event: finish as a percentile of the field (100 = won it). The line is the season average.',
    lineChart([{ name: 'Season average', color: C[0], w: 2.5, pts: S.map((s) => ({ x: s.year, y: s.mean_percentile, tip: ['Season ' + s.year, 'average ' + f0(s.mean_percentile)] })) }, { name: 'Events', color: C[7], line: false, pts: evPts }], { yDomain: [0, 100], legend: false, W: 1000, H: 260 })));
  // retention and stay
  const ALLY = [...new Set((t.grid || []).flatMap((r) => Object.keys(r.cells).map(Number)))].sort((a, b) => a - b);
  let core = (t.grid || []).map((r) => ({ n: r.n, k: r.k, ys: ALLY.filter((y) => r.cells[y] === 'team' || r.cells[y] === 'hist') })).filter((r) => r.ys.length);
  const ycount = (y) => core.filter((r) => r.ys.includes(y)).length, ymed = d3.median(ALLY.map(ycount).filter((n) => n)) || 0;
  const thin = ALLY.filter((y) => ycount(y) && ycount(y) < Math.max(8, 0.4 * ymed));   // incomplete older rosters (e.g. one name known)
  const seen = ALLY.filter((y) => ycount(y) && !thin.includes(y));
  core.forEach((r) => { r.ys = r.ys.filter((y) => !thin.includes(y)); }); core = core.filter((r) => r.ys.length);
  const streak = (r, y) => { let n = 0, i = seen.indexOf(y); while (i >= 0 && r.ys.includes(seen[i])) { n++; i--; } return n; };
  const ten = seen.map((y) => { const on = core.filter((r) => r.ys.includes(y)); const c = [0, 0, 0, 0, 0]; on.forEach((r) => c[Math.min(5, streak(r, y)) - 1]++); return { x: y, a: c[0], b: c[1], c: c[2], d: c[3], e: c[4] }; });
  const coh = seen.slice(0, -1).map((y0, i) => { const g = core.filter((r) => r.ys[0] === y0); return { name: (y0 === seen[0] ? y0 + ' roster' : y0 + ' intake') + ` (${g.length})`, color: C[i % 8], n: g.length, pts: seen.filter((y) => y >= y0).map((y) => ({ x: y, y: g.length ? g.filter((r) => r.ys.includes(y)).length / g.length : null, tip: [(y0 === 2022 ? 'On the 2022 roster' : 'Joined ' + y0), `${y}: ${g.filter((r) => r.ys.includes(y)).length} still here`] })) }; }).filter((c) => c.n >= 3);
  const TR = await getJSON('trends.json');
  const lg = TR.retention.years.map((y, i) => ({ x: y, y: TR.retention.all[i] }));
  const stays = core.map((r) => r.ys.length);
  out.push(card('Retention and how long players stay', 'Left: share of the previous season’s squad that came back, against the whole league from 2023 (dashed). Right: each squad split by how many seasons in a row each player has been on it. Seasons before 2022 come from older rosters and kit lists' + (thin.length ? `; ${thin.join(', ')} left out (too few names known)` : '') + '. Click any point or bar for the players.',
    tiles([['Average stay', stays.length ? f1(d3.mean(stays)) + ' seasons' : '—', `seasons per player, ${seen[0] || ''}–${seen[seen.length - 1] || ''}`], ['Long-stayers', core.length ? pct(core.filter((r) => r.ys.length >= 3).length / core.length) : '—', '3+ core seasons'], ['Same core in ' + (seen[seen.length - 1] || ''), ten.length ? pct((ten[ten.length - 1].c + ten[ten.length - 1].d + ten[ten.length - 1].e) / Math.max(1, d3.sum(Object.values(ten[ten.length - 1]).slice(1)))) : '—', 'of the roster in their 3rd+ season in a row']]),
    h('div', { class: 'grid2' },
      lineChart([{ name: t.team, color: C[0], w: 2.5, pts: seen.slice(1).map((y, i) => { const p = core.filter((r) => r.ys.includes(seen[i])), b = p.filter((r) => r.ys.includes(y)); return { x: y, y: p.length ? b.length / p.length : null, tip: [`${seen[i]} → ${y}`, `${b.length} of ${p.length} came back`], onclick: (ev) => teamDrill(ev, `${t.team}: back from ${seen[i]} for ${y}`, b, t) }; }) }, { name: 'All teams (2023+)', color: C[7], dash: '4 3', pts: lg }], { yDomain: [0, 1], yFmt: pct, xs: seen.slice(1), W: 520 }),
      barChart(ten, [['a', '1st season', C[2]], ['b', '2nd', C[0]], ['c', '3rd', C[5]], ['d', '4th', C[1]], ['e', '5th+', C[3]]].map(([k, n, c]) => ({ key: k, name: n, color: c })), { W: 520, onClick: (d, k, ev) => { const n = 'abcde'.indexOf(k.key) + 1; teamDrill(ev, `${t.team} ${d.x}: ${k.name.replace('+', ' or more')} season in a row`, core.filter((r) => r.ys.includes(d.x) && Math.min(5, streak(r, d.x)) === n), t); } }))));
  if (seen.length >= 2) {
    const IX = await index(), flowBox = h('div'), noteEl = h('p', { class: 'note' });
    const fromSel = h('select', { onchange: () => drawFlow() }, seen.slice(0, -1).map((y) => h('option', { value: y }, 'From ' + y)));
    let st0 = seen.length - 1; while (st0 > 0 && seen[st0] - seen[st0 - 1] <= 2 && seen.length - st0 < 8) st0--; fromSel.value = seen[st0];
    const drawFlow = () => { const yrs = seen.filter((y) => y >= +fromSel.value);
      const rows = core.map((r) => ({ ...r, ys: r.ys.filter((y) => yrs.includes(y)), ev: ((t.grid || []).find((g) => g.k === r.k) || {}).ev })).filter((r) => r.ys.length);
      noteEl.textContent = `Each season’s squad, split by the year players joined (${yrs[0]} includes anyone who joined earlier). Bands carry each intake into the next season, short dashed stubs are players who missed a season and came back, and the grey-to-black blocks are players who left. Click any part for the players.`;
      flowBox.replaceChildren(squadFlow(rows, yrs, { index: IX })); };
    drawFlow();
    out.push(card('Squad flow', null, noteEl, h('div', { class: 'controls' }, fromSel, h('span', { class: 'note' }, ' starts at the most recent run of seasons without big gaps; older seasons come from incomplete rosters')), flowBox));
  }
  // where from / where to: from the same squads as the squad flow (back to the earliest season we have)
  if (seen.length >= 2) {
    const G0 = new Map((t.grid || []).map((g) => [g.k, g]));
    const before = (r, y) => r.ys.some((x) => x < y), prevOf = (y) => seen[seen.indexOf(y) - 1], nextOf = (y) => seen[seen.indexOf(y) + 1];
    const srcOf = (r, y) => { const g = G0.get(r.k) || {}, o = g.oth || {}, p = prevOf(y);
      if (before(r, y)) return 'Back after a gap';
      for (let x = y - 1; x >= (p ?? y - 1); x--) if (o[x]) return o[x];
      const earlier = Object.keys(o).map(Number).filter((x) => x < y).sort((a, b) => b - a)[0];
      return earlier ? o[earlier] + ' (earlier)' : 'New to the data'; };
    const dstOf = (r, y) => { const g = G0.get(r.k) || {}, o = g.oth || {}, n = nextOf(y);
      if (r.ys.some((x) => x > y)) return 'Back later';
      for (let x = y + 1; x <= (n ?? y + 1); x++) if (o[x]) return o[x];
      const later = Object.keys(o).map(Number).filter((x) => x > y).sort((a, b) => a - b)[0];
      return later ? o[later] + ' (later)' : 'Not seen since'; };
    const ysel = h('select'), inB = h('div'), outB = h('div');
    const pie = (L, f, title) => { const G = d3.groups(L, f).map(([k, v]) => ({ label: k, v: v.length, color: /New to|Not seen/.test(k) ? css('--axis') : k.startsWith('Back') ? C[5] : null, tip: [k, v.map((r) => r.n + (r.d ? ' (' + r.d + ')' : '')).join(', ')], onclick: (ev) => peopleDrill(ev, `${title}: ${k} (${v.length})`, v.map((r) => ({ k: r.k, n: r.n, d: r.d || '' }))) }));
      return G.length ? donut(G, { W: 520, R: 80, max: 9, centreLab: 'players', otherClick: (ev, rest) => teamDrill(ev, `${title}: other clubs`, L.filter((r) => rest.some((d) => d.label === f(r))), t) }) : h('p', { class: 'note' }, 'Nobody.'); };
    const FL = ((await flows()) || {})[id];   // one origin / destination rule for the whole site (model/team_flows.py): a club team wins over hats, sessions, GB or university
    const flCat = (y, side, k) => { const Y = FL && FL[String(y)]; if (!Y) return null; for (const [cat, L] of Object.entries(Y[side])) if (L.some((r) => r[0] === k)) return cat; return null; };
    const flDet = (y, side, k) => { const Y = FL && FL[String(y)]; if (!Y) return ''; for (const L of Object.values(Y[side])) { const r = L.find((r) => r[0] === k); if (r) return r[2]; } return ''; };
    const drawIO = () => { const y = +ysel.value, p = prevOf(y);
      const joined = core.filter((r) => r.ys.includes(y) && !r.ys.includes(p)), left = core.filter((r) => r.ys.includes(p) && !r.ys.includes(y));
      const sf = (r) => flCat(y, 'in', r.k) || srcOf(r, y).replace('New to the data', 'New to our data'), df = (r) => flCat(y, 'out', r.k) || dstOf(r, p).replace('Not seen since', 'Not seen again');
      inB.replaceChildren(h('h3', null, `Joined for ${y} (${joined.length})`), pie(joined.map((r) => ({ ...r, d: flDet(y, 'in', r.k) })), sf, `Joined for ${y}`));
      outB.replaceChildren(h('h3', null, `Left after ${p} (${left.length})`), pie(left.map((r) => ({ ...r, d: flDet(y, 'out', r.k) })), df, `Left after ${p}`)); };
    ysel.replaceChildren(...seen.slice(1).reverse().map((y) => h('option', { value: y }, y))); ysel.onchange = drawIO; drawIO();
    out.push(card('Where players came from and went', 'Same squads as the squad flow above. Joined: where each new player came from (a club team within three years wins over hats, sessions, GB or university; same rule as the chart below). Left: where they went next. Click a slice for the players.', h('div', { class: 'controls' }, ysel), h('div', { class: 'grid2' }, inB, outB)));
    // squad strength over time, from the same squads
    const G1 = (y) => core.filter((r) => r.ys.includes(y));
    const pts = (f, fmt) => seen.map((y) => { const v = f(y); return { x: y, y: v, tip: [String(y), fmt(v)] }; });
    const gbN = (y) => G1(y).filter((r) => ((G0.get(r.k) || {}).gb || []).some((g) => g <= y && g > y - 4)).length;
    const expA = (y) => d3.mean(G1(y), (r) => r.ys.filter((x) => x < y).length) || 0;
    const q15 = S.filter((x) => x.top15 != null).map((x) => ({ x: x.year, y: x.top15, tip: [String(x.year), f0(x.top15)] }));
    out.push(card('Squad strength over time', `From the same squads as the squad flow (${seen[0]}–${seen[seen.length - 1]}). Squads before 2022 come from older rosters and kit lists, so treat early values as rough. Top-15 quality needs 2022+ player scores.`, h('div', { class: 'grid2' },
      h('div', null, h('h3', null, 'Squad size'), lineChart([{ name: 'Squad size', color: C[0], pts: pts((y) => G1(y).length, (v) => v + ' players') }], { W: 520, H: 200, legend: false, xs: seen })),
      h('div', null, h('h3', null, 'GB players (in a GB squad in the last 4 seasons)'), lineChart([{ name: 'GB players', color: C[1], pts: pts(gbN, (v) => v + ' players') }], { W: 520, H: 200, legend: false, xs: seen })),
      h('div', null, h('h3', null, 'Experience (average earlier seasons on this squad)'), lineChart([{ name: 'Experience', color: C[2], pts: pts(expA, (v) => f1(v) + ' seasons') }], { W: 520, H: 200, legend: false, xs: seen })),
      (() => { const sc = (y, i) => { const v = G1(y).map((r) => ((G0.get(r.k) || {}).sc || {})[y]).filter((x) => x && x[i] != null).map((x) => x[i]).sort((a, b) => b - a).slice(0, 15); return v.length >= 5 ? d3.mean(v) : null; };
        const ser = [['Quality', C[0], 0], ['Results quality', C[5], 1], ['Standing', C[3], 2]].map(([nm, c, i]) => ({ name: nm, color: c, dash: i === 1 ? '5 3' : null, pts: seen.map((y) => ({ x: y, y: sc(y, i), tip: [`${y}: top 15 by ${nm.toLowerCase()}`, f0(sc(y, i))] })).filter((p) => p.y != null) })).filter((x) => x.pts.length);
        return ser.length ? h('div', null, h('h3', { class: 'hasinfo', 'data-tip': JSON.stringify(['Top-15 averages', 'Average of the 15 best players on the squad that season (needs 5+ scored players; scores start in 2022). Standing = career score, so it lags behind a quick rise.']) }, 'Top-15: quality, results quality and standing ⓘ'), lineChart(ser, { W: 520, H: 220, yDomain: [0, 100], xs: seen })) : (q15.length ? h('div', null, h('h3', null, 'Top-15 individual quality'), lineChart([{ name: 'Top-15 quality', color: C[3], pts: q15 }], { W: 520, H: 200, legend: false, yDomain: [0, 100] })) : null); })())));
  }
  out.push(whoPlayed(t, C));
  return out;
};

// team page: who played when, including earlier seasons from the history layer
function whoPlayed(t, C) {
  const YRS = [...new Set([...(t.hist_years || []), ...((t.seasons || []).length ? [2022, 2023, 2024, 2025, 2026] : []), ...(t.unnamed || []).map((u) => u.y)])].sort((a, b) => a - b);
  const cell = (c, ev) => c === 'team' ? { color: C[0], op: ev <= 1 ? 0.55 : 1 } : c === 'hist' ? { color: C[0], op: 0.45 } : c === 'squad' ? { color: C[0], op: 0.25 } : c === 'training' ? { color: C[2], op: 0.8 } : c && c.startsWith('other:') ? { color: C[7], op: 0.35 } : null;
  const G = (t.grid || []).slice().sort((a, b) => a.first - b.first || b.seasons - a.seasons || a.n.localeCompare(b.n));
  // names on a squad list with no full name: shown here only, no profile
  const UN = d3.rollups(t.unnamed || [], (v) => v.map((u) => u.y), (u) => u.n).map(([n, ys]) => ({ label: n + ' (name unknown)', go: null, cells: Object.fromEntries(ys.map((y) => [y, { color: C[7], op: 0.6, tip: [n + ' · ' + y, 'On the squad list by nickname or first name only; no profile until the full name is known'] }])) }));
  return card('Who played when', `${G.length} players${UN.length ? ` (plus ${UN.length} listed by nickname only, at the bottom)` : ''}. Solid = core roster (lighter if one event), pale = played but not at roster-locked events, green = training player, grey = with another club that season. Seasons before 2022 come from older rosters and kit lists, so they're less complete. Click a name for their profile.`,
    h('div', { class: 'tbox', style: 'max-height:40rem' }, presenceGrid(G.map((r) => ({ label: r.n, go: '#/p/' + enc(r.k), cells: Object.fromEntries(Object.entries(r.cells).map(([y, c]) => { const v = cell(c, (r.ev || {})[y] || 0); return [y, v && { ...v, tip: [r.n + ' · ' + y, c.startsWith('other:') ? 'With ' + c.slice(6) : c === 'team' ? ((r.ev || {})[y] || 0) + ' events (core roster)' : c === 'squad' ? 'Played, not at locked events' : c === 'hist' ? 'On the squad (earlier season: roster or kit list)' : 'Training player'] }]; }).filter(([, v]) => v)) })).concat(UN), YRS)));
}

// ---------- GB squads ----------
ROUTES.gb = async () => {
  const I = await index(); const C = COL();
  const FAM = [['Senior', 'Grass senior (EUC + WUGC/WUC)'], ['World Games', 'World Games'], ['U24', 'U24'], ['U20', 'U20 (Euros + Worlds)'], ['U17', 'U17'], ['Masters', 'Masters (Euros + Worlds)'], ['Beach', 'Beach'], ['Indoor', 'Indoor']];
  const st = { fam: 'Senior' }; const cbox = h('div'), ybox = h('div');
  const startOf = (l) => +String(l).slice(0, 4);
  const famSel = h('div', { class: 'seg famseg' }, FAM.filter(([f]) => (I.gbc || []).some((c) => c.fam === f)).map(([f, l]) => h('button', { class: f === st.fam ? 'on' : '', onclick: (e) => { st.fam = f; famSel.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === e.currentTarget)); draw(); } }, l.replace(/ \(.*\)$/, ''))));
  // one row per division, one column per cycle: Euros finish then Worlds finish, coloured by medal; click a cell for that cycle
  const cycleGrid = (rows) => {
    const cols = [...new Set(rows.flatMap((r) => r.cyc.map((c) => String(c[0]))))].sort((a, b) => startOf(a) - startOf(b));
    const labW = 150, cw = 104, rh = 58, W = labW + cols.length * cw + 8, H = 30 + rows.length * rh;
    const { box, svg } = svgBox(W, H); box.classList.add('cyclegrid'); box.style.maxWidth = (W * 1.15) + 'px';
    cols.forEach((c, j) => svg.append('text').attr('x', labW + j * cw + cw / 2).attr('y', 16).attr('text-anchor', 'middle').style('fill', css('--fg')).style('font-weight', 600).text(c));
    rows.forEach((r, i) => { const y = 26 + i * rh;
      svg.append('text').attr('x', labW - 10).attr('y', y + rh / 2 + 4).attr('text-anchor', 'end').style('fill', css('--fg')).style('font-weight', 600).style('cursor', 'pointer').text(r.label).on('click', () => { location.hash = '#/gc/' + enc(r.id); });
      cols.forEach((c, j) => { const cy = r.cyc.find((x) => String(x[0]) === c); const x0 = labW + j * cw;
        const g = svg.append('g').style('cursor', cy ? 'pointer' : null).on('click', () => { if (cy) location.hash = '#/gc/' + enc(r.id) + '/' + enc(c); });
        g.append('rect').attr('x', x0 + 3).attr('y', y + 3).attr('width', cw - 6).attr('height', rh - 8).attr('rx', 8).attr('fill', cy ? css('--panel2') || css('--grid') : 'none').attr('stroke', cy ? css('--line') : 'none');
        if (!cy) return;
        const [, e, w, n] = cy; const dot = (cx, p, lab) => { g.append('circle').attr('cx', cx).attr('cy', y + rh / 2 - 6).attr('r', 12).attr('fill', MEDAL(p) || css('--panel')).attr('stroke', p ? (MEDAL(p) ? 'none' : css('--axis')) : css('--grid')).attr('stroke-dasharray', p ? null : '2 2');
          g.append('text').attr('x', cx).attr('y', y + rh / 2 - 2).attr('text-anchor', 'middle').style('font-size', '11px').style('font-weight', 700).style('fill', MEDAL(p) ? '#222' : css('--fg')).text(p ?? '–');
          g.append('text').attr('x', cx).attr('y', y + rh - 10).attr('text-anchor', 'middle').style('font-size', '9px').style('fill', css('--muted')).text(lab); };
        if (r.paired) { dot(x0 + cw / 2 - 20, e, 'Euros'); dot(x0 + cw / 2 + 20, w, 'Worlds'); }
        else dot(x0 + cw / 2, e ?? w, r.single);
        onTip(g.select('rect'), () => r.paired ? [`${r.label} · ${c} cycle`, `Euros: ${e ? ord(e) : '—'} · Worlds: ${w ? ord(w) : '—'}`, `${n} players across the cycle`, CLICK] : [`${r.label} · ${r.single} ${c}`, `Finish: ${(e ?? w) ? ord(e ?? w) : '—'}`, `${n} players`, CLICK]); }); });
    return box; };
  const draw = () => {
    const rows = (I.gbc || []).filter((c) => c.fam === st.fam).map((c) => ({ id: c.id, label: c.n.replace(/^GB (U\d+ |Beach |Indoor |World Games )?/, '').replace(/^Senior /, ''), cyc: c.cyc, paired: c.lines.length > 1, single: /World Games/.test(c.n) ? 'World Games' : /Indoor/.test(c.n) ? 'Indoor Euros' : /U17/.test(c.n) ? 'U17 Euros' : /U24/.test(c.n) ? 'U24 Worlds' : /Beach/.test(c.n) ? (c.lines[0].includes('euro') ? 'Euro Beach' : 'Beach Worlds') : /Master/.test(c.n) ? (c.lines[0].includes('euro') ? 'Euro Masters' : 'Masters Worlds') : 'Euros' }))
      .sort((a, b) => ['Open', 'Women', 'Mixed'].indexOf(a.label) - ['Open', 'Women', 'Mixed'].indexOf(b.label) || a.label.localeCompare(b.label));
    // how each cycle went across the divisions
    const cols = [...new Set(rows.flatMap((r) => r.cyc.map((c) => String(c[0]))))].sort((a, b) => startOf(a) - startOf(b));
    const summ = cols.slice(-4).reverse().map((c) => { const xs = rows.map((r) => [r.label, r.cyc.find((x) => String(x[0]) === c)]).filter(([, x]) => x); const med = xs.filter(([, x]) => (x[1] && x[1] <= 3) || (x[2] && x[2] <= 3));
      return h('li', null, h('b', null, c + ': '), xs.map(([l, x]) => `${l} ${[x[1], x[2]].filter((v) => v != null).map(ord).join(' / ') || '—'}`).join(' · '), med.length ? h('span', { class: 'muted' }, ` — medals for ${med.map(([l]) => l).join(', ')}`) : ''); });
    const single = rows.length && rows.every((r) => !r.paired);
    cbox.replaceChildren(...[single ? h('p', { class: 'note' }, `${rows[0].single} is a single tournament, not a Euros + Worlds cycle: each column is one edition.`) : null, rows.length ? h('div', { class: 'chartwide' }, cycleGrid(rows)) : h('p', { class: 'note' }, 'No cycles here.'), rows.length ? h('ul', { class: 'cycsum' }, summ) : null].filter(Boolean));
    const lines = I.gb.filter((g) => { const n = g.n; return st.fam === 'Senior' ? /WUGC|EUC/.test(n) && !/U\d|Beach|Master|Indoor/.test(n) : st.fam === 'World Games' ? /World Games/.test(n) : st.fam === 'U20' ? /U20/.test(n) : st.fam === 'U17' ? /U17/.test(n) : st.fam === 'U24' ? /U24/.test(n) : st.fam === 'Masters' ? /Master/.test(n) && !/Beach/.test(n) : st.fam === 'Beach' ? /Beach/.test(n) : /Indoor/.test(n); });
    const years = [...new Set(lines.flatMap((g) => g.ed.map((e) => e[0])))].sort((a, b) => a - b);
    ybox.replaceChildren(lines.length ? medalGrid(lines.map((g) => ({ label: g.n.replace(/^GB /, ''), go: '#/g/' + enc(g.id), cells: Object.fromEntries(g.ed.map(([y, p]) => [y, { place: p, go: '#/g/' + enc(g.id) + '/' + y, tip: [g.n + ' ' + y, p ? ord(p) : 'no placing'] }])) })), years, { labW: 210 }) : h('p', { class: 'note' }, 'No squads.'));
  };
  draw();
  return [h('h1', null, 'GB squads'), h('p', { class: 'sub' }, 'How each GB programme has done, cycle by cycle. A cycle is a Euros followed by the next Worlds (e.g. 2023 EUC + 2024 WUC). A dash means no event: the 2020 Worlds were cancelled (COVID), so the 2019 cycle has Euros only. Pick a format, read across a row for one division’s story, read down a column to compare divisions in the same cycle. Click any cycle for its squads, crossover and players.'),
    card(null, null, famSel, cbox),
    card('Every squad, year by year', 'The same format, one circle per tournament. Click a row to follow that squad over time, a circle for that year’s squad.', ybox),
    card('GB as a whole', 'Who comes through the youth squads, who stays in the sport, where they play, and whether starting young predicts making a senior grass, beach or indoor squad.', h('div', { class: 'controls' }, h('a', { class: 'btn primary', href: '#/programme' }, 'Open the GB programme →'), h('a', { class: 'btn', href: '#/pathway' }, 'Pathway flow →'))),
    (() => { const grp = (n) => /Master/.test(n) ? 'Masters' : /U17/.test(n) ? 'U17' : /U20/.test(n) ? 'U20' : /U24/.test(n) ? 'U24' : /Beach|Indoor/.test(n) ? null : 'Senior';
      const gsel = h('select', null, ['Senior', 'U24', 'U20', 'U17', 'Masters'].map((g) => h('option', { value: g }, g))), gbox = h('div');
      const drawG = () => { const L = I.gb.filter((g) => grp(g.n) === gsel.value && (g.cs || []).length);
        gbox.replaceChildren(L.length ? lineChart(L.map((g, i) => ({ name: g.n.replace(/^GB /, ''), color: COL()[i % 8], w: 2.5, bridge: true, pts: g.cs.map(([y, v]) => ({ x: y, y: v, r: 5, tip: [g.n + ' ' + y, 'club strength ' + f0(v)], go: '#/g/' + enc(g.id) + '/' + y })) })), { W: 1000, H: 280, labels: true, yDomain: [0, 100] }) : h('p', { class: 'note' }, 'No club data for these squads.')); };
      gsel.onchange = drawG; drawG();
      return card('GB squad strength over time', 'Average results-based strength of the clubs each squad’s players were on that year (0–100, UK average club = 50), by squad level. Covers squads where we know players’ clubs, mostly 2014 on. Click a point for the squad; each squad page also shows what happened to its players afterwards.', h('div', { class: 'controls' }, gsel), gbox); })(),
    card('Most-capped players', 'By number of GB squads in the data (all levels).', await capsTable())];
};
// ---------- GB pathway: U17 -> U20 -> U24 -> Senior -> Masters as a flow ----------
ROUTES.pathway = async () => {
  const D = await getJSON('gbpath.json'); const I = await index(); const C = COL();
  const pInfo = new Map(I.players.map((p) => [p.k, p]));
  const MAIN = D.stages, SCOL = { U17: C[1], U20: C[6], U24: C[2], Senior: C[0], Masters: C[5] };
  const LAB = { U17: 'U17', U20: 'U20', U24: 'U24', Senior: 'Senior (EUC, WUGC, World Games)', Masters: 'Masters (incl. beach masters)' };
  const P = D.players.map(([k, n, sq, oth]) => { const first = {}; sq.forEach(([s, y]) => { if (!(s in first)) first[s] = y; });
    return { k, n, sq, oth, first, stages: MAIN.filter((s) => s in first), y0: d3.min(sq, (x) => x[1]), divs: new Set(sq.map((x) => (x[2].match(/(Open|Women|Mixed)$/) || [])[1]).filter(Boolean)) }; });
  const st = { era: '', div: '' };
  const ERAS = [['', 'All years'], ['2010-2014', 'First GB squad 2010–14'], ['2015-2019', 'First GB squad 2015–19'], ['2020-2026', 'First GB squad 2020–26']];
  const pathTxt = (p) => p.stages.slice().sort((a, b) => p.first[a] - p.first[b] || MAIN.indexOf(a) - MAIN.indexOf(b)).map((s) => `${s} ${p.first[s]}`).join(' → ');
  const squads = (p) => p.sq.map(([s, y, t, pl]) => `${t.replace(/^GB /, '')} ${y}${pl ? ' (' + ord(pl) + ')' : ''}`).join('; ');
  const rowsFor = (L) => L.slice().sort((a, b) => b.stages.length - a.stages.length || a.y0 - b.y0).map((p) => { const e = pInfo.get(p.k) || {};
    return { cells: [playerLink(p.k, p.n), pathTxt(p) || '—', squads(p), [...new Set(p.sq.map((x) => x[4]).filter(Boolean))].join(', ') || '—', p.oth || '', e.y ? `${e.t || '—'} (${e.y})` : '—'], sv: [p.n, p.stages.length, null, null, p.oth ? 1 : 0, e.y] }; });
  const HEAD = ['Player', 'Pathway (first season at each level)', 'Every GB squad', 'Clubs at the time', 'Also played for', 'Latest club'];
  const open = (ev, title, note, L) => showDrill(anchorOf(ev), { title, note, sum: [['Players', L.length], ['Reached Senior', L.filter((p) => 'Senior' in p.first).length], ['Also another nation', L.filter((p) => p.oth).length]], head: HEAD, num: [], rows: rowsFor(L) });
  const box = h('div'), side = h('div', { class: 'controls' }), sumBox = h('div'), info = h('p', { class: 'note pathinfo' }), jbox = h('div');
  const ECOL = { U17: '#e07b24', U20: '#8e5bb5', U24: '#2a9d6a', Senior: '#2b56a8', Masters: '#c2417a' };   // entry colours, kept all the way through
  const IX = (s) => MAIN.indexOf(s);
  const draw = () => {
    const L = P.filter((p) => (!st.era || (p.y0 >= +st.era.slice(0, 4) && p.y0 <= +st.era.slice(5))) && (!st.div || p.divs.has(st.div)));
    const J = L.filter((p) => p.stages.length);
    J.forEach((p) => { p.seq = p.stages; p.entry = p.seq[0];   // levels in order of seniority; the entry level is the lowest reached
      const chron = p.stages.slice().sort((a, b) => p.first[a] - p.first[b] || IX(a) - IX(b)); p.back = chron.some((s, i) => i && IX(s) < IX(chron[i - 1])); });
    // groups
    const grp = (f) => { const m = new Map(); J.forEach((p) => f(p).forEach((key) => { if (!m.has(key.id)) m.set(key.id, Object.assign(key, { ps: [] })); m.get(key.id).ps.push(p); })); return [...m.values()]; };
    const links = grp((p) => p.seq.slice(1).map((b, j) => ({ id: p.entry + '|' + p.seq[j] + '|' + b, e: p.entry, a: p.seq[j], b })));
    links.forEach((l) => { l.skip = IX(l.b) > IX(l.a) + 1; });
    const stops = grp((p) => p.seq[p.seq.length - 1] === 'Masters' ? [] : [{ id: p.entry + '|' + p.seq[p.seq.length - 1], e: p.entry, s: p.seq[p.seq.length - 1] }]);
    const tot = Object.fromEntries(MAIN.map((s) => [s, J.filter((p) => s in p.first).length]));
    // geometry: each level bar is stacked by where its players entered GB (earliest entry level at the top), in the entry colours.
    // Inside each coloured block: arriving from the level below first, then skips arriving from underneath;
    // leaving: up one level first, then skips (which drop to the lanes underneath), then the grey-to-black "stopped" band.
    const W = 1000, nw = 16, colH = 300, k = colH / (d3.max(Object.values(tot)) || 1), top = 40;
    const X = (i) => 60 + i * ((W - 170 - nw) / (MAIN.length - 1));
    const node = Object.fromEntries(MAIN.map((s, i) => [s, { s, x: X(i), y: top + (colH - tot[s] * k) / 2, h: tot[s] * k }]));
    links.forEach((l) => { l.t = l.ps.length * k; }); stops.forEach((t) => { t.t = t.ps.length * k; });
    const segs = [];
    MAIN.forEach((s) => { let y = node[s].y;
      MAIN.forEach((e) => { const ps = J.filter((p) => p.entry === e && s in p.first); if (!ps.length) return;
        const g = { s, e, ps, x: node[s].x, y, h: ps.length * k }; segs.push(g);
        let yi = y; links.filter((l) => l.b === s && l.e === e).sort((p, q) => (p.skip - q.skip) || IX(q.a) - IX(p.a)).forEach((l) => { l.y1 = yi; yi += l.t; });
        let yo = y; links.filter((l) => l.a === s && l.e === e).sort((p, q) => (p.skip - q.skip) || IX(p.b) - IX(q.b)).forEach((l) => { l.y0 = yo; yo += l.t; });
        stops.filter((t) => t.s === s && t.e === e).sort((p, q) => DEST.findIndex(([l]) => l === p.dest) - DEST.findIndex(([l]) => l === q.dest)).forEach((t) => { t.y = yo; yo += t.t; });
        y += g.h; }); });
    const curve = d3.line().curve(d3.curveBumpX);
    let lane = top + colH + 26;
    links.filter((l) => l.skip).sort((p, q) => (IX(q.b) - IX(q.a)) - (IX(p.b) - IX(p.a)) || IX(p.a) - IX(q.a) || IX(p.e) - IX(q.e)).forEach((l) => { l.lane = lane + l.t / 2; lane += Math.max(l.t, 1.5) + 3; });
    links.forEach((l) => { const xa = node[l.a].x + nw, xb = node[l.b].x, ya = l.y0 + l.t / 2, yb = l.y1 + l.t / 2;
      l.d = l.skip ? curve([[xa, ya], [xa + 36, l.lane], [xb - 36, l.lane], [xb, yb]]) : curve([[xa, ya], [xb, yb]]); });
    const H = lane + 16;
    const { box: b, svg } = svgBox(W, H);
    const gid = 'stopgrad' + Math.random().toString(36).slice(2, 7);
    const grad = svg.append('defs').append('linearGradient').attr('id', gid).attr('x1', 0).attr('x2', 1).attr('y1', 0).attr('y2', 0);
    grad.append('stop').attr('offset', 0).attr('stop-color', '#9aa0a6'); grad.append('stop').attr('offset', 1).attr('stop-color', '#111');
    MAIN.forEach((s) => svg.append('text').attr('x', node[s].x + nw / 2).attr('y', 18).attr('text-anchor', 'middle').style('font-weight', 600).style('fill', css('--fg')).text(s));
    MAIN.forEach((s) => svg.append('text').attr('x', node[s].x + nw / 2).attr('y', 32).attr('text-anchor', 'middle').style('fill', css('--muted')).style('font-size', '11px').text(tot[s] + ' players'));
    if (links.some((l) => l.skip)) svg.append('text').attr('x', 4).attr('y', top + colH + 20).style('fill', css('--muted')).style('font-size', '11px').text('Skipped a level ⤵');
    const gT = svg.append('g'), gL = svg.append('g'), gN = svg.append('g'), gX = svg.append('g');   // stops under the bands, labels on top
    const why = (l) => l.skip ? `skipped ${MAIN.slice(IX(l.a) + 1, IX(l.b)).join(' and ')}` : 'up one level';
    const flows = gL.selectAll('path').data(links).join('path').attr('d', (l) => l.d).attr('fill', 'none').attr('stroke', (l) => ECOL[l.e]).attr('stroke-width', (l) => Math.max(1.5, l.t)).attr('stroke-opacity', 0.5).style('cursor', 'pointer')
      .on('click', (ev, l) => open(ev, `${l.a} → ${l.b}, entered GB at ${l.e}`, `Players who entered GB at ${l.e} and went from ${l.a} to ${l.b} (${why(l)}).`, l.ps));
    onTip(flows, (l) => [`${l.a} → ${l.b} (${why(l)})`, `${l.ps.length} player${l.ps.length === 1 ? '' : 's'} who entered GB at ${l.e}`, ...(l.ps.length <= 6 ? l.ps.map((p) => p.n) : []), CLICK]);
    // stopped: a straight band out of the level that fades from grey to black
    const SW = 18;
    const stopG = gT.selectAll('rect.stop').data(stops).join('rect').attr('class', 'stop').attr('x', (t) => node[t.s].x + nw).attr('y', (t) => t.y).attr('width', SW).attr('height', (t) => Math.max(1, t.t)).attr('fill', `url(#${gid})`).style('cursor', 'pointer')
      .on('click', (ev, t) => open(ev, `Went no further than ${t.s} (entered at ${t.e})`, `Players whose highest GB level is ${t.s}. Recent players may still go on.`, t.ps));
    onTip(stopG, (t) => [`${t.ps.length} went no further than ${t.s}`, `entered GB at ${t.e}`, CLICK]);
    MAIN.forEach((s) => { const ts = stops.filter((t) => t.s === s); if (!ts.length) return; const n = d3.sum(ts, (t) => t.ps.length), y0 = d3.min(ts, (t) => t.y), y1 = d3.max(ts, (t) => t.y + t.t);
      gX.append('text').attr('x', node[s].x + nw + SW + 5).attr('y', (y0 + y1) / 2 + 4).style('fill', css('--fg')).style('font-size', '11px').style('font-weight', 600).style('paint-order', 'stroke').style('stroke', css('--panel')).style('stroke-width', '4px').style('stroke-linejoin', 'round').text(`${n} stopped`); });
    const segR = gN.selectAll('rect').data(segs).join('rect').attr('x', (g) => g.x).attr('y', (g) => g.y).attr('width', nw).attr('height', (g) => Math.max(1, g.h)).attr('fill', (g) => ECOL[g.e]).attr('stroke', css('--panel')).attr('stroke-width', 0.6).style('cursor', 'pointer')
      .on('click', (ev, g) => open(ev, g.e === g.s ? `Entered GB at ${g.s}` : `Reached ${g.s}, entered GB at ${g.e}`, null, g.ps));
    onTip(segR, (g) => [`${g.s}: ${g.ps.length} player${g.ps.length === 1 ? '' : 's'}`, g.e === g.s ? 'entered GB here' : `entered GB at ${g.e}`, CLICK]);
    const startG = segR;
    const focus = (p) => { flows.attr('stroke-opacity', (l) => !p ? 0.5 : l.ps.includes(p) ? 0.95 : 0.05); stopG.attr('opacity', (t) => !p || t.ps.includes(p) ? 1 : 0.12); segR.attr('opacity', (g) => !p || g.ps.includes(p) ? 1 : 0.2);
      jrows.attr('opacity', (r) => !p || r.ps.includes(p) ? 1 : 0.15);
      info.replaceChildren(...(p ? [h('b', null, p.n), ': ', p.stages.slice().sort((a, c) => p.first[a] - p.first[c]).map((s) => `${s} ${p.first[s]}`).join(' → '), p.seq.length === 1 ? ' (one level so far)' : '', ' · ', h('a', { href: '#/p/' + enc(p.k) }, 'profile')] : [])); };
    box.replaceChildren(b, legend(MAIN.map((s) => [`Entered GB at ${s}`, ECOL[s]]).concat([['Stopped (no higher level yet)', '#444']])),
      h('p', { class: 'note' }, 'Each level’s bar is split by where its players entered GB, in that colour, and the bands keep the colour all the way through. Bands to the right went up one level; bands along the bottom skipped a level; the grey-to-black blocks are players who went no further. Click any part for the players.'));
    // journeys: one row per route
    const routes = grp((p) => [{ id: p.seq.join('>'), seq: p.seq, e: p.entry }]).sort((a, c) => c.ps.length - a.ps.length);
    const RW = 1000, rh = 24, colX = (i) => 40 + i * 70, barX = 40 + 4 * 70 + 50, RH = 34 + rh * routes.length;
    const { box: jb, svg: js } = svgBox(RW, RH);
    MAIN.forEach((s, i) => js.append('text').attr('x', colX(i)).attr('y', 14).attr('text-anchor', 'middle').style('font-weight', 600).style('fill', css('--fg')).text(s));
    js.append('text').attr('x', barX).attr('y', 14).style('fill', css('--muted')).text('Players');
    const mxr = d3.max(routes, (r) => r.ps.length) || 1, bx = d3.scaleLinear([0, mxr], [0, RW - barX - 60]);
    const jrows = js.selectAll('g.jr').data(routes).join('g').attr('class', 'jr').attr('transform', (r, i) => `translate(0,${28 + i * rh})`).style('cursor', 'pointer')
      .on('click', (ev, r) => open(ev, r.seq.join(' → '), r.seq.length === 1 ? `Played GB ${r.seq[0]} only.` : `Reached exactly these GB levels${r.seq.some((s, i) => i && IX(s) > IX(r.seq[i - 1]) + 1) ? ', skipping the ones in between' : ''}.`, r.ps));
    jrows.append('rect').attr('x', 0).attr('y', 0).attr('width', RW).attr('height', rh).attr('fill', (r, i) => i % 2 ? 'transparent' : css('--bg')).attr('opacity', 0.6);
    jrows.each(function (r) { const g = d3.select(this), c = ECOL[r.e], cy = rh / 2;
      MAIN.forEach((s, i) => g.append('circle').attr('cx', colX(i)).attr('cy', cy).attr('r', 3).attr('fill', css('--grid')));
      r.seq.slice(1).forEach((s, j) => { const a = IX(r.seq[j]), bb = IX(s); g.append('line').attr('x1', colX(a)).attr('x2', colX(bb)).attr('y1', cy).attr('y2', cy).attr('stroke', c).attr('stroke-width', 3).attr('stroke-dasharray', bb > a + 1 ? '5 4' : null); });
      r.seq.forEach((s) => g.append('circle').attr('cx', colX(IX(s))).attr('cy', cy).attr('r', 6).attr('fill', c));
      g.append('rect').attr('x', barX).attr('y', 5).attr('height', rh - 10).attr('width', Math.max(2, bx(r.ps.length))).attr('rx', 3).attr('fill', c).attr('opacity', 0.75);
      g.append('text').attr('x', barX + bx(r.ps.length) + 6).attr('y', cy + 4).style('fill', css('--fg')).text(r.ps.length);
      g.append('text').attr('x', RW - 4).attr('y', cy + 4).attr('text-anchor', 'end').style('fill', css('--muted')).style('font-size', '11px').text(r.seq.length > 1 && r.seq.some((s, i) => i && IX(s) > IX(r.seq[i - 1]) + 1) ? 'skipped a level' : ''); });
    onTip(jrows, (r) => [r.seq.join(' → '), `${r.ps.length} player${r.ps.length === 1 ? '' : 's'}`, ...(r.ps.length <= 6 ? r.ps.map((p) => p.n) : []), CLICK]);
    jbox.replaceChildren(jb, h('p', { class: 'note' }, 'Each row is one route through GB, with a dot for every level reached. A dashed line means levels were skipped. Click a row for the players.'));
    const byName = new Map(J.map((p) => [p.n.toLowerCase(), p]));
    find.oninput = () => focus(byName.get(find.value.trim().toLowerCase()) || null);
    dl.replaceChildren(...J.map((p) => h('option', { value: p.n })));
    focus(byName.get(find.value.trim().toLowerCase()) || null);
    const beach = L.filter((p) => p.sq.some((x) => x[0] === 'Beach')), indoor = L.filter((p) => p.sq.some((x) => x[0] === 'Indoor')), oth = L.filter((p) => p.oth), back = J.filter((p) => p.back);
    const chip = (t, arr, note) => h('button', { class: 'btn', onclick: (ev) => open(ev, t, note, arr) }, `${t} (${arr.length})`);
    side.replaceChildren(h('span', { class: 'muted' }, 'Also:'), chip('Went back down a level', back, 'Players who played a lower GB level after a higher one (e.g. U24, then U20 the next year).'), chip('GB beach', beach, 'Players in a senior GB beach squad (beach masters count as Masters above).'), chip('GB indoor', indoor, 'Players in a GB indoor squad.'), chip('Played for another nation', oth, 'Players who also appear for another national team.'));
    const yth = J.filter((p) => 'U17' in p.first || 'U20' in p.first), ythS = yth.filter((p) => 'Senior' in p.first), sen = J.filter((p) => 'Senior' in p.first), senY = sen.filter((p) => 'U17' in p.first || 'U20' in p.first || 'U24' in p.first);
    sumBox.replaceChildren(tiles([['Players', J.length], ['Youth (U17/U20) who reached Senior', `${ythS.length} of ${yth.length}`, pct(ythS.length / (yth.length || 1))], ['Senior players who came through U17/U20/U24', `${senY.length} of ${sen.length}`, pct(senY.length / (sen.length || 1))], ['Skipped at least one level', J.filter((p) => p.seq.some((s, i) => i && IX(s) > IX(p.seq[i - 1]) + 1)).length]]));
  };
  const dl = h('datalist', { id: 'pathnames' }), find = h('input', { type: 'search', list: 'pathnames', placeholder: 'Trace a player…', 'aria-label': 'Trace a player', class: 'pathfind' });
  draw();
  // how the pathway has changed: cohorts by first GB squad
  const cohorts = d3.range(2010, 2027, 2).map((y) => { const c = P.filter((p) => p.y0 >= y && p.y0 < y + 2 && ('U17' in p.first || 'U20' in p.first)); return { x: `${y}–${String(y + 1).slice(2)}`, y, n: c.length, u24: c.filter((p) => 'U24' in p.first).length / (c.length || 1), sen: c.filter((p) => 'Senior' in p.first).length / (c.length || 1), c }; }).filter((r) => r.n >= 5);
  const coh = lineChart([{ name: 'Went on to U24', color: C[2], pts: cohorts.map((r) => ({ x: r.y, y: r.u24, tip: [`Youth players first capped ${r.x}`, `${pct(r.u24)} of ${r.n} went on to U24`], onclick: (ev) => open(ev, `Youth players first capped ${r.x}`, 'Their whole GB pathway so far.', r.c) })) },
    { name: 'Went on to Senior', color: C[0], pts: cohorts.map((r) => ({ x: r.y, y: r.sen, tip: [`Youth players first capped ${r.x}`, `${pct(r.sen)} of ${r.n} reached Senior`], onclick: (ev) => open(ev, `Youth players first capped ${r.x}`, 'Their whole GB pathway so far.', r.c) })) }], { W: 1000, H: 220, yDomain: [0, 1], yFmt: pct, xFmt: (v) => `${v}–${String(v + 1).slice(2)}` });
  const ctl = h('div', { class: 'controls' },
    h('select', { onchange: (e) => { st.era = e.target.value; draw(); } }, ERAS.map(([v, l]) => h('option', { value: v }, l))),
    h('select', { onchange: (e) => { st.div = e.target.value; draw(); } }, [['', 'All divisions'], ['Open', 'Played a GB Open squad'], ['Women', 'Played a GB Women’s squad'], ['Mixed', 'Played a GB Mixed squad']].map(([v, l]) => h('option', { value: v }, l))), find, dl);
  return [h('h1', null, 'GB pathway'), h('p', { class: 'sub' }, 'How players move up through GB squads: U17, U20, U24, Senior, then Masters. Built from every GB roster we have since 2010; rosters before about 2017 are incomplete, so early flows are undercounted.'),
    card(null, null, ctl, info, sumBox, box, side),
    card('Every route through GB', 'The same players, one row per route, most common first. This is the clearest way to see who skipped levels and where people stopped.', jbox),
    card('Do youth players go on?', 'Players whose first GB squad was U17 or U20, grouped by when they were first capped: the share who later made a U24 and a senior squad. Recent groups haven’t had time to get there yet. Click a point for the players.', coh)];
};
async function capsTable() {
  const I = await index(); const L = I.players.filter((p) => p.gb >= 3).sort((a, b) => b.gb - a.gb).slice(0, 60);
  return table(['Player', 'GB squads', 'Latest team'], L.map((p) => ({ go: '#/p/' + enc(p.k), cells: [p.n, p.gb, p.t] })), { num: [1], max: '26rem' });
}
// ---------- GB programme: journeys, retention, what youth GB predicts ----------
// Programme: average scores by how players first entered GB, one row per route, values printed on the bars
function entryBars(rows, C) {
  const LAB = { U17: 'First GB squad: U17', U20: 'First GB squad: U20', U24: 'First GB squad: U24', 'Senior/other GB only': 'Straight into senior / other GB', 'No GB': 'Never in a GB squad' };
  const M = [['q', 'Quality (latest season)', C[0]], ['st', 'Standing (career)', C[3]]];
  const labW = 230, W = 760, bh = 13, gap = 6, rh = M.length * (bh + 3) + gap * 2 + 14, H = 30 + rows.length * rh + 24;
  const x = d3.scaleLinear().domain([0, 100]).range([labW, W - 50]);
  const { box, svg } = svgBox(W, H);
  [0, 25, 50, 75, 100].forEach((v) => { svg.append('line').attr('x1', x(v)).attr('x2', x(v)).attr('y1', 22).attr('y2', H - 22).attr('stroke', css('--grid'));
    svg.append('text').attr('x', x(v)).attr('y', H - 8).attr('text-anchor', 'middle').style('fill', css('--muted')).text(v); });
  svg.append('text').attr('x', x(50)).attr('y', 14).attr('text-anchor', 'middle').style('fill', css('--muted')).text('average score of the players in each group (0–100)');
  rows.forEach((r, i) => { const y0 = 30 + i * rh;
    if (i % 2 === 0) svg.append('rect').attr('x', 0).attr('y', y0 - 4).attr('width', W).attr('height', rh - 4).attr('fill', css('--bg')).attr('opacity', 0.7);
    svg.append('text').attr('x', labW - 10).attr('y', y0 + 12).attr('text-anchor', 'end').style('font-weight', 600).style('fill', css('--fg')).text(LAB[r.g] || r.g);
    svg.append('text').attr('x', labW - 10).attr('y', y0 + 27).attr('text-anchor', 'end').style('fill', css('--muted')).style('font-size', '11px').text(`${r.n} players · ${pct(r.sen / r.n)} made senior grass`);
    M.forEach(([k, nm, col], j) => { const v = r[k]; if (v == null) return; const yy = y0 + j * (bh + 3);
      const b = svg.append('rect').attr('x', x(0)).attr('y', yy).attr('width', x(v) - x(0)).attr('height', bh).attr('rx', 2).attr('fill', col);
      onTip(b, () => [LAB[r.g] || r.g, `${nm}: average ${f0(v)} across ${r.n} players`]);
      svg.append('text').attr('x', x(v) + 5).attr('y', yy + bh - 2).style('font-size', '11px').style('fill', css('--fg')).text(f0(v)); }); });
  box.append(legend(M.map(([, nm, col]) => [nm, col])));
  return h('div', null, h('h3', null, 'Average scores by how players first entered GB'), h('p', { class: 'note' }, 'Each row is a group of players scored in 2022+, by their first GB squad (or none). Bars are that group’s average Quality and Standing; the small line under each label says how many players are in the group and how many reached a senior grass squad. Higher = the group plays at a higher level on average.'), box);
}
ROUTES.programme = async () => {
  const D = await getJSON('programme.json'); const I = await index(); const C = COL(); await mpMap();
  const LV = ['U17', 'U20', 'U24', 'Senior'], LCOL = { U17: '#e07b24', U20: '#8e5bb5', U24: '#2a9d6a', Senior: '#2b56a8', Other: '#9aa3b2' };
  const pInfo = new Map(I.players.map((p) => [p.k, p]));
  const P0 = D.players.filter((p) => mpPass(p.k)).map((p) => {
    const core = p.sq.filter((s) => LV.includes(s[0]));
    const entry = core.length ? core.slice().sort((a, b) => a[1] - b[1] || LV.indexOf(a[0]) - LV.indexOf(b[0]))[0] : p.sq[0];
    const yrs = new Set([...p.sq.map((s) => s[1]), ...p.cy.map((c) => c[0])]);
    return { ...p, entry: LV.includes(entry[0]) ? entry[0] : 'Other', y0: entry[1], yrs, senior: p.sq.some((s) => s[0] === 'Senior'), beachSen: p.sq.some((s) => /Beach Senior/.test(s[2])), indoor: p.sq.some((s) => s[0] === 'Indoor'), seniorY: d3.min(p.sq.filter((s) => s[0] === 'Senior'), (s) => s[1]),
      peak: d3.max(p.cy, (c) => c[3]), club: (pInfo.get(p.k)?.t || '').replace(/^(Great Britain|GB)$/, ''), still: p.last >= D.lasty - 1 };
  });
  const st = { era: '', lvl: '', div: '' };
  const divOf = (p) => new Set(p.sq.map((s) => (s[2].match(/(Open|Women|Mixed)$/) || [])[1]).filter(Boolean));
  const ctl = h('div', { class: 'controls' },
    h('select', { onchange: (e) => { st.era = e.target.value; draw(); } }, [['', 'All entry years'], ['2010-2014', 'First GB squad 2010–14'], ['2015-2019', 'First GB squad 2015–19'], ['2020-2026', 'First GB squad 2020–26']].map(([v, l]) => h('option', { value: v }, l))),
    h('select', { onchange: (e) => { st.lvl = e.target.value; draw(); } }, [['', 'All entry levels'], ['U17', 'Entered at U17'], ['U20', 'Entered at U20'], ['U24', 'Entered at U24'], ['Senior', 'Entered at senior'], ['Other', 'Beach / masters / indoor only']].map(([v, l]) => h('option', { value: v }, l))),
    h('select', { onchange: (e) => { st.div = e.target.value; draw(); } }, [['', 'All GB divisions'], ['Open', 'Open'], ['Women', 'Women'], ['Mixed', 'Mixed']].map(([v, l]) => h('option', { value: v }, l))));
  const box = h('div');
  const HEAD = ['Player', 'Entry', 'First GB', 'GB squads', 'Senior grass', 'Senior beach / indoor', 'Peak quality (2022+)', 'Standing', 'Trajectory', 'Last seen', 'Latest club'];
  const prow = (p) => { const e = pInfo.get(p.k) || {}; return { cells: [playerLink(p.k, p.n), p.entry, p.y0, p.sq.length, p.senior ? 'yes' + (p.seniorY ? ' (' + p.seniorY + ')' : '') : '', [p.beachSen ? 'beach' : '', p.indoor ? 'indoor' : ''].filter(Boolean).join(' + '), f0(p.peak), f0(e.st), trj(e.tr, e.trt, e.tri), p.last, p.club || '—'], sv: [p.n, LV.indexOf(p.entry), p.y0, p.sq.length, p.senior ? 1 : 0, (p.beachSen ? 2 : 0) + (p.indoor ? 1 : 0), p.peak, e.st, e.tr, p.last, p.club] }; };
  const drill = (ev, title, note, L) => showDrill(anchorOf(ev), { title, note, sum: [['Players', L.length], ['Senior grass', L.filter((p) => p.senior).length], ['Senior beach', L.filter((p) => p.beachSen).length], ['Indoor', L.filter((p) => p.indoor).length], ['Seen in the last two seasons', L.filter((p) => p.still).length]], head: HEAD, num: [2, 3, 6, 7, 8, 9], rows: L.map(prow) });
  const draw = () => {
    const P = P0.filter((p) => (!st.era || (p.y0 >= +st.era.slice(0, 4) && p.y0 <= +st.era.slice(5))) && (!st.lvl || p.entry === st.lvl) && (!st.div || divOf(p).has(st.div)));
    const youth = P.filter((p) => ['U17', 'U20', 'U24'].includes(p.entry)), jun = P.filter((p) => ['U17', 'U20'].includes(p.entry));
    const mature = (p, n) => p.y0 + n <= D.lasty;   // cohort old enough to judge n years on
    const conv = (L, n) => { const M = L.filter((p) => mature(p, n)); return M.length ? [M.filter((p) => p.senior).length / M.length, M.length] : [null, 0]; };
    const c5 = conv(jun, 6), c24 = conv(youth.filter((p) => p.entry === 'U24'), 4);
    const stillL = P.filter((p) => mature(p, 3));
    const tiles1 = tiles([['GB players', P.length, 'in the squads we have, 2010–' + D.lasty], ['Came in through youth', youth.length, `${jun.length} at U17/U20, ${youth.length - jun.length} at U24`],
      ['Junior → senior grass', pct(c5[0]), `of ${c5[1]} U17/U20 entrants whose first squad was 6+ years ago`, ['Share of U17/U20 entrants who later made a senior grass squad (EUC, WUGC, World Games). Grass is the top format; beach and indoor are counted separately. Only cohorts old enough to have had the chance (first squad at least 6 years ago) are counted.']],
      ['U24 → senior grass', pct(c24[0]), `of ${c24[1]} U24 entrants, first squad 4+ years ago`],
      (() => { const M6 = jun.concat(youth.filter((p) => p.entry === 'U24')).filter((p) => mature(p, 4)); return ['Youth → senior beach / indoor', M6.length ? pct(M6.filter((p) => p.beachSen).length / M6.length) + ' / ' + pct(M6.filter((p) => p.indoor).length / M6.length) : '—', `of ${M6.length} youth entrants, first squad 4+ years ago`, ['Beach senior (WBUC / Euro Beach) and indoor squads, counted separately from grass.']]; })(),
      ['Still around', stillL.length ? pct(stillL.filter((p) => p.still).length / stillL.length) : '—', `seen playing in ${D.lasty - 1}–${D.lasty}, of ${stillL.length} with a first squad 3+ years ago`, ['"Seen" = on any club roster, kit list or GB squad in the data. Club rosters before about 2020 are thin, so older cohorts look like they left more than they did.']]]);
    // 1. survival: share seen N years after first GB squad, by entry level
    const N = d3.range(0, 11);
    const surv = ['U17', 'U20', 'U24', 'Senior'].map((lv) => { const L = P.filter((p) => p.entry === lv);
      return { name: lv, color: LCOL[lv], pts: N.map((n) => { const M = L.filter((p) => mature(p, n)); if (M.length < 8) return null; const v = M.filter((p) => p.yrs.has(p.y0 + n) || p.last >= p.y0 + n).length / M.length;
        return { x: n, y: v, tip: [`${lv} entrants, ${n} year${n === 1 ? '' : 's'} after their first squad`, `${pct(v)} still seen (${M.length} players old enough to count)`], go: null }; }).filter(Boolean) }; }).filter((s) => s.pts.length > 1);
    const survCard = card('Still in the game', 'Share of each entry group still seen playing (any club roster, kit list or GB squad) N years after their first GB squad — cumulative, so it only counts the last year they were seen or later. Groups need 8+ players old enough to count. Older cohorts are undercounted because club rosters before 2020 are thin.',
      lineChart(surv, { W: 620, H: 280, yDomain: [0, 1], yFmt: d3.format('.0%'), xLabel: 'years after first GB squad' }),
      h('p', { class: 'note' }, 'Hover a point for the number of players behind it.'));
    // 2. what youth entrants are doing N years on
    const doing = (p, y) => { if (y > D.lasty) return null; const sq = p.sq.filter((s) => s[1] === y); if (sq.some((s) => s[0] === 'Senior')) return 'GB senior (grass)'; if (sq.some((s) => ['U17', 'U20', 'U24'].includes(s[0]))) return 'GB youth'; if (sq.length) return 'GB beach / masters / indoor';
      const cy = p.cy.filter((c) => c[0] === y); if (cy.length) { const d = cy.map((c) => c[4]).find(Boolean); return d ? 'Club: ' + d : 'Club'; } return p.last >= y ? 'Not seen that year' : 'Gone from the data'; };
    const KEYS = ['GB senior (grass)', 'GB youth', 'GB beach / masters / indoor', 'Club: Open', 'Club: Women', 'Club: Mixed', 'Club', 'Not seen that year', 'Gone from the data'];
    const KC = { 'GB senior (grass)': C[0], 'GB youth': C[1], 'GB beach / masters / indoor': C[6], 'Club: Open': C[2], 'Club: Women': C[3], 'Club: Mixed': C[4], Club: C[5], 'Not seen that year': '#cfd4dc', 'Gone from the data': '#eceff3' };
    const yrsOn = d3.range(1, 9);
    const dd = yrsOn.map((n) => { const M = youth.filter((p) => mature(p, n)); const o = { x: n + ' yr' + (n === 1 ? '' : 's'), n, _ps: {} }; M.forEach((p) => { const k = doing(p, p.y0 + n); if (!k) return; o[k] = (o[k] || 0) + 1 / M.length; (o._ps[k] = o._ps[k] || []).push(p); }); return o; }).filter((o) => d3.sum(KEYS, (k) => o[k] || 0) > 0);
    const doingCard = card('What youth entrants are doing, year by year', 'For everyone whose first GB squad was U17, U20 or U24: what the data shows them doing 1–8 years later, as a share of the players old enough to count. "Not seen that year" = still appears later; "gone" = never seen again. Click a block for the players.',
      barChart(dd, KEYS.map((k) => ({ key: k, name: k, color: KC[k] })), { W: 680, H: 280, yFmt: d3.format('.0%'), onClick: (d, k, ev) => drill(ev, `${k.name}, ${d.x} after first GB squad`, null, d._ps[k.key] || []) }),
      null);
    // 3. does starting young predict quality? (population comparison, 2022+ scored players)
    const PG = ['U17', 'U20', 'U24', 'Senior/other GB only', 'No GB'], pop = D.pop;
    const popRows = [['Players (2022+ with a score)', (g) => g.n], ['Average quality', (g) => f0(g.q)], ['Average results quality', (g) => f0(g.qr)], ['Average standing', (g) => f0(g.st)], ['Average trajectory (3+ seasons)', (g) => g.tr == null ? '—' : sgn1(g.tr) + '/season'], ['Quality 70+', (g) => `${g.q70} (${pct(g.q70 / g.n)})`], ['On a top-rated club (70+)', (g) => `${g.top} (${pct(g.top / g.n)})`], ['Made a senior grass squad', (g) => `${g.sen} (${pct(g.sen / g.n)})`], ['Made a senior beach squad', (g) => `${g.senB} (${pct(g.senB / g.n)})`], ['Made an indoor squad', (g) => `${g.senI} (${pct(g.senI / g.n)})`]];
    const popCard = card('Does starting young predict later quality?', 'Players scored in 2022+ grouped by how they first entered GB (their lowest youth level) against those who never played GB. A selection effect is built in: GB youth squads pick the strongest juniors, so this shows what the programme\'s players go on to do, not what the programme causes.',
      h('div', null, table(['', ...PG.map((g) => g.replace('Senior/other GB only', 'Senior / other GB only'))], popRows.map(([l, f]) => ({ cells: [l, ...PG.map((g) => pop[g] ? f(pop[g]) : '—')] })), { num: [1, 2, 3, 4, 5] }),
        entryBars(PG.filter((g) => pop[g]).map((g) => ({ g, ...pop[g] })), C)));
    // 4. entry year cohorts: outcome grid
    const cohorts = d3.groups(P.filter((p) => p.entry !== 'Other'), (p) => p.y0).sort((a, b) => a[0] - b[0]);
    const OUT = ['Players', 'Senior grass', 'Senior beach', 'Indoor', 'Played 3+ GB squads', 'Still seen ' + (D.lasty - 1) + '–' + D.lasty, 'Peak quality 70+'];
    const cohortCard = card('Each entry-year cohort', 'Everyone whose first GB squad (U17–senior) was in that year, and what became of them. Click a cell for the players.',
      heatGrid(cohorts.map(([y, L]) => ({ label: String(y), L })), OUT, (r, c) => { const L = c === 'Players' ? r.L : c === 'Senior grass' ? r.L.filter((p) => p.senior) : c === 'Senior beach' ? r.L.filter((p) => p.beachSen) : c === 'Indoor' ? r.L.filter((p) => p.indoor) : c === 'Played 3+ GB squads' ? r.L.filter((p) => p.sq.length >= 3) : c.startsWith('Still') ? r.L.filter((p) => p.still) : r.L.filter((p) => p.peak >= 70);
        return { v: L.length, share: c === 'Players' ? 0.25 : L.length / (r.L.length || 1), tip: [`${r.label}: ${c}`, `${L.length}${c === 'Players' ? '' : ' of ' + r.L.length + ' (' + pct(L.length / (r.L.length || 1)) + ')'}`], onclick: (ev) => drill(ev, `${c}, first GB squad ${r.label}`, null, L) }; }, { labW: 60, cw: 104 }));
    // 5. where youth alumni play
    const clubSeasons = youth.flatMap((p) => p.cy.filter((c) => c[0] > p.y0).map((c) => ({ p, club: c[1] })));
    const clubs = d3.rollups(clubSeasons, (v) => v, (d) => d.club).map(([label, v]) => ({ label, v: new Set(v.map((d) => d.p.k)).size, _ps: [...new Map(v.map((d) => [d.p.k, d.p])).values()] })).sort((a, b) => b.v - a.v);
    const clubCard = card('Where youth entrants play afterwards', 'Clubs that U17/U20/U24 entrants have played for in any season after their first GB squad (players, not seasons). Click a slice for the players.',
      clubs.length ? donut(clubs.map((c, i) => ({ ...c, color: C[i % 8], tip: [c.label, c.v + ' players'], onclick: (ev) => drill(ev, c.label + ': youth GB entrants who played there', null, c._ps) })), { W: 560, R: 86, max: 12, centreLab: 'players', otherClick: (ev, rest) => drill(ev, 'Other clubs', null, [...new Map(rest.flatMap((r) => r._ps).map((p) => [p.k, p])).values()]) }) : h('p', { class: 'note' }, 'Nobody.'));
    // 6. entry level vs peak quality
    const pk = ['U17', 'U20', 'U24', 'Senior'].map((lv) => { const L = P.filter((p) => p.entry === lv && p.peak != null); return { lv, n: L.length, q: d3.mean(L, (p) => p.peak), q70: L.filter((p) => p.peak >= 70).length, L }; }).filter((d) => d.n);
    const peakCard = card('Entry level and peak quality', 'Highest season quality (2022+) reached by players who entered GB at each level. Players seen only before 2022 have no score and are left out. Click a bar for the players.',
      barChart(pk.map((d) => ({ x: `${d.lv} (${d.n})`, q: d.q, _ps: d.L })), [{ key: 'q', name: 'Average peak quality', color: C[0] }], { W: 460, H: 220, onClick: (d, k, ev) => drill(ev, 'Peak quality: entered at ' + d.x, null, d._ps) }),
      table(['Entry level', 'Players scored', 'Average peak quality', 'Peak 70+'], pk.map((d) => ({ cells: [d.lv, d.n, f0(d.q), `${d.q70} (${pct(d.q70 / d.n)})`] })), { num: [1, 2, 3] }));
    // 7. full table
    const tbl = card('Every GB player in the data', `${P.length} players. Click a heading to sort.`, sortTable(HEAD, P.map(prow), [2, 3, 6, 7, 8, 9]));
    box.replaceChildren(tiles1, h('div', { class: 'grid2' }, survCard, doingCard), popCard, h('div', { class: 'grid2' }, cohortCard, peakCard), clubCard, tbl);
  };
  draw();
  return [h('h1', null, 'GB programme'), h('p', { class: 'sub' }, 'What happens to the people who play for GB: who comes through the youth squads, who stays in the sport, where they play, and whether starting young says anything about how good they get. ', h('a', { href: '#/pathway' }, 'Pathway flow →'), ' · ', h('a', { href: '#/gb' }, 'Squads →')),
    ...[mpNote()].filter(Boolean), h('p', { class: 'note' }, 'Caveats: GB rosters before 2017 are often incomplete on ultimate-reference, club rosters before 2020 are thin, and quality scores exist only from 2022. "Left the sport" can also mean "played somewhere we don\'t see".'),
    card(null, null, ctl), box];
};

ROUTES.gc = async (arg) => {
  const [id, want] = String(arg).split('/'); const P = await getJSON('gc/' + enc(id) + '.json'); const C = COL(); const cs = P.cycles;
  const plink = (p) => h('a', { href: '#/p/' + enc(p.k) }, p.n);
  const evName = (x, w) => x ? `${w ? 'Worlds' : 'Euros'} ${x.year}` : null;
  const out = [h('h1', null, P.name + (P.paired ? ' — cycles' : '')), MP ? h('p', { class: 'note mpnote' }, 'The FMP / MMP switch does not apply to cycle summaries yet: this page shows the whole squad.') : null, h('p', { class: 'sub' }, P.paired ? 'Each cycle is a Euros followed by the next Worlds. Players on either roster count as part of that cycle’s squad.' : 'Each edition is its own cycle.', ' ', h('a', { href: '#/gb' }, '← all GB squads'))];
  // summary table
  out.push(card('Cycle by cycle', 'Where the squad came from: carried over from the previous cycle, back after missing a cycle, or new to this programme (some new players had played another GB division or U24 first).',
    table(['Cycle', 'Euros', 'Worlds', 'Squad', 'Both events', 'Euros only', 'Worlds only', 'From last cycle', 'Returning', 'New', 'Kept into next'],
      cs.map((c) => ({ cells: [c.label + (c.note ? ' *' : ''), c.euros ? `${ord(c.euros.place)} (${c.euros.n})` : '—', c.worlds ? `${ord(c.worlds.place)} (${c.worlds.n})` : (c.note ? 'cancelled' : '—'), c.n, P.paired ? c.both : '—', P.paired ? c.e_only : '—', P.paired ? c.w_only : '—', c.carried, c.returning, `${c.new}${c.from_other || c.from_u24 ? ` (${[c.from_other ? c.from_other + ' other div' : '', c.from_u24 ? c.from_u24 + ' ex-U24' : ''].filter(Boolean).join(', ')})` : ''}`, c.kept_next ?? '—'] })), { num: [3, 4, 5, 6, 7, 8, 10] }),
    cs.some((c) => c.note) ? h('p', { class: 'note' }, '* ' + cs.filter((c) => c.note).map((c) => c.label + ': ' + c.note).join('; ')) : null,
    cs.some((c) => (c.euros && !c.euros.n)) ? h('p', { class: 'note' }, 'No roster found for: ' + cs.filter((c) => c.euros && !c.euros.n).map((c) => 'Euros ' + c.euros.year).join(', ') + ' (placing only).') : null));
  out.push(card('Where each squad came from', null, barChart(cs.map((c) => ({ x: c.label, carried: c.carried, returning: c.returning, other: c.from_other, u24: Math.max(0, c.from_u24 - 0), fresh: Math.max(0, c.new - c.from_other - c.from_u24) })),
    [{ key: 'carried', name: 'From last cycle', color: C[0] }, { key: 'returning', name: 'Back after a gap', color: C[5] }, { key: 'other', name: 'New here, from another GB division', color: C[3] }, { key: 'u24', name: 'New here, ex-U24', color: C[1] }, { key: 'fresh', name: 'Brand new', color: C[7] }], { W: 1000, H: 240 }),
    h('p', { class: 'note' }, 'Someone new who had played both another division and U24 is counted under “another GB division”.')));
  // cohort carry-through matrix
  if (cs.length > 1) {
    const sets = cs.map((c) => new Set(c.players.map((p) => p.k)));
    out.push(card('How each squad carries through', 'Share of each cycle’s squad (row) who are also in a later cycle (column).',
      table(['Squad of', ...cs.map((c) => c.label)], cs.map((c, i) => ({ cells: [c.label + ` (${c.n})`, ...cs.map((d, j) => j <= i ? '' : (sets[i].size ? `${pct([...sets[i]].filter((k) => sets[j].has(k)).length / sets[i].size)} (${[...sets[i]].filter((k) => sets[j].has(k)).length})` : '—'))] })), { num: cs.map((_, j) => j + 1) })));
  }
  // presence grid: every player x every event
  const cols = cs.flatMap((c) => [c.euros && `${c.euros.year} E`, c.worlds && `${c.worlds.year} W`].filter(Boolean));
  const all = new Map();
  cs.forEach((c) => c.players.forEach((p) => { const r = all.get(p.k) || { p, cells: {}, first: c.start, n: 0 }; r.n++;
    if (p.e) r.cells[`${c.euros.year} E`] = { color: C[0], tip: [p.n, `Euros ${c.euros.year}${p.ce ? ' · ' + p.ce : ''}`] };
    if (p.w) r.cells[`${c.worlds.year} W`] = { color: C[2], tip: [p.n, `Worlds ${c.worlds.year}${p.cw ? ' · ' + p.cw : ''}`] };
    all.set(p.k, r); }));
  const grid = [...all.values()].sort((a, b) => a.first - b.first || b.n - a.n || a.p.n.localeCompare(b.p.n));
  out.push(card('Who played when', `${grid.length} players across ${cs.length} cycles. E = Euros, W = Worlds. Hover a square for their club at the time; click a name for the profile.`,
    presenceGrid(grid.map((r) => ({ label: r.p.n, go: '#/p/' + enc(r.p.k), cells: r.cells })), cols, { W: 1000 }), legend([['Euros', C[0]], ['Worlds', C[2]]])));
  // one cycle in detail
  const _wi = cs.findIndex((c) => String(c.label) === want); const sel = h('select', null, cs.map((c, i) => h('option', { value: i, selected: i === (_wi >= 0 ? _wi : cs.length - 1) ? true : null }, c.label)));
  const box = h('div');
  const routeWord = (p) => p.route === 'carried' ? 'from last cycle' : p.route === 'returning' ? 'back after a gap' : p.other ? 'new · was ' + p.other.replace(/^GB /, '') : p.u24 ? 'new · ex-U24 ' + p.u24 : p.jun ? 'new · ex-junior ' + p.jun : 'new';
  const list = (ps, club) => ps.length ? h('ul', { class: 'plist' }, ps.map((p) => h('li', null, plink(p), h('span', { class: 'muted' }, ` · ${club(p) || 'club unknown'} · ${routeWord(p)}`)))) : h('p', { class: 'note' }, 'Nobody.');
  const show = () => { const c = cs[+sel.value];
    const both = c.players.filter((p) => p.e && p.w), eo = c.players.filter((p) => p.e && !p.w), wo = c.players.filter((p) => p.w && !p.e);
    box.replaceChildren(
      tiles([['Euros', c.euros ? ord(c.euros.place) : '—', c.euros ? c.euros.event : ''], ['Worlds', c.worlds ? ord(c.worlds.place) : (c.note ? 'cancelled' : '—'), c.worlds ? c.worlds.event : c.note], ['Squad', c.n, P.paired ? `${c.both} on both rosters` : ''], ['From last cycle', c.carried, `${c.returning} back after a gap`], ['New', c.new, [c.from_other ? c.from_other + ' from another division' : '', c.from_u24 ? c.from_u24 + ' ex-U24' : ''].filter(Boolean).join(' · ')], ['Kept into next', c.kept_next ?? '—', c.kept_next != null ? pct(c.kept_next / c.n) + ' of this squad' : 'no later cycle yet']]),
      P.paired ? h('div', { class: 'grid3' },
        card(`Euros only (${eo.length})`, 'Not in the Worlds squad.', list(eo, (p) => p.ce)),
        card(`Both (${both.length})`, 'The core of the cycle.', list(both, (p) => p.ce || p.cw)),
        card(`Worlds only (${wo.length})`, 'Added after the Euros.', list(wo, (p) => p.cw))) : card('Squad', null, list(c.players, (p) => p.ce || p.cw)),
      card('Clubs they came from', 'Club at the time of the event (from rosters that year). Click a slice for the players.', c.clubs.length ? donut(c.clubs.map(([t, n]) => ({ label: t, v: n, onclick: (ev) => { const L = c.players.filter((p) => (p.ce || p.cw) === t); showDrill(anchorOf(ev), { title: `${c.label}: from ${t}`, head: ['Player', 'Route into the squad'], num: [], rows: L.map((p) => ({ cells: [plink(p), routeWord(p)], sv: [p.n] })) }); } })), { W: 620, centreLab: 'players', max: 10 }) : h('p', { class: 'note' }, 'No club data for this cycle.'))); };
  sel.onchange = show; show();
  out.push(h('h2', { style: 'margin-top:18px' }, 'One cycle in detail'), h('div', { class: 'controls' }, h('span', { class: 'muted' }, 'Cycle:'), sel), box);
  return out;
};
const gbDrill = (ev, title, L) => showDrill(anchorOf(ev), { title, head: ['Player', 'Club then', 'GB squad no.', 'GB squads in total'], num: [2, 3], rows: L.map((r) => ({ cells: [playerLink(r.known ? r.k : 'h:' + r.k, r.n), r.club || '—', ord(r.caps), r.total ?? '—'], sv: [r.n, r.club, r.caps, r.total] })) });
ROUTES.g = async (arg) => {
  const [id, yr] = arg.split('/'); const L = await getJSON('g/' + enc(id) + '.json'); const C = COL(); await mpMap();
  const E = L.editions.map((e) => ({ ...e, R: (e.roster || []).filter((r) => mpPass(r.known ? r.k : 'h:' + r.k)) }));
  const hist = new Map(); const all = await Promise.all((await index()).gb.filter((g) => g.lvl !== 'zz').map((g) => getJSON('g/' + enc(g.id) + '.json')));
  all.forEach((l) => l.editions.forEach((e) => (e.roster || []).forEach((r) => { if (!hist.has(r.k)) hist.set(r.k, []); hist.get(r.k).push({ y: e.year, t: e.team }); })));
  E.forEach((e, i) => { const prev = i ? new Set(E[i - 1].R.map((r) => r.k)) : null; e.back = prev ? e.R.filter((r) => prev.has(r.k)).length : null; e.ret = prev && e.R.length ? e.back / e.R.length : null;
    e.exp = [0, 0, 0, 0]; e.expL = [[], [], [], []]; e.R.forEach((r) => { const b = (hist.get(r.k) || []).filter((x) => x.y < e.year).length; e.exp[Math.min(3, b)]++; e.expL[Math.min(3, b)].push(r); });
    const before = new Set(E.slice(0, Math.max(0, i - 1)).flatMap((x) => x.R.map((r) => r.k))); e.cont = prev ? e.R.filter((r) => prev.has(r.k)) : []; e.gap = e.R.filter((r) => !(prev && prev.has(r.k)) && before.has(r.k)); e.newc = e.R.filter((r) => !(prev && prev.has(r.k)) && !before.has(r.k)); });
  const pl = E.filter((e) => e.place), best = d3.min(pl, (e) => e.place), allP = new Set(E.flatMap((e) => e.R.map((r) => r.k)));
  const sel = E.find((e) => String(e.year) === yr) || E[E.length - 1];
  const kindOf = (t) => /U17/.test(t) ? 'U17' : /U20/.test(t) ? 'U20' : /U24/.test(t) ? 'U24' : /Beach/.test(t) ? 'Beach' : /Master/.test(t) ? 'Masters' : /Indoor/.test(t) ? 'Indoor' : 'Senior';
  const mine = kindOf(L.team), KINDS = ['U17', 'U20', 'U24', 'Senior', 'Beach', 'Indoor', 'Masters'].filter((k) => k !== mine);
  const pt = E.map((e) => { const o = { year: e.year, n: e.R.length }; KINDS.forEach((k) => { o[k] = e.R.filter((r) => (hist.get(r.k) || []).some((x) => x.y < e.year && kindOf(x.t) === k)).length; }); return o; });
  const used = KINDS.filter((k) => pt.some((p) => p[k]));
  const prog = ((await index()).gbc || []).find((c) => (c.lines || []).includes(id));
  if (!allP.size) return [h('h1', null, L.team), h('p', { class: 'sub' }, prog ? h('a', { class: 'btn', href: '#/gc/' + enc(prog.id) }, 'See ' + prog.n + ' by cycle →') : null),
    card('Results only', 'No roster has been found for this squad yet, so only its finishes are shown. A squad list (screenshot or link) would fill in the rest.',
      sortTable(['Year', 'Squad', 'Finish'], E.map((e) => ({ cells: [e.year, e.team || L.team, e.place ? ord(e.place) : '—'], sv: [e.year, null, e.place] })), [0, 2]))];
  const out = [h('h1', null, L.team), h('p', { class: 'sub' }, `${E.length} editions, ${E[0].year}–${E[E.length - 1].year}. Rosters before 2017 are often incomplete on ultimate-reference.com.`, prog ? [' ', h('a', { class: 'btn', href: '#/gc/' + enc(prog.id) }, 'See ' + prog.n + ' by cycle →')] : null),
    tiles([['Editions', E.length], ['Players used', allP.size], ['Best finish', ord(best), (() => { const n = pl.filter((e) => e.place <= 3).length; return n + (n === 1 ? ' medal' : ' medals'); })()], ['Carried over', E.some((e) => e.ret != null) ? pct(d3.mean(E.filter((e) => e.ret != null), (e) => e.ret)) : '—', 'average share of a squad who were in the one before']]),
    h('div', { class: 'grid3' },
      card('Finish', null, lineChart([{ name: 'Finish', color: C[0], pts: pl.map((e) => ({ x: e.year, y: e.place, fill: MEDAL(e.place), r: e.place <= 3 ? 6 : 4, tip: [e.team + ' ' + e.year, ord(e.place)], go: '#/g/' + enc(id) + '/' + e.year })) }], { W: 360, yDomain: [Math.max(4, d3.max(pl, (e) => e.place) || 4), 1], yFmt: (v) => Number.isInteger(v) ? ord(v) : '', legend: false })),
      card('Carried over from the squad before', 'Each squad split by who was in the previous one, who came back after a gap, and who was new to this squad. Click a bar for the players.', barChart(E.map((e) => ({ x: e.year, a: e.cont.length, b: e.gap.length, c: e.newc.length })), [{ key: 'a', name: 'In the squad before', color: C[0] }, { key: 'b', name: 'Back after a gap', color: C[5] }, { key: 'c', name: 'New to this squad', color: C[2] }], { W: 360, onClick: (d, k, ev) => { const e = E.find((x) => x.year === d.x); const L = { a: e.cont, b: e.gap, c: e.newc }[k.key]; gbDrill(ev, `${e.team} ${e.year}: ${{ a: 'in the squad before', b: 'back after a gap', c: 'new to this squad' }[k.key]}`, L); } })),
      card('GB experience in the squad', 'How many GB squads (any kind) each player had been in before this one. Click a bar for the players.', barChart(E.map((e) => ({ x: e.year, a: e.expL[0].length, b: e.expL[1].length, c: e.expL[2].length, d: e.expL[3].length })), [['a', 'First GB squad', C[2]], ['b', '2nd', C[0]], ['c', '3rd', C[5]], ['d', '4th+', C[1]]].map(([k, n, c]) => ({ key: k, name: n, color: c })), { W: 360, onClick: (d, k, ev) => { const e = E.find((x) => x.year === d.x); gbDrill(ev, `${e.team} ${e.year}: ${{ a: 'first GB squad', b: '2nd GB squad', c: '3rd GB squad', d: '4th+ GB squad' }[k.key]}`, e.expL['abcd'.indexOf(k.key)]); } })))];
  // GB squad success, two ways: (1) results (Finish above) and (2) what happened to the players next
  const AFT = [['Stayed at the same club', C[0]], ['Moved to a stronger club', C[2]], ['Moved to a similar club', C[5]], ['Moved to a weaker club', C[1]], ['Moved club (strength unknown)', C[7]], ['Still playing (GB only)', C[3]], ['Not seen playing', css('--axis')], ['Too recent to tell', css('--grid')]];
  const aftRows = (e, st) => e.R.filter((r) => r.after === st);
  const aftDrill = (ev, e, st) => showDrill(anchorOf(ev), { title: `${e.team} ${e.year}: ${st.toLowerCase()}`, note: 'The three seasons after the squad. Club strength is the results-based team rating on a 0–100 scale (UK average 50).', head: ['Player', 'Club then', 'Club strength then', 'Clubs in the next 3 seasons', 'Best new-club strength'], num: [2, 4],
    rows: aftRows(e, st).map((r) => ({ cells: [playerLink(r.known ? r.k : 'h:' + r.k, r.n), r.club || '—', f0(r.club_lvl), r.after_clubs || '—', f0(r.after_lvl)], sv: [r.n, r.club, r.club_lvl, r.after_clubs, r.after_lvl] })) });
  const kept = (e) => { const a = e.after || {}, n = d3.sum(Object.entries(a).filter(([k]) => k !== 'Too recent to tell'), ([, v]) => v); return n ? 1 - (a['Not seen playing'] || 0) / n : null; };
  out.push(h('div', { class: 'grid2' },
    card('After the squad: who kept playing, and where', 'For each squad, what players did in the three seasons after: stayed at the same club, moved to a different club (stronger, similar or weaker, by results-based club strength), kept playing only for GB, or weren’t seen playing anywhere in the data. Before about 2020 the club rosters are thin, so “not seen” is overstated. Click a bar for the players.',
      barChart(E.map((e) => Object.assign({ x: e.year }, ...AFT.map(([k], i) => ({ ['a' + i]: (e.after || {})[k] || 0 })))), AFT.map(([k, c], i) => ({ key: 'a' + i, name: k, color: c })), { W: 520, onClick: (d, k, ev) => { const e = E.find((x) => x.year === d.x); aftDrill(ev, e, AFT[+k.key.slice(1)][0]); } }),
      finding(E.filter((e) => kept(e) != null).slice(-3).map((e) => `${e.year}: ${pct(kept(e))} kept playing`).join(' · ') || 'Too recent to tell.', 'flat')),
    card('Squad strength', 'Average strength of the clubs the players were on that year (results-based, 0–100, UK average 50) average player Quality and Results quality, and average career Standing (2022+ scores only). Hover a point for how many players it covers.',
      lineChart([{ name: 'Club strength', color: C[0], w: 2.5, bridge: true, pts: E.filter((e) => e.club_strength != null).map((e) => ({ x: e.year, y: e.club_strength, tip: [`${e.team} ${e.year}`, `average club strength ${f0(e.club_strength)} (${e.club_strength_n} of ${e.R.length} players with a rated club)`] })) },
        { name: 'Player quality', color: C[5], w: 2, bridge: true, pts: E.filter((e) => e.quality != null).map((e) => ({ x: e.year, y: e.quality, tip: [`${e.team} ${e.year}`, `average player Quality ${f0(e.quality)}`] })) },
        { name: 'Results quality', color: C[2], w: 2, dash: '5 3', bridge: true, pts: E.filter((e) => e.quality_r != null).map((e) => ({ x: e.year, y: e.quality_r, tip: [`${e.team} ${e.year}`, `average Results quality ${f0(e.quality_r)}`] })) },
        { name: 'Squad standing', color: C[3], w: 2, bridge: true, pts: E.filter((e) => e.standing != null).map((e) => ({ x: e.year, y: e.standing, tip: [`${e.team} ${e.year}`, `average career Standing ${f0(e.standing)}`] })) }], { W: 520, yDomain: [0, 100], xs: E.map((e) => e.year) }))));
  if (used.length) out.push(card('Where the players came through', 'How many players in each edition had already been in each other kind of GB squad (a player can count in more than one column). Darker = bigger share of the squad. Click a cell for the players.', h('div', { class: 'tbox' }, heatGrid(pt.map((p) => ({ label: String(p.year), p })), used, (r, k) => { const e = E.find((x) => x.year === r.p.year); const L = e.R.filter((x) => (hist.get(x.k) || []).some((z) => z.y < e.year && kindOf(z.t) === k)); return { v: L.length, share: L.length / (r.p.n || 1), tip: [`${e.team} ${e.year}`, `${L.length} of ${r.p.n} had played ${k}`], onclick: (ev) => gbDrill(ev, `${e.team} ${e.year}: had played ${k}`, L) }; }, { fmt: (d) => `${d.v} · ${Math.round(100 * d.share)}%` }))));
  // the selected edition
  const clubs = d3.rollups(sel.R.filter((r) => r.club), (v) => v, (r) => r.club).sort((a, b) => b[1].length - a[1].length); const v_of = (c) => (clubs.find(([x]) => x === c) || [0, []])[1];
  const edSel = h('select', { onchange: (e) => { location.hash = '#/g/' + enc(id) + '/' + e.target.value; } }, E.slice().reverse().map((e) => h('option', { value: e.year, selected: e === sel || null }, `${e.year} — ${e.place ? ord(e.place) : 'no placing'}`)));
  out.push(card(`${sel.team} ${sel.year}`, sel.event + (sel.place ? ' · finished ' + ord(sel.place) : ''), h('div', { class: 'controls' }, edSel),
    tiles([['Players', sel.R.length], ['First GB squad', sel.R.filter((r) => r.caps === 1).length], ['Average squads', sel.R.length ? f1(d3.mean(sel.R, (r) => r.caps)) : '—', 'GB squads per player, this one included'], ['Roster quality', f0(sel.quality), 'average club-season quality (2022+)'], ['Squad standing', f0(sel.standing), 'average career standing at the time']]),
    h('div', { class: 'grid2' }, h('div', null, h('h3', null, 'Clubs at the time'), clubs.length ? donut(clubs.map(([c, v]) => ({ label: c, v: v.length, tip: [c, v.map((r) => r.n).join(', ')], onclick: (ev) => gbDrill(ev, `${sel.team} ${sel.year}: from ${c}`, v) })), { W: 520, centreLab: 'players', max: 9, otherClick: (ev, rest) => gbDrill(ev, `${sel.team} ${sel.year}: other clubs`, rest.flatMap((d) => v_of(d.label))) }) : h('p', { class: 'note' }, 'Clubs are known where the player has a club roster that season.')),
      h('div', null, h('h3', null, 'Roster'), table(['Player', 'Club then', 'Quality', 'Results quality', 'Standing', 'GB squad no.', 'Total'], sel.R.map((r) => ({ go: '#/p/' + enc(r.known ? r.k : 'h:' + r.k), cells: [r.n, r.club || '—', f0(r.q), f0(r.qr), f0(r.st), ord(r.caps), r.total] })), { num: [2, 3, 4, 5, 6], max: '26rem' })))));
  // who played when
  const P = [...allP].map((k) => { const ed = E.filter((e) => e.R.some((r) => r.k === k)); const r0 = ed[0].R.find((r) => r.k === k); return { k, n: r0.n, known: r0.known, ed, first: ed[0].year }; }).sort((a, b) => a.first - b.first || b.ed.length - a.ed.length || a.n.localeCompare(b.n));
  out.push(card('Who played when', P.length + ' players. Lighter = their first GB squad.', h('div', { class: 'tbox', style: 'max-height:36rem' }, presenceGrid(P.map((p) => ({ label: p.n, go: '#/p/' + enc(p.known ? p.k : 'h:' + p.k), cells: Object.fromEntries(p.ed.map((e) => { const r = e.R.find((x) => x.k === p.k); return [e.year, { color: C[0], op: r.caps === 1 ? 0.45 : 1, tip: [p.n + ' · ' + e.year, (r.club ? r.club + ' · ' : '') + (r.caps === 1 ? 'first GB squad' : ord(r.caps) + ' GB squad')] }]; })) })), E.map((e) => e.year)))));
  return out;
};

// ---------- events ----------
ROUTES.events = async () => {
  const I = await index();
  return [h('h1', null, 'Events'), h('p', { class: 'sub' }, 'Pick a competition to see every UK team’s finish over the years, or one year’s standings.'),
    card(null, null, table(['Competition', 'Results', 'Years'], I.comps.map((c) => ({ go: '#/e/' + enc(c.id), cells: [c.n, c.c, `${c.y0}–${c.y1}`] })), { num: [1] }))];
};
ROUTES.e = async (arg) => {
  const [id, yr] = arg.split('/'); const E = await getJSON('e/' + enc(id) + '.json'); const C = COL(); const I = await index(); await games();
  const tid = new Map(I.teams.map((t) => [t.n + '|' + t.d, t.id]));
  const DORD = ['Open', 'Women', 'Mixed']; const divs = [...new Set(E.results.map((r) => String(r.division)))].sort((a, b) => ((DORD.indexOf(a) + 1) || 9) - ((DORD.indexOf(b) + 1) || 9) || a.localeCompare(b));
  const st = { d: yr ? (divs.includes('Open') ? 'Open' : divs[0]) : 'overview', y: yr || '', sub: '' }; const box = h('div'), medBox = h('div');
  // competitions with several separate events in one season (North / South regionals...): each is its own event, shown side by side
  const subOf = (r) => String(r.event).replace(/\b20\d\d\b/g, '').replace(/^\s*(UKU|UK)\s+/, '').replace(/^(Regionals|Qualifier|Regionals \/ Qualifier)\s*/i, '').trim() || 'Main';
  const subs = (() => { const per = d3.rollups(E.results, (v) => new Set(v.map(subOf)).size, (r) => r.year, (r) => r.division); const multi = per.some(([, ds]) => ds.some(([, n]) => n > 1)); const all = [...new Set(E.results.map(subOf))]; return multi && all.length <= 8 ? all.sort() : []; })();
  const sbox = h('select', { onchange: (e) => { st.sub = e.target.value; draw(); } });
  const overview = () => {   // all divisions together: entries, people, spirit, winners
    const G = _games || {}, yrs = [...new Set(E.results.map((r) => r.year))].sort((a, b) => a - b);
    const per = yrs.map((y) => { const o = { x: String(y) }; divs.forEach((d) => { o[d] = E.results.filter((r) => r.year === y && String(r.division) === d).length; }); return o; });
    const evs = [...new Set(E.results.map((r) => r.event))], sp = evs.map((e) => G[e] && G[e].sp).filter((v) => v != null);
    const spY = yrs.map((y) => { const v = evs.filter((e) => E.results.find((r) => r.event === e).year === y).map((e) => G[e] && G[e].sp).filter((v) => v != null); return { x: y, y: v.length ? d3.mean(v) : null }; }).filter((p) => p.y != null);
    const players = d3.sum(E.results, (r) => +r.players || 0), teams = new Set(E.results.map((r) => r.team + '|' + r.division)).size;
    const wins = divs.map((d) => [d, E.results.filter((r) => String(r.division) === d && r.place === 1).sort((a, b) => b.year - a.year).slice(0, 5)]);
    box.replaceChildren(tiles([['Editions', yrs.length, `${yrs[0]}–${yrs[yrs.length - 1]}`], ['Team entries, all time', E.results.length, 'each team counted once per event'], ['Different teams', teams, 'across all divisions'],
      ['Player places, all time', players ? d3.format(',')(players) : '—', 'roster sizes added up, once per team per event (where we have rosters)'], ['Average spirit', sp.length ? f1(d3.mean(sp)) : '—', sp.length ? `out of 20, from ${sp.length} event${sp.length > 1 ? 's' : ''} with spirit sheets` : 'no spirit sheets for this competition']]),
      h('div', { class: 'grid2' }, card('Teams entered each year', 'UK team entries we hold, by division. Click a division above for its chart and standings.', barChart(per, divs.map((d, i) => ({ key: d, name: d, color: C[i % 8] })), { W: 520, H: 220 })),
        spY.length > 1 ? card('Spirit each year', 'Average spirit score teams received (out of 20).', lineChart([{ name: 'Spirit', color: C[2], pts: spY.map((p) => ({ x: p.x, y: p.y, tip: [String(p.x), f1(p.y)] })) }], { W: 520, H: 220, xs: spY.map((p) => p.x), labels: true, yDomain: [8, 12] })) :
        card('Recent winners', null, h('div', null, ...wins.map(([d, L]) => h('p', null, h('b', null, d + ': '), L.map((r) => `${r.year} ${r.team}`).join(' · ') || '—'))))));
    const bt = d3.rollups(E.results.filter((r) => r.place && r.place <= 3), (v) => ({ g: v.filter((r) => r.place === 1).length, pod: v.length, yrs: v.filter((r) => r.place === 1).map((r) => r.year).sort().join(', ') }), (r) => r.team + '|' + r.division).sort((a, b) => b[1].g - a[1].g || b[1].pod - a[1].pod);
    medBox.replaceChildren(table(['Team', 'Division', 'Titles', 'Podiums', 'Title years'], bt.slice(0, 40).map(([k, d]) => { const [t, dv2] = k.split('|'); return { go: tid.get(k) ? '#/t/' + enc(tid.get(k)) : null, cells: [t, dv2, d.g, d.pod, d.yrs] }; }), { num: [2, 3], max: '26rem' }));
    ys.hidden = true; sbox.hidden = true; };
  const draw = () => {
    if (st.d === 'overview') return overview();
    ys.hidden = false;
    const RA0 = E.results.filter((r) => String(r.division) === st.d), RA = st.sub && st.sub !== '*' ? RA0.filter((r) => subOf(r) === st.sub) : RA0, R = RA.filter((r) => !r.ov);
    sbox.hidden = !subs.length; if (subs.length) sbox.replaceChildren(h('option', { value: '', selected: !st.sub || null }, 'Each event side by side'), h('option', { value: '*', selected: st.sub === '*' || null }, 'All events combined'), ...subs.filter((x) => RA0.some((r) => subOf(r) === x)).map((x) => h('option', { value: x, selected: st.sub === x || null }, x)));
    const best = d3.rollups(R, (v) => v.slice().sort((a, b) => (a.place || 999) - (b.place || 999))[0], (r) => r.team, (r) => r.year);
    const yrs = [...new Set(R.map((r) => r.year))].sort((a, b) => a - b);
    ys.replaceChildren(h('option', { value: '' }, 'All years'), ...yrs.slice().reverse().map((y) => h('option', { value: y, selected: String(y) === st.y || null }, y)));
    if (!st.y && subs.length && !st.sub) {   // side by side: one chart per event, so two winners in one season are both visible
      const parts = subs.filter((x) => R.some((r) => subOf(r) === x));
      box.replaceChildren(h('div', { class: parts.length > 1 ? 'grid2' : '' }, parts.map((x) => { const Rx = R.filter((r) => subOf(r) === x), yx = [...new Set(Rx.map((r) => r.year))].sort((a, b) => a - b);
        const bx = d3.rollups(Rx, (v) => v.slice().sort((a, b) => (a.place || 999) - (b.place || 999))[0], (r) => r.team, (r) => r.year).sort((a, b) => b[1].length - a[1].length).slice(0, 8);
        const mx = Math.max(4, d3.max(bx.flatMap(([, v]) => v.map(([, r]) => r.place || 1))) || 4);
        return h('div', null, h('h3', null, x + ` (${yx.length} season${yx.length === 1 ? '' : 's'})`), lineChart(bx.map(([t, v], i) => ({ name: t, color: C[i % 8], pts: v.map(([y, r]) => ({ x: y, y: r.place, r: r.place <= 3 ? 6 : 3.5, fill: MEDAL(r.place), tip: [t + ' · ' + y, `${r.event}: ${ord(r.place)}${r.field ? ' of ' + r.field : ''}`], go: '#/e/' + enc(id) + '/' + y })).filter((p) => p.y) })), { xs: yx, W: 560, H: 260, labels: true, focus: true, yScale: d3.scaleLog, yDomain: [mx, 1], yAxis: d3.axisLeft(d3.scaleLog([mx, 1], [234, 12])).tickValues([1, 2, 3, 5, 10, 20].filter((v) => v <= mx)).tickFormat(ord) })); })),
        h('p', { class: 'note' }, 'Each event is its own chart, so teams that win different events in the same season are all visible. Pick one event, or all combined, above.'));
    } else if (!st.y) {
      const teams = best.map(([t, v]) => ({ t, pts: v.map(([y, r]) => ({ x: y, y: r.place, r: r.place <= 3 ? 6 : 3.5, fill: MEDAL(r.place), tip: [t + ' · ' + y, `${r.event}: ${ord(r.place)}${r.field ? ' of ' + r.field : ''}`, r.players ? r.players + ' players' : ''].filter(Boolean), go: '#/e/' + enc(id) + '/' + y })).filter((p) => p.y).sort((a, b) => a.x - b.x) })).filter((d) => d.pts.length).sort((a, b) => b.pts.length - a.pts.length || d3.min(a.pts, (p) => p.y) - d3.min(b.pts, (p) => p.y)).slice(0, 10);
      const mx = Math.max(4, d3.max(teams.flatMap((d) => d.pts), (p) => p.y) || 4);
      box.replaceChildren(lineChart(teams.map((d, i) => ({ name: d.t, color: C[i % 8], pts: d.pts })), { xs: yrs, W: 1000, H: 320, labels: true, focus: true, yScale: d3.scaleLog, yDomain: [mx, 1], yAxis: d3.axisLeft(d3.scaleLog([mx, 1], [294, 12])).tickValues([1, 2, 3, 5, 10, 20, 40].filter((v) => v <= mx)).tickFormat(ord) }),
        h('p', { class: 'note' }, 'Higher = better. Medal colours mark podiums. Click a point for that year’s standings. Showing the ' + teams.length + ' UK teams with the most finishes here.'));
    } else {
      const rows = RA.filter((r) => String(r.year) === st.y).sort((a, b) => String(a.event).localeCompare(String(b.event)) || (a.place || 999) - (b.place || 999));
      const multi = new Set(rows.map((r) => r.event)).size > 1;
      box.replaceChildren(table([...(multi ? ['Event'] : []), 'Place', 'Team', 'Players', 'Roster quality', 'GB players', 'Back from last year', 'Top players'],
        rows.map((r) => ({ go: (_games && _games[r.event] && _games[r.event].teams[r.division + '|' + r.team]) ? teLink(r.event, r.division, r.team) : tid.get(r.team + '|' + r.division) ? '#/t/' + enc(tid.get(r.team + '|' + r.division)) : null, cls: r.ov ? 'muted' : null, cells: [...(multi ? [r.event] : []), ord(r.place) + (r.field ? ' / ' + r.field : ''), r.ov ? h('span', { class: 'muted' }, r.team) : h('b', null, r.team), r.players ?? '—', f0(r.quality), r.gb_players ?? '—', pct(r.returning), r.top || ''] })), { max: '40rem' }));
    }
    const bt = best.map(([t, v]) => { const ps = v.map(([, r]) => r.place).filter(Boolean); return { t, g: ps.filter((p) => p === 1).length, pod: ps.filter((p) => p <= 3).length, n: v.length, yrs: R.filter((r) => r.team === t && r.place === 1).map((r) => r.year + (subs.length && st.sub !== '' && st.sub !== '*' ? '' : subs.length ? ' (' + subOf(r) + ')' : '')).sort().join(', '), g2: R.filter((r) => r.team === t && r.place === 1).length }; }).filter((d) => d.pod).sort((a, b) => b.g - a.g || b.pod - a.pod);
    medBox.replaceChildren(bt.length ? table(['Team', 'Titles', 'Podiums', 'Seasons with a result', 'Title years'], bt.map((d) => ({ go: tid.get(d.t + '|' + st.d) ? '#/t/' + enc(tid.get(d.t + '|' + st.d)) : null, cells: [d.t, d.g, d.pod, d.n, d.yrs] })), { num: [1, 2, 3] }) : h('p', { class: 'note' }, 'No UK podiums recorded.'));
  };
  const ys = h('select', { onchange: (e) => { st.y = e.target.value; draw(); } });
  const dv = h('div', { class: 'seg' }, ...[['overview', 'Overview'], ...divs.map((d) => [d, d === 'Women' ? 'Women’s' : d])].map(([k, l]) => h('button', { class: k === st.d ? 'on' : null, onclick: (e) => { st.d = k; e.target.parentNode.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === e.target)); draw(); } }, l)));
  draw();
  return [h('h1', null, E.kind), h('p', { class: 'sub' }, 'Charts show UK teams. A single year shows the full standings where we have them (EUCS schedule site for 2023+ EUCS events; UK teams in bold). Years before 2022 come from ultimate-reference.com and UKU results.'), card(null, null, h('div', { class: 'controls' }, dv, sbox, ys), box), card('Titles and podiums', 'UK teams with a top-three finish here.', medBox)];
};

// ---------- drill-down: the players behind any bar, point, cell or row ----------
let DRX = null;
async function drill() {
  if (DRX) return DRX;
  const [d, I] = await Promise.all([getJSON('drill.json'), index()]);
  const pn = new Map(I.players.map((p) => [p.k, p]));
  const tm = (i) => d.teams[i] ?? '';
  const who = (i) => { if (typeof i === 'string') return { k: null, n: i }; const k = d.keys[i], e = pn.get(k); return { k, n: e ? e.n : String(k).replace(/^h:/, ''), now: e ? e.t : '', last: e ? e.y : null, gb: e ? e.gb : 0 }; };
  const ps = d.ps.map(([p, y, t, dv, q, nw, ev]) => ({ p, y, t: tm(t), dv, q, nw, ev }));
  const mv = d.mv.map(([p, y, f, t, dir, a, b, dl, ten, drop, gb, cross]) => ({ p, y, frm: tm(f), to: tm(t), dir: dir || '', a, b, dl, ten, drop, gb, cross }));
  const lv = d.lv.map(([p, y, t, dv, q, n, gb]) => ({ p, y, t: tm(t), dv, q, n, gb }));
  const hp = d.hp.map(([p, f, l, t, n]) => ({ p, f, l, t: tm(t), n }));
  const hr = d.hr.map(([p, y, t]) => ({ p, y, t: tm(t) }));
  const nat = d.nat.map(([y, dv, t, pl]) => ({ y, dv, t: tm(t), pl }));
  const eu = d.eu.map(([y, dv, t, pl]) => ({ y, dv, t: tm(t), pl }));
  const gbp = d.gbp.map(([sq, y, p, jr, club]) => ({ sq, y, p, jr, club }));
  const yrsOf = d3.rollup(ps, (v) => [...new Set(v.map((r) => r.y))].sort(), (r) => r.p);
  const tnorm = (s) => String(s).toLowerCase().replace(/\b(ultimate|club|ufc|the|open|mixed|women)\b/g, '').replace(/[^a-z0-9]/g, '');
  // who played for a team in a season: club rosters from 2022; before that, the rosters listed for European / world events
  const roster = (team, y, dv) => {
    let a = ps.filter((r) => r.t === team && r.y === y); if (dv && a.some((r) => r.dv === dv)) a = a.filter((r) => r.dv === dv);
    if (a.length || y >= 2022) return a;
    const n = tnorm(team); return hr.filter((r) => r.y === y && n && (tnorm(r.t) === n || tnorm(r.t).startsWith(n) || n.startsWith(tnorm(r.t)))).map((r) => ({ ...r, hist: 1 }));
  };
  DRX = { who, ps, mv, lv, hp, hr, nat, eu, gbp, yrsOf, roster, upTo: (p, y) => (yrsOf.get(p) || []).filter((x) => x <= y).length,
    tid: new Map(I.teams.map((t) => [t.n + '|' + t.d, t.id])), tidN: new Map(I.teams.map((t) => [t.n, t.id])) };
  return DRX;
}
const pcell = (w) => w.k ? playerLink(w.k, w.n) : w.n;
const nowOf = (w) => w.last ? `${w.now || '—'} (${w.last})` : '—';
const anchorOf = (ev) => { let n = ev && (ev.currentTarget instanceof Element ? ev.currentTarget : ev.target); while (n && n.parentElement && n.parentElement !== VIEW) n = n.parentElement; return n && n.parentElement === VIEW ? n : null; };
/** open a players panel under the section that was clicked. build(D) returns {title, note, head, rows:[{cells, sv}], num, sum, extra} */
function dr(ev, build) {
  const at = anchorOf(ev);
  drill().then((D) => showDrill(at, build(D))).catch((e) => { console.error(e); showDrill(at, { title: 'Couldn’t load the players', rows: [], empty: String(e.message || e) }); });
}
function sortTable(head, rows, num) {
  const st = { c: -1, dir: 1 }, wrap = h('div');
  const val = (r, i) => r.sv && r.sv[i] !== undefined && r.sv[i] !== null ? r.sv[i] : (r.cells[i] instanceof Node ? r.cells[i].textContent : r.cells[i]);
  const draw = () => {
    const R = st.c < 0 ? rows : rows.slice().sort((a, b) => { const x = val(a, st.c), y = val(b, st.c); if (x == null || x === '—') return 1; if (y == null || y === '—') return -1; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * st.dir; });
    wrap.replaceChildren(table(head.map((c, i) => h('span', { class: 'sorth', title: 'Sort', onclick: () => { st.dir = st.c === i ? -st.dir : (num.includes(i) ? -1 : 1); st.c = i; draw(); } }, c, st.c === i ? (st.dir > 0 ? ' ▲' : ' ▼') : '')), R, { num, max: '32rem' }));
  };
  draw(); return wrap;
}
function showDrill(at, o) {
  VIEW.querySelectorAll('.drill').forEach((x) => x.remove());
  const rows = o.rows || [];
  const el = h('section', { class: 'card drill' },
    h('div', { class: 'drillhead' }, h('div', null, h('h2', null, o.title), o.note ? h('p', { class: 'note' }, o.note) : null), h('button', { class: 'btn', onclick: () => el.remove() }, 'Close ✕')),
    o.sum ? tiles(o.sum) : null, ...(o.extra || []),
    rows.length ? [sortTable(o.head, rows, o.num || []), h('p', { class: 'note' }, `${rows.length} row${rows.length === 1 ? '' : 's'}. Click a column heading to sort, a name for the profile.`)] : h('p', { class: 'note' }, o.empty || 'No players recorded for this.'));
  if (at) at.after(el); else VIEW.append(el);
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
// people drill for the new cards (Max, 17 Oct: a tile, not a list at the bottom). L: [{k, n, d?}] -> table with a profile link and a detail column
const peopleDrill = (ev, title, L, note) => showDrill(anchorOf(ev), { title, note, head: ['Player', 'Detail'], rows: L.map((r) => ({ cells: [r.k && !r.k.startsWith('?') ? playerLink(r.k, r.n) : r.n, r.d || ''], sv: [r.n, r.d || ''] })), empty: 'No one in this group.' });
const DIRW = { up: 'to a stronger team', level: 'similar level', down: 'to a weaker team', '': 'level unknown' };
const mvRows = (D, L, o = {}) => L.slice().sort((a, b) => b.y - a.y || (b.dl ?? -999) - (a.dl ?? -999)).map((m) => { const w = D.who(m.p);
  return { cells: [pcell(w), m.y, m.frm, m.to, f0(m.a), f0(m.b), sgn(m.dl), m.ten, ...(o.extra ? o.extra(m) : [])], sv: [w.n, m.y, null, null, m.a, m.b, m.dl, m.ten] }; });
const MVHEAD = ['Player', 'Into season', 'From', 'To', 'Old team level', 'New team level', 'Change', 'Seasons at old team'];
const lvRows = (D, L) => L.slice().sort((a, b) => (b.q ?? -1) - (a.q ?? -1)).map((r) => { const w = D.who(r.p);
  return { cells: [pcell(w), r.y, r.t || '—', r.dv || '—', f0(r.q), r.n, r.gb ? 'yes' : ''], sv: [w.n, r.y, null, null, r.q, r.n, r.gb] }; });
const LVHEAD = ['Player', 'Last season', 'Team that season', 'Division', 'Quality that season', 'Seasons in the data', 'Played GB'];
const playerSeasonRows = (D, L, y) => d3.groups(L, (r) => r.p).map(([p, rs]) => { const w = D.who(p), q = d3.max(rs, (r) => r.q), ev = d3.sum(rs, (r) => r.ev || 0);
  return { cells: [pcell(w), [...new Set(rs.map((r) => r.t))].join(', '), ev || '—', f0(q), D.upTo(p, y), w.gb ? w.gb : '', nowOf(w)], sv: [w.n, null, ev, q, D.upTo(p, y), w.gb, w.last] }; }).sort((a, b) => (b.sv[3] ?? -1) - (a.sv[3] ?? -1));
const PSHEAD = ['Player', 'Team', 'Events', 'Quality that season', 'Seasons 2022+ (to then)', 'GB squads', 'Latest team'];

// ---------- trends ----------
const finding = (txt, tone) => h('p', { class: 'finding ' + (tone || '') }, txt);
function scatter(pts, o = {}) {
  const W = o.W || 520, H = o.H || 300, m = { l: 44, r: 12, t: 12, b: 34 };
  const { box, svg } = svgBox(W, H);
  const x = d3.scaleLinear(o.xDomain || d3.extent(pts, (p) => p.x), [m.l, W - m.r]).nice(), y = d3.scaleLinear(o.yDomain || d3.extent(pts, (p) => p.y), [H - m.b, m.t]).nice();
  axes(svg, x, y, W, H, m, { xAxis: d3.axisBottom(x).ticks(5).tickFormat(o.xFmt || null), yAxis: d3.axisLeft(y).ticks(5).tickFormat(o.yFmt || null) });
  if (o.xLab) svg.append('text').attr('x', W - m.r).attr('y', H - 2).attr('text-anchor', 'end').text(o.xLab);
  if (o.yLab) svg.append('text').attr('x', m.l + 4).attr('y', m.t + 10).text(o.yLab);
  onTip(svg.append('g').selectAll('circle').data(pts).join('circle').attr('cx', (p) => x(p.x)).attr('cy', (p) => y(p.y)).attr('r', 4).attr('fill', (p) => p.color || COL()[0]).attr('fill-opacity', 0.65).style('cursor', (p) => p.go || p.onclick ? 'pointer' : null).on('click', (e, p) => { if (p.onclick) p.onclick(e); else if (p.go) location.hash = p.go; }), (p) => [...p.tip, ...(p.onclick ? [CLICK] : [])]);
  if (pts.length > 4) { const mx = d3.mean(pts, (p) => p.x), my = d3.mean(pts, (p) => p.y), b = d3.sum(pts, (p) => (p.x - mx) * (p.y - my)) / (d3.sum(pts, (p) => (p.x - mx) ** 2) || 1);
    const [x0, x1] = x.domain(); svg.append('line').attr('x1', x(x0)).attr('x2', x(x1)).attr('y1', y(my + b * (x0 - mx))).attr('y2', y(my + b * (x1 - mx))).attr('stroke', css('--muted')).attr('stroke-dasharray', '4 3'); }
  return box;
}
const change = (a, b) => b == null || a == null ? null : b - a;
// ---------- findings: what the data can and cannot say ----------
const GRADE = { strong: ['Strong', 'large n, clear gap, survives the obvious split'], suggestive: ['Suggestive', 'clear gap but small n or an obvious selection story'], weak: ['Weak', 'visible, but could be noise or selection'] };
function findingChart(ch, C) {
  const pf = (v) => v == null ? '—' : d3.format('.0%')(v);
  const fmtv = ch.yfmt === 'pct' ? pf : (v) => v == null ? '—' : d3.format('.1f')(v);
  if (ch.type === 'lines') return lineChart(ch.series.map((s, i) => ({ name: s.name, color: C[i % 8], w: s.w || 2, dash: s.dash ? '5 3' : null, pts: s.pts.filter((p) => p[1] != null).map((p) => ({ x: p[0], y: p[1], tip: [s.name + ' · ' + p[0], fmtv(p[1]) + (p[2] ? ` (n=${p[2]})` : '')] })) })), { W: 1000, H: 300, yDomain: ch.yfmt === 'pct' ? [0, 1] : null, yFmt: ch.yfmt === 'pct' ? d3.format('.0%') : null, legend: true, xLabel: ch.xlabel });
  if (ch.type === 'bars') return barChart(ch.rows.map((r) => Object.assign({ x: r.x }, ...ch.keys.map((k) => ({ [k.key]: r[k.key] })), { tip: r.n ? `n=${r.n}` : null })), ch.keys.map((k, i) => ({ key: k.key, name: k.name, color: C[i % 8] })), { W: 1000, H: 260, yFmt: ch.yfmt === 'pct' ? d3.format('.0%') : null, vFmt: ch.yfmt === 'pct' ? pf : null, stacked: false });
  if (ch.type === 'grouped' && ch.rows.some((r) => r.n && r.n.club != null && r.n.uni != null)) {   // two shares per group: a dumbbell, with the n beside it
    const pf2 = d3.format('.0%');
    return h('div', null, h('p', { class: 'note' }, `Each row is a university. Green dot: share of leavers who ${ch.keys[0].name.toLowerCase()} and are seen playing after university; grey dot: the same for ${ch.keys[1].name.toLowerCase()}. The gap between them is the difference. n = leavers we can judge.`),
      dotRange(ch.rows.map((r) => ({ label: `${r.x} (n ${r.n.club} / ${r.n.uni})`, v: r.club, lo: Math.min(r.club, r.uni), hi: Math.max(r.club, r.uni), color: C[2], v2: r.uni,
        tip: [r.x, `${ch.keys[0].name}: ${pf2(r.club)} of ${r.n.club} seen after`, `${ch.keys[1].name}: ${pf2(r.uni)} of ${r.n.uni} seen after`] })), { W: 1000, labW: 240, xDomain: [0, 1], fmt: pf2, second: '#9aa39a' })); }
  if (ch.type === 'grouped' && ch.rows.length > 7 && ch.keys.length > 2) {   // many groups x 3+ series: one small chart per series, short labels, so nothing collides on a phone
    const box = h('div', { class: 'grid3' }); const short = (x) => String(x).replace(/[\u2013-].*$/, '');
    ch.keys.forEach((k, i) => box.append(h('div', null, h('h3', null, k.name), barChart(ch.rows.map((r) => ({ x: short(r.x), v: r[k.key] || 0 })), [{ key: 'v', name: k.name, color: C[i % 8] }], { W: 360, H: 220, yFmt: ch.yfmt === 'pct' ? d3.format('.0%') : null }))));
    return h('div', null, box, h('p', { class: 'note' }, (ch.xlabel ? ch.xlabel[0].toUpperCase() + ch.xlabel.slice(1) : 'Groups') + ' along the bottom; each label is the start of a two-year band (22 = 22 to 23). Hover a bar for the count.')); }
  if (ch.type === 'grouped') { return h('div', null, barChart(ch.rows, ch.keys.map((k, i) => ({ key: k.key, name: k.name, color: C[i % 8] })), { W: 1000, H: 260, grouped: true, yFmt: ch.yfmt === 'pct' ? d3.format('.0%') : null, xLab: ch.xlabel })); }
  if (false) { const box = h('div', { class: ch.keys.length > 2 ? 'grid3' : 'grid2' }); ch.keys.forEach((k, i) => box.append(h('div', null, h('h3', null, k.name), barChart(ch.rows.map((r) => ({ x: r.x, v: r[k.key], tip: r.n ? `n=${(r.n || {})[k.key] ?? '—'}` : null })), [{ key: 'v', name: k.name, color: C[i % 8] }], { W: ch.keys.length > 2 ? 330 : 480, H: 220, yFmt: ch.yfmt === 'pct' ? d3.format('.0%') : null, vFmt: ch.yfmt === 'pct' ? pf : null })))); return box; }
  if (ch.type === 'hbars') return hbars(ch.rows.filter((r) => r.v != null).map((r, i) => ({ label: r.label, v: r.v, color: C[0], tip: [r.label, (ch.yfmt === 'pct' ? pf(r.v) : d3.format('.1f')(r.v)) + (r.n ? ` · n=${r.n}` : '') + (r.sub ? ' · ' + r.sub : '')] })), { W: 1000, labW: 400, maxLab: 62, fmt: ch.yfmt === 'pct' ? pf : d3.format('.1f') });
  if (ch.type === 'table') return table(ch.head, ch.rows.map((r) => ({ cells: r.map((v, i) => { const f = (ch.fmt || [])[i]; return f === 'pct' ? pf(v) : f === 'sgn' ? sgn1(v) : v == null ? '—' : v; }) })), { num: ch.head.map((_, i) => i).filter((i) => i > 0) });
  if (ch.type === 'scatter') { const gcol = (g) => ({ Senior: C[0], U24: C[1], Junior: C[2], Other: C[7] }[g] || C[0]);
    const sc = scatter(ch.pts.map((p, i) => ({ x: p[0], y: p[1], color: ch.groups ? gcol(ch.groups[i]) : C[0], tip: [p[2], `${ch.xlabel}: ${p[0]}`, `${ch.ylabel}: ${p[1]}`] })), { W: 1000, H: 340, xLab: ch.xlabel, yLab: ch.ylabel, yDomain: ch.flipy ? [d3.max(ch.pts, (p) => p[1]) + 1, 1] : null });
    if (ch.groups) sc.append(legend([...new Set(ch.groups)].map((g) => [g === 'Other' ? 'Beach / masters / indoor' : g, gcol(g), 'dot']))); return sc; }
  return null;
}
// the question bank on the Findings page: rules/question_bank.json via findings.py
const QSTAT = { answered: ['Answered', 'qs-ans'], partly: ['Partly', 'qs-part'], 'needs data': ['Needs data', 'qs-need'] };
function questionBank(B, onFinding) {
  if (!B) return null;
  const st = { t: 'all', s: 'all' }, box = h('div');
  const cnt = (f) => B.questions.filter(f).length;
  const segs = (opts, key) => h('div', { class: 'seg' }, ...opts.map(([k, l]) => h('button', { class: k === st[key] ? 'on' : null, onclick: (e) => { st[key] = k; e.target.parentNode.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === e.target)); draw(); } }, l)));
  const draw = () => box.replaceChildren(...B.themes.filter(([tid]) => st.t === 'all' || st.t === tid).map(([tid, tn, td]) => {
    const qs = B.questions.filter((q) => q.theme === tid && (st.s === 'all' || q.status === st.s)); if (!qs.length) return '';
    return h('div', { class: 'qtheme' }, h('h3', null, tn), h('p', { class: 'note' }, td),
      ...qs.map((q) => h('details', { class: 'qitem' },
        h('summary', null, h('span', { class: 'qstat ' + QSTAT[q.status][1], 'data-tip': JSON.stringify([QSTAT[q.status][0], B.status_help[q.status]]) }, QSTAT[q.status][0]), ' ', h('b', null, q.q)),
        h('ul', null, ...q.x.map((x) => h('li', null, x))),
        h('p', null, h('b', null, 'What would answer it. '), q.data, h('span', { class: 'muted' }, ` Held by: ${q.holder}.`)),
        h('p', { class: 'note' }, 'From: ' + q.origin, q.finding ? ' · ' : '', q.finding ? h('a', { href: '#/findings', onclick: (e) => { e.preventDefault(); onFinding(q.finding); } }, `See the finding (${(GRADE[q.fgrade] || [q.fgrade])[0].toLowerCase()} evidence) →`) : ''))));
  }));
  draw();
  const el = card('Questions we are trying to answer', B.goal,
    h('div', { class: 'controls' }, segs([['all', 'All stages'], ...B.themes.map(([k, n]) => [k, n])], 't')),
    h('div', { class: 'controls' }, segs([['all', `All (${B.questions.length})`], ...Object.entries(QSTAT).map(([k, [l]]) => [k, `${l} (${cnt((q) => q.status === k)})`])], 's'),
      h('span', { class: 'note' }, 'Click a question for the detail. The file behind this list (rules/question_bank.json) is meant to be edited: add, reword or retire questions as the work moves.')),
    box);
  el.id = 'questions'; return el;
}
ROUTES.findings = async () => {
  const D = await getJSON('findings.json'); const C = COL();
  const st = { level: 'All' }; const list = h('div');
  const TOPIC = { base_rate: 'Retention and dropout', survival: 'Retention and dropout', who_leaves: 'Retention and dropout', peak_leave: 'Retention and dropout', dose: 'How much people play', event_mix: 'How much people play', event_level: 'How much people play',
    moves_survival: 'Moves and careers', div_switch: 'Moves and careers', talent_flow: 'Moves and careers', gb_composition: 'GB', age_proxy: 'GB', gb_retention: 'GB', uni_club: 'University and pathway', gb_uni: 'University and pathway', rec_after: 'Retention and dropout', youth_after: 'GB', funnel: 'University and pathway', spirit: 'Spirit' };
  const TOPICS = ['Retention and dropout', 'How much people play', 'Moves and careers', 'University and pathway', 'GB', 'Spirit', 'Other'];
  const draw = () => { const F = D.findings.filter((f) => st.level === 'All' || f.level === st.level || TOPIC[f.id] === st.level);
    list.replaceChildren(...TOPICS.map((tp) => { const G = F.filter((f) => (TOPIC[f.id] || 'Other') === tp); if (!G.length) return null;
      return h('section', null, h('h2', { class: 'sect' }, `${tp} (${G.length})`),
        h('div', { class: 'grid2' }, ...G.map((f) => { const g = GRADE[f.grade] || [f.grade, ''];
          return h('a', { class: 'fsum', href: '#/findings', onclick: (e) => { e.preventDefault(); const el = document.getElementById('f-' + f.id); el.open = true; el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } },
            h('span', { class: 'fgrade ' + f.grade }, g[0]), ' ', h('b', null, f.q), h('div', { class: 'note' }, (f.result || '').split(/(?<=\.)\s/)[0])); }))); }).filter(Boolean),
      h('h2', { class: 'sect' }, 'In full'), ...F.map((f) => {
    const g = GRADE[f.grade] || [f.grade, ''];
    const el = card(null, null,
      h('div', { class: 'fhead' }, h('span', { class: 'fgrade ' + f.grade, 'data-tip': JSON.stringify(['Evidence: ' + g[0], g[1]]) }, g[0]), h('span', { class: 'flevel' }, f.level + ' · ' + f.group), f.n ? h('span', { class: 'flevel' }, 'n = ' + d3.format(',')(f.n)) : null),
      h('h2', null, f.q),
      h('p', { class: 'fhyp' }, h('b', null, 'Hypothesis. '), f.hyp),
      h('p', { class: 'finding flat' }, h('b', null, 'What the data shows. '), f.result),
      findingChart(f.chart, C),
      f.lists ? h('div', { class: 'grid2' }, f.lists.gone_while_good ? h('div', null, h('h3', null, 'Gone while good: left in their best season (Quality 50+)'), table(['Player', 'Peak season', 'Peak Quality'], f.lists.gone_while_good.map(([k, n, y, q]) => ({ go: '#/p/' + enc(k), cells: [n, y, q] })), { num: [1, 2], max: '18rem' })) : null,
        f.lists.long_tail ? h('div', null, h('h3', null, 'Long tails: 2+ seasons past a 50+ peak'), table(['Player', 'Peak', 'Peak Quality', 'Last seen'], f.lists.long_tail.map(([k, n, y, q, l]) => ({ go: '#/p/' + enc(k), cells: [n, y, q, l] })), { num: [1, 2, 3], max: '18rem' })) : null) : null,
      h('details', { class: 'fmeta' }, h('summary', null, 'How it was measured, what could produce the same pattern, and what would settle it'),
        h('p', null, h('b', null, 'Method. '), f.method),
        h('p', null, h('b', null, 'Could also be explained by: ')), h('ul', null, f.confounds.map((c) => h('li', null, c))),
        h('p', null, h('b', null, 'Data that would settle it: ')), h('ul', null, f.gaps.map((c) => h('li', null, c)))));
    const det = h('details', { class: 'fdet' }, h('summary', null, h('span', { class: 'fgrade ' + f.grade }, (GRADE[f.grade] || [f.grade])[0]), ' ', h('b', null, f.q), h('span', { class: 'muted' }, '  · ' + (TOPIC[f.id] || 'Other'))), el); det.id = 'f-' + f.id; return det; })); };
  draw();
  return [h('h1', null, 'Findings'), h('p', { class: 'sub' }, `What the data can and cannot say about retention, careers, clubs and GB. Each finding is a question, a hypothesis, the test, the result and an honest grade. Built ${D.built} from seasons up to ${D.now}. Nothing here feeds player or team scores.`),
    D.bank ? h('p', null, h('a', { href: '#/findings', onclick: (e) => { e.preventDefault(); document.getElementById('questions').scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, `Jump to the ${D.bank.questions.length} questions we are trying to answer ↓`), h('span', { class: 'muted' }, ` (${D.bank.questions.filter((q) => q.status === 'answered').length} answered, ${D.bank.questions.filter((q) => q.status === 'partly').length} partly, ${D.bank.questions.filter((q) => q.status === 'needs data').length} need data)`)) : null,
    card(null, null, h('div', { class: 'controls' }, h('div', { class: 'seg' }, ...['All', 'Retention and dropout', 'How much people play', 'Moves and careers', 'University and pathway', 'GB', 'Spirit'].map((l) => h('button', { class: l === st.level ? 'on' : null, onclick: (e) => { st.level = l; e.target.parentNode.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === e.target)); draw(); } }, l))),
      h('span', { class: 'note' }, 'Grades: ', ...Object.entries(GRADE).flatMap(([k, [n, d]], i) => [i ? ' · ' : '', h('span', { class: 'fgrade ' + k }, n), ' ' + d]))),
      h('details', null, h('summary', null, 'Definitions used throughout'), h('pre', { class: 'defs' }, D.defs))),
    list,
    questionBank(D.bank, (id) => { st.level = 'All'; draw(); const el = document.getElementById('f-' + id); if (el) { el.open = true; } if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }),
    card('Questions we cannot answer yet', 'Each of these is a standard question in participation and talent-development research. The data to answer it does not exist in what we hold; the right-hand column is what would.',
      table(['Question', 'Why not', 'What would answer it'], D.cannot.map((c) => ({ cells: [h('b', null, c.q), c.why, c.need] })))),
    card('Who to ask', 'The findings point at specific groups a short survey would learn most from. Each list is already on this site.',
      h('ul', null, h('li', null, h('b', null, 'Gone while good: '), 'players who left in their best season (list above under “Do players leave soon after their best season”). Ask why.'),
        h('li', null, h('b', null, 'Missed one season: '), 'a quarter come back, three quarters do not. Ask the ones who came back what brought them back, and the ones who did not what would.'),
        h('li', null, h('b', null, 'One-event players: '), 'half are never seen again. Ask at the event, not after.'),
        h('li', null, h('b', null, 'Moved to a weaker team: '), 'a quarter are gone the next season, against a tenth after a move up. Ask whether the move was the first step out or a way to keep playing.'),
        h('li', null, h('b', null, 'Division switchers: '), 'Open → Mixed and Mixed → Women both come with a Quality jump and high retention. Ask what made the switch work.')))];
};

// ---------- engagement: participation by level, sessions and community events, journeys, masters (site/data/engage.json, from the data model) ----------
const ENG_FMT = ['grass', 'indoor', 'beach'], ENG_SEG = [['all', 'Everyone'], ['club', 'Club'], ['university', 'University'], ['junior', 'Junior'], ['masters', 'Masters'], ['recreational', 'Recreational']];
const ENG_TOPLBL = { intl_national: 'International (national teams)', intl_club: 'International club', nationals: 'National championships', series: 'National series & qualifiers', university: 'University', community: 'Community tournaments', sessions: 'Club sessions only', league: 'Recreational league only', roster: 'Club squad list only', 'not seen': 'Not seen' };
const LADDER_TIER = { intl_national: 'gb', intl_club: 'international', nationals: 'nationals', series: 'tour', university: 'university', community: 'recreational', sessions: 'recreational', league: 'recreational', junior: 'youth' };
ROUTES.engage = async () => {
  const E = await getJSON('engage.json'); const C = COL();
  const LV = Object.entries(E.levels).sort((a, b) => a[1].order - b[1].order).filter(([k]) => k !== 'roster');
  const out = [h('h1', null, 'Engagement'), h('p', { class: 'sub' }, 'How and where people take part in UK ultimate: every level from GB squads to club sessions and hat tournaments, how many teams and people we can see at each, and how people move between them. Built from the data model; nothing here feeds Quality or team ratings.')];
  const S = E.series, M = E.masters;
  out.push(tiles([['Levels on the ladder', LV.length, 'from GB squads to junior and schools'], ['Session and community series', new Set(S.map((r) => r.s)).size, `${S.length} series-years with names (${d3.min(S, (r) => r.y)}–${d3.max(S, (r) => r.y)})`],
    ['People at sessions and hats', d3.sum(S, (r) => r.people), 'places across all series-years (a person counts once per series-year)'], ['Masters players', M.length, 'anyone with a Master, Grand Master or Great Grand Master appearance']]));

  // ---- the ladder
  { const st = { m: 't', f: 'all', s: 'all', from: 2016 }, box = h('div');
    const Y = d3.range(2010, 2027);
    const cellOf = (lv, y) => { const R = E.ladder.filter((r) => r.lv === lv && r.y === y && (st.f === 'all' || r.f === st.f) && (st.s === 'all' || r.s === st.s));
      const ev = d3.sum(R, (r) => r.ev), t = d3.sum(R, (r) => r.t), p = d3.sum(R, (r) => r.p);
      const est = d3.sum(R, (r) => r.t * ((E.sizes[r.f] || E.sizes.grass).med)), lo = d3.sum(R, (r) => r.t * ((E.sizes[r.f] || E.sizes.grass).q1)), hi = d3.sum(R, (r) => r.t * ((E.sizes[r.f] || E.sizes.grass).q3));
      const ppl = (st.m === 't' || st.m === 'e') && !t && p;   // sessions and leagues have people, not teams: show people, marked
      return { ev, t, p, est, lo, hi, ppl, v: ppl ? p : { t, ev, p, e: Math.round(est) }[st.m] }; };
    const draw = () => { const ys = Y.filter((y) => y >= st.from); const rows = LV.map(([k, v]) => ({ label: v.name.replace(' (national teams)', ''), k }));
      const mx = d3.max(rows, (r) => d3.max(ys, (y) => cellOf(r.k, y).v)) || 1;
      box.replaceChildren(h('div', { class: 'chartwide' }, heatGrid(rows, ys.map(String), (r, c) => { const d = cellOf(r.k, +c);
        return { v: d.v, ppl: d.ppl, share: d.v / mx, onclick: LADDER_TIER[r.k] ? () => window.PE_SET && window.PE_SET(LADDER_TIER[r.k], +c) : null, tip: [`${r.label} · ${c}`, `${d.ev} events or squads`, `${d.t} teams`, `${d.p} named people`, d.t ? `estimated players ${Math.round(d.lo)}–${Math.round(d.hi)} (from team counts × typical roster size)` : 'no teams held'] }; },
        { labW: 210, cw: st.from < 2016 ? 52 : 74, fmt: (d) => d3.format(d.v >= 10000 ? '.2s' : ',')(d.v) + (d.ppl ? ' ppl' : '') })),
        h('p', { class: 'note' }, LV.filter(([k]) => !Y.some((y) => cellOf(k, y).ev)).map(([, v]) => v.name).join(', ') ? 'Rungs with nothing held yet: ' + LV.filter(([k]) => !Y.some((y) => cellOf(k, y).ev)).map(([, v]) => v.name).join(', ') + '. These are the data we want (league sign-ups such as KAPOW and Curve, junior rosters).' : ''));
    };
    const seg = (opts, key) => h('div', { class: 'seg' }, ...opts.map(([k, l]) => h('button', { class: k === st[key] ? 'on' : null, onclick: (e) => { st[key] = k; e.target.parentNode.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === e.target)); draw(); } }, l)));
    draw();
    out.push(card('The participation ladder', 'How to read it: rungs run from the most committed play at the top (GB, then international club, Nationals, Tour and regionals) down to recreational play (club sessions, hats, leagues, beginners and community events, and indoor apart from indoor nationals); university and youth sit alongside as their own groups. Click any cell to list the people in the explorer below. Each rung is a kind of activity (rules/levels.csv). Cells count what we hold for that rung in that year. Teams come from standings and rosters, so indoor, beach and university appear as teams even though we hold few of their rosters; named people only where a roster, squad or session list exists. Estimated players multiply team counts by the typical roster size for the format (below), so they are a range, not a count.',
      h('div', { class: 'controls' }, seg([['t', 'Teams'], ['ev', 'Events'], ['p', 'Named people'], ['e', 'Estimated players']], 'm'), seg([['all', 'All formats'], ...ENG_FMT.map((f) => [f, f[0].toUpperCase() + f.slice(1)])], 'f')),
      h('div', { class: 'controls' }, seg(ENG_SEG, 's'), seg([[2016, 'Since 2016'], [2010, 'Since 2010']], 'from')), box)); }

  // ---- the populations we care about: people seen in each segment by year (named people only)
  { const SEGS = ENG_SEG.slice(1); const ys = d3.range(2022, 2027);
    const segP = (sg, y) => d3.sum(E.ladder.filter((r) => r.s === sg && r.y === y), (r) => r.p), segT = (sg, y) => d3.sum(E.ladder.filter((r) => r.s === sg && r.y === y), (r) => r.t);
    out.push(card('The populations', 'Named people (left) and teams (right) we can see in each population each year. Recreational = club sessions, hats, beginners events, leagues and community listings; it is the population with the least data today, which is why it looks small. Growth since 2022 is mostly coverage growing, not the sport.',
      h('div', { class: 'grid2' },
        h('div', null, h('h3', null, 'Named people'), barChart(ys.map((y) => Object.assign({ x: String(y) }, ...SEGS.map(([k]) => ({ [k]: segP(k, y) })))), SEGS.map(([k, l], i) => ({ key: k, name: l, color: C[[0, 4, 2, 1, 3][i]] })), { W: 480, H: 230 })),
        h('div', null, h('h3', null, 'Teams'), barChart(ys.map((y) => Object.assign({ x: String(y) }, ...SEGS.map(([k]) => ({ [k]: segT(k, y) })))), SEGS.map(([k, l], i) => ({ key: k, name: l, color: C[[0, 4, 2, 1, 3][i]] })), { W: 480, H: 230 }))))); }
  // ---- what kinds of event are on the calendar, by year
  if (E.cal_types && E.cal_types.length) { const T = [...new Set(E.cal_types.map((r) => r.t))].sort((a, b) => d3.sum(E.cal_types.filter((r) => r.t === b), (r) => r.n) - d3.sum(E.cal_types.filter((r) => r.t === a), (r) => r.n)); const ys = [...new Set(E.cal_types.map((r) => r.y))].sort();
    out.push(card('What kinds of event are run', 'Every listing on the UKU events calendar by year, grouped by what it is. The calendar lists what UKU knows about, so club-run hats and leagues are under-counted; the 2026 count is to date.',
      barChart(ys.map((y) => Object.assign({ x: String(y) }, ...T.map((t) => ({ [t]: d3.sum(E.cal_types.filter((r) => r.y === y && r.t === t), (r) => r.n) })))), T.map((t, i) => ({ key: t, name: t, color: C[i % 8] })), { W: 1000, H: 260 }))); }
  // ---- roster sizes
  out.push(card('How big is a team?', 'Players named on one team at one event, from the rosters we hold (teams with at least 5 names). The middle half of teams sit in the range shown. This is what turns team counts into a player estimate.',
    table(['Format', 'Team rosters measured', 'Typical', 'Middle half'], ENG_FMT.filter((f) => E.sizes[f]).map((f) => ({ cells: [f[0].toUpperCase() + f.slice(1), E.sizes[f].n, Math.round(E.sizes[f].med), `${Math.round(E.sizes[f].q1)}–${Math.round(E.sizes[f].q3)}`] })), { num: [1, 2] }),
    h('p', { class: 'note' }, E.sizes.indoor_note)));

  // ---- sessions and community events
  { const pct = (a, b) => b ? d3.format('.0%')(a / b) : '—';
    const SC = [['intl', 'Also international / GB that year', COL()[1]], ['nat', 'Also Nationals', COL()[0]], ['tour', 'Also Tour / regionals', '#5b9bd5'], ['other', 'Something else', '#c9b46a'], ['none', 'Nothing else we can see', '#b9bdc3']];
    const swho = h('p', { class: 'note' }, 'Click a block for the names.');
    const sers = [...new Set(S.map((r) => r.label))].sort();
    const sviz = h('div', { class: 'grid2' }, ...sers.map((l) => { const R = S.filter((r) => r.label === l).sort((a, b) => a.y - b.y);
      return h('div', null, h('h3', null, l), h('p', { class: 'note' }, R[0].kind + (R.some((r) => r.back != null) ? ' · back from last year: ' + R.filter((r) => r.back != null).map((r) => `${r.y} ${pct(r.back, r.prev)}`).join(', ') : '')),
        barChart(R.map((r) => Object.assign({ x: String(r.y), _r: r }, ...SC.map(([k]) => ({ [k]: (r.who || []).filter((w) => w[2] === k).length })))), SC.map(([k, n, c]) => ({ key: k, name: n, color: c })),
          { W: 480, H: 200, onClick: (d, k, ev) => { const L = (d._r.who || []).filter((w) => w[2] === k.key); peopleDrill(ev, `${l} ${d.x}: ${k.name.toLowerCase()} (${L.length})`, L.map((w) => ({ k: w[0], n: w[1] }))); } })); }));
    out.push(card('Club sessions and community events', 'Series where we hold the names of who came: invite-only and seasonal club sessions, and hat tournaments. Each bar is everyone who came that year, coloured by the highest other thing we see them play that same year. Click a block for the names.',
      sviz, swho, h('details', null, h('summary', null, 'The numbers as a table'),
      h('div', { class: 'tscroll' }, table(['Series', 'Year', 'What', 'Sessions / teams', 'People', 'Waitlist', 'Back from last year', 'Also at a tournament that year', 'Also international that year', 'Never seen at a tournament'],
        S.slice().sort((a, b) => a.label.localeCompare(b.label) || a.y - b.y).map((r) => ({ cells: [h('b', null, r.label), r.y, r.kind, r.teams ? `${r.teams} teams` : `${r.sessions} sessions`, r.people, r.wait || '—', r.back == null ? '—' : `${r.back} (${pct(r.back, r.prev)})`, pct(r.people - r.none, r.people), pct(r.intl, r.people), pct(r.never, r.people)] })), { num: [1, 3, 4, 5] }))),

            h('p', { class: 'note' }, 'A hat in 2021 shows few people "at a tournament that year" because almost no UK tournaments ran in 2021, not because hat players do not play elsewhere. "Never seen" depends on what we hold: indoor, beach and university are team-only, so some of these people do play, just where we cannot see names.'),
      E.overlap.length ? h('div', null, h('h3', null, 'The same people at different series'), hbars(E.overlap.sort((a, b) => b.n - a.n).slice(0, 15).map((o) => ({ label: `${o.a} & ${o.b}`, v: o.n, tip: [`${o.a} and ${o.b}`, `${o.n} people at both`] })), { W: 1000, labW: 420, maxLab: 70 })) : null)); }

  // ---- journeys
  { const J = E.journeys, ys = [...new Set(J.trans.map((t) => t.y))].sort(), st = { y: ys[ys.length - 2] || ys[ys.length - 1] }, box = h('div'), mixBox = h('div');
    const ORD = ['intl_national', 'intl_club', 'nationals', 'series', 'university', 'community', 'sessions', 'roster', 'not seen'];
    const draw = () => { const T = J.trans.filter((t) => t.y === st.y); const A = ORD.filter((k) => T.some((t) => t.a === k)), B = ORD.filter((k) => T.some((t) => t.b === k));
      const tot = (a) => d3.sum(T.filter((t) => t.a === a), (t) => t.n);
      box.replaceChildren(h('div', { class: 'chartwide' }, heatGrid(A.map((a) => ({ label: ENG_TOPLBL[a], k: a })), B.map((b) => ENG_TOPLBL[b]), (r, c) => { const b = B.find((x) => ENG_TOPLBL[x] === c); const n = d3.sum(T.filter((t) => t.a === r.k && t.b === b), (t) => t.n);
        return { v: n, share: n / (tot(r.k) || 1), tip: [`${ENG_TOPLBL[r.k]} in ${st.y} → ${c} in ${st.y + 1}`, `${n} people (${d3.format('.0%')(n / (tot(r.k) || 1))} of that row)`] }; }, { labW: 220, cw: 108 })));
      const X = J.mix.filter((m) => m.y === st.y + 1).sort((a, b) => b.n - a.n).slice(0, 14);
      mixBox.replaceChildren(hbars(X.map((m) => ({ label: ENG_TOPLBL[m.top] + (m.extra ? ' ' + m.extra.replace(/\+/g, ' + ') : ''), v: m.n, tip: [ENG_TOPLBL[m.top] + m.extra, `${m.n} people in ${st.y + 1}`] })), { W: 1000, labW: 460, maxLab: 70 })); };
    draw();
    out.push(card('Journeys: how people’s seasons change', 'Each person’s season is placed on the highest rung they reached that year. The grid shows where the people on each rung one year were the next. Rows add up across, so a dark cell is where most of that row went.',
      h('div', { class: 'controls' }, h('select', { onchange: (e) => { st.y = +e.target.value; draw(); } }, ys.filter((y) => y < 2026).map((y) => h('option', { value: y, selected: y === st.y ? true : null }, `${y} → ${y + 1}`)))), box,
      h('h3', null, 'What a season looks like (the following year)'), h('p', { class: 'note' }, 'The commonest combinations: highest rung, plus sessions, community events and formats other than grass where named.'), mixBox,
      h('p', { class: 'note' }, J.note))); }

  // ---- university -> club (site/data/uni_journeys.json, model/uni_journeys.py)
  { const UJ = await getJSON('uni_journeys.json').catch(() => null);
    if (UJ) { const I = await index(); const onSite = new Set(I.players.map((p) => p.k));
      const unis = Object.keys(UJ.unis), NM = (u) => u === 'kcl' ? 'KCL' : u[0].toUpperCase() + u.slice(1);
      const frac = (s) => { const [a, b] = s.split('/').map(Number); return b ? `${a} of ${b} (${d3.format('.0%')(a / b)})` : '—'; };
      let ca = 0, cb = 0, ua = 0, ub = 0;
      unis.forEach((u) => { const [a, b] = UJ.unis[u].club_seen.split('/').map(Number), [c, d] = UJ.unis[u].uni_only_seen.split('/').map(Number); ca += a; cb += b; ua += c; ub += d; });
      const st = { u: 'all', f: 'all' }, box = h('div');
      const draw = () => { const L = unis.filter((u) => st.u === 'all' || u === st.u).flatMap((u) => UJ.people[u].map((p) => Object.assign({ u }, p)))
          .filter((p) => st.f === 'all' || (st.f === 'club' ? (p.during || p.uni_club) : st.f === 'after' ? p.after : st.f === 'gb' ? p.gb : !(p.during || p.uni_club)));
        box.replaceChildren(h('p', { class: 'note' }, `${L.length} players`), h('div', { class: 'tscroll' }, table(['Player', 'University', 'University seasons', 'Club while at university', 'Seen after university', 'Went to', 'GB'],
          L.sort((a, b) => a.s1.localeCompare(b.s1) || a.n.localeCompare(b.n)).map((p) => ({ go: onSite.has(p.k) ? '#/p/' + enc(p.k) : null,
            cells: [p.n, NM(p.u), p.s0 === p.s1 ? p.s0 : `${p.s0} to ${p.s1}`, p.during ? 'Yes' : p.uni_club ? 'With the university team' : '—', p.judged ? (p.after ? 'Yes' : 'Not yet seen') : 'Too soon', p.to.join(', ') || '—', p.gb ? 'GB' : ''] })), { num: [] }))); };
      const seg = (opts, key) => h('div', { class: 'seg' }, ...opts.map(([k, l]) => h('button', { class: k === st[key] ? 'on' : null, onclick: (e) => { st[key] = k; e.target.parentNode.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === e.target)); draw(); } }, l)));
      draw();
      out.push(card('University → club', `Universities whose squads we hold by name (Instagram posts: ${unis.map(NM).join(', ')}). "Club while at university" means a club roster or club event during their university years, or the university team entering a club event (Open Tour, indoor qualifiers, Lemmings Luau); beginners events do not count. "Seen after" means any club, GB or community activity after the summer of their last university season. Only players whose last season ended before ${UJ.last_club_year} are judged.`,
        tiles([['Played club while at university', frac(`${ca}/${cb}`), 'of those, seen in the sport after university'], ['University only', frac(`${ua}/${ub}`), 'seen in the sport after university'], ['Players on university squads', d3.sum(unis, (u) => UJ.unis[u].players), unis.length + ' universities'], ['With a GB appearance', d3.sum(unis, (u) => UJ.unis[u].gb), 'at any point']]),
        ujBars(UJ, unis, NM),
        UJ.depth ? h('div', { class: 'grid2' }, h('div', null, h('h3', null, 'Seen after university, by the best team they reached'), barChart(['1s', '2s', '3s and below'].filter((k) => UJ.depth[k]).map((k) => ({ x: k, pct: UJ.depth[k].after / (UJ.depth[k].n || 1), n: UJ.depth[k].n })), [{ key: 'pct', name: 'Share seen after', color: C[2] }], { W: 480, H: 200, yFmt: d3.format('.0%') }), h('p', { class: 'note' }, ['1s', '2s', '3s and below'].filter((k) => UJ.depth[k]).map((k) => `${k}: ${UJ.depth[k].after} of ${UJ.depth[k].n}`).join(' · ') + '. Players who never made a university 1st team almost never appear in the club game afterwards.')),
          h('div', null, h('h3', null, 'Where their players go after university'), ujDest(UJ, unis, NM))) : h('div', null, h('h3', null, 'Where their players go after university'), ujDest(UJ, unis, NM)),
        h('p', { class: 'note' }, 'Not proof of cause: keener players probably do both. Club rosters are patchy (indoor, beach and many smaller clubs are team-only), so some university-only players do play on where we cannot see names. Some strong university squads are largely club players already (Leeds women with SMOG and Horizon, Exeter with Bristol).'),
        h('div', { class: 'controls' }, seg([['all', 'All universities'], ...unis.map((u) => [u, NM(u)])], 'u'), seg([['all', 'Everyone'], ['club', 'Played club at uni'], ['uni', 'University only'], ['after', 'Seen after'], ['gb', 'GB']], 'f')), box)); } }

  // ---- masters journeys
  { const st = { t: 'all', p: 'all' }, box = h('div'), barBox = h('div');
    const PATHS = ['GB senior before', 'GB youth before', 'Club before', 'Kit list / roster only before', 'First seen at masters'], PC = { 'GB senior before': C[0], 'GB youth before': C[5], 'Club before': C[2], 'Kit list / roster only before': C[6], 'First seen at masters': C[7] };
    const ys = d3.range(d3.min(M, (m) => m.y0), d3.max(M, (m) => m.y0) + 1);
    barBox.append(barChart(ys.map((y) => Object.assign({ x: String(y) }, ...PATHS.map((p) => ({ [p]: M.filter((m) => m.y0 === y && m.path === p).length })))), PATHS.map((p) => ({ key: p, name: p, color: PC[p] })), { W: 1000, H: 240 }));
    const draw = () => { const L = M.filter((m) => (st.t === 'all' || m.tier === st.t) && (st.p === 'all' || m.path === st.p));
      box.replaceChildren(h('p', { class: 'note' }, `${L.length} players`), h('div', { class: 'tscroll' }, table(['Player', 'First masters season', 'Level', 'Format', 'First masters team', 'Before that', 'Gap since last seen', 'Masters seasons'],
        L.map((m) => ({ go: m.k.startsWith('?') ? null : '#/p/' + enc(m.k), cells: [m.n, m.y0, m.tier, m.f.join(', '), m.first.join(', '), m.path, m.gap == null ? '—' : m.gap + (m.gap === 1 ? ' year' : ' years'), m.years.length] })), { num: [1, 6, 7] }))); };
    const seg = (opts, key) => h('div', { class: 'seg' }, ...opts.map(([k, l]) => h('button', { class: k === st[key] ? 'on' : null, onclick: (e) => { st[key] = k; e.target.parentNode.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === e.target)); draw(); } }, l)));
    draw();
    out.push(card('Into masters', 'Everyone with a Master, Grand Master or Great Grand Master appearance (grass, beach or indoor; club or GB), by the season of their first one, and what we saw of them before it. Our data starts in 2010, so "first seen at masters" includes many who played GB or club before 2010 (Si’s point): senior GB squads back to the 1990s would explain most of that group.',
      tiles(PATHS.map((p) => [p, M.filter((m) => m.path === p).length, d3.format('.0%')(M.filter((m) => m.path === p).length / M.length) + ' of masters players'])), barBox,
      h('div', { class: 'controls' }, seg([['all', 'All levels'], ['Master', 'Masters'], ['Grand Master', 'Grand Masters'], ['Great Grand Master', 'Great Grand Masters']], 't'), seg([['all', 'Any path'], ...PATHS.map((p) => [p, p.replace(' before', '').replace('Kit list / roster only', 'Squad list only')])], 'p')), box)); }
  return out;
};
// ---------- universities (UKU / BUCS university events, from the published schedule sheets) ----------
const UCOMP = [['Indoor', 'Mixed'], ['Indoor', 'Men'], ['Indoor', 'Women'], ['Outdoor', 'Mixed'], ['Outdoor', 'Men'], ['Outdoor', 'Women'], ['Beach', 'Mixed']];
const uFinish = (r) => r[3] === 'Nationals' ? `${r[1] === 'Indoor' ? 'Nats ' : ''}${r[4].replace('Div ', 'D')} ${ord(r[6])}${r[7] ? ' / ' + r[7] : ''}` : `Regionals ${ord(r[6])}${r[7] ? ' / ' + r[7] : ''}${r[5] ? ' · ' + r[5] : ''}`;
function uBest(rs) {   // best finish among a list of result rows: nationals Div 1 > Div 2 > Div 3 > regionals, then rank
  const key = (r) => (r[3] === 'Nationals' ? (+r[4].slice(-1)) * 1000 : 9000) + r[6];
  return rs.slice().sort((a, b) => key(a) - key(b))[0];
}
const uMedal = (r) => r && r[3] === 'Nationals' && r[4] === 'Div 1' && r[6] <= 3 ? MEDAL(r[6]) : null;
// strength over time in a table row: every season the data holds, a dot per season, latest dot larger; hover lists the values
function strengthSpark(all, xs, name, color) {
  const pts = all.filter((p) => p[1] != null); if (!pts.length) return '—';
  const W = 150, H = 30, num = xs.every((v) => /^\d{4}$/.test(v)), x = num ? ((sc) => (v) => sc(+v))(d3.scaleLinear(d3.extent(xs, (v) => +v), [5, W - 5])) : d3.scalePoint(xs, [5, W - 5]), y = d3.scaleLinear([0, 100], [H - 4, 4]);
  const el = h('span', { class: 'spark hasinfo' }); const sv = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', W).attr('height', H);
  sv.append('line').attr('x1', 5).attr('x2', W - 5).attr('y1', y(50)).attr('y2', y(50)).attr('stroke', 'currentColor').attr('stroke-opacity', 0.15).attr('stroke-dasharray', '2 3');
  if (pts.length > 1) sv.append('path').attr('d', d3.line().x((p) => x(p[0])).y((p) => y(p[1]))(pts)).attr('fill', 'none').attr('stroke', color).attr('stroke-width', 1.8);
  pts.forEach((p, i) => sv.append('circle').attr('cx', x(p[0])).attr('cy', y(p[1])).attr('r', i === pts.length - 1 ? 3.2 : 2).attr('fill', color));
  el.setAttribute('data-tip', JSON.stringify([name + ': strength by season (0–100)', ...pts.map((p, i) => `${p[0]}: ${f0(p[1])}` + (i ? `  (${p[1] - pts[i - 1][1] >= 0 ? '+' : ''}${f0(p[1] - pts[i - 1][1])})` : '')), pts.length === 1 ? 'Only one season in the data' : '']));
  return el;
}
ROUTES.uni = async () => {
  const U = await getJSON('uni.json'); const C = COL(); const S = U.seasons, last = S[S.length - 1];
  const bys = U.by_season;
  const out = [h('h1', null, 'Universities'), h('p', { class: 'sub' }, `University ultimate from the UKU / BUCS event schedules: indoor regionals and nationals (Mixed, Men’s, Women’s, Div 1 and Div 2), outdoor nationals (Championship, Trophy, Shield), Mixed outdoor and beach, ${S[0]} to ${last}. ${U.coverage.results} team finishes from ${U.coverage.sheets} published schedule sheets.`),
    h('p', { class: 'mpnote' }, 'Mostly teams only: BUCS and UKU university rosters are not published. Five universities’ squads are held by name from their own posts (below); UKU collects every university nationals roster through JustGo, and an export would link all of them to the club data.')];
  const L = bys[bys.length - 1];
  out.push(tiles([['Universities ' + last, L.unis, 'with at least one team at a UKU / BUCS event'], ['Team entries ' + last, L.teams, 'each team counted once per competition'], ['Indoor teams ' + last, (L['Indoor|Mixed'] || 0) + (L['Indoor|Men'] || 0) + (L['Indoor|Women'] || 0), `Mixed ${L['Indoor|Mixed'] || 0} · Men ${L['Indoor|Men'] || 0} · Women ${L['Indoor|Women'] || 0}`], ['National titles', U.champs.length, 'Div 1 national champions in the data']]));
  out.push(card('How many university teams play', 'Distinct teams at each season’s events (indoor counts every team entered at regionals; outdoor counts teams at nationals). 2021-22 indoor is missing: no schedules were published for that season.',
    barChart(bys.map((b) => ({ x: b.s, mx: b['Indoor|Mixed'], mn: b['Indoor|Men'], wo: b['Indoor|Women'] })), [{ key: 'mx', name: 'Indoor Mixed', color: C[0] }, { key: 'mn', name: 'Indoor Men', color: C[1] }, { key: 'wo', name: 'Indoor Women', color: C[2] }], { W: 1000, H: 240 })));
  // universities with named squads (Instagram posts): squad flow for one at a time, and the before / during / after summary
  { const UJ = await getJSON('uni_journeys.json').catch(() => null);
    if (UJ) { const ids = Object.keys(UJ.unis), nm = (i) => (U.unis.find((x) => x.id === i) || { n: i }).n, I = await index(), flowBox = h('div');
      const sel = h('select', { onchange: () => drawF() }, ids.map((i) => h('option', { value: i }, nm(i))));
      const drawF = () => { flowBox.replaceChildren(ujSquadFlow(UJ.people[sel.value], I)); };
      drawF();
      const tot = (k) => ids.reduce((a, i) => a + UJ.unis[i][k], 0);
      const nInit = ids.reduce((a, i) => a + UJ.people[i].filter((p) => /^[A-Za-z]\.?\s/.test(p.n)).length, 0), nAll = ids.reduce((a, i) => a + UJ.people[i].length, 0);
      out.push(card('Universities with named squads', `For ${ids.length} universities we hold squads by name, from their own posts (${ids.map(nm).join(', ')}). That links university players to club, GB and community data before, during and after university. "Before" and "after" are by calendar year: a club event in the autumn after a player's last university season counts as during, not after. ${nInit} of the ${nAll} names are initials only on the posts and can rarely be matched to club rows, so the club shares below are lower bounds. Click a university for its full picture.`,
        ujBars(UJ, ids, nm), h('h3', null, 'Where their players go after university'), h('p', { class: 'note' }, 'Club teams the leavers play for, counted once per player.'), ujDest(UJ, ids, nm),
        h('h3', null, 'Squad flow'), h('p', { class: 'note' }, 'Each column is a season; blocks are intakes; leavers are coloured by whether we see them playing after university.'), h('div', { class: 'controls' }, sel), flowBox,
        h('p', { class: 'note' }, ids.map((i) => h('a', { href: '#/u/' + enc(i), style: 'margin-right:12px' }, nm(i) + ' →'))))); } }
  { const R = await getJSON('uni_rank.json').catch(() => null);
    if (R) { const st = { q: '', u: '' }, box = h('div'), us = [...new Set(R.people.flatMap((x) => x.u))].sort();
      const draw = () => { const L = R.people.filter((x) => (!st.q || x.n.toLowerCase().includes(st.q)) && (!st.u || x.u.includes(st.u)));
        box.replaceChildren(table(['#', 'Player', 'University', 'Uni score', 'Seasons', 'Latest team', 'Best result latest season'], L.slice(0, 300).map((x) => { const l = x.seasons[x.seasons.length - 1];
          return { go: '#/p/' + enc(x.k), cells: [x.r, h('b', null, x.n), x.u.map((u) => u === 'kcl' ? 'KCL' : u[0].toUpperCase() + u.slice(1)).join(', '), f0(x.st), x.seasons.length, `${l.team} ${l.s}`, l.why.split(';')[0]] }; }), { num: [0, 3, 4], max: '36rem' })); };
      draw();
      out.push(card('University player ranking', 'University players ranked against each other only, never against club players (university ultimate sits below U20 level). Each season: 80% the best result of a team the player was on the squad for (Div 1 nationals count most, then Div 2, Div 3 / Shield, then regionals; outdoor in full, indoor ×0.85, beach ×0.6; the season’s best result = 100), 20% how many events they played (up to 5). No individual stats exist, so there is no production component. The score is a recency-weighted mean of seasons, pulled down a little for players with one season. Only the ' + us.length + ' universities with named squads are covered. Click a player.',
        h('div', { class: 'controls' }, h('input', { type: 'search', placeholder: 'Find a player', oninput: (e) => { st.q = e.target.value.trim().toLowerCase(); draw(); } }),
          h('select', { onchange: (e) => { st.u = e.target.value; draw(); } }, h('option', { value: '' }, 'All universities'), ...us.map((u) => h('option', { value: u }, u === 'kcl' ? 'KCL' : u[0].toUpperCase() + u.slice(1))))), box)); } }
  // champions grid
  const ch = new Map(U.champs.map((c) => [c[0] + '|' + c[1] + '|' + c[2], c]));
  const uid = new Map(U.unis.map((u) => [u.n, u.id]));
  out.push(card('National champions', 'Div 1 winners by season and competition. Click a university for its page.',
    table(['Season', ...UCOMP.map(([f, d]) => `${f} ${d}`)], S.slice().reverse().map((s) => ({ cells: [s, ...UCOMP.map(([f, d]) => { const c = ch.get(s + '|' + f + '|' + d); return c ? h('a', { href: '#/u/' + enc(uid.get(c[4])) }, c[3]) : '—'; })] })))));
  // strength table
  const st = { q: '', d: 'all' }; const box = h('div');
  const sval = (u, s) => st.d === 'all' ? u.strength[s] : (u.best[s] || {})[st.d];
  const draw = () => { const rows = U.unis.filter((u) => !st.q || u.n.toLowerCase().includes(st.q)).map((u) => ({ u, v: sval(u, last) })).sort((a, b) => (b.v ?? -1) - (a.v ?? -1) || a.u.n.localeCompare(b.u.n));
    box.replaceChildren(table(['#', 'University', 'Strength ' + last, `Strength over time (${S[0]} → ${last})`, 'Team entries ' + last, 'Divisions ' + last, 'Titles', 'Seasons'], rows.map(({ u, v }, i) => ({ go: '#/u/' + enc(u.id), cells: [v == null ? '—' : i + 1, h('b', null, u.n), v == null ? '—' : f0(v),
      strengthSpark(S.map((s) => [s, sval(u, s)]), S, u.n, C[0]),
      u.teams_by_season[last] ?? '—', (u.divs_last || []).join(', ') || '—', u.titles.length || '—', u.seasons] })), { num: [0, 2, 4, 6, 7], max: '40rem' })); };
  draw();
  out.push(card('University programme strength', 'Strength (0–100) ranks every indoor team in the country each season: Div 1 nationals in finishing order, then Div 2 nationals, then teams that only played regionals, placed by how far down their region they finished (an estimate). A university’s score in a division is its best team’s score; the overall score averages Mixed, Men’s and Women’s, counting 0 for a division with no team, so it rewards a programme that fields strong teams across all three.',
    h('div', { class: 'controls' }, h('input', { type: 'search', placeholder: 'Filter universities', oninput: (e) => { st.q = e.target.value.trim().toLowerCase(); draw(); } }),
      h('div', { class: 'seg' }, ...[['all', 'All three divisions'], ['Mixed', 'Mixed'], ['Men', 'Men’s'], ['Women', 'Women’s']].map(([k, l]) => h('button', { class: k === st.d ? 'on' : null, onclick: (e) => { st.d = k; e.target.parentNode.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === e.target)); draw(); } }, l)))), box));
  // depth: most teams
  const deep = U.unis.map((u) => ({ n: u.n, id: u.id, v: u.teams_by_season[last] || 0 })).sort((a, b) => b.v - a.v).slice(0, 15);
  out.push(h('div', { class: 'grid2' },
    card('Biggest programmes ' + last, 'Team entries this season across all university competitions (a 2nd or 3rd team counts separately). A rough proxy for how many students play; real numbers need membership data.',
      hbars(deep.map((d) => ({ label: d.n, v: d.v, go: '#/u/' + enc(d.id), tip: [d.n, d.v + ' team entries in ' + last] })), { W: 520, labW: 150 })),
    card('What is and is not here', null, h('ul', null,
      h('li', null, 'Seasons 2022-23 to 2025-26 complete for indoor regionals and nationals; outdoor nationals 2021-22 to 2025-26; Mixed outdoor from 2023-24; beach 2025-26.'),
      h('li', null, '2021-22 indoor and 2022-23 Mixed outdoor: only winners posts exist, no schedules, so they are left out.'),
      h('li', null, 'Earlier seasons (before 2021) are not on the current UKU site.'),
      h('li', null, `${U.n_games} scored games are in the sheets too; a game-score rating for university teams is a next step.`),
      h('li', null, 'No player names anywhere public. The JustGo roster export would connect these teams to players and to the club game.')))));
  return out;
};
ROUTES.u = async (id) => {
  const U = await getJSON('uni.json'); const C = COL(); const u = U.unis.find((x) => x.id === id); if (!u) throw new Error('University not found');
  const S = U.seasons, last = S[S.length - 1];
  const out = [h('h1', null, u.n), h('p', { class: 'sub' }, `University ultimate · ${u.seasons} season${u.seasons === 1 ? '' : 's'} in the data · ${u.titles.length} national title${u.titles.length === 1 ? '' : 's'}`),
    tiles([['Strength ' + last, f0(u.strength[last]), 'all three divisions (0–100)'], ['Team entries ' + last, u.teams_by_season[last] ?? '—', 'each team once per competition'], ['Divisions ' + last, (u.divs_last || []).join(', ') || '—'], ['National titles', u.titles.length, u.titles.map((t) => `${t[0]} ${t[1]} ${t[2]}`).join(', ') || 'none in the data']])];
  out.push(card('Strength over time', 'Best team’s national standing each season by division (0–100; see the Universities page for how it is built), with the three-division average.',
    lineChart([{ name: 'All three (average)', color: C[7], w: 3, pts: S.filter((s) => u.strength[s] != null).map((s) => ({ x: s, y: u.strength[s], tip: [u.n + ' ' + s, 'average ' + f0(u.strength[s])] })) },
      ...['Mixed', 'Men', 'Women'].map((d, i) => ({ name: d, color: C[i], pts: S.filter((s) => (u.best[s] || {})[d] != null).map((s) => ({ x: s, y: u.best[s][d], tip: [`${u.n} ${d} ${s}`, f0(u.best[s][d])] })) }))].filter((x) => x.pts.length), { W: 1000, H: 260, yDomain: [0, 100], legend: true, xs: S })));
  // grid of best finishes
  const cells = (f, d) => S.map((s) => { const rs = u.res.filter((r) => r[0] === s && r[1] === f && r[2] === d); const b = uBest(rs); if (!b) return '—'; const col = uMedal(b);
    return h('span', { class: col ? 'medal' : null, style: col ? `background:${col};color:#1b1b1b;padding:0 6px;border-radius:9px` : null, 'data-tip': JSON.stringify([`${u.n} · ${f} ${d} · ${s}`, ...rs.map((r) => `${r[8]}: ${uFinish(r)}`)]) }, uFinish(b) + ((() => { const nt = new Set(rs.map((r) => r[8])).size; return nt > 1 ? ` (+${nt - 1} team${nt > 2 ? 's' : ''})` : ''; })())); });
  out.push(card('Best finish each season', 'Best team in each competition, with how many other teams the university entered. Gold, silver and bronze mark national podiums. Hover for every team’s result.',
    table(['Competition', ...S], UCOMP.filter(([f, d]) => u.res.some((r) => r[1] === f && r[2] === d)).map(([f, d]) => ({ cells: [`${f} ${d}`, ...cells(f, d)] })))));
  out.push(card('Every result', null, table(['Season', 'Competition', 'Stage', 'Team', 'Finish'], u.res.slice().reverse().map((r) => ({ cells: [r[0], `${r[1]} ${r[2]}`, r[3] === 'Nationals' ? 'Nationals ' + r[4] : 'Regionals' + (r[5] ? ' (' + r[5] + ')' : ''), r[8], `${ord(r[6])}${r[7] ? ' of ' + r[7] : ''}`] })), { num: [], max: '32rem' })));
  { const sc = await spiritCard('uni:' + id, u.n); if (sc) out.push(sc); }
  const UJ = await getJSON('uni_journeys.json').catch(() => null);
  if (UJ && UJ.unis[id]) out.push(...await uniPeople(id, u.n, UJ));
  else out.push(h('p', { class: 'note' }, 'Players are not linked for this university yet: we hold its team results only. Named squads come from the university’s own posts (Loughborough, Bath, KCL, Leeds and Exeter so far) or would come from UKU’s JustGo exports. ', h('a', { href: '#/uni' }, 'All universities →')));
  return out;
};

// ---------- university -> club visuals (uni_journeys.json): shared by the Universities page, the Engagement page and each university page ----------
const UJ_NM = (U, i) => i === 'kcl' ? 'KCL' : (U && (U.unis || []).find((x) => x.id === i) || { n: i[0].toUpperCase() + i.slice(1) }).n;
const UJ_DEST = (p) => p.after ? 'Seen playing after university' : p.judged ? 'Not seen since' : 'Too soon to tell';
const UJ_DEST_COL = () => { const C = COL(); return [['Seen playing after university', C[2]], ['Not seen since', '#8a8f94'], ['Too soon to tell', '#d3d6d9']]; };
function ujSquadFlow(P, I) {
  const ss = [...new Set(P.flatMap((p) => p.ys))].sort();
  return ss.length >= 2 ? squadFlow(P.map((p) => ({ k: p.k, n: p.n, ys: p.ys.slice().sort(), after: p.after, judged: p.judged })), ss, { index: I, dest: UJ_DEST, destLegend: UJ_DEST_COL() }) : h('p', { class: 'note' }, 'Only one season of squads held.');
}
// two 100% bars per university: who the squad players are, and what happened to the leavers
function ujBars(UJ, ids, nmOf) {
  // Two plain questions per university, each bar = 100% of that university's players; click any segment for the names
  const C = COL(), pc = d3.format('.0%');
  const show = (ev, title, L) => peopleDrill(ev, title, L.slice().sort((a, b) => a.n.localeCompare(b.n)).map((p) => ({ k: p.k, n: p.n, d: [p.pre && p.pre.top ? 'before: ' + p.pre.top : '', p.mid && p.mid.top ? 'during: ' + p.mid.top : '', p.to && p.to.length ? 'after: ' + p.to.join(', ') : ''].filter(Boolean).join(' · ') })), 'Names without a link are initials-only on the posts and not yet matched to a profile.');
  const seg = (uni, L, n, color, what) => ({ v: n ? L.length / n : 0, label: L.length, color, tip: [nmOf(uni), `${L.length} of ${n} ${what} (${pc(n ? L.length / n : 0)})`], onclick: (ev) => show(ev, `${nmOf(uni)}: ${what} (${L.length})`, L) });
  const mk = (i) => { const P = UJ.people[i], n = P.length;
    const A = P.filter((p) => p.before), B = P.filter((p) => !p.before && (p.during || p.uni_club)), O = P.filter((p) => !p.before && !(p.during || p.uni_club));
    return { label: `${nmOf(i)} (${n})`, parts: [seg(i, A, n, C[0], 'were already club players before university'), seg(i, B, n, C[2], 'started club while at university'), seg(i, O, n, '#b9bdc3', 'show no club before or during university')] }; };
  const mk2 = (i) => { const J = UJ.people[i].filter((p) => p.judged), n = J.length;
    const Y = J.filter((p) => p.after), N = J.filter((p) => !p.after);
    return { label: `${nmOf(i)} (${n})`, parts: [seg(i, Y, n, C[2], 'leavers still playing after university'), seg(i, N, n, '#b9bdc3', 'leavers we never see play again')] }; };
  return h('div', null, h('div', { class: 'grid2' },
    h('div', null, h('h3', null, 'Where did their squad players start?'), h('p', { class: 'note' }, 'Each bar is every named squad player at that university (number in brackets). Blue: played club before they arrived. Green: first club team while at university. Grey: no club before or during university in our data (they may play club after; initials-only names are harder to match).'),
      hbarsStack(ids.map(mk), { W: 480, labW: 150 }), legend([['Club before university', C[0]], ['Started club at university', C[2]], ['No club before or during', '#b9bdc3']])),
    h('div', null, h('h3', null, 'After they leave, do they keep playing?'), h('p', { class: 'note' }, `Only players whose last university season is over and we’ve had a club season since (number in brackets). Green: seen playing club, GB or community events after. Grey: not seen again.`),
      hbarsStack(ids.map(mk2), { W: 480, labW: 150 }), legend([['Still playing', C[2]], ['Not seen again', '#b9bdc3']]))), h('p', { class: 'note' }, 'Click any coloured segment to list the players in it.'));
}
// where graduates go: destination clubs stacked by university
function ujDest(UJ, ids, nmOf) {
  const C = COL(); const cnt = {}; ids.forEach((i, j) => UJ.people[i].forEach((p) => p.to.forEach((t) => { cnt[t] = cnt[t] || {}; cnt[t][i] = (cnt[t][i] || 0) + 1; })));
  const rows = Object.entries(cnt).map(([t, by]) => ({ t, by, n: d3.sum(Object.values(by)) })).sort((a, b) => b.n - a.n).slice(0, 14); const mx = d3.max(rows, (r) => r.n) || 1;
  return h('div', null, hbarsStack(rows.map((r) => ({ label: `${r.t} (${r.n})`, parts: ids.map((i, j) => ({ v: (r.by[i] || 0) / mx, label: r.by[i] || 0, color: C[j % 8], tip: [r.t, `${r.by[i] || 0} from ${nmOf(i)}`] })) })), { W: 1000, labW: 260 }), legend(ids.map((i, j) => [nmOf(i), C[j % 8]])));
}
// a university's named squads: squad flow, before / during / after, clubs either side, GB by season, every player (site/data/uni_journeys.json)
const UPH = [['pre', 'Before university'], ['mid', 'While at university'], ['post', 'After university']];
async function uniPeople(id, name, UJ) {
  const S = UJ.unis[id], P = UJ.people[id], I = await index(), onSite = new Set(I.players.map((p) => p.k)), C = COL(), out = [];
  const pc = (a, b) => b ? d3.format('.0%')(a / b) : '—';
  const [ca, cb] = S.club_seen.split('/').map(Number), [ua, ub] = S.uni_only_seen.split('/').map(Number);
  out.push(h('h2', { class: 'sect' }, `${name}’s players`));
  out.push(h('p', { class: 'note' }, `From ${name}’s own squad posts (Instagram, supplied by Max): ${P.length} players across ${S.seasons.length} seasons (${S.seasons[0]} to ${S.seasons[S.seasons.length - 1]}), on championship, BUCS and club-event squads. Beginners-event teams are not counted as squads.`));
  out.push(tiles([['Players on squads', P.length, `${S.seasons.length} seasons`], ['GB at any point', S.gb, `${S.gb_youth_before} youth GB before university · ${S.gb_during} GB while at university`],
    ['Played club while at university', S.club_during, `${pc(S.club_during, P.length)} of the squad players`], ['Seen in the sport after', `${ca + ua} of ${cb + ub}`, `leavers we can judge: ${ca}/${cb} who played club, ${ua}/${ub} university only`]]));
  // squad flow
  const seasons = [...new Set(P.flatMap((p) => p.ys))].sort();
  if (seasons.length >= 2) out.push(card('Squad flow', 'Everyone on any of the university’s squads each season, split by the season they first appear. Bands carry each intake into the next season. The blocks to the right of a column are players not on a squad the next season, coloured by whether we see them playing anywhere (club, GB, community) after university. Click any part for the players.',
    ujSquadFlow(P, I)));
  // before / during / after
  const R = S.rungs.filter((r) => UPH.some(([ph]) => (S.grid[ph] || {})[r]));
  out.push(card('Before, during and after university', 'Each player placed on the highest level we see them reach in each period: before their first university season, while at university (outside the university squads), and after their last. "Not seen" means nothing outside the university squads in that period — for after, partly because many have only just left.',
    h('div', { class: 'chartwide' }, heatGrid(R.map((r) => ({ label: r, k: r })), UPH.map(([, l]) => l), (row, col) => { const ph = UPH.find(([, l]) => l === col)[0]; const n = (S.grid[ph] || {})[row.k] || 0;
      return { v: n, share: row.k === 'Not seen' ? 0 : n / (d3.max(UPH, ([q]) => d3.max(R.filter((x) => x !== 'Not seen'), (x) => (S.grid[q] || {})[x] || 0)) || 1), tip: [`${row.label} · ${col}`, `${n} players (${pc(n, P.length)})`] }; }, { labW: 240, cw: 150 }))));
  // clubs either side
  const cmx = d3.max(UPH, ([ph]) => d3.max(S.clubs[ph], (x) => x[1]) || 0) || 1;
  const ctab = (ph, i) => S.clubs[ph].length ? hbars(S.clubs[ph].slice(0, 10).map(([c, n]) => ({ label: c, v: n, color: C[[0, 2, 1][i]], tip: [c, `${n} ${name} players`] })), { W: 330, labW: 150, xDomain: [0, cmx] }) : h('p', { class: 'note' }, 'None seen.');
  out.push(card('Clubs connected', 'Club teams the university’s players were on before, alongside, and after their university years (each player counted once per club per period).',
    h('div', { class: 'grid3' }, ...UPH.map(([ph, l], i) => h('div', null, h('h3', null, l), ctab(ph, i))))));
  // by season
  const ss = Object.keys(S.by_season).sort();
  const TN = [...new Set(ss.flatMap((s) => Object.keys(S.by_season[s].teams)))].sort();
  out.push(card('Season by season', 'Left: players on each squad that season (1s, 2s…), new arrivals in the tooltip. Right: how many of that season’s players we also see in the club game or a GB squad.',
    h('div', { class: 'grid2' },
      h('div', null, h('h3', null, 'Squad players by team'), barChart(ss.map((s) => Object.assign({ x: s }, ...TN.map((t) => ({ ['t' + t]: S.by_season[s].teams[t] || 0 })))), TN.map((t, i) => ({ key: 't' + t, name: t + 's', color: C[i % 8] })), { W: 480, H: 220 })),
      h('div', null, h('h3', null, 'Also seen beyond the university'), barChart(ss.map((s) => { const b = S.by_season[s]; return { x: s, cb: b.club_before, cd: b.club_during, gb: b.gb }; }), [{ key: 'cb', name: 'Club before university', color: C[0] }, { key: 'cd', name: 'Club while at university', color: C[2] }, { key: 'gb', name: 'GB at any point', color: C[1] }], { W: 480, H: 220, grouped: true })))));
  // every player
  const st = { f: 'all', q: '' }, box = h('div');
  const ph = (x) => x ? `${x.top}${x.clubs.length ? ' · ' + x.clubs.join(', ') : ''}` : '—';
  const draw = () => { const L = P.filter((p) => (!st.q || p.n.toLowerCase().includes(st.q)) && (st.f === 'all' || (st.f === 'gb' ? p.gb : st.f === 'pre' ? p.pre : st.f === 'club' ? (p.during || p.uni_club) : st.f === 'after' ? p.after : !(p.during || p.uni_club))));
    box.replaceChildren(h('p', { class: 'note' }, `${L.length} players`), h('div', { class: 'tscroll' }, table(['Player', 'Seasons', 'Teams', 'Before', 'While at university', 'After', 'GB'],
      L.sort((a, b) => a.s0.localeCompare(b.s0) || a.n.localeCompare(b.n)).map((p) => ({ go: onSite.has(p.k) ? '#/p/' + enc(p.k) : null,
        cells: [p.n, p.ys.join(', '), Object.values(p.team).map((t) => t + 's').filter((v, i, a) => a.indexOf(v) === i).join(', '), ph(p.pre), p.uni_club && !p.mid ? 'With the university team at a club event' : ph(p.mid), p.judged ? ph(p.post) : (p.post ? ph(p.post) : 'Too soon'), p.gb ? 'GB' : ''] })), { num: [], max: '40rem' }))); };
  const seg = h('div', { class: 'seg' }, ...[['all', 'Everyone'], ['pre', 'Played before university'], ['club', 'Club while at university'], ['uni', 'University only'], ['after', 'Seen after'], ['gb', 'GB']].map(([k, l]) => h('button', { class: k === st.f ? 'on' : null, onclick: (e) => { st.f = k; seg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === e.target)); draw(); } }, l)));
  draw();
  out.push(card('Every player', 'Click a player who is also in the club data for their page. Names printed as initials were expanded only where exactly one full name in the university’s own posts fits.',
    h('div', { class: 'controls' }, h('input', { type: 'search', placeholder: 'Find a player', oninput: (e) => { st.q = e.target.value.trim().toLowerCase(); draw(); } }), seg), box));
  out.push(h('p', { class: 'note' }, h('a', { href: '#/engage' }, 'University → club across all universities (Engagement) →'), ' · ', h('a', { href: '#/uni' }, 'All universities →')));
  return out;
}
// ---------- spirit of the game (site/data/spirit.json, from model/spirit.py): UKU's published WFDF spirit scores, raw, 0-20 ----------
const SP_KINDS = ['Nationals', 'Tour', 'Regionals', 'Indoor nationals', 'Indoor qualifier', 'Beach nationals', 'Beach', 'University outdoor', 'University indoor', 'University beach', 'Junior', 'Masters', 'Other club event'];
const SP_COL = (k) => { const C = COL(); return { Nationals: C[0], Tour: C[1], Regionals: C[5], 'Indoor nationals': C[2], 'Indoor qualifier': C[6], 'Beach nationals': C[3], Beach: C[3], 'University outdoor': C[4], 'University indoor': C[4], 'University beach': C[4], Junior: C[7], Masters: C[7], 'Other club event': C[7] }[k] || C[7]; };
let SPJ = null; const spirit = () => SPJ || (SPJ = getJSON('spirit.json').catch(() => null));
// one entity's events as dots over time: received (filled) and given (hollow), coloured by event kind, with the all-teams mean as a reference band
function spiritStrip(ev, o = {}) {
  const W = o.W || 1000, H = o.H || 240, m = { l: 36, r: 14, t: 14, b: 30 };
  const { box, svg } = svgBox(W, H);
  const seasons = [...new Set(ev.map((e) => e.s))].sort(); const SI = Object.fromEntries(seasons.map((s, i) => [s, i]));
  const per = {}; ev.forEach((e) => { per[e.s] = (per[e.s] || 0) + 1; }); const idx = {};
  const pts = ev.map((e) => { idx[e.s] = (idx[e.s] || 0) + 1; return Object.assign({ xv: SI[e.s] + (idx[e.s] - 0.5) / per[e.s] }, e); });
  const x = d3.scaleLinear([0, seasons.length], [m.l, W - m.r]);
  const vals = pts.flatMap((p) => [p.r, p.g]).filter((v) => v != null); const y = d3.scaleLinear([Math.min(8, d3.min(vals) - 0.5), Math.max(14, d3.max(vals) + 0.5)], [H - m.b, m.t]);
  svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5)).call((g) => g.select('.domain').remove());
  seasons.forEach((s, i) => { svg.append('line').attr('x1', x(i)).attr('x2', x(i)).attr('y1', m.t).attr('y2', H - m.b).attr('stroke', css('--grid'));
    svg.append('text').attr('x', x(i + 0.5)).attr('y', H - 8).attr('text-anchor', 'middle').text(s); });
  if (o.ref) { svg.append('rect').attr('x', m.l).attr('width', W - m.l - m.r).attr('y', y(o.ref.q3)).attr('height', Math.max(1, y(o.ref.q1) - y(o.ref.q3))).attr('fill', css('--fg')).attr('fill-opacity', 0.06);
    svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(o.ref.mean)).attr('y2', y(o.ref.mean)).attr('stroke', css('--axis')).attr('stroke-dasharray', '3 3'); }
  const sel = svg.append('g').selectAll('g').data(pts).join('g');
  sel.filter((p) => p.g != null).append('line').attr('x1', (p) => x(p.xv)).attr('x2', (p) => x(p.xv)).attr('y1', (p) => y(p.r)).attr('y2', (p) => y(p.g)).attr('stroke', (p) => SP_COL(p.k)).attr('stroke-opacity', 0.35);
  onTip(sel.filter((p) => p.g != null).append('circle').attr('cx', (p) => x(p.xv)).attr('cy', (p) => y(p.g)).attr('r', 3.5).attr('fill', css('--panel')).attr('stroke', (p) => SP_COL(p.k)).attr('stroke-width', 1.5), (p) => [`${p.ev} · ${p.s}`, `given to opponents: ${f1(p.g)}`, `received: ${f1(p.r)}`]);
  onTip(sel.append('circle').attr('cx', (p) => x(p.xv)).attr('cy', (p) => y(p.r)).attr('r', 5).attr('fill', (p) => SP_COL(p.k)).attr('stroke', css('--panel')).attr('stroke-width', 1),
    (p) => [`${p.ev}${p.d ? ' · ' + p.d : ''} · ${p.s}`, `${p.k}${p.team !== o.name ? ' · ' + p.team : ''}`, `received ${f1(p.r)} out of 20${p.rk ? ` · ${ord(p.rk)} of ${p.fd} for spirit` : ''}`, p.g != null ? `gave ${f1(p.g)}` : 'sheet publishes averages only', `${p.n} games scored`]);
  const kinds = SP_KINDS.filter((k) => ev.some((e) => e.k === k));
  box.append(legend([...kinds.map((k) => [k, SP_COL(k), 'dot']), ['hollow = what they gave', css('--panel'), 'dot']]));
  return box;
}
// card for one club or university
async function spiritCard(entityKey, name, div) {
  const SP = await spirit(); if (!SP) return null; const ev = (SP.series[entityKey] || []).filter((e) => !div || e.d === div); if (!ev.length) return null;
  const allMean = d3.mean(SP.kinds, (k) => k.mean), q1 = d3.mean(SP.kinds, (k) => k.q1), q3 = d3.mean(SP.kinds, (k) => k.q3);
  const rec = ev.map((e) => e.r), g = ev.filter((e) => e.g != null);
  const best = ev.reduce((a, b) => (b.r > a.r ? b : a)), worst = ev.reduce((a, b) => (b.r < a.r ? b : a));
  const diff = g.length ? d3.mean(g, (e) => e.g - e.r) : null;
  const byK = SP_KINDS.map((k) => ({ k, v: ev.filter((e) => e.k === k) })).filter((x) => x.v.length);
  return card('Spirit over time', `UKU’s published spirit scores (WFDF, five categories, out of 20; 10 is “good”). Each dot is one event: what opponents gave this ${entityKey.startsWith('uni') ? 'university’s teams' : 'club’s teams'}, hollow dots what they gave. The grey band is the middle half of all teams at all events; the dashed line their average (${f1(allMean)}).`,
    tiles([['Average received', f1(d3.mean(rec)), `${ev.length} events scored, ${new Set(ev.map((e) => e.s)).size} seasons`], ['Best event', f1(best.r), best.ev.includes(best.s) ? best.ev : `${best.ev} ${best.s}`], ['Lowest event', f1(worst.r), worst.ev.includes(worst.s) ? worst.ev : `${worst.ev} ${worst.s}`],
      ['Gave minus received', diff == null ? '—' : (diff >= 0 ? '+' : '') + f1(diff), diff == null ? 'no game-level sheets' : diff > 0.3 ? 'scores opponents higher than it is scored' : diff < -0.3 ? 'scores opponents lower than it is scored' : 'about even']]),
    spiritStrip(ev, { W: 1000, H: 250, ref: { mean: allMean, q1, q3 }, name }),
    byK.length > 2 ? h('div', null, h('h3', null, 'By kind of event'), hbars(byK.map((x) => ({ label: x.k, v: +f1(d3.mean(x.v, (e) => e.r)), color: SP_COL(x.k), tip: [x.k, `${f1(d3.mean(x.v, (e) => e.r))} average received over ${x.v.length} events`] })), { W: 1000, labW: 180, xDomain: [9, 13] })) : null);
}
ROUTES.spirit = async () => {
  const SP = await spirit(); const C = COL(); const I = await index();
  if (!SP) return [h('h1', null, 'Spirit'), h('p', { class: 'note' }, 'No spirit data built yet.')];
  const out = [h('h1', null, 'Spirit of the Game'), h('p', { class: 'sub' }, `UKU’s published Spirit of the Game results, ${SP.seasons[0].s} to ${SP.seasons[SP.seasons.length - 1].s}: ${d3.format(',')(SP.n_scores)} game scores and ${d3.format(',')(SP.n_team_events)} team-event averages across club, university, junior, beach and indoor events. Scores are the standard WFDF sheet (rules knowledge, fouls and body contact, fair-mindedness, attitude, communication; each 0–4, total out of 20, 10 is “good”). Shown raw, never rescaled. Comments are not copied.`)];
  const allMean = d3.mean(SP.kinds, (k) => k.mean);
  out.push(tiles([['Average score', f1(allMean), 'out of 20, across every team at every event'], ['Game scores', d3.format(',')(SP.n_scores), 'one team scoring another'], ['Team-events', d3.format(',')(SP.n_team_events), 'a team at one event'], ['Seasons', SP.seasons.length, `${SP.seasons[0].s} to ${SP.seasons[SP.seasons.length - 1].s}`]]));
  const CATN = ['Rules knowledge', 'Fouls and body contact', 'Fair-mindedness', 'Attitude and self-control', 'Communication'];
  out.push(card('The five categories', 'Average given in each category, out of 4 (2 is “good”). Attitude is scored a little higher than the rest; rules knowledge and fouls a little lower.',
    dotRange(SP.cats.map((c, i) => ({ label: CATN[i], v: SP.cat_means[c], color: C[0], tip: [CATN[i], `${d3.format('.2f')(SP.cat_means[c])} average out of 4`] })), { W: 1000, labW: 220, xDomain: [1.5, 2.5], ref: 2, fmt: d3.format('.2f') })));
  // by kind: mean with the middle half
  const K = SP.kinds.filter((k) => k.n >= 20);
  out.push(card('Spirit barely changes with the kind of event', 'The dot is the average score a team receives at each kind of event; the bar is the middle half of teams. Everything sits within half a point of the overall average except junior events. Hover for numbers.',
    dotRange(K.sort((a, b) => b.mean - a.mean).map((k) => ({ label: k.k, v: k.mean, lo: k.q1, hi: k.q3, color: SP_COL(k.k), tip: [k.k, `average ${f1(k.mean)} · middle half ${f1(k.q1)}–${f1(k.q3)}`, `${k.n} team-events`] })), { W: 1000, labW: 190, xDomain: [9, 13], ref: allMean })));
  // by season
  out.push(card('Spirit by season', 'Average received across all teams and events each season.',
    lineChart([{ name: 'All events', color: C[0], w: 3, pts: SP.seasons.map((s) => ({ x: s.s, y: s.mean, tip: [s.s, `${f1(s.mean)} average over ${s.n} team-events`] })) }], { W: 1000, H: 220, yDomain: [8, 14], xs: SP.seasons.map((s) => s.s) })));
  // distribution
  out.push(card('How scores are spread', 'Team-event averages, rounded to the nearest half point.',
    barChart(SP.dist.filter(([v]) => v >= 6).map(([v, n]) => ({ x: String(v), n })), [{ key: 'n', name: 'Team-events', color: C[0] }], { W: 1000, H: 200 })));
  // clubs high and low
  const nm = (e) => SP.names[e] || e;
  const rows = Object.entries(SP.series).map(([e, ev]) => ({ e, n: nm(e), k: e.split(':')[0], cnt: ev.length, mean: d3.mean(ev, (x) => x.r), seasons: new Set(ev.map((x) => x.s)).size, ev })).filter((r) => r.cnt >= 6);
  const st = { seg: 'club', n: 15 }, box = h('div');
  const draw = () => { const R = rows.filter((r) => r.k === st.seg).sort((a, b) => b.mean - a.mean);
    const link = (r) => r.k === 'club' ? '#/c/' + enc(r.e.slice(5)) : '#/u/' + enc(r.e.slice(4));
    const bars = (L, title) => h('div', null, h('h3', null, title), hbars(L.map((r) => ({ label: r.n, v: +f1(r.mean), go: link(r), tip: [r.n, `${f1(r.mean)} average received over ${r.cnt} events, ${r.seasons} seasons`, 'click for the page'] })), { W: 480, labW: 170, xDomain: [8, 14] }));
    box.replaceChildren(h('div', { class: 'grid2' }, bars(R.slice(0, st.n), 'Highest average received'), bars(R.slice(-st.n).reverse(), 'Lowest average received'))); };
  draw();
  out.push(card('Highs and lows', 'Clubs and universities with at least six scored events, by average received. Click a bar for its page and spirit over time.',
    h('div', { class: 'controls' }, h('div', { class: 'seg' }, ...[['club', 'Clubs'], ['uni', 'Universities']].map(([k, l]) => h('button', { class: k === st.seg ? 'on' : null, onclick: (e) => { st.seg = k; e.target.parentNode.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === e.target)); draw(); } }, l)))), box));
  // retention
  if (SP.retention && SP.retention.length > 5) {
    const pts = SP.retention.map((r) => ({ x: r.spirit, y: r.back, color: C[0], tip: [`${r.n} ${r.y}`, `spirit received ${f1(r.spirit)} over ${r.events} events`, `${d3.format('.0%')(r.back)} of ${r.players} rostered players seen in ${r.y + 1}`] }));
    const mx = d3.mean(pts, (p) => p.x), my = d3.mean(pts, (p) => p.y), r_ = d3.sum(pts, (p) => (p.x - mx) * (p.y - my)) / Math.sqrt(d3.sum(pts, (p) => (p.x - mx) ** 2) * d3.sum(pts, (p) => (p.y - my) ** 2) || 1);
    out.push(card(Math.abs(r_) < 0.15 ? 'Spirit does not track retention (so far)' : 'Does spirit track retention?', `Each dot is a club-season: the club’s average spirit received that year against the share of its rostered players seen anywhere the next year (clubs with 8+ named players). Correlation ${d3.format('+.2f')(r_)} over ${pts.length} club-seasons${Math.abs(r_) < 0.15 ? ': no relationship visible yet' : r_ > 0 ? ': higher-spirit clubs keep slightly more players, but this does not separate cause from the kind of club' : ''}.`,
      scatter(pts, { W: 1000, H: 300, xLab: 'spirit received', yLab: 'back next year', yFmt: d3.format('.0%'), xDomain: [d3.min(pts, (p) => p.x) - 0.2, d3.max(pts, (p) => p.x) + 0.2], yDomain: [Math.max(0, d3.min(pts, (p) => p.y) - 0.05), 1] })));
  }
  out.push(h('p', { class: 'note' }, 'Source: UKU Spirit of the Game results pages (five season pages, 267 published sheets). Team names on the sheets are mapped to clubs and universities by name; about 3% of team-events could not be mapped and are left out of the club views.'));
  return out;
};
// ---------- beach & indoor (club game): UKU indoor qualifiers + nationals, UKU beach nationals, UK clubs abroad ----------
ROUTES.ib = async (arg) => {
  const D = await getJSON('ib.json'); const C = COL(); const I = await index();
  const st = { f: arg === 'beach' ? 'Beach' : 'Indoor', d: 'max', q: '' };
  const body = h('div');
  const draw = () => {
    const F = D[st.f], S = F.seasons.filter((y) => y >= 2022), last = String(S[S.length - 1]);
    const per = F.per.filter((p) => p.y >= 2022), L = per[per.length - 1] || {};
    const DV = ['Mixed', 'Open', 'Women'];
    const cl = (c) => c.id ? h('a', { href: '#/c/' + enc(c.id) }, c.n) : c.n;
    const tl = (id, n) => id ? h('a', { href: '#/t/' + enc(id) }, n) : n;
    const out = [];
    out.push(tiles([[`Teams ${last}`, (L.Mixed || 0) + (L.Open || 0) + (L.Women || 0), DV.map((d) => `${d} ${L[d] || 0}`).join(' · ')], [`Clubs ${last}`, L.clubs ?? '—', 'with at least one team at a UKU ' + st.f.toLowerCase() + ' event' + (L.ind ? ` (plus ${L.ind} team${L.ind === 1 ? '' : 's'} that are not clubs)` : '')], [`Events ${last}`, L.events ?? '—', st.f === 'Indoor' ? 'qualifiers and nationals' : 'nationals (spring Open & Women’s, September Mixed)'], ['Team finishes', F.n, `UKU ${st.f.toLowerCase()} events in the data`]]));
    out.push(card('How many teams play', `Distinct teams at UKU ${st.f.toLowerCase()} events each season, by division.` + (st.f === 'Indoor' ? ' The indoor season runs October–March and is named by the year it ends.' : ''),
      barChart(per.map((p) => ({ x: String(p.y), mx: p.Mixed, op: p.Open, wo: p.Women })), [{ key: 'mx', name: 'Mixed', color: C[0] }, { key: 'op', name: 'Open', color: C[1] }, { key: 'wo', name: 'Women', color: C[2] }], { W: 1000, H: 240 })));
    // champions
    const yrs = [...new Set(Object.keys(F.champs).map((k) => +k.split('|')[0]))].sort((a, b) => b - a);
    const cols = [...DV, ...(Object.keys(F.champs).some((k) => k.endsWith('|Masters')) ? ['Masters'] : [])];
    out.push(card('National champions', st.f === 'Indoor' ? 'UKU club indoor nationals winners. 2010–2017 are the few winners reported on club websites; full standings start in 2021-22.' : 'UKU beach nationals winners. 2023 had a spring Mixed & Open event as well as the September Mixed nationals, so Mixed shows two winners that year.',
      table(['Season', ...cols], yrs.map((y) => ({ cells: [y, ...cols.map((d) => { const w = F.champs[y + '|' + d]; return w ? h('span', null, ...w.flatMap((x, i) => [i ? ' · ' : '', tl(x[1], x[0])])) : '—'; })] })))));
    // strength table
    const box = h('div');
    const val = (c, y) => st.d === 'max' ? c.mx[y] : st.d === 'all' ? c.st[y] : (c.best[y] || {})[st.d];
    const drawT = () => { const R = F.clubs.filter((c) => (!st.q || c.n.toLowerCase().includes(st.q))).map((c) => ({ c, v: val(c, last) })).filter((x) => x.v != null || st.q).sort((a, b) => (b.v ?? -1) - (a.v ?? -1) || a.c.n.localeCompare(b.c.n));
      box.replaceChildren(table(['#', 'Club / team', `Strength ${last}`, `Strength over time (${S[0]} → ${last})`, `Teams ${last}`, 'Gold', 'Silver', 'Bronze', 'Seasons'], R.map(({ c, v }, i) => ({ go: c.id ? '#/c/' + enc(c.id) : null, cells: [v == null ? '—' : i + 1, h('span', null, h('b', null, c.n), c.ind ? h('span', { class: 'note' }, c.ind === 'uni' ? ' · university team' : ' · team, not a club') : null), v == null ? '—' : f0(v),
        strengthSpark(S.map((y) => [String(y), val(c, String(y))]), S.map(String), c.n, C[0]),
        c.teams[last] ?? '—', c.g || '—', c.s || '—', c.b || '—', c.seasons] })), { num: [0, 2, 4, 5, 6, 7, 8], max: '40rem' })); };
    drawT();
    out.push(card(`Club ${st.f.toLowerCase()} strength`, st.f === 'Indoor' ? 'Strength (0–100) puts every team at a season’s UKU indoor events in one order: nationals finishers by place, then teams that only played a qualifier, placed by how far down their qualifier they finished (an estimate). “Best team” is the club’s best team in any division; the division buttons show one division; “All three” averages Mixed, Open and Women’s, counting 0 where the club had no team. Click a club for its club page.' : 'Strength (0–100) is a team’s nationals finish as a share of the field. “Best team” is the club’s best team in any division; the division buttons show one division; “All three” averages them, counting 0 where the club had no team. Click a club for its club page.',
      h('div', { class: 'controls' }, h('input', { type: 'search', placeholder: 'Filter clubs', value: st.q, oninput: (e) => { st.q = e.target.value.trim().toLowerCase(); drawT(); } }),
        h('div', { class: 'seg' }, ...[['max', 'Best team'], ['Mixed', 'Mixed'], ['Open', 'Open'], ['Women', 'Women’s'], ['all', 'All three']].map(([k, l]) => h('button', { class: k === st.d ? 'on' : null, onclick: (e) => { st.d = k; e.target.parentNode.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === e.target)); drawT(); } }, l)))), box));
    // medal table
    const med = F.clubs.filter((c) => c.g + c.s + c.b > 0).sort((a, b) => b.g - a.g || b.s - a.s || b.b - a.b).slice(0, 20);
    out.push(h('div', { class: 'grid2' },
      card('Medal table', `Nationals podiums since ${S[0]} (all divisions).`, table(['Club / team', 'Gold', 'Silver', 'Bronze'], med.map((c) => ({ go: c.id ? '#/c/' + enc(c.id) : null, cells: [c.n, c.g || '—', c.s || '—', c.b || '—'] })), { num: [1, 2, 3], max: '26rem' })),
      card(`UK clubs at European and world ${st.f.toLowerCase()} club events`, `From ultimate-reference.com (${st.f === 'Beach' ? 'European and world beach club championships' : 'European indoor club championships'}). Places are in the whole international field.`,
        F.intl.length ? table(['Year', 'Event', 'Division', 'Team', 'Finish'], F.intl.map((r) => ({ go: r[6] ? '#/t/' + enc(r[6]) : null, cells: [r[0], r[1], r[2], r[3], r[4] ? ord(r[4]) + (r[5] ? ' / ' + r[5] : '') : '—'] })), { num: [0], max: '26rem' }) : h('p', { class: 'note' }, 'None in the data.'))));
    out.push(h('p', { class: 'note' }, 'Full standings by event: ', ...(st.f === 'Indoor' ? [h('a', { href: '#/e/uku-indoor-qualifier' }, 'Indoor qualifiers'), ' · ', h('a', { href: '#/e/uku-indoor-nationals' }, 'Indoor nationals'), ' · ', h('a', { href: '#/e/indoor-club' }, 'European indoor club')] : [h('a', { href: '#/e/uku-beach-nationals' }, 'Beach nationals'), ' · ', h('a', { href: '#/e/beach-club' }, 'European / world beach club')]),
      '. Indoor and beach results are shown on team and club pages but do not change outdoor team ratings or player Quality. Not covered: local indoor leagues, beach tour events, and seasons before 2021-22 (only a few winners from club websites).'));
    body.replaceChildren(...out);
  };
  draw();
  const seg = h('div', { class: 'seg famseg' }, ...['Indoor', 'Beach'].map((f) => h('button', { class: f === st.f ? 'on' : null, onclick: (e) => { st.f = f; seg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === e.currentTarget)); draw(); } }, f)));
  return [h('h1', null, 'Beach & Indoor'), h('p', { class: 'sub' }, 'The club game away from grass: UKU indoor qualifiers and nationals, UKU beach nationals, and UK clubs at European and world beach and indoor club events.'), seg, body];
};
ROUTES.rec = async () => {
  const D = await getJSON('rec.json'); const C = COL();
  const NOW = 2026, CY = D.by_year.filter((r) => r.y <= NOW), L = CY[CY.length - 1] || {};
  const REG = ['London', 'South East', 'South West', 'East of England', 'East Midlands', 'West Midlands', 'Yorkshire and the Humber', 'North West', 'North East', 'Wales', 'Scotland', 'Northern Ireland'];
  const st = { reg: '', f: '', typ: '', when: 'all', ev: null };
  const evBox = h('div');
  const drawEv = () => evBox.replaceChildren(...(st.ev ? [h('h3', null, `${st.ev.event}${st.ev.div ? ' · ' + st.ev.div : ''}`), table(['Finish', 'Team', 'Club'], st.ev.teams.map((t) => ({ go: t[2] ? '#/c/' + enc(t[2]) : null, cells: [t[0] ? ord(t[0]) : '—', t[1], t[3] || '—'] })), { num: [0], max: '22rem' }), h('p', { class: 'note' }, h('a', { href: st.ev.src.startsWith('http') ? st.ev.src : null, target: '_blank', rel: 'noopener' }, st.ev.src.startsWith('http') ? 'Organiser’s schedule sheet' : st.ev.src))] : [h('p', { class: 'note' }, 'Click an event for its full standings.')]));
  drawEv();
  const calThis = D.calendar.filter((e) => e.y === NOW).length;
  const out = [h('h1', null, 'Recreational ultimate'), h('p', { class: 'sub' }, 'Ultimate outside the competitive club season: club sessions, winter and summer leagues, hats, beginners events and local indoor and beach tournaments. None of it counts towards Quality. This page shows what goes on, where, and who keeps coming back.')];
  out.push(tiles([[`Events in the UKU calendar ${NOW}`, calThis, 'hats, beginners, leagues, local tournaments'], [`People in recorded recreational play ${NOW}`, L.people ?? '—', `${L.attend ?? '—'} attendances`], ['Recreational only', D.rec_only, `of ${D.people} people we see at recreational play, never on a club team in the data`], ['Series with attendance', D.series.length, 'sessions, leagues, hats and beginners events we hold names for']]));
  // ---- calendar
  const calBox = h('div'), regBox = h('div'), yrBox = h('div');
  const pass = (e) => (!st.reg || (st.reg === '?' ? !e.reg : e.reg === st.reg)) && (!st.f || e.f === st.f) && (!st.typ || e.typ === st.typ) && (st.when === 'all' || (st.when === 'up' ? e.d >= new Date().toISOString().slice(0, 10) : e.y === +st.when));
  const drawCal = () => {
    const E = D.calendar.filter(pass);
    const yrs = [...new Set(D.calendar.map((e) => e.y))].filter((y) => y >= 2022 && y <= NOW + 1).sort();
    const F = D.calendar.filter((e) => (!st.reg || (st.reg === '?' ? !e.reg : e.reg === st.reg)) && (!st.typ || e.typ === st.typ));
    yrBox.replaceChildren(barChart(yrs.map((y) => ({ x: String(y), g: F.filter((e) => e.y === y && e.f === 'Grass').length, i: F.filter((e) => e.y === y && e.f === 'Indoor').length, b: F.filter((e) => e.y === y && e.f === 'Beach').length })), [{ key: 'g', name: 'Grass', color: C[0] }, { key: 'i', name: 'Indoor', color: C[1] }, { key: 'b', name: 'Beach', color: C[2] }], { W: 520, H: 220 }));
    const R = D.calendar.filter((e) => (!st.f || e.f === st.f) && (!st.typ || e.typ === st.typ) && (st.when === 'all' || (st.when === 'up' ? e.d >= new Date().toISOString().slice(0, 10) : e.y === +st.when)));
    regBox.replaceChildren(hbars([...REG.map((r) => ({ label: r, v: R.filter((e) => e.reg === r).length, onclick: () => { st.reg = st.reg === r ? '' : r; sync(); } })), { label: 'Venue not given', v: R.filter((e) => !e.reg).length, color: 'var(--muted, #999)', onclick: () => { st.reg = st.reg === '?' ? '' : '?'; sync(); } }].filter((x) => x.v > 0), { W: 520, labW: 180 }));
    calBox.replaceChildren(h('p', { class: 'note' }, `${E.length} event${E.length === 1 ? '' : 's'}` + (st.reg ? ' · ' + (st.reg === '?' ? 'venue not given' : st.reg) : '')),
      table(['Date', 'Event', 'Format', 'Type', 'Region', 'Divisions'], E.slice().sort((a, b) => b.d.localeCompare(a.d)).map((e) => ({ cells: [e.d || e.y, e.url ? h('a', { href: e.url, target: '_blank', rel: 'noopener' }, e.t) : e.t, e.f, e.typ, e.reg || '—', e.cats.replace(/Indoor|Beach|Grass/g, '').replace(/^[,\s]+|[,\s]+$/g, '').replace(/,\s*,/g, ',') || '—'] })), { max: '30rem' }));
  };
  const segs = {};
  const seg = (key, opts) => { const el = h('div', { class: 'seg' }, ...opts.map(([k, l]) => h('button', { class: st[key] === k ? 'on' : null, 'data-k': k, onclick: () => { st[key] = k; sync(); } }, l))); segs[key] = el; return el; };
  const regSel = h('select', { onchange: (e) => { st.reg = e.target.value; sync(); } }, h('option', { value: '' }, 'All regions'), ...REG.map((r) => h('option', { value: r }, r)), h('option', { value: '?' }, 'Venue not given'));
  const sync = () => { Object.entries(segs).forEach(([k, el]) => el.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.k === st[k]))); regSel.value = st.reg; drawCal(); };
  const yrsAll = [...new Set(D.calendar.map((e) => e.y))].sort((a, b) => b - a);
  out.push(card('What’s on: recreational events in the UKU calendar', 'Every non-championship event UKU lists: hats, beginners events, leagues, development days and local grass, indoor and beach tournaments. The region comes from the venue’s postcode or town; some listings give no venue. Click a region bar to filter. Organisers list events voluntarily, so plenty of local play (weekly pick-up, most club sessions, many indoor leagues) never appears here.',
    h('div', { class: 'controls' }, regSel, seg('f', [['', 'All formats'], ['Grass', 'Grass'], ['Indoor', 'Indoor'], ['Beach', 'Beach']]), seg('typ', [['', 'All types'], ['Tournament', 'Tournaments'], ['Hat', 'Hats'], ['Beginners', 'Beginners'], ['League', 'Leagues'], ['Development / coaching', 'Development']]),
      h('select', { onchange: (e) => { st.when = e.target.value; sync(); } }, h('option', { value: 'all' }, 'All years'), h('option', { value: 'up' }, 'Upcoming'), ...yrsAll.map((y) => h('option', { value: String(y) }, String(y))))),
    h('div', { class: 'grid2' }, h('div', null, h('h3', null, 'Events listed each year'), yrBox), h('div', null, h('h3', null, 'Where they happen'), regBox)), calBox));
  drawCal();
  // ---- teams at recreational tournaments
  if ((D.rec_events || []).length) {
    const cl = (t) => t.cid ? h('a', { href: '#/c/' + enc(t.cid) }, t.n) : t.n;
    out.push(h('div', { class: 'grid2' },
      card('Results: recreational tournaments', 'Final standings published by the organisers: SICKO Beginners and Regurg (sickofrisbee.co.uk, 2022–26), Endzone Events’ schedule sheets (Horsham Hippodrome, CHICHMAS, Spring Showdown, Swindome Sixes, A Day on the Beach) and club team sheets for Pitch Hog. Team names as entered; no player lists exist for these events.',
        table(['Event', 'Date', 'Format', 'Division', 'Region', 'Teams', 'Winner'], D.rec_events.slice().reverse().map((e) => ({ onclick: () => { st.ev = st.ev === e ? null : e; drawEv(); }, cells: [e.event, e.d, e.f, e.div || '—', e.reg || '—', e.teams.length, (e.teams.find((t) => t[0] === 1) || [])[1] || '—'] })), { num: [5], max: '26rem' }), evBox),
      card('Teams and clubs seen', 'Every team at those events, joined up where the name is clearly an existing club (click it for the club page). Pick-up teams are left out. Region = where they played.',
        table(['Team / club', 'Events', 'Best finish', 'Formats', 'Where'], D.rec_teams.map((t) => ({ go: t.cid ? '#/c/' + enc(t.cid) : null, cells: [cl(t), t.events, t.best ? ord(t.best) : '—', t.f.join(', '), t.reg.join(', ') || '—'] })), { num: [1], max: '30rem' }))));
  }
  // ---- series with attendance
  const ser = D.series;
  const yrs2 = [...new Set(ser.flatMap((s) => s.years.map((y) => y.y)))].filter((y) => y <= NOW).sort();
  out.push(card('Who comes: sessions, leagues and hats with attendance', 'Series we hold names for (sheets organisers shared, and beginners events with team lists). People = different people that year; attendances = places taken across all sessions or rounds (waitlists and dropouts not counted). Off-season sessions and winter leagues are listed under the year they start.',
    lineChart(ser.filter((s) => s.years.length > 1).map((s, i) => ({ name: s.label, color: C[i % C.length], pts: s.years.filter((y) => y.y <= NOW).map((y) => ({ x: y.y, y: y.people })) })), { W: 1000, H: 260, xs: yrs2, labels: true }),
    table(['Series', 'Where', 'Type', 'Year', 'People', 'Attendances', 'Sessions', 'Per session', 'New', 'Back from last year', 'FMP / MMP', 'Also on a club team'],
      ser.flatMap((s) => s.years.slice().reverse().map((y, j) => ({ cells: [j ? '' : h('b', null, s.label), j ? '' : (s.region || '—'), j ? '' : s.type, y.y, y.people, y.attend, y.sessions, y.avg, y.new, j === s.years.length - 1 ? '—' : y.ret, `${y.fmp} / ${y.mmp}`, Math.round(y.club * 100) + '%'] }))), { num: [3, 4, 5, 6, 7, 8, 9, 11], max: '34rem' })));
  // ---- people over time
  out.push(h('div', { class: 'grid2' },
    card('People in recorded recreational play', 'Different people across all the series above, by year. It grows mostly because we hold more sheets from 2024, not necessarily because more people play.',
      barChart(CY.map((r) => ({ x: String(r.y), c: r.people - r.rec_only, o: r.rec_only })), [{ key: 'c', name: 'Also on a club team (any year)', color: C[0] }, { key: 'o', name: 'Never on a club team', color: C[3] }], { W: 520, H: 230 })),
    card('Regulars', 'Most recorded recreational attendances. Click a name for their page.',
      table(['Player', 'Attendances', 'Where', 'Club too'], D.regulars.map((r) => ({ go: r.page ? '#/p/' + enc(r.k) : null, cells: [r.n, r.total, r.series.map(([l, v]) => `${l} ${v}`).join(' · '), r.club ? 'yes' : 'no'] })), { num: [1], max: '26rem' }))));
  // ---- link to club
  const X = D.ex || {};
  if (X.level) { const imp = (g, o) => (X.improvement || []).find((r) => r.group === g && r.outcome === o) || {};
    const sg = (v) => v == null ? '—' : (v > 0 ? '+' : '') + v;
    out.push(card('How it links to club play', 'Compares players in the club season each series feeds into (off-season and winter league count towards the next season). Correlation only: elite sessions are partly trials, so attending and moving up can both come from a player already on the way up. Quality is mostly team-driven, so “improvement” mostly means getting onto a better team.',
      table(['', 'Player-seasons', 'Mean Quality', 'Change into the season vs similar players'], [['No recreational play', X.level.base.n, X.level.base.mean, '—'], ...X.level.groups.filter((g) => g.group !== 'Beach/indoor club').map((g) => [g.group, g.n, g.mean, sg(imp(g.group, 'Quality').adj)])].map((r) => ({ cells: r })), { num: [1, 2, 3] }),
      h('ul', { class: 'note' },
        h('li', null, `Within the same person, attending years average ${sg(X.within?.adj)} Quality against their own non-attending years (${X.within?.people ?? '—'} people).`),
        h('li', null, `Deep Space sessions: the gain is mostly team level (${sg(imp('Deep Space sessions', 'team level').adj)}); attenders who stayed on the same team did not gain. Reading Elite January shows a gain on the individual part (${sg(imp('Reading Elite Jan', 'individual part').adj)}).`),
        h('li', null, `KAPOW Winter League: about no change (${sg(imp('KAPOW Winter League', 'Quality').adj)}). Recreational leagues and hats are where ${X.retention?.only_ex ?? '—'} people play who never appear on a club team.`),
        h('li', null, `Stopping: people who stopped changed ${sg(X.stopping?.stop)} the next season against ${sg(X.stopping?.cont)} for people who kept going (n ${X.stopping?.stop_n} / ${X.stopping?.cont_n}); cause unclear.`)))); }
  out.push(card('What’s missing', null, h('ul', { class: 'note' },
    h('li', null, `${D.gaps.calendar_events} recreational events are listed in the UKU calendar; we have team or player lists for very few of them. Results are in for SICKO and the Endzone events; most other indoor and beach recreational tournaments (Pitch Hog, Copa de Crimbo, Cobra Cup, YIndoors…) have no teams in the data yet.`),
    h('li', null, 'Session sheets come from London and Reading only (Deep Space, KAPOW, SYC, Reading). Sheets from other clubs or regions would make the regional picture fair.'),
    h('li', null, `${D.gaps.no_region} calendar listings give no venue, so their region is unknown.`))));
  return out;
};
ROUTES.trends = async () => {
  const T = await getJSON('trends.json'); const I = await index(); const C = COL(); const out = [h('h1', null, 'Trends'), h('p', { class: 'sub' }, 'What’s changing across UK club ultimate. Each chart comes with a plain reading of what it shows and how far to trust it. Click any bar, point or cell to see the players behind it.')];
  const tid = new Map(I.teams.map((t) => [t.n + '|' + t.d, t.id]));
  const teamBtn = (t, d) => { const id = tid.get(t + '|' + d) || I.teams.find((x) => x.n === t)?.id; return id ? h('a', { class: 'btn', href: '#/t/' + enc(id) }, t + ' team page →') : null; };
  // 1 players
  const P = T.players, y0 = P.years[0], y1 = P.years[P.years.length - 1];
  out.push(card('How many players are in the data', 'Players on a club roster at least once that season, by division, and how many appear for the first time. Click a bar or point for the players.',
    h('div', { class: 'grid2' }, barChart(P.years.map((y, i) => ({ x: y, Open: P.by_div.Open?.[i], Women: P.by_div.Women?.[i], Mixed: P.by_div.Mixed?.[i] })), [['Open', C[0]], ['Women', C[3]], ['Mixed', C[2]]].map(([k, c]) => ({ key: k, name: k, color: c })), { W: 520,
      onClick: (d, k, ev) => dr(ev, (D) => { const L = D.ps.filter((r) => r.y === d.x && r.dv === k.key); const R = playerSeasonRows(D, L, d.x);
        return { title: `${k.key} players in ${d.x}`, note: `Everyone on a ${k.key} club roster in ${d.x}, highest quality first.`, sum: [['Players', R.length], ['New to the data', new Set(L.filter((r) => r.nw).map((r) => r.p)).size], ['Teams', new Set(L.map((r) => r.t)).size]], head: PSHEAD, num: [2, 3, 4, 5], rows: R }; }) }),
      lineChart([{ name: 'New to the data', color: C[1], pts: P.years.map((y, i) => ({ x: y, y: P.new[i], onclick: (ev) => dr(ev, (D) => { const L = D.ps.filter((r) => r.y === y && r.nw);
        const R = d3.groups(L, (r) => r.p).map(([p, rs]) => { const w = D.who(p), ys = D.yrsOf.get(p) || [], q = d3.max(rs, (r) => r.q);
          return { cells: [pcell(w), [...new Set(rs.map((r) => r.t))].join(', '), [...new Set(rs.map((r) => r.dv))].join(', '), f0(q), ys.length, ys[ys.length - 1] > y ? 'yes, last ' + ys[ys.length - 1] : 'not yet' , nowOf(w)], sv: [w.n, null, null, q, ys.length, ys[ys.length - 1]] }; }).sort((a, b) => (b.sv[3] ?? -1) - (a.sv[3] ?? -1));
        return { title: `New to the data in ${y}`, note: `Players whose first club roster in the data is ${y}, and whether they played on after it.`, sum: [['New players', R.length], ['Played another season', R.filter((r) => r.sv[5] > y).length]], head: ['Player', 'Team', 'Division', 'Quality that season', 'Seasons in the data', 'Played on?', 'Latest team'], num: [3, 4], rows: R }; }) })) }], { W: 520, legend: false })),
    finding(`The count rises from ${P.total[0]} in ${y0} to ${P.total[P.total.length - 1]} in ${y1}. Most of that is better coverage (more events and roster posts collected for recent seasons), not necessarily more people playing, so read it as “how much we can see”. New players each year stay between ${d3.min(P.new.slice(1))} and ${d3.max(P.new.slice(1))} after 2022.`, 'flat')));
  // 2 nationals field
  const NF = T.nationals_field;
  const natDrill = (dv, y) => (ev) => dr(ev, (D) => { const L = D.nat.filter((r) => r.y === y && r.dv === dv).sort((a, b) => (a.pl ?? 99) - (b.pl ?? 99));
    const R = L.flatMap((t) => { const ro = D.roster(t.t, y, dv.split(' ')[0]); return ro.length ? d3.groups(ro, (r) => r.p).map(([p, rs]) => { const w = D.who(p), q = d3.max(rs, (r) => r.q);
      return { cells: [pcell(w), t.t, ord(t.pl), f0(q), rs[0].hist ? 'listed at a European/world event that year' : 'club roster', nowOf(w)], sv: [w.n, t.t, t.pl, q] }; }) : [{ cells: [h('span', { class: 'muted' }, 'no roster in the data'), t.t, ord(t.pl), '—', '', ''], sv: ['~', t.t, t.pl] }]; });
    return { title: `${dv} Nationals ${y}: the teams and their players`, note: y < 2022 ? 'Before 2022 we only have rosters for teams that also went to a European or world event that season, so most teams show no players.' : 'Players on each team’s roster that season (UKU didn’t publish Nationals rosters, so this is the squad we know of).', sum: [['Teams', L.length], ['Players we can name', new Set(R.filter((r) => r.sv[0] !== '~').map((r) => r.sv[0])).size]], head: ['Player', 'Team', 'Finish', 'Quality that season', 'Source', 'Latest team'], num: [2, 3], rows: R }; });
  out.push(card('Teams at UKU Nationals', 'Teams in each division’s Nationals (Division 1) each year. Click a point for the teams and players.', lineChart(Object.entries(NF.by_div).map(([d, v], i) => ({ name: d, color: /Open/.test(d) ? C[0] : /Women/.test(d) ? C[3] : /Mixed/.test(d) ? C[2] : C[i], pts: NF.years.map((y, j) => ({ x: y, y: v[j], onclick: natDrill(d, y) })) })), { W: 1000, H: 240, xs: d3.range(d3.min(NF.years), d3.max(NF.years) + 1) }),
    finding(Object.entries(NF.by_div).map(([d, v]) => `${d}: ${v[0]} teams in ${NF.years[0]}, ${v[v.length - 1]} in ${NF.years[NF.years.length - 1]}`).join('; ') + '. Mixed Nationals was open entry until 2011 (40+ teams), then a fixed Division 1 of 8; Open and Women went to 8-team Division 1s later. Gaps are years with no Nationals in the data (2018, and 2020–21 for Covid). So the field size reflects the format, not the size of the scene.', 'flat')));
  // 3 retention
  const RT = T.retention; const dr0 = change(RT.all[0], RT.all[RT.all.length - 1]);
  const retDrill = (Y) => (ev) => dr(ev, (D) => { const teamsY = new Set(D.ps.filter((r) => r.y === Y).map((r) => r.t));
    const prev = D.ps.filter((r) => r.y === Y - 1 && teamsY.has(r.t)); const seen = new Map();
    prev.forEach((r) => { const kk = r.p + '|' + r.t; if (!seen.has(kk)) seen.set(kk, r); });
    const R = [...seen.values()].map((r) => { const w = D.who(r.p), now = D.ps.filter((x) => x.p === r.p && x.y === Y), ys = D.yrsOf.get(r.p) || [];
      const st = now.some((x) => x.t === r.t) ? 'Stayed' : now.length ? 'Moved to ' + [...new Set(now.map((x) => x.t))].join(', ') : ys.some((x) => x > Y) ? `Not on a roster in ${Y} (back ${ys.find((x) => x > Y)})` : `Not seen in ${Y} or since`;
      return { cells: [pcell(w), r.t, st, f0(r.q), nowOf(w)], sv: [w.n, r.t, st, r.q], st }; }).sort((a, b) => a.sv[1].localeCompare(b.sv[1]) || a.st.localeCompare(b.st));
    const n = R.length, s = R.filter((r) => r.st === 'Stayed').length, m = R.filter((r) => r.st.startsWith('Moved')).length;
    return { title: `Who stayed into ${Y}`, note: `Every player on a ${Y - 1} roster of a team that also has a ${Y} roster, and where they were in ${Y}.`, sum: [['Stayed', `${s} (${pct(s / n)})`], ['Moved club', m], ['Not on a roster', n - s - m]], head: ['Player', `Team in ${Y - 1}`, `In ${Y}`, `Quality ${Y - 1}`, 'Latest team'], num: [3], rows: R }; });
  out.push(card('How many players stay with their team', 'Across all clubs: the share of last season’s roster that came back. Click a point for who stayed, moved or stopped.', lineChart([{ name: 'All clubs', color: C[0], pts: RT.years.map((y, i) => ({ x: y, y: RT.all[i], onclick: retDrill(y) })) }], { W: 1000, H: 220, yDomain: [0, 1], yFmt: pct, legend: false }),
    finding(`Retention runs between ${pct(d3.min(RT.all))} and ${pct(d3.max(RT.all))} a season, ${RT.years[RT.years.length - 1]} ${pct(RT.all[RT.all.length - 1])}. ` + (Math.abs(dr0) < 0.05 ? 'No clear trend: roughly two in five players move on or stop each year.' : dr0 > 0 ? 'Rosters are getting more stable.' : 'Rosters are turning over more.'), Math.abs(dr0) < 0.05 ? 'flat' : dr0 > 0 ? 'pos' : 'neg')));
  // 4 UK in Europe
  const EU = T.eucf; const per = (d, a, b) => (EU[d] || []).filter((x) => x.year >= a && x.year <= b);
  const euDrill = (dv, y) => (ev) => dr(ev, (D) => { const L = D.eu.filter((r) => r.y === y && r.dv === dv).sort((a, b) => a.pl - b.pl);
    const R = L.flatMap((t) => { const ro = D.roster(t.t, y, dv); return ro.length ? d3.groups(ro, (r) => r.p).map(([p, rs]) => { const w = D.who(p), q = d3.max(rs, (r) => r.q);
      return { cells: [pcell(w), t.t, ord(t.pl), f0(q), w.gb || '', nowOf(w)], sv: [w.n, t.t, t.pl, q, w.gb] }; }) : [{ cells: [h('span', { class: 'muted' }, 'no roster in the data'), t.t, ord(t.pl), '—', '', ''], sv: ['~', t.t, t.pl] }]; });
    return { title: `UK teams at EUCF ${y} (${dv})`, note: 'Each UK team’s players that season, with their finish.', extra: [h('div', { class: 'controls' }, h('a', { class: 'btn', href: '#/e/eucf/' + y }, 'EUCF ' + y + ' event page →'))], head: ['Player', 'Team', 'Finish', 'Quality that season', 'GB squads', 'Latest team'], num: [2, 3, 4], rows: R }; });
  const eu = h('div', { class: 'grid3' }, ['Open', 'Women', 'Mixed'].filter((d) => EU[d]).map((d, i) => h('div', null, h('h3', null, d),
    lineChart([{ name: 'Best UK finish', color: [C[0], C[3], C[2]][i], pts: EU[d].map((x) => ({ x: x.year, y: x.best, fill: MEDAL(x.best), r: x.best <= 3 ? 6 : 3.5, tip: [d + ' ' + x.year, x.names, x.teams + ' UK teams'], onclick: euDrill(d, x.year) })) }], { W: 360, H: 220, yDomain: [Math.max(8, d3.max(EU[d], (x) => x.best)), 1], yFmt: (v) => Number.isInteger(v) ? ord(v) : '', legend: false, xs: EU[d].map((x) => x.year) }))));
  const read = ['Open', 'Women', 'Mixed'].filter((d) => EU[d]).map((d) => { const a = per(d, 2010, 2019), b = per(d, 2021, 2026); const ga = a.filter((x) => x.best === 1).length, gb = b.filter((x) => x.best === 1).length;
    return `${d}: UK won ${ga} of ${a.length} EUCFs 2010–19 and ${gb} of ${b.length} since 2021 (best finish ${ord(d3.min(b, (x) => x.best))} recently)`; });
  out.push(card('UK clubs in Europe since 2010', 'Best UK finish at each European Club Finals (EUCF), by division. Medal colours mark podiums. Click a point for the UK teams and their players that year.', eu, finding(read.join('. ') + '.', 'flat')));
  // 5 nationals podiums
  const pod = T.nationals_podiums; const pyears = [...new Set(pod.map((p) => p.year))].sort();
  const teamDrill = (t, d, y, place, what) => (ev) => dr(ev, (D) => { const ro = D.roster(t, y, d);
    const R = d3.groups(ro, (r) => r.p).map(([p, rs]) => { const w = D.who(p), q = d3.max(rs, (r) => r.q), atClub = D.ps.filter((r) => r.p === p && r.t === t && r.y <= y).length;
      return { cells: [pcell(w), d3.sum(rs, (r) => r.ev || 0) || '—', f0(q), rs[0].hist ? '—' : atClub, w.gb || '', nowOf(w)], sv: [w.n, d3.sum(rs, (r) => r.ev || 0), q, atClub, w.gb] }; }).sort((a, b) => (b.sv[2] ?? -1) - (a.sv[2] ?? -1));
    return { title: `${t}, ${what}`, note: ro.some((r) => r.hist) ? 'No club roster for this season; these are the players listed for the club at a European or world event that year.' : `Players on ${t}’s ${y} roster.`, extra: [h('div', { class: 'controls' }, teamBtn(t, d))], head: ['Player', 'Events that season', 'Quality that season', 'Seasons at the club (2022+)', 'GB squads', 'Latest team'], num: [1, 2, 3, 4], rows: R, empty: `No roster for ${t} in ${y} in the data.` }; });
  out.push(card('Who wins at home', 'UKU Nationals podiums by division. Click a medal for that squad, or a team name to open it.', h('div', { class: 'grid3' }, ['Open', 'Women', 'Mixed'].map((d) => { const L = pod.filter((p) => p.division === d); const teams = [...new Set(L.map((p) => p.team))];
    return h('div', null, h('h3', null, d), medalGrid(teams.map((t) => ({ label: t, go: tid.get(t + '|' + d) ? '#/t/' + enc(tid.get(t + '|' + d)) : null, cells: Object.fromEntries(L.filter((p) => p.team === t).map((p) => [p.year, { place: p.place, onclick: teamDrill(t, d, p.year, p.place, `${ord(p.place)} at ${d} Nationals ${p.year}`) }])) })), pyears, { W: 360, labW: 150 })); })),
    finding(['Open', 'Women', 'Mixed'].map((d) => { const L = pod.filter((p) => p.division === d && p.place === 1); const w = d3.rollups(L, (v) => v.length, (p) => p.team).sort((a, b) => b[1] - a[1]); return `${d}: ${w.map(([t, n]) => `${t} ${n}`).join(', ')}`; }).join('. ') + ' (titles, 2022–26).', 'flat')));
  // 6 rising / falling
  const TT = T.team_trends; const top = TT.slice(0, 8), bot = TT.slice(-8).reverse();
  const trendDrill = (t) => (ev) => dr(ev, (D) => { const L = D.ps.filter((r) => r.t === t.team && r.dv === t.division);
    const R = d3.groups(L, (r) => r.p).map(([p, rs]) => { rs.sort((a, b) => a.y - b.y); const w = D.who(p), ys = rs.map((r) => r.y), qa = rs[0].q, qb = rs[rs.length - 1].q;
      return { cells: [pcell(w), ys.join(', '), ys.length, f0(qa), f0(qb), sgn(qa != null && qb != null && ys.length > 1 ? qb - qa : null), nowOf(w)], sv: [w.n, ys[0], ys.length, qa, qb, qa != null && qb != null && ys.length > 1 ? qb - qa : null] }; }).sort((a, b) => b.sv[2] - a.sv[2] || (b.sv[4] ?? -1) - (a.sv[4] ?? -1));
    const yrs = [...new Set(L.map((r) => r.y))].sort(); const per = yrs.map((y) => { const a = new Set(L.filter((r) => r.y === y).map((r) => r.p)), b = new Set(L.filter((r) => r.y === y - 1).map((r) => r.p)); return { x: y, kept: [...a].filter((p) => b.has(p)).length, new: [...a].filter((p) => !b.has(p)).length }; });
    return { title: `${t.team} (${t.division}): who played, 2022–26`, note: `Team level ${f0(t.first)} → ${f0(t.last)} over ${t.seasons} seasons. Each player’s seasons here and their quality in the first and latest of them.`, extra: [h('div', { class: 'controls' }, teamBtn(t.team, t.division)), barChart(per, [{ key: 'kept', name: 'Back from last season', color: C[0] }, { key: 'new', name: 'New to the roster', color: C[2] }], { W: 1000, H: 170 })],
      head: ['Player', 'Seasons', 'Count', 'First quality', 'Latest quality', 'Change', 'Latest team'], num: [2, 3, 4, 5], rows: R }; });
  out.push(card('Rising and falling clubs', 'Change in team level per season (100 = strongest UK team in the division), fitted across 2022–26, for clubs with 3+ seasons of results. Click a bar for the players.',
    h('div', { class: 'grid2' }, h('div', null, h('h3', null, 'Rising'), hbars(top.map((t) => ({ label: `${t.team} (${t.division})`, v: t.slope, color: C[2], onclick: trendDrill(t), tip: [t.team, `level ${f0(t.first)} → ${f0(t.last)} over ${t.seasons} seasons`] })), { W: 520, fmt: (v) => sgn(v) + '/yr' })),
      h('div', null, h('h3', null, 'Falling'), hbars(bot.map((t) => ({ label: `${t.team} (${t.division})`, v: t.slope, color: C[4], onclick: trendDrill(t), tip: [t.team, `level ${f0(t.first)} → ${f0(t.last)} over ${t.seasons} seasons`] })), { W: 520, fmt: (v) => sgn(v) + '/yr' }))),
    finding(`Biggest climbers: ${top.slice(0, 3).map((t) => t.team).join(', ')}. Biggest drops: ${bot.slice(0, 3).map((t) => t.team).join(', ')}. A falling level often follows heavy roster turnover; check the team page’s retention panel.`, 'flat')));
  // 7 turnover vs results
  const tp = T.turnover.points.filter((p) => p.returning_share != null && p.mean_percentile != null);
  const rho = (() => { const r = (a) => { const s = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]); const o = []; s.forEach(([, i], j) => { o[i] = j; }); return o; }; const a = r(tp.map((p) => p.returning_share)), b = r(tp.map((p) => p.mean_percentile)); const ma = d3.mean(a), mb = d3.mean(b); return d3.sum(a, (v, i) => (v - ma) * (b[i] - mb)) / Math.sqrt(d3.sum(a, (v) => (v - ma) ** 2) * d3.sum(b, (v) => (v - mb) ** 2)); })();
  const tsDrill = (p) => (ev) => dr(ev, (D) => { const ro = D.roster(p.team, p.year, p.division);
    const R = d3.groups(ro, (r) => r.p).map(([k, rs]) => { const w = D.who(k), q = d3.max(rs, (r) => r.q), last = D.ps.filter((r) => r.p === k && r.y === p.year - 1), ys = D.yrsOf.get(k) || [];
      const st = last.some((r) => r.t === p.team) ? 'Returning' : last.length ? 'From ' + [...new Set(last.map((r) => r.t))].join(', ') : ys[0] === p.year ? 'New to the data' : 'Back after a gap';
      return { cells: [pcell(w), st, d3.sum(rs, (r) => r.ev || 0) || '—', f0(q), nowOf(w)], sv: [w.n, st, d3.sum(rs, (r) => r.ev || 0), q], st }; }).sort((a, b) => (b.sv[3] ?? -1) - (a.sv[3] ?? -1));
    const c = (f) => R.filter(f).length;
    return { title: `${p.team} ${p.year}: who was back`, note: `${pct(p.returning_share)} of the roster returning; average finish percentile ${f0(p.mean_percentile)}.`, sum: [['Returning', c((r) => r.st === 'Returning')], ['From other clubs', c((r) => r.st.startsWith('From'))], ['New to the data', c((r) => r.st === 'New to the data')], ['Back after a gap', c((r) => r.st === 'Back after a gap')]], extra: [h('div', { class: 'controls' }, teamBtn(p.team, p.division))], head: ['Player', 'Status', 'Events', 'Quality that season', 'Latest team'], num: [2, 3], rows: R }; });
  out.push(card('Does keeping a roster together go with better results?', 'Each dot is a team-season: share of the roster back from last season vs average finish percentile. Click a dot for that squad.',
    h('div', { class: 'grid2' }, scatter(tp.map((p) => ({ x: p.returning_share, y: p.mean_percentile, color: [C[0], C[3], C[2]][['Open', 'Women', 'Mixed'].indexOf(p.division)], tip: [`${p.team} ${p.year}`, `${pct(p.returning_share)} back · finish percentile ${f0(p.mean_percentile)}`], onclick: tsDrill(p) })), { xFmt: pct, xLab: 'share of roster returning →', yLab: '↑ average finish percentile', xDomain: [0, 1], yDomain: [0, 100] }),
      h('div', null, h('h3', null, 'What goes with results'), table(['Roster measure', 'Result', 'Strength', 'Reading'], T.turnover.correlations.map((c) => ({ cells: [c.roster_metric, c.result, d3.format('+.2f')(c.spearman_rho), c.reading] }))), legend([['Open', C[0], 'dot'], ['Women', C[3], 'dot'], ['Mixed', C[2], 'dot']]))),
    finding(`Correlation ${d3.format('+.2f')(rho)} across ${tp.length} team-seasons: teams that keep more of their roster ${rho > 0.3 ? 'clearly' : rho > 0.1 ? 'tend to' : 'don’t clearly'} finish higher. It’s an association: strong teams also keep players because players want to stay.`, rho > 0.1 ? 'pos' : 'flat')));
  // 8 GB pipeline
  const GP = T.gb_pipeline; const lines = d3.groups(GP, (g) => g.team);
  const gbDrill = (g) => (ev) => dr(ev, (D) => { const L = D.gbp.filter((r) => r.sq === g.team && r.y === g.year);
    const R = L.map((r) => { const w = D.who(r.p); return { cells: [pcell(w), r.club || '—', r.jr ? 'yes' : 'no', r.jr || '—', nowOf(w)], sv: [w.n, r.club, r.jr ? 1 : 0, r.jr] }; }).sort((a, b) => b.sv[2] - a.sv[2] || a.sv[0].localeCompare(b.sv[0]));
    return { title: `${g.team} ${g.year}`, note: `${g.junior} of ${g.players} had played a GB U17 or U20 squad before.`, extra: [h('div', { class: 'controls' }, h('a', { class: 'btn', href: '#/g/' + enc(g.team.toLowerCase().replace(/[^a-z0-9]+/g, '-')) }, 'Squad page →'))], head: ['Player', 'Club then', 'Came through juniors', 'Junior squads before', 'Latest team'], num: [], rows: R }; });
  out.push(card('GB pathway: senior and U24 players who came through junior squads', ['Share of each squad who had played a GB U17 or U20 squad before. Rosters before about 2017 are incomplete, so early values are low partly for that reason. Click a point for the squad. ', h('a', { href: '#/pathway' }, 'Full pathway flow →')],
    lineChart(lines.map(([t, v], i) => ({ name: t.replace(/^GB /, ''), color: C[i % 8], pts: v.map((g) => ({ x: g.year, y: g.share, tip: [g.team + ' ' + g.year, `${g.junior} of ${g.players} had played U17/U20`], onclick: gbDrill(g) })) })), { W: 1000, H: 280, yDomain: [0, 1], yFmt: pct, labels: true }),
    finding(`Most recent: ${lines.map(([t, v]) => `${t.replace(/^GB /, '')} ${pct(v[v.length - 1].share)}`).slice(0, 6).join(', ')}. U24 squads draw much more on the junior programme than senior squads do.`, 'flat')));
  if (T.ratings && T.ratings.length) {
    const tidN = new Map(I.teams.map((t) => [t.n + '|' + t.d, t.id]));
    const ck = T.rating_check || {}, vs = Object.values(ck.vs_eucs || {}).map((v) => v.spearman);
    const yrs = [...new Set(T.ratings.map((r) => r.season))].sort((a, b) => b - a), ysel = h('select', null, yrs.map((y) => h('option', { value: y }, y))), rbox = h('div', { class: 'grid3' });
    const dots = (L, d) => { const W = 360, rh = 22, labW = 140, H = 24 + L.length * rh, lo = d3.min(L, (r) => r.low), hi = d3.max(L, (r) => r.high);
      const { box, svg } = svgBox(W, H); const x = d3.scaleLinear([Math.min(lo, 950), Math.max(hi, 1050)], [labW + 8, W - 12]).nice();
      svg.append('line').attr('x1', x(1000)).attr('x2', x(1000)).attr('y1', 14).attr('y2', H).attr('stroke', css('--axis')).attr('stroke-dasharray', '3 3');
      svg.append('text').attr('x', x(1000)).attr('y', 10).attr('text-anchor', 'middle').style('fill', css('--muted')).style('font-size', '10px').text('UK average');
      L.forEach((r, i) => { const y = 24 + i * rh + 8, go = tidN.get(r.team + '|' + d); const g = svg.append('g').style('cursor', go ? 'pointer' : null).on('click', () => { if (go) location.hash = '#/t/' + enc(go); });
        g.append('text').attr('x', labW).attr('y', y + 4).attr('text-anchor', 'end').style('fill', css('--fg')).text(`${r.uk_rank}. ${r.team.length > 18 ? r.team.slice(0, 17) + '…' : r.team}`);
        g.append('line').attr('x1', x(r.low)).attr('x2', x(r.high)).attr('y1', y).attr('y2', y).attr('stroke', COL()[0]).attr('stroke-opacity', 0.35).attr('stroke-width', 5).attr('stroke-linecap', 'round');
        onTip(g.append('circle').attr('cx', x(r.rating)).attr('cy', y).attr('r', r.games ? 5 : 4).attr('fill', r.games ? COL()[0] : css('--panel')).attr('stroke', COL()[0]).attr('stroke-width', 2), () => [`${r.team} · ${r.season}`, `rating ${d3.format('.0f')(r.rating)} (${d3.format('.0f')(r.low)}–${d3.format('.0f')(r.high)})`, r.games ? `${r.games} scored games + ${r.implied} placing comparisons` : `${r.implied} placing comparisons, no scored games`, go ? CLICK : '']); });
      return box; };
    const drawR = () => rbox.replaceChildren(...['Open', 'Mixed', 'Women'].map((d) => { const L = T.ratings_all.filter((r) => r.division === d && r.season === +ysel.value).sort((a, b) => b.rating - a.rating).slice(0, 14);
      return h('div', null, h('h3', null, d), L.length ? dots(L, d) : h('p', { class: 'note' }, 'No results for that season.')); }));
    const mode = h('select', null, h('option', { value: 's' }, 'By season'), h('option', { value: 't' }, 'Over time')), dsel = h('select', null, ['Open', 'Mixed', 'Women'].map((d) => h('option', { value: d }, d))), tpick = h('div', { class: 'controls' });
    const TS = T.ratings_ts || {}, chosen = { Open: null, Mixed: null, Women: null };
    const drawT = () => { const d = dsel.value; const all = Object.keys(TS).filter((k) => k.startsWith(d + '|')).map((k) => k.slice(d.length + 1));
      const lastOf = (t) => (TS[d + '|' + t] || []).slice(-1)[0] || [0, 0]; all.sort((a, b) => lastOf(b)[0] - lastOf(a)[0] || lastOf(b)[1] - lastOf(a)[1]);
      if (!chosen[d]) chosen[d] = new Set(all.filter((t) => lastOf(t)[0] >= 2025).sort((a, b) => lastOf(b)[1] - lastOf(a)[1]).slice(0, 6));
      tpick.replaceChildren(h('span', { class: 'note' }, 'Teams: '), ...all.slice(0, 40).map((t) => h('label', { class: 'chip' + (chosen[d].has(t) ? ' on' : '') }, h('input', { type: 'checkbox', checked: chosen[d].has(t) || null, onchange: (e) => { e.target.checked ? chosen[d].add(t) : chosen[d].delete(t); drawT(); } }), ' ' + t)));
      rbox.replaceChildren(lineChart([...chosen[d]].map((t, i) => ({ name: t, color: C[i % 8], w: 2.5, pts: (TS[d + '|' + t] || []).map(([y, v]) => ({ x: y, y: v, tip: [t + ' · ' + y, 'rating ' + v], go: tidN.get(t + '|' + d) ? '#/t/' + enc(tidN.get(t + '|' + d)) : null })) })), { W: 1000, H: 320, labels: true }), tpick); };
    const drawAny = () => { ysel.hidden = mode.value !== 's'; dsel.hidden = mode.value !== 't'; rbox.className = mode.value === 's' ? 'grid3' : ''; (mode.value === 's' ? drawR : drawT)(); };
    mode.onchange = drawAny; dsel.onchange = drawAny; ysel.onchange = drawAny; dsel.hidden = true; drawR();
    out.push(card('UK team strength from results', 'A UK-only rating from game scores (EUCS games 2024+, WUCC) and finishing orders (UKU Nationals, Tours, Regionals, EUCF), back to 2010. 1000 = the average UK team in that division and season. Filled dots had scored games; hollow dots are placings only, with wider ranges. Top 14 per division; click a team for its page.',
      h('div', { class: 'controls' }, mode, ysel, dsel), rbox,
      vs.length ? finding(`Check against the EUF’s own EUCS rating (2024–26, UK teams): the two put UK teams in almost the same order (rank agreement ${d3.min(vs).toFixed(2)}–${d3.max(vs).toFixed(2)}, where 1 = identical). Ours uses UK results only and goes back to 2010.`, 'flat') : null));
  }
  if (T.eucs_uk && T.eucs_uk.length) {
    const E = T.eucs_uk, seasons = [...new Set(E.map((r) => r.season))].sort();
    const tidN = new Map(I.teams.map((t) => [t.n, t.id]));
    out.push(card('UK teams in the EUCS ranking (reference)', 'Each UK team’s European rank by season (higher = better), top 8 per division. Click a point for the team. Shown for context only: our scores don’t use this rating. The latest season can be a mid-season ranking.',
      h('div', { class: 'grid3' }, ['Mixed', 'Open', 'Women'].map((d) => { const L = E.filter((r) => r.division === d && r.rank); const teams = d3.groups(L, (r) => r.team).sort((a, b) => d3.min(a[1], (r) => r.rank) - d3.min(b[1], (r) => r.rank)).slice(0, 8);
        const mx = Math.max(10, d3.max(L, (r) => r.rank) || 10);
        return h('div', null, h('h3', null, d), lineChart(teams.map(([t, v], i) => ({ name: t, color: C[i % 8], pts: v.sort((a, b) => a.season - b.season).map((r) => ({ x: r.season, y: r.rank, tip: [t + ' · ' + r.season, `${ord(r.rank)} of ${r.of} in Europe`, `rating ${d3.format('.0f')(r.rating)} · ${r.record}`], go: tidN.get(t) ? '#/t/' + enc(tidN.get(t)) : null })) })), { W: 360, H: 260, yDomain: [mx, 1], yFmt: (v) => Number.isInteger(v) ? ord(v) : '', xs: seasons, legend: true })); })),
      h('p', { class: 'note' }, h('a', { href: 'https://ranking.ultimatefederation.eu/', target: '_blank', rel: 'noopener' }, 'Open the EUCS ranking ↗'))));
  }
  out.push(h('p', { class: 'note' }, 'Movement between clubs has its own page: ', h('a', { href: '#/moves' }, 'Moves →')));
  // player trajectories: who is rising, who is established
  { const DC = { Open: C[0], Women: C[3], Mixed: C[2] }; const st = { part: 'tr', div: '' }; const sb = h('div');
    const parts = h('select', { onchange: (e) => { st.part = e.target.value; draw(); } }, [['tr', 'Trajectory (total)'], ['tri', 'Individual part only'], ['trt', 'Team part only']].map(([v, l]) => h('option', { value: v }, l)));
    const dsel = h('select', { onchange: (e) => { st.div = e.target.value; draw(); } }, ['', 'Open', 'Women', 'Mixed'].map((d) => h('option', { value: d }, d || 'All divisions')));
    const draw = () => { const P = I.players.filter((p) => p.tr != null && p.st != null && (!st.div || p.d === st.div) && mpPass(p.k));
      const pts = P.map((p) => ({ x: p.st, y: p[st.part], color: DC[p.d] || C[7], go: '#/p/' + enc(p.k), tip: [p.n, `${p.t || ''} · ${p.d || ''}`, `Standing ${f0(p.st)} · Quality ${f0(p.q)}`, `Trajectory ${sgn1(p.tr)}/season (team ${sgn1(p.trt)}, individual ${sgn1(p.tri)})`, 'Click for the profile'] }));
      const risers = P.slice().sort((a, b) => b[st.part] - a[st.part]).slice(0, 8);
      sb.replaceChildren(h('div', { class: 'grid2' }, scatter(pts, { W: 620, H: 380, xLab: 'Standing (career) →', yLab: '↑ points per season', xDomain: [20, 90] }),
        h('div', null, h('h3', null, 'Rising fastest'), table(['Player', 'Team', 'Standing', st.part === 'tr' ? 'Trajectory' : st.part === 'tri' ? 'Individual' : 'Team part'], risers.map((p) => ({ go: '#/p/' + enc(p.k), cells: [p.n, p.t, f0(p.st), sgn1(p[st.part])] })), { num: [2, 3] }))),
        legend([['Open', C[0]], ['Women', C[3]], ['Mixed', C[2]]])); };
    draw();
    out.push(card('Player trajectories', 'Every player with 3+ scored seasons: how established they are (Standing, across) against how fast they are improving (Trajectory, up). Top right = established and still rising; top left = rising newer players; bottom right = established but past their peak. Switch to the individual part to take club moves out of it. Click a dot for the profile.', h('div', { class: 'controls' }, parts, dsel), sb)); }
  // university -> club over time (uni_journeys.json): leavers by last university season, share seen playing afterwards
  { const UJ = await getJSON('uni_journeys.json').catch(() => null);
    if (UJ) { const by = {}; Object.values(UJ.people).forEach((P) => P.forEach((p) => { if (!p.judged) return; const b = by[p.s1] = by[p.s1] || { n: 0, a: 0, cn: 0, ca: 0 }; b.n++; b.a += p.after; if (p.during || p.uni_club) { b.cn++; b.ca += p.after; } })); const ss = Object.keys(by).sort();
      if (ss.length >= 2) out.push(card('University leavers seen in the club game', `For the ${Object.keys(UJ.unis).length} universities with named squads: of the players whose last university season was each year, the share we see playing (club, GB, community) afterwards. Only seasons that ended before ${UJ.last_club_year} can be judged, so the line is short.`,
        lineChart([{ name: 'All leavers', color: C[0], w: 3, pts: ss.map((x) => ({ x, y: by[x].a / by[x].n, tip: [x, `${by[x].a} of ${by[x].n} leavers seen after`] })) }, { name: 'Played club while at university', color: C[2], pts: ss.filter((x) => by[x].cn >= 3).map((x) => ({ x, y: by[x].ca / by[x].cn, tip: [x, `${by[x].ca} of ${by[x].cn} club players seen after`] })) }],
          { W: 1000, H: 220, yDomain: [0, 1], yFmt: d3.format('.0%'), xs: ss, legend: true }), h('p', { class: 'note' }, h('a', { href: '#/engage' }, 'University → club on the Engagement page →')))); } }
  return out;
};

// ---------- moves ----------
ROUTES.moves = async () => {
  const M = await getJSON('moves.json'); const I = await index(); const C = COL();
  const tid = new Map(I.teams.map((t) => [t.n, t.id]));
  const all = M.context[0];
  const tbtn = (t) => tid.get(t) ? h('a', { class: 'btn', href: '#/t/' + enc(tid.get(t)) }, t + ' team page →') : null;
  const out = [h('h1', null, 'Moves'), h('p', { class: 'sub' }, `${M.total} moves between clubs from one season to the next (2022–26)${M.inner ? `; another ${M.inner.n} were switches between teams of the same club (e.g. Reading Ultimate 2 → Reading Ultimate), shown separately at the bottom and never counted as leaving` : ''}. “Up” means moving to a team at least 10 points higher in team level that season, “down” at least 10 lower. Click any bar, row or point to see the players behind it.`)];
  const DKEY = (k) => k === 'unknown' ? '' : k;
  out.push(card('Up, across or down, each season', 'Click a bar segment for those moves.', barChart(M.by_year.map((y) => ({ x: y.year, up: y.up, level: y.level, down: y.down, unknown: y.unknown })), [{ key: 'up', name: 'To a stronger team', color: C[2] }, { key: 'level', name: 'Similar level', color: C[7] }, { key: 'down', name: 'To a weaker team', color: C[4] }, { key: 'unknown', name: 'Level unknown', color: css('--grid') }], { W: 1000, H: 240,
    onClick: (d, k, ev) => dr(ev, (D) => { const L = D.mv.filter((m) => m.y === d.x && m.dir === DKEY(k.key)); return { title: `Moves into ${d.x}: ${k.name.toLowerCase()}`, note: 'Team level is 0–100 (100 = strongest UK team in the division that season).', head: MVHEAD, num: [1, 4, 5, 6, 7], rows: mvRows(D, L) }; }) }),
    finding(`Of moves where both teams’ levels are known, ${pct(all.up)} were to a stronger team and ${pct(all.down)} to a weaker one. ${M.by_year[M.by_year.length - 1].cross} of the ${M.by_year[M.by_year.length - 1].up + M.by_year[M.by_year.length - 1].level + M.by_year[M.by_year.length - 1].down + M.by_year[M.by_year.length - 1].unknown} moves into ${M.by_year[M.by_year.length - 1].year} also changed division.`, 'flat')));
  const CTX = [() => true, (m) => m.drop === 1, (m) => !!m.gb, (m) => !!m.cross, (m) => m.ten === 1, (m) => m.ten >= 3];
  out.push(card('What comes before a move', 'How the direction of a move changes with the situation. Compare each row with “All moves”. Click a row for the moves.', table(['Situation', 'Moves', 'To a stronger team', 'To a weaker team'], M.context.map((c, i) => ({ onclick: (ev) => dr(ev, (D) => { const L = D.mv.filter((m) => m.dir && CTX[i](m));
      return { title: c.label, note: 'Moves where both teams’ levels are known.', sum: [['Moves', L.length], ['To a stronger team', L.filter((m) => m.dir === 'up').length], ['Similar', L.filter((m) => m.dir === 'level').length], ['To a weaker team', L.filter((m) => m.dir === 'down').length]], head: [...MVHEAD, 'Direction'], num: [1, 4, 5, 6, 7], rows: mvRows(D, L, { extra: (m) => [DIRW[m.dir]] }) }; }), cells: [c.label, c.n, pct(c.up), pct(c.down)] })), { num: [1, 2, 3] }),
    finding((() => { const g = M.context.find((c) => /GB/.test(c.label)), t3 = M.context.find((c) => /3\+/.test(c.label)); return `Players in a GB squad around the time of a move go to a stronger team ${pct(g.up)} of the time (vs ${pct(all.up)} overall). After 3+ seasons at one club, moves are more often down (${pct(t3.down)}), which fits players stepping back later in their time at a club. Small numbers in some rows, so treat these as signals.`; })(), 'flat')));
  if (M.next_step) {
    const NS = M.next_step, OK = [['stayed', 'Stayed on the same team', C[0]], ['moved_within', 'Switched team inside the club', C[1]], ['moved_up', 'Moved to a stronger team', C[2]], ['moved_level', 'Moved, similar level', C[7]], ['moved_down', 'Moved to a weaker team', C[4]], ['gap', 'Took a season out', C[6]], ['left', 'Left the sport', C[3]]];
    const nsDrill = (row, o, lab) => (ev) => dr(ev, (D) => { const ks = (row.who || {})[o] || []; const pn2 = new Map(I.players.map((p) => [p.k, p]));
      return { title: `${row.label}: ${lab.toLowerCase()}`, note: 'Season = the season before the change.', head: ['Player', 'Season', 'Team then', 'Latest team'], num: [1], rows: ks.map(([k, y, t]) => { const p = pn2.get(k) || { n: k }; return { cells: [playerLink(k, p.n), y, t, p.t || '—'], sv: [p.n, y, t, p.t] }; }) }; });
    out.push(card('What happens next: stay, move or leave', 'Every player-season on a club roster from 2022, and what the same player did the next season, by situation. Compare each row with “All players”. 2025 → 2026 leavers are provisional. Click a coloured segment (leavers and big moves) for the players.',
      hbarsStack(NS.map((r) => ({ label: `${r.label} (${r.n})`, parts: OK.map(([o, lab, c]) => ({ v: r.n ? r[o] / r.n : 0, n: r[o], color: c, lab, onclick: ['left', 'moved_up', 'moved_down'].includes(o) && r.who && r.who[o] ? nsDrill(r, o, lab) : null })) })), { W: 1000 }),
      legend(OK.map(([, l, c]) => [l, c])),
      finding((() => { const a = NS[0], g = NS.find((r) => /GB/.test(r.label)), lo = NS.find((r) => /under 30/.test(r.label)); return `Across everyone, ${pct(a.left / a.n)} of player-seasons are followed by leaving the sport. For players in a GB squad that drops to ${pct(g.left / g.n)}; for players with Quality under 30 it rises to ${pct(lo.left / lo.n)}.`; })(), 'flat')));
  }
  out.push(h('div', { class: 'grid2' },
    card('How long players stay before moving', 'Each move between seasons, grouped by how many seasons in a row the player had been at the club they left (1 = they moved after their first season there). Colours show whether they moved to a stronger, similar or weaker team. Click a bar for the moves.', barChart(M.tenure.map((t) => ({ x: t.seasons + (t.seasons >= 4 ? '+' : ''), s: t.seasons, up: t.up, level: t.level, down: t.down })), [{ key: 'up', name: 'Stronger', color: C[2] }, { key: 'level', name: 'Similar', color: C[7] }, { key: 'down', name: 'Weaker', color: C[4] }], { W: 520,
      onClick: (d, k, ev) => dr(ev, (D) => { const L = D.mv.filter((m) => m.ten === d.s && m.dir === k.key); return { title: `Moves after ${d.s} season${d.s > 1 ? 's' : ''} at the old team: ${k.name.toLowerCase()}`, head: MVHEAD, num: [1, 4, 5, 6, 7], rows: mvRows(D, L) }; }) }),
      finding(`Most moves (${pct(M.tenure[0] ? (M.tenure[0].up + M.tenure[0].level + M.tenure[0].down) / d3.sum(M.tenure, (t) => t.up + t.level + t.down) : null)}) happen after a single season, partly because the data only starts in 2022.`, 'flat')),
    null));

  if (M.inner && M.inner.routes.length) {
    const pn3 = new Map(I.players.map((p) => [p.k, p.n]));
    out.push(card('Moves inside a club', `${M.inner.n} times a player switched between two teams of the same club from one season to the next (grouped by club name, see Teams). These are internal shuffles, not players leaving, so they are left out of every chart above. Click a club for its club view.`,
      table(['Club', 'From', 'To', 'Players', 'Who'], M.inner.routes.slice(0, 80).map((r) => ({ go: '#/c/' + enc(r.club_id), cells: [r.club, r.frm, r.to, r.n, r.ps.slice(0, 6).map((x) => x[1]).join(', ') + (r.ps.length > 6 ? ` +${r.ps.length - 6}` : '')] })), { num: [3], max: '26rem' })));
  }
  // ---- clubs: routes, talent in vs out, strength over time ----
  out.push(h('p', { class: 'note mpnote' }, 'A note on Reading: before 2022 Reading’s players come from the club’s kit-number lists, which cover the whole club rather than one squad. That links more players to Reading than to clubs where we only have event rosters, so Reading shows bigger arrivals and departures than any other team. The counts are right for “associated with the club that year”; they are not squad-level.'));
  {
    const R = M.all_routes.map(([a, b, n]) => ({ a, b, n }));
    const clubs = [...new Set(R.flatMap((r) => [r.a, r.b]))].sort();
    const csel = h('select', null, clubs.map((c) => h('option', { value: c, selected: c === 'Deep Space' || null }, c)));
    const cbox = h('div');
    const drawC = () => { const c = csel.value, inn = R.filter((r) => r.b === c), outR = R.filter((r) => r.a === c);
      const links = [...inn.map((r) => ({ a: r.a, b: c + ' ', v: r.n, tip: [`${r.a} → ${c}`, r.n + ' players'], onclick: (ev) => dr(ev, (D) => { const L = D.mv.filter((m) => m.frm === r.a && m.to === c); return { title: `${r.a} → ${c}`, head: MVHEAD, num: [1, 4, 5, 6, 7], rows: mvRows(D, L) }; }) })),
                     ...outR.map((r) => ({ a: c, b: r.b + '  ', v: r.n, tip: [`${c} → ${r.b}`, r.n + ' players'], onclick: (ev) => dr(ev, (D) => { const L = D.mv.filter((m) => m.frm === c && m.to === r.b); return { title: `${c} → ${r.b}`, head: MVHEAD, num: [1, 4, 5, 6, 7], rows: mvRows(D, L) }; }) }))];
      cbox.replaceChildren(h('div', { class: 'grid2' },
        h('div', null, h('h3', null, `Came to ${c} from (${d3.sum(inn, (r) => r.n)})`), inn.length ? flow2(inn.sort((x, y) => y.n - x.n).map((r) => ({ a: r.a, b: c + ' ', v: r.n, tip: [`${r.a} → ${c}`, r.n + ' players'], onclick: links.find((l) => l.a === r.a && l.b === c + ' ').onclick })), { W: 520, labW: 150 }) : h('p', { class: 'note' }, 'No arrivals recorded.')),
        h('div', null, h('h3', null, `Left ${c} for (${d3.sum(outR, (r) => r.n)})`), outR.length ? flow2(outR.sort((x, y) => y.n - x.n).map((r) => ({ a: c, b: r.b + ' ', v: r.n, tip: [`${c} → ${r.b}`, r.n + ' players'], onclick: links.find((l) => l.a === c && l.b === r.b + '  ').onclick })), { W: 520, labW: 150 }) : h('p', { class: 'note' }, 'No departures recorded.')))); };
    csel.onchange = drawC; drawC();
    out.push(h('div', { class: 'grid2' },
      card('Most common routes (whole league)', 'The club-to-club moves that happened most often. A club whose leavers spread across many clubs (Deep Space, for example) won’t show here: use the club view alongside. Click a band for the players.', flow2(M.routes.slice(0, 20).map((r) => ({ a: r.frm, b: r.to + ' ', v: r.n, tip: [`${r.frm} → ${r.to}`, r.n + ' players: ' + r.names], onclick: (ev) => dr(ev, (D) => { const L = D.mv.filter((m) => m.frm === r.frm && m.to === r.to); return { title: `${r.frm} → ${r.to}`, head: MVHEAD, num: [1, 4, 5, 6, 7], rows: mvRows(D, L) }; }) })), { W: 560, labW: 150 })),
      card('One club: where players came from and went', 'Every route for the club you pick, however small. Click a band for the players.', h('div', { class: 'controls' }, csel), cbox)));
  }
  {
    const T = M.talent, I2 = new Map(I.players.map((p) => [p.k, p]));
    const sum = (L, i) => d3.sum(L, (x) => x[i] || 0), cnt = (L, i) => L.filter((x) => x[i] != null).length;
    const rowsT = d3.rollups(T, (v) => v, (d) => d.team).map(([team, v]) => ({ team, by: v.sort((a, b) => a.y - b.y).map((d) => ({ y: d.y, inQ: sum(d.inn, 1), outQ: sum(d.out, 1), inS: sum(d.inn, 2), outS: sum(d.out, 2), nIn: d.inn.length, nOut: d.out.length, d })) }))
      .map((r) => ({ ...r, net: d3.sum(r.by, (b) => b.inQ - b.outQ), netS: d3.sum(r.by, (b) => b.inS - b.outS), moves: d3.sum(r.by, (b) => b.nIn + b.nOut) })).filter((r) => r.moves >= 6);
    const mode = h('select', null, h('option', { value: 'q' }, 'Measured by Quality'), h('option', { value: 's' }, 'Measured by Standing'));
    const tbox = h('div');
    const plist = (L, lab) => L.map(([k, q, st]) => { const p = I2.get(k) || { n: k }; return { cells: [playerLink(k, p.n), lab, f0(q), f0(st)], sv: [p.n, lab, q, st] }; });
    const drawT = () => { const S_ = mode.value === 's'; const key = S_ ? 'netS' : 'net';
      const top = rowsT.slice().sort((a, b) => b[key] - a[key]); const pick = top.slice(0, 10).concat(top.slice(-8));
      tbox.replaceChildren(hbars(pick.map((r) => ({ label: r.team, v: Math.round(r[key] / 10), color: r[key] >= 0 ? C[2] : C[4], tip: [r.team, `talent in minus out, 2022–26: ${sgn(r[key] / 10)} (in tens of ${S_ ? 'Standing' : 'Quality'} points)`, ...r.by.map((b) => `${b.y}: in ${b.nIn} (${f0((S_ ? b.inS : b.inQ) / 10)}), out ${b.nOut} (${f0((S_ ? b.outS : b.outQ) / 10)})`)],
        onclick: (ev) => showDrill(anchorOf(ev), { title: `${r.team}: who arrived and who left`, note: `${S_ ? 'Standing' : 'Quality'} shown is the player’s score in the season they arrived (arrivals) or their last season at the club (departures).`, sum: [['Arrived', d3.sum(r.by, (b) => b.nIn)], ['Left', d3.sum(r.by, (b) => b.nOut)], ['Net talent', sgn(r[key] / 10)]], head: ['Player', 'Arrived / left', 'Quality', 'Standing'], num: [2, 3], rows: r.by.flatMap((b) => [...plist(b.d.inn, 'Arrived ' + b.y), ...plist(b.d.out, 'Left after ' + (b.y - 1))]) }) })), { W: 560, fmt: (v) => sgn(v) })); };
    mode.onchange = drawT; drawT();
    // club strength over time (results-based rating), rising / falling highlighted
    const TR = await getJSON('trends.json'); const RT = TR.ratings_ts || {};
    const dsel = h('select', null, ['Open', 'Mixed', 'Women'].map((d) => h('option', { value: d }, d))), sbox = h('div');
    const drawS = () => { const d = dsel.value; const ser = Object.entries(RT).filter(([k]) => k.startsWith(d + '|')).map(([k, pts]) => ({ team: k.split('|')[1], pts: pts.filter((p) => p[0] >= 2018) })).filter((x) => x.pts.length >= 3);
      ser.forEach((x) => { const xs = x.pts.map((p) => p[0]), ys = x.pts.map((p) => p[1]); const mx = d3.mean(xs), my = d3.mean(ys); x.slope = d3.sum(xs, (v, i) => (v - mx) * (ys[i] - my)) / (d3.sum(xs, (v) => (v - mx) ** 2) || 1); x.last = ys[ys.length - 1]; });
      const top = ser.sort((a, b) => b.last - a.last).slice(0, 14); const rise = top.slice().sort((a, b) => b.slope - a.slope).slice(0, 3).map((x) => x.team), fall = top.slice().sort((a, b) => a.slope - b.slope).slice(0, 3).map((x) => x.team);
      sbox.replaceChildren(lineChart(top.map((x) => ({ name: x.team, color: rise.includes(x.team) ? C[2] : fall.includes(x.team) ? C[4] : css('--axis'), w: rise.includes(x.team) || fall.includes(x.team) ? 2.5 : 1.2, pts: x.pts.map(([y, v]) => ({ x: y, y: v, tip: [`${x.team} ${y}`, `rating ${f0(v)} · trend ${sgn(x.slope)}/season`] })) })), { W: 620, H: 380, labels: true, yDomain: [Math.floor((d3.min(top.flatMap((x) => x.pts.map((p) => p[1]))) || 800) / 50) * 50, Math.ceil((d3.max(top.flatMap((x) => x.pts.map((p) => p[1]))) || 1500) / 50) * 50] }),
        h('p', { class: 'note' }, `Green = the three fastest-rising of the current top 14 (${rise.join(', ')}); red = the three fastest-falling (${fall.join(', ')}); grey = the rest. Rating: 1000 = an average UK team that season, from game scores and finishing orders (same as Trends).`)); };
    dsel.onchange = drawS; drawS();
    out.push(h('div', { class: 'grid2' },
      card('Talent in vs talent out', 'For each club, 2022–26: the Quality (or Standing) of the players who arrived, minus the players who left. A club on the rise gains better players than it loses, even if the headcount is level. Shown in tens of points: +10 means arrivals outweigh departures by about one 100-point player. Click a bar for everyone who came and went.', h('div', { class: 'controls' }, mode), tbox),
      card('Club strength over time', 'Each club’s results-based rating each season since 2018, so you can see which clubs are building and which are fading. The talent chart says why; this says whether it showed up in results.', h('div', { class: 'controls' }, dsel), sbox)));
  }
  if (M.div_flow && M.div_flow.length) {
    const DIVS = ['Open', 'Mixed', 'Women', 'Masters'], DC = { Open: C[0], Mixed: C[2], Women: C[4], Masters: C[5] };
    const yrs = [...new Set(M.div_flow.map((d) => d.y))].sort(), dsel = h('select', null, h('option', { value: '' }, 'All seasons'), ...yrs.slice().reverse().map((y) => h('option', { value: y }, 'Into ' + y)));
    const chg = h('label', { class: 'note' }, h('input', { type: 'checkbox' }), ' include players who stayed in the same division'), dbox = h('div');
    const draw = () => { const F = M.div_flow.filter((d) => (!dsel.value || d.y === +dsel.value) && (chg.firstChild.checked || d.a !== d.b));
      const agg = d3.rollups(F, (v) => v.flatMap((d) => d.ps.map((p) => [...p, d.y])), (d) => d.a, (d) => d.b).flatMap(([a, m]) => m.map(([b, ps]) => ({ a, b, v: ps.length, tip: [`${a} → ${b}`], onclick: (ev) => showDrill(anchorOf(ev), { title: `${a} → ${b}${dsel.value ? ' into ' + dsel.value : ''}`, head: ['Player', 'Into season'], num: [1], rows: ps.map(([k, n, y]) => ({ cells: [playerLink(k, n), y], sv: [n, y] })) }) })));
      dbox.replaceChildren(agg.length ? flow2(agg.map((l) => ({ ...l, b: l.b + ' ' })), { W: 1000, labW: 150, order: DIVS.concat(DIVS.map((d) => d + ' ')), color: (n) => DC[n.trim()] || C[7] }) : h('p', { class: 'note' }, 'No moves for that choice.')); };
    dsel.onchange = draw; chg.firstChild.onchange = draw; draw();
    out.push(card('Moves between divisions', 'Each player’s main division one season (left) and the next season they played (right), from 2022 rosters and the older history rosters. Click a band for the players.', h('div', { class: 'controls' }, dsel, chg), dbox));
  }
  if (M.multi && M.multi.length) {
    const top = M.multi.slice(0, 16);
    out.push(card('Playing for more than one club in a season', 'Club pairs where the same player was on both rosters in the same season (training-player entries left out). Click a bar for the players.',
      h('div', { class: 'grid2' }, hbars(top.map((d) => ({ label: `${d.a} + ${d.b}`, v: d.n, color: C[5], tip: [`${d.a} + ${d.b}`, d.ps.slice(0, 8).map((p) => p[1] + ' ' + p[2]).join(', ')], onclick: (ev) => showDrill(anchorOf(ev), { title: `${d.a} + ${d.b} in the same season`, head: ['Player', 'Season'], num: [1], rows: d.ps.map(([k, n, y]) => ({ cells: [playerLink(k, n), y], sv: [n, y] })) }) })), { W: 560, labW: 300 }),
        h('div', null, h('h3', null, 'Players on two or more clubs, by season'), barChart(Object.entries(M.multi_by_year).map(([y, n]) => ({ x: +y, n })), [{ key: 'n', name: 'Players', color: C[5] }], { W: 440, H: 220 })))));
  }
  out.push(card('Biggest steps up', 'Moves with the largest jump in team level. Click for the profile.', table(['Player', 'From', 'To', 'Into season', 'Level change'], M.biggest_up.map((r) => ({ go: r.k ? '#/p/' + enc(r.k) : null, cells: [r.n, r.frm, r.to, r.year, sgn(r.delta)] })), { num: [3, 4] })));
  // ---- leaving the scene ----
  const L = M.leavers;
  if (L) {
    out.push(h('h2', { style: 'margin-top:22px' }, 'Leaving the scene'));
    out.push(h('p', { class: 'sub' }, 'A player “leaves” in the last season they appear anywhere in the data (any UK club, GB or other squad). The latest season is provisional: some of those players will turn up again once the next season’s rosters are in.'));
    const by = L.by_year, last = by[by.length - 1], prev = by[by.length - 2];
    const lvDrill = (title, f, note) => (ev) => dr(ev, (D) => { const X = D.lv.filter(f); return { title, note, sum: [['Players', X.length], ['Played GB', X.filter((r) => r.gb).length], ['One season only', X.filter((r) => r.n === 1).length]], head: LVHEAD, num: [1, 4, 5], rows: lvRows(D, X) }; });
    out.push(card('Who didn’t come back, each season', 'Click a bar or a row for the players.',
      barChart(by.map((y) => ({ x: y.year + (y.provisional ? '*' : ''), yr: y.year, Open: y.div.Open, Mixed: y.div.Mixed, Women: y.div.Women })), [{ key: 'Open', name: 'Open', color: C[0] }, { key: 'Mixed', name: 'Mixed', color: C[2] }, { key: 'Women', name: 'Women', color: C[3] }], { W: 1000, H: 240,
        onClick: (d, k, ev) => lvDrill(`${k.key} players not seen after ${d.yr}`, (r) => r.y === d.yr && r.dv === k.key, d.yr === last.year ? 'Provisional: some will reappear when more rosters are in.' : null)(ev) }),
      table(['Last season', 'Players that season', 'Not seen again', 'Share', 'Had played GB', 'Avg quality: left', 'Avg quality: stayed'], by.map((y) => ({ onclick: lvDrill(`Players not seen after ${y.year}`, (r) => r.y === y.year, y.provisional ? 'Provisional: some will reappear when more rosters are in.' : null), cells: [y.year + (y.provisional ? ' (provisional)' : ''), y.players, y.left, pct(y.share), y.gb, f0(y.q_left), f0(y.q_stayed)] })), { num: [1, 2, 3, 4, 5, 6] }),
      finding(`Each settled season, about ${pct(d3.mean(by.filter((y) => !y.provisional), (y) => y.share))} of players don’t appear again. Leavers are mostly lower-rated: their average quality (${f0(prev.q_left)} in ${prev.year}) sits well below those who stayed (${f0(prev.q_stayed)}). The ${last.year} figure (${pct(last.share)}) is inflated until more ${last.year + 1} rosters are in.`, 'flat')));
    const yrSel = h('select', null, by.map((y) => h('option', { value: y.year, selected: y === prev ? true : null }, y.year + (y.provisional ? ' (provisional)' : ''))));
    const box = h('div');
    const showYear = () => { const y = by.find((r) => r.year === +yrSel.value);
      box.replaceChildren(h('div', { class: 'grid2' },
        card('Highest-rated players not seen after ' + y.year, 'Ranked by their quality that season. Click for the profile.', y.top.length ? table(['Player', 'Team that season', 'Quality'], y.top.map((r) => ({ go: '#/p/' + enc(r.k), cells: [r.n, r.t, f0(r.q)] })), { num: [2] }) : h('p', { class: 'note' }, 'No rated players.')),
        card('How long they had played', 'Seasons in the data (including pre-2022 history) up to and including ' + y.year + '. Click a slice for the players.', donut(Object.entries(y.seasons).map(([s_, n], i) => ({ label: s_ === '5' ? '5+ seasons' : s_ + (s_ === '1' ? ' season' : ' seasons'), v: n, color: COL()[i % 8],
            onclick: lvDrill(`Leavers after ${y.year} with ${s_ === '5' ? '5+' : s_} season${s_ === '1' ? '' : 's'} in the data`, (r) => r.y === y.year && Math.min(r.n, 5) === +s_) })), { W: 520, R: 86, centreLab: 'leavers' }),
          finding(`${pct((y.seasons['1'] || 0) / y.left)} of ${y.year}’s leavers had only one season in the data: most drop-off is players trying club ultimate for a year.`, 'flat')))); };
    yrSel.onchange = showYear; showYear();
    out.push(h('div', { class: 'controls' }, h('span', { class: 'muted' }, 'Season:'), yrSel), box);
    { const TL = L.team_loss_by_year || {}; const ys = Object.keys(TL).sort().slice(-4);
      out.push(card('Squads that lost the most players to the sport', 'Each season: the team every leaver was on in their last season in the data. One ring per season, the most recent first (the latest is provisional: some will reappear). Click a slice for the players.',
        h('div', { class: 'grid2' }, ys.reverse().map((y) => { const items = TL[y] || [];
          return h('div', null, h('h3', null, `After ${y}${+y === last.year ? ' (provisional)' : ''}: ${d3.sum(items, (d) => d[1])} players`), donut(items.map(([t, n], i) => ({ label: t, v: n, color: COL()[i % 8], onclick: lvDrill(`${t}: players not seen after ${y}`, (r) => r.t === t && r.y === +y, +y === last.year ? 'Provisional.' : null) })), { W: 520, R: 80, max: 9, centreLab: 'leavers', otherClick: (ev, rest) => lvDrill(`Other teams: players not seen after ${y}`, (r) => r.y === +y && rest.some((d) => d.label === r.t))(ev) })); })))); }
    const H = L.history;
    const BAND = { '2010–13': [2010, 2013], '2014–17': [2014, 2017], '2018–21': [2018, 2021] };
    const hpRows = (D, X) => X.slice().sort((a, b) => b.l - a.l || b.n - a.n).map((r) => { const w = D.who(r.p); return { cells: [pcell(w), r.f, r.l, r.t || '—', r.n, r.l >= 2022 ? 'yes' : ''], sv: [w.n, r.f, r.l, r.t, r.n, r.l >= 2022 ? 1 : 0] }; });
    const HPHEAD = ['Player', 'First seen', 'Last seen', 'Last seen with', 'Seasons seen', 'Played 2022+'];
    out.push(card('Looking back: players from 2010–2021 and when they stopped', `${H.players.toLocaleString()} players appear in the 2010–21 history (GB squads, and club rosters at European and world events). This shows the last year each one appears anywhere in the data, including 2022 onwards. Before 2022 we only see the big international events, so “last seen” there means their last one of those, not necessarily their last game. Click a bar or row for the players.`,
      barChart(H.last_seen.map((r) => ({ x: r.year, n: r.n })), [{ key: 'n', name: 'Players last seen that year', color: C[6] }], { W: 1000, H: 220,
        onClick: (d, k, ev) => dr(ev, (D) => ({ title: `History players last seen in ${d.x}`, head: HPHEAD, num: [1, 2, 4], rows: hpRows(D, D.hp.filter((r) => r.l === d.x)) })) }),
      table(['First seen', 'Players', 'Still playing 2022+', 'Share'], H.cohorts.map((c) => ({ onclick: (ev) => dr(ev, (D) => { const [a, b] = BAND[c.first] || [0, 0]; const X = D.hp.filter((r) => r.f >= a && r.f <= b); return { title: `First seen ${c.first}`, sum: [['Players', X.length], ['Played 2022+', X.filter((r) => r.l >= 2022).length]], head: HPHEAD, num: [1, 2, 4], rows: hpRows(D, X) }; }), cells: [c.first, c.players, c.still, pct(c.share)] })), { num: [1, 2, 3] }),
      finding(`${pct(H.cohorts[0].share)} of players first seen in 2010–13 still appear from 2022 on, rising to ${pct(H.cohorts[H.cohorts.length - 1].share)} of the 2018–21 group. The dip in 2020–21 is Covid (no events), and the spike at 2026 is everyone still active.`, 'flat')));
    out.push(card('Longest careers in the data', 'First and last season seen.', table(['Player', 'First', 'Last', 'Span'], H.longest.map((r) => ({ go: '#/p/' + enc(r.k), cells: [r.n, r.first, r.last, (r.last - r.first + 1) + ' seasons'] })), { num: [1, 2] })));
  }
  return out;
};

// ---------- connections ----------
ROUTES.connections = async () => {
  const Cn = await getJSON('conn.json'); const C = COL(); const I = await index();
  const tid = new Map(I.teams.map((t) => [t.n, t.id]));
  const ks = Object.keys(Cn.years); const scopes = ['all', ...ks.filter((k) => /^\d{4}$/.test(k)).sort(), ...ks.filter((k) => k.includes('>')).sort()];
  const st = { s: 'all', min: 2, div: '', masters: false, focus: '' }; const box = h('div'), top = h('div');
  const draw = () => {
    const flow = st.s.includes('>');
    const L = Cn.years[st.s].filter((x) => x[2] >= st.min);
    const used = new Set(L.flatMap((x) => [x[0], x[1]]));
    const nb = st.focus ? new Set([st.focus, ...L.filter((x) => x[0] === st.focus || x[1] === st.focus).flatMap((x) => [x[0], x[1]])]) : null;
    const T = Cn.teams.filter((t) => used.has(t.t) && (!nb || nb.has(t.t)) && (st.masters || ['Open', 'Women', 'Mixed'].includes(t.d)) && (!st.div || t.d === st.div || L.some((x) => (x[0] === t.t || x[1] === t.t) && Cn.teams.find((u) => u.t === (x[0] === t.t ? x[1] : x[0]))?.d === st.div)));
    const order = ['Open', 'Women', 'Mixed']; T.sort((a, b) => (order.indexOf(a.d) + 1 || 9) - (order.indexOf(b.d) + 1 || 9) || b.n - a.n);
    const idx = new Map(T.map((t, i) => [t.t, i])), n = T.length;
    if (!n) { box.replaceChildren(h('p', { class: 'note' }, 'No links at this setting.')); top.replaceChildren(); return; }
    const labW = 150, cell = Math.max(9, Math.min(20, (1000 - labW) / n)), W = labW + cell * n + 10, H = 110 + cell * n + 10;
    const { box: b, svg: svg0 } = svgBox(W, H); const svg = svg0.append('g'); const mx = d3.max(L, (x) => x[2]) || 1, op = d3.scaleSqrt([0, mx], [0.12, 1]);
    // zoom: scroll / pinch to zoom, drag to pan, buttons for touch-pads and phones
    const zm = d3.zoom().scaleExtent([1, 8]).translateExtent([[0, 0], [W, H]]).on('zoom', (e) => svg.attr('transform', e.transform)); svg0.call(zm).on('dblclick.zoom', null); svg0.style('cursor', 'grab').style('touch-action', 'none');
    const zbar = h('div', { class: 'controls zoombar' }, h('button', { onclick: () => svg0.transition().call(zm.scaleBy, 1.6) }, 'Zoom in +'), h('button', { onclick: () => svg0.transition().call(zm.scaleBy, 1 / 1.6) }, 'Zoom out −'), h('button', { onclick: () => svg0.transition().call(zm.transform, d3.zoomIdentity) }, 'Reset'), h('span', { class: 'note' }, 'Scroll or pinch to zoom, drag to move around.'));
    const dcol = (d) => ({ Open: C[0], Women: C[3], Mixed: C[2] }[d] || C[7]);
    T.forEach((t, i) => { svg.append('text').attr('x', labW - 4).attr('y', 110 + i * cell + cell * 0.72).attr('text-anchor', 'end').style('fill', dcol(t.d)).style('font-size', Math.min(11, cell * 0.8) + 'px').text(t.t.length > 22 ? t.t.slice(0, 21) + '…' : t.t).style('cursor', 'pointer').on('click', () => { if (tid.get(t.t)) location.hash = '#/t/' + enc(tid.get(t.t)); });
      svg.append('text').attr('transform', `translate(${labW + i * cell + cell * 0.7},106) rotate(-60)`).style('fill', dcol(t.d)).style('font-size', Math.min(11, cell * 0.8) + 'px').text(t.t.length > 18 ? t.t.slice(0, 17) + '…' : t.t); });
    // division blocks
    let start = 0; order.concat(['']).forEach((d) => { const cnt = T.filter((t) => (d ? t.d === d : !order.includes(t.d))).length; if (!cnt) return; svg.append('rect').attr('x', labW + start * cell).attr('y', 110 + start * cell).attr('width', cnt * cell).attr('height', cnt * cell).attr('fill', 'none').attr('stroke', css('--axis')); start += cnt; });
    L.forEach(([a, bb, v]) => { if (!idx.has(a) || !idx.has(bb)) return; const cells = flow ? [[idx.get(a), idx.get(bb)]] : [[idx.get(a), idx.get(bb)], [idx.get(bb), idx.get(a)]];
      cells.forEach(([i, j]) => onTip(svg.append('rect').attr('class', 'ccell').attr('x', labW + j * cell + 0.5).attr('y', 110 + i * cell + 0.5).attr('width', cell - 1).attr('height', cell - 1).attr('rx', 2).attr('fill', C[0]).attr('fill-opacity', op(v)).style('cursor', 'pointer').on('click', () => showPair(a, bb)), () => [flow ? `${a} → ${bb}` : `${a} ↔ ${bb}`, flow ? `${v} played for ${a} in ${st.s.slice(0, 4)} and ${bb} in ${st.s.slice(5)}` : `${v} shared player${v > 1 ? 's' : ''}`, 'Click to see who'])); });
    if (st.focus) svg.selectAll('text').filter(function () { return this.textContent.startsWith(st.focus.slice(0, 17)); }).style('font-weight', 700);
    box.replaceChildren(zbar, b, legend([['Open', C[0]], ['Women', C[3]], ['Mixed', C[2]]]), h('p', { class: 'note' }, flow ? 'Rows = the team they left (or also played for) that season; columns = the team in the next season.' : 'Darker = more shared players. Boxes group the divisions; squares outside a box are links across divisions.'));
    const tops = L.slice().sort((x, y) => y[2] - x[2]).slice(0, 15);
    top.replaceChildren(h('h3', null, 'Strongest links'), h('p', { class: 'note' }, 'Click a row or any square for the players.'), table([flow ? 'From' : 'Team', flow ? 'To' : 'Team', 'Players'], tops.map(([a, bb, v]) => ({ onclick: () => showPair(a, bb), cells: [a, bb, v] })), { num: [2] }));
  };
  const pairBox = h('div', { id: 'pairbox' });
  const pName = new Map(I.players.map((p) => [p.k, p.n]));
  const pInfo = new Map(I.players.map((p) => [p.k, p]));
  const yrs = (d) => [...String(d ?? "")].map((c) => 2020 + +c);
  const span = (ys) => ys.length ? (ys.length === 1 ? String(ys[0]) : ys.length === ys[ys.length - 1] - ys[0] + 1 ? `${ys[0]}–${String(ys[ys.length - 1]).slice(2)}` : ys.join(', ')) : '—';
  async function showPair(a, b) {
    const CP = await getJSON('conn_players.json');
    const [x, y] = [a, b].sort(); const rows = (CP[x + '|' + y] || []).map(([k, ya, yb]) => ({ k, n: pName.get(k) || k, A: yrs(ya), B: yrs(yb) }));
    const A = x, B = y; const seasons = [...new Set(rows.flatMap((r) => [...r.A, ...r.B]))].sort((p, q) => p - q);
    const allY = d3.range(d3.min(seasons) ?? 2022, (d3.max(seasons) ?? 2026) + 1);
    // what happened, per player
    const story = (r) => { const both = r.A.filter((v) => r.B.includes(v)); const out = [];
      if (both.length) out.push(`both in ${span(both)}`);
      const lastA = d3.max(r.A), firstB = d3.min(r.B), lastB = d3.max(r.B), firstA = d3.min(r.A);
      if (firstB > lastA) out.push(`${A} → ${B} (${lastA}→${firstB})`); else if (firstA > lastB) out.push(`${B} → ${A} (${lastB}→${firstA})`);
      else if (!both.length) out.push('back and forth'); return out.join(' · '); };
    const per = allY.map((yy) => ({ x: yy, both: rows.filter((r) => r.A.includes(yy) && r.B.includes(yy)).length,
      ab: rows.filter((r) => r.A.includes(yy - 1) && r.B.includes(yy) && !r.A.includes(yy)).length, ba: rows.filter((r) => r.B.includes(yy - 1) && r.A.includes(yy) && !r.B.includes(yy)).length }));
    rows.sort((p, q) => d3.min([...p.A, ...p.B]) - d3.min([...q.A, ...q.B]) || p.n.localeCompare(q.n));
    const grid = rows.map((r) => ({ label: r.n, go: '#/p/' + enc(r.k), cells: Object.fromEntries(allY.filter((yy) => r.A.includes(yy) || r.B.includes(yy)).map((yy) => [yy, { color: r.A.includes(yy) && r.B.includes(yy) ? C[1] : r.A.includes(yy) ? C[0] : C[2], tip: [r.n + ' · ' + yy, r.A.includes(yy) && r.B.includes(yy) ? `both ${A} and ${B}` : r.A.includes(yy) ? A : B] }])) }));
    pairBox.replaceChildren(card(`${A} ↔ ${B}`, `${rows.length} player${rows.length === 1 ? '' : 's'} have played for both (2022 on). Click a name for their profile.`,
      h('div', { class: 'controls' }, tid.get(A) ? h('a', { class: 'btn', href: '#/t/' + enc(tid.get(A)) }, A + ' →') : null, tid.get(B) ? h('a', { class: 'btn', href: '#/t/' + enc(tid.get(B)) }, B + ' →') : null, h('button', { onclick: () => pairBox.replaceChildren() }, 'Close')),
      h('div', { class: 'grid2' },
        h('div', null, h('h3', null, 'When the crossovers happened'), barChart(per, [{ key: 'both', name: 'On both that season', color: C[1] }, { key: 'ab', name: `Moved ${A} → ${B}`, color: C[2] }, { key: 'ba', name: `Moved ${B} → ${A}`, color: C[0] }], { W: 520, H: 220 })),
        h('div', null, h('h3', null, 'Who, season by season'), presenceGrid(grid, allY, { W: 520 }), legend([[A, C[0]], [B, C[2]], ['Both that season', C[1]]]))),
      sortTable(['Player', 'Seasons at ' + A, 'Seasons at ' + B, 'What happened', 'Quality now', 'GB squads', 'Latest team'], rows.map((r) => { const e = pInfo.get(r.k) || {}; return { cells: [playerLink(r.k, r.n), span(r.A), span(r.B), story(r), f0(e.q), e.gb || '', e.y ? `${e.t || '—'} (${e.y})` : '—'], sv: [r.n, d3.min(r.A), d3.min(r.B), null, e.q, e.gb, e.y] }; }), [4, 5])));
    pairBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  const ctl = h('div', { class: 'controls' },
    h('select', { onchange: (e) => { st.s = e.target.value; draw(); } }, scopes.map((s) => h('option', { value: s }, s === 'all' ? 'All seasons (players who played for both)' : s.includes('>') ? `Moved: ${s.slice(0, 4)} → ${s.slice(5)}` : `Same season: ${s}`))),
    h('select', { onchange: (e) => { st.div = e.target.value; draw(); } }, ['', 'Open', 'Women', 'Mixed'].map((d) => h('option', { value: d }, d ? 'Involving ' + d : 'All divisions'))),
    h('select', { onchange: (e) => { st.min = +e.target.value; draw(); } }, [[1, 'Any overlap'], [2, '2+ players'], [3, '3+ players'], [5, '5+ players']].map(([v, l]) => h('option', { value: v, selected: v === 2 || null }, l))),
    h('select', { onchange: (e) => { st.focus = e.target.value; draw(); } }, h('option', { value: '' }, 'All clubs'), ...Cn.teams.slice().sort((a, b) => a.t.localeCompare(b.t)).map((t) => h('option', { value: t.t }, 'Focus: ' + t.t))),
    h('label', { class: 'note' }, h('input', { type: 'checkbox', onchange: (e) => { st.masters = e.target.checked; draw(); } }), ' include masters sides'));
  draw();
  return [h('h1', null, 'Connections'), h('p', { class: 'sub' }, 'Which teams share players, across divisions and over time. Click any square or row to see the players and when they crossed over. Pick “All seasons” for the overall picture, a single season for players on two teams at once (e.g. open and mixed), or “Moved” to see where each team’s players went the next season.'),
    card(null, null, ctl, h('div', { class: 'grid2', style: 'grid-template-columns:minmax(0,3fr) minmax(220px,1fr)' }, h('div', { style: 'overflow:auto' }, box), top)), pairBox];
};

// ---------- data checks ----------
ROUTES.checks = async () => {
  const K = await getJSON('checks.json');
  const groups = d3.groups(K.open, (d) => d.type);
  return [h('h1', null, 'Data checks'), h('p', { class: 'sub' }, `${K.open.length} items still open; ${K.info} more were checked and resolved. Decisions are recorded in the repository’s rules files.`),
    ...groups.map(([t, L]) => card(`${t} (${L.length})`, L[0].check, table(['Player', 'Season', 'Detail', 'Evidence'], L.map((d) => ({ go: d.key ? '#/p/' + enc(d.key) : null, cells: [d.player, d.year, d.detail, d.evidence] })), { max: '24rem' })))];
};

// ---------- method ----------
ROUTES.method = async () => [h('h1', null, 'How it works'),
  card('Clubs and teams', 'A club (Reading Ultimate) is the banner over the teams that enter events separately: first and second teams, open/mixed/women sides, masters and youth sides, and its beach and indoor teams. Teams are grouped by name only; renamed clubs keep one history (Glasgow Ultimate → Hillhead). Anything grouped from a looser name match is marked “to check” until Max confirms it. Switching between two teams of the same club is shown as an internal move and is never counted as leaving. A pickup is a player with one event for the club in a season who is not on its published squad or kit list that season, and whose main club that season was elsewhere (2+ events or a published squad there) or who played on a composite side such as Deep Space & Friends. Clubs are display only: Quality, Standing, Trajectory and team ratings do not use them.'),
  card('Four player numbers, side by side', null, h('ul', null,
    h('li', null, 'Quality: how good a player was this season (team strength 50%, GB selection 20%, production 20%, role 10%).'),
    h('li', null, 'Results quality: the same, with the team part taken from the game-results team rating instead of finishing positions.'),
    h('li', null, 'Standing: how proven they are. A recency-weighted average of every season’s Quality, pulled towards 45 until there is enough evidence; missing years are skipped. One season at 86 is about 61, five seasons at 86 about 76.'),
    h('li', null, 'Trajectory: points of Quality gained or lost per season across 2022–26 (3+ seasons needed), split into a team part (the team got stronger or they moved club) and an individual part (their own selection, production and role).'))),
  card('Club- and UKU-reported placings', 'Some placings come from a club’s own website (e.g. Glasgow Ultimate’s results history) or UKU news posts that only name winners. They appear on event and team pages, marked with their source, but are not used in the team rating because the rest of the field isn’t known. Where they overlap with standings we already hold, every one agreed.'),
  card('Where the data comes from', null, h('ul', null,
    h('li', null, 'Official results and rosters: EUF and WFDF results sites (EUCF, Elite Invite, EUCS tours, WUCC, WUGC, U24, U20, U17, beach and masters championships), UKU schedule sheets, USA Ultimate Club Nationals, ultie.org for invites.'),
    h('li', null, 'Club roster and team-sheet posts on Instagram, transcribed from screenshots. Team sheets for events with an official roster are only used to cross-check it.'),
    h('li', null, 'History from 2010: ultimate-reference.com (placings at every World and European championship and the rosters it lists for British teams); ulti.info for WUCC game scores.'),
    h('li', null, 'Where an event published standings but no rosters (UKU Nationals 2022–24, Regionals), each team’s known squad that season is assumed to have played. Those appearances are marked “assumed”.'))),
  card('Scores', null, h('ul', null,
    h('li', null, 'Quality (0–100) per player-season = team level 50% + national squad 20% + production 20% + role 10%. Team level comes from finishes at WUCC, EUCF, Elite Invite and UKU Nationals; 100 = the strongest UK team in the division that season.'),
    h('li', null, 'National squads count by level (World Games 100, WUGC 85, EUC 75, U24 45, senior beach 45, U20 25, masters beach 20, U17 15) and fade over two seasons. A squad for another country counts like the GB squad at the same level.'),
    h('li', null, 'Level = where a player is trusted to play (team strength and how much of the big-event season they played). Impact = what they add there (production against teammates, blended with an experimental with/without estimate).'),
    h('li', null, 'Retention = share of last season’s core roster (players at roster-locked events) who are back. Moves are classed up/down when team level differs by 10+ points.'))),
  card('Limits', null, h('ul', null,
    h('li', null, 'Coverage grows each year, so counts of players rise partly because more was collected, not only because more people play.'),
    h('li', null, 'Rosters on ultimate-reference.com before about 2017 are often incomplete, and some Ultimate Central rosters are hidden by players’ privacy settings; those are respected.'),
    h('li', null, 'Names are matched carefully but a few same-name players may remain; open questions are listed under Data checks.')))];

// ---------- additions 17 Oct (Max): team spirit, player spirit, spirit explorer ----------
const CATN5 = { rules: 'Rules knowledge', fouls: 'Fouls and body contact', fair: 'Fair-mindedness', attitude: 'Attitude and self-control', comm: 'Communication' };
{ const base = ROUTES.t; ROUTES.t = async (id) => { const out = await base(id); const ix = (await index()).teams.find((x) => x.id === id);
    if (ix && ix.c) { const sc = await spiritCard('club:' + ix.c, ix.n, ix.d); if (sc) out.push(sc); }
    const uo = ix ? await uniOrigins(ix.c, ix.n, ix.d) : null; if (uo) out.push(uo); return out; }; }
{ const base = ROUTES.c; ROUTES.c = async (id) => { const out = await base(id); const uo = await uniOrigins(id); if (uo) out.push(uo); return out; }; }
{ const base = ROUTES.p; ROUTES.p = async (k) => { const out = await base(k); const ix = (await index()).players.find((x) => x.k === k); if (!ix) return out;
    const rec = (await getJSON('p/' + String(ix.b).padStart(2, '0') + '.json'))[k]; const S = rec && rec.spirit; if (!S || !S.length) return out;
    const SP = await spirit(); const allMean = SP ? d3.mean(SP.kinds, (q) => q.mean) : 10.3, C = COL(), sel = { y: S[S.length - 1].y }, box = h('div');
    const drawY = () => { const r = S.find((x) => x.y === sel.y); box.replaceChildren(h('h3', null, `${r.y}: ${f1(r.total)} over ${r.n} team-events (${r.teams.join(', ')})`),
      dotRange(Object.keys(CATN5).map((c) => ({ label: CATN5[c], v: r[c], color: C[0], tip: [CATN5[c], d3.format('.2f')(r[c]) + ' out of 4'] })), { W: 1000, labW: 220, xDomain: [1.5, 2.8], ref: 2, fmt: d3.format('.2f') }),
      table(['Event', 'Team', 'Received'], r.ev.map((e) => ({ cells: [e[0], e[1], f1(e[2])] })), { num: [2], max: '18rem' })); };
    drawY();
    const _ci = out.findIndex((n) => n && n.textContent && /^Career/.test((n.querySelector && n.querySelector('h2') || {}).textContent || '')); out.splice(_ci >= 0 ? _ci + 2 : out.length, 0, card('Spirit over time', `Every spirit score given to a team ${ix.n} was on that year (club or university, same division), averaged, as agreed: a player shares their team’s scores. Career average ${f1(ix.sp)}; all teams average ${f1(allMean)}. Click a year for the five categories and the events. Beach and indoor only count where we hold that roster.`,
      lineChart([{ name: ix.n, color: C[0], w: 3, pts: S.map((x) => ({ x: x.y, y: x.total, tip: [String(x.y), `${f1(x.total)} average over ${x.n} team-events`, x.teams.join(', '), 'click for detail'], onclick: () => { sel.y = x.y; drawY(); } })) },
        { name: 'All teams', color: '#9aa39a', w: 1.5, pts: S.map((x) => ({ x: x.y, y: allMean })) }], { W: 1000, H: 220, yDomain: [8.5, 13], xs: S.map((x) => x.y), labels: true }),
      h('div', { class: 'seg' }, ...S.map((x) => h('button', { class: x.y === sel.y ? 'on' : null, onclick: (e) => { sel.y = x.y; e.target.parentNode.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === e.target)); drawY(); } }, String(x.y)))), box));
    return out; }; }
{ const base = ROUTES.spirit; ROUTES.spirit = async () => { const out = await base(); const Q = await getJSON('spirit_cube.json').catch(() => null); if (!Q) return out;
    const st = { dim: 'age', cat: 'total', pick: null }, box = h('div'), C = COL();
    const DIMS = [['age', 'Age group'], ['kind', 'Kind of event'], ['division', 'Division'], ['format', 'Format'], ['season', 'Season']];
    const CK = [['total', 'Total (of 20)'], ...Object.entries(CATN5)];
    const val = (r) => r[st.cat], fmt = (v) => st.cat === 'total' ? f1(v) : d3.format('.2f')(v);
    const dom = () => { const all = [...Q.dims[st.dim], ...Q.events].map(val); return [d3.min(all) - (st.cat === 'total' ? 0.3 : 0.05), d3.max(all) + (st.cat === 'total' ? 0.3 : 0.05)]; };
    const draw = () => { const R = Q.dims[st.dim].slice().sort((a, b) => val(b) - val(a)); const kids = [];
      kids.push(h('p', { class: 'note' }, `${CK.find((c) => c[0] === st.cat)[1]} by ${DIMS.find((d) => d[0] === st.dim)[1].toLowerCase()}. Click a bar to see all five categories for it and its events.`));
      kids.push(hbars(R.map((r) => ({ label: r.v, v: +fmt(val(r)), color: r.v === st.pick ? C[1] : C[0], tip: [r.v, `${fmt(val(r))} · ${r.n} team-events`, 'click for the five categories'], onclick: () => { st.pick = r.v; draw(); } })), { W: 1000, labW: 200, xDomain: st.cat === 'total' ? [9, 13] : [1.6, 2.8], fmt }));
      const P = R.find((r) => r.v === st.pick);
      if (P) { const key = { age: 'a', kind: 'k', division: 'd', format: 'f', season: 's' }[st.dim]; const E = Q.events.filter((e) => (e[key] || 'Not given') === P.v).sort((a, b) => val(b) - val(a));
        kids.push(h('h3', null, `${P.v}: the five categories`), dotRange(Object.keys(CATN5).map((c) => ({ label: CATN5[c], v: P[c], color: C[1], tip: [CATN5[c], `${d3.format('.2f')(P[c])} here, ${d3.format('.2f')(d3.mean(Q.dims[st.dim], (r) => r[c]))} across all ${DIMS.find((d) => d[0] === st.dim)[1].toLowerCase()}s`] })), { W: 1000, labW: 220, xDomain: [1.6, 2.8], ref: 2, fmt: d3.format('.2f') }),
          h('h3', null, `Events (${E.length}), by ${CK.find((c) => c[0] === st.cat)[1].toLowerCase()}`),
          table(['Season', 'Event', 'Division', 'Teams', 'Total', 'Rules', 'Fouls', 'Fair', 'Attitude', 'Comm.'], E.map((e) => ({ cells: [e.s, e.ev, e.d || '—', e.n, f1(e.total), ...Object.keys(CATN5).map((c) => d3.format('.2f')(e[c]))] })), { num: [3, 4, 5, 6, 7, 8, 9], max: '26rem' })); }
      box.replaceChildren(...kids); };
    const seg = (opts, keyName) => h('div', { class: 'seg' }, ...opts.map(([k, l]) => h('button', { class: k === st[keyName] ? 'on' : null, onclick: (e) => { st[keyName] = k; if (keyName === 'dim') st.pick = null; e.target.parentNode.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === e.target)); draw(); } }, l)));
    draw();
    out.splice(3, 0, card('Explore spirit by group and category', 'Pick a grouping and a category. Each bar is the average received per team-event. Click one (say Masters) for all five categories and every event in it; switch the category (say Rules knowledge) to rank groups and events on that alone.',
      h('div', { class: 'controls' }, seg(DIMS, 'dim')), h('div', { class: 'controls' }, seg(CK, 'cat')), box));
    return out; }; }
let UOJ = null;
async function uniOrigins(clubId, teamName, div) {
  if (!clubId) return null; const D = await (UOJ || (UOJ = getJSON('uni_origins.json').catch(() => null))); if (!D) return null;
  const M = div ? D.teams[clubId + '|' + div] : D.clubs[clubId]; if (!M) return null;
  const I = await index(), nm = new Map(I.players.map((p) => [p.k, p.n])), C = COL(), UN = (u) => u === 'kcl' ? 'KCL' : u[0].toUpperCase() + u.slice(1);
  const R = Object.entries(M).map(([u, v]) => ({ u, b: v[0], d: v[1], a: v[2], keys: v[3], n: v[0] + v[1] + v[2] })).sort((x, y) => y.n - x.n), box = h('div');
  const show = (r) => box.replaceChildren(h('h3', null, `${UN(r.u)}: ${r.n} player${r.n > 1 ? 's' : ''}`), h('p', null, ...[...new Set(r.keys)].flatMap((k, i) => [i ? ', ' : '', h('a', { href: '#/p/' + enc(k) }, nm.get(k) || k)])));
  return card('University pathway into ' + (div ? teamName : 'this club'), `Players ${div ? 'on this team' : 'at this club'} who were also on a university squad we hold by name (only ${[...new Set(Object.values(D.clubs).flatMap((x) => Object.keys(x)))].map(UN).join(', ')} so far, so most universities are missing). Timing is against their first season here: university before joining, during, or after (for example youth → club → university). Click a bar for the players.`,
    hbars(R.flatMap((r) => [['before', r.b, C[0], 'university before joining'], ['during', r.d, C[1], 'at university while playing here'], ['after', r.a, C[2], 'university after first playing here']].filter((x) => x[1]).map(([t, v, col, lab]) => ({ label: `${UN(r.u)} · ${t}`, v, color: col, tip: [UN(r.u), `${v} ${lab}`], onclick: () => show(r) }))), { W: 1000, labW: 200, fmt: (v) => v + ' players' }), box);
}
let JRJ = null; const journeys = () => JRJ || (JRJ = getJSON('journeys.json').catch(() => null));
const JCOL = { Youth: '#e08a2c', University: '#8e5bb5', Club: '#2b55a8', 'GB U24': '#2a9d8f', 'GB senior': '#c0392b', Masters: '#7f8c8d' };
{ const base = ROUTES.p; ROUTES.p = async (k) => { const out = await base(k); const J = await journeys(); const st = J && J.people[k]; if (!st || !st.length) return out;
    const y0 = d3.min(st, (s) => s[1]), y1 = d3.max(st, (s) => s[2]), W = 1000, rh = 26, lab = 110, H = st.length * rh + 30, { box, svg } = svgBox(W, H);
    const x = d3.scaleLinear([y0 - 0.5, y1 + 0.5], [lab, W - 20]);
    svg.append('g').attr('transform', `translate(0,${H - 22})`).call(d3.axisBottom(x).ticks(Math.min(12, y1 - y0 + 1)).tickFormat(d3.format('d'))).call((g) => g.select('.domain').remove());
    st.forEach((s, i) => { const y = i * rh + 4; svg.append('text').attr('x', lab - 8).attr('y', y + 15).attr('text-anchor', 'end').style('fill', css('--fg')).text(s[0]);
      onTip(svg.append('rect').attr('x', x(s[1] - 0.45)).attr('y', y + 3).attr('width', x(s[2] + 0.45) - x(s[1] - 0.45)).attr('height', 16).attr('rx', 4).attr('fill', JCOL[s[0]]), () => [s[0], s[1] === s[2] ? String(s[1]) : `${s[1]}–${s[2]}`]); });
    const ci = out.findIndex((n) => n && n.querySelector && /^Career/.test((n.querySelector('h2') || {}).textContent || ''));
    out.splice(ci >= 0 ? ci : 2, 0, card('Journey', `The order ${(await index()).players.find((p) => p.k === k)?.n || 'they'} reached each stage: ${st.map((s) => s[0] + ' ' + s[1]).join(' → ')}. Youth = junior events and GB U17/U20; Club = tour, nationals and international club events (not kit lists or sessions); University = named university squads. Bars run from first to last season seen at that stage.`, box));
    return out; }; }
{ const base = ROUTES.trends; ROUTES.trends = async () => { const out = await base(); const J = await journeys(); if (!J) return out; const I = await index(), nm = new Map(I.players.map((p) => [p.k, p.n])), C = COL(), box = h('div');
    const st = { f: 'all' }; const draw = () => { const P = J.patterns.filter(([p]) => st.f === 'all' || p.includes(st.f)).slice(0, 20);
      box.replaceChildren(hbars(P.map(([p, n, ks]) => ({ label: p, v: n, color: C[0], tip: [p, n + ' people'], onclick: () => sel.replaceChildren(h('h3', null, `${p}: ${n} people`), h('p', null, ...ks.slice(0, 300).flatMap((k, i) => [i ? ', ' : '', h('a', { href: '#/p/' + enc(k) }, nm.get(k) || k)]))) })), { W: 1000, labW: 380, fmt: (v) => v + ' people' })); };
    const sel = h('div'); draw();
    out.push(card('Journeys: the order people reach each stage', `Every person with two or more stages, grouped by the order they first reached them (${J.order.join(', ')}). The data starts at different years for different sources (masters squads and GB history go back further than club rosters), so some orders, like Masters → Club, are an artefact of coverage rather than real careers. Click a bar for the people; filter to journeys that include a stage.`,
      h('div', { class: 'controls' }, h('div', { class: 'seg' }, ...[['all', 'All'], ...J.order.map((o) => [o, o])].map(([k, l]) => h('button', { class: k === st.f ? 'on' : null, onclick: (e) => { st.f = k; e.target.parentNode.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === e.target)); sel.replaceChildren(); draw(); } }, l)))), box, sel));
    return out; }; }

// ---------- People explorer (Max, 17 Oct): who played what, at what level, in which format, how often; filter on any mix ----------
async function peopleExplorer() {
  const D = await getJSON('people.json').catch(() => null); if (!D) return null;
  const C = COL(), TI = D.tiers, LB = D.labels, FM = ['grass', 'beach', 'indoor'], YS = [...new Set(D.people.flatMap((p) => p[2].map((r) => r[2])))].sort();
  const TC = { recreational: '#9aa39a', tour: '#5b9bd5', nationals: C[0], international: '#c0504d', gb: C[1], university: '#8e5bb5', youth: C[2], masters: '#8a6d3b' };
  const blank = () => ({ neg: false, tier: '', fmt: '', min: 1, max: '' });
  const st = { conds: [blank()], y0: YS[0], y1: YS[YS.length - 1], q: '' };
  const PRE = [
    ['Lots of beach, one grass event', [{ neg: false, tier: '', fmt: 'beach', min: 3, max: '' }, { neg: false, tier: '', fmt: 'grass', min: 1, max: 1 }]],
    ['GB, and only one club event', [{ neg: false, tier: 'gb', fmt: '', min: 1, max: '' }, { neg: false, tier: 'tour', fmt: '', min: 0, max: 0 }, { neg: false, tier: 'nationals', fmt: '', min: 0, max: 1 }, { neg: false, tier: 'international', fmt: '', min: 0, max: 1 }]],
    ['Recreational, then one Nationals', [{ neg: false, tier: 'recreational', fmt: '', min: 1, max: '' }, { neg: false, tier: 'nationals', fmt: '', min: 1, max: 1 }]],
    ['University, never club', [{ neg: false, tier: 'university', fmt: '', min: 1, max: '' }, { neg: true, tier: 'tour', fmt: '', min: 1, max: '' }, { neg: true, tier: 'nationals', fmt: '', min: 1, max: '' }, { neg: true, tier: 'international', fmt: '', min: 1, max: '' }]],
    ['Youth, then nothing else', [{ neg: false, tier: 'youth', fmt: '', min: 1, max: '' }, { neg: true, tier: 'tour', fmt: '', min: 1, max: '' }, { neg: true, tier: 'nationals', fmt: '', min: 1, max: '' }, { neg: true, tier: 'university', fmt: '', min: 1, max: '' }]],
    ['Masters, never GB', [{ neg: false, tier: 'masters', fmt: '', min: 1, max: '' }, { neg: true, tier: 'gb', fmt: '', min: 1, max: '' }]]];
  const cnt = (p, c) => p[2].reduce((a, r) => a + ((!c.tier || r[0] === c.tier) && (!c.fmt || r[1] === c.fmt) && r[2] >= st.y0 && r[2] <= st.y1 && (c.tier || r[0] !== 'masters') ? r[3] : 0), 0);   // masters is a tag on top of a tier: count it only when asked for
  const ok = (p, c) => { const n = cnt(p, c); const hit = n >= (+c.min || 0) && (c.max === '' || n <= +c.max); return c.neg ? !(n >= Math.max(1, +c.min || 1)) : hit; };
  const condsBox = h('div'), res = h('div'), mix = h('div');
  const opt = (v, l, cur) => h('option', { value: v, selected: v === cur ? true : null }, l);
  const drawConds = () => condsBox.replaceChildren(...st.conds.map((c, i) => h('div', { class: 'controls', style: 'margin:4px 0' },
    h('select', { onchange: (e) => { c.neg = e.target.value === '1'; run(); } }, opt('0', 'Played', c.neg ? '1' : '0'), opt('1', 'Never played', c.neg ? '1' : '0')),
    h('select', { onchange: (e) => { c.tier = e.target.value; run(); } }, opt('', 'any level', c.tier), ...TI.map((t) => opt(t, LB[t] || t, c.tier))),
    h('select', { onchange: (e) => { c.fmt = e.target.value; run(); } }, opt('', 'any format', c.fmt), ...FM.map((f) => opt(f, f, c.fmt))),
    c.neg ? null : h('span', null, ' events: at least ', h('input', { type: 'number', min: 0, value: c.min, style: 'width:4em', oninput: (e) => { c.min = e.target.value; run(); } }),
      ' at most ', h('input', { type: 'number', min: 0, value: c.max, placeholder: 'any', style: 'width:4em', oninput: (e) => { c.max = e.target.value; run(); } })),
    st.conds.length > 1 ? h('button', { class: 'btn', onclick: () => { st.conds.splice(i, 1); drawConds(); run(); } }, 'Remove') : null)));
  const summary = (p) => { const by = {}; p[2].forEach((r) => { if (r[2] < st.y0 || r[2] > st.y1) return; by[r[0]] = (by[r[0]] || 0) + r[3]; });
    return h('span', null, ...TI.filter((t) => by[t]).map((t) => h('span', { style: `display:inline-block;margin:0 4px 2px 0;padding:1px 6px;border-radius:9px;font-size:11px;color:#fff;background:${TC[t]}` }, `${LB[t] || t} ${by[t]}`))); };
  const fmts = (p) => FM.map((f) => [f, p[2].reduce((a, r) => a + (r[1] === f && r[0] !== 'masters' && r[2] >= st.y0 && r[2] <= st.y1 ? r[3] : 0), 0)]).filter((x) => x[1]).map((x) => x.join(' ')).join(' · ');
  const run = () => { const L = D.people.filter((p) => (!st.q || p[1].toLowerCase().includes(st.q)) && st.conds.every((c) => ok(p, c)) && p[2].some((r) => r[2] >= st.y0 && r[2] <= st.y1));
    const tot = {}; L.forEach((p) => p[2].forEach((r) => { if (r[2] >= st.y0 && r[2] <= st.y1 && r[0] !== 'masters') tot[r[0]] = (tot[r[0]] || 0) + r[3]; })); const T = d3.sum(Object.values(tot)) || 1;
    mix.replaceChildren(h('p', null, h('b', null, `${L.length} people`), ` match, out of ${D.people.length}. Their events by level:`),
      hbarsStack([{ label: 'All their events', parts: TI.filter((t) => tot[t]).map((t) => ({ v: tot[t] / T, color: TC[t], label: LB[t].split(' ')[0], tip: [LB[t], `${tot[t]} events (${d3.format('.0%')(tot[t] / T)})`] })) }], { W: 1000, labW: 130 }));
    res.replaceChildren(table(['Player', 'Events by level', 'Formats', 'Years', 'Clubs', 'University', 'GB'], L.slice(0, 400).map((p) => { const ys = p[2].map((r) => r[2]);
      return { go: '#/p/' + enc(p[0]), cells: [h('b', null, p[1]), summary(p), fmts(p), `${d3.min(ys)}–${d3.max(ys)}`, p[4].map((c) => D.clubs[c] || c).join(', '), p[3].map((u) => u === 'kcl' ? 'KCL' : u[0].toUpperCase() + u.slice(1)).join(', '), p[5].length ? p[5].join(', ') : ''] }; }), { max: '34rem' }),
      ...(L.length > 400 ? [h('p', { class: 'note' }, `Showing the first 400; add a condition or a name to narrow it.`)] : [])); };
  const yrSel = (k) => h('select', { onchange: (e) => { st[k] = +e.target.value; run(); } }, ...YS.map((y) => opt(String(y), String(y), String(st[k]))));
  drawConds(); run();
  const el = card('People explorer', `Every person in the data with what they played: level (Recreational = club sessions, hats, leagues, beginners and community events, and all indoor except indoor nationals and European indoor; Tour & regionals = entry-level club; Nationals = mid to upper club; International club = EUCF, WUCC, Windmill, Tom’s, Elite Invite; GB above that; University and Youth are their own groups; Masters is a tag on top). Combine conditions, e.g. lots of beach and exactly one grass event. Counts are events (a team at an event once). Click a person.`,
    h('div', { class: 'controls' }, h('span', { class: 'note' }, 'Try: '), ...PRE.map(([l, cs]) => h('button', { class: 'btn', onclick: () => { st.conds = cs.map((c) => ({ ...c })); drawConds(); run(); } }, l))),
    condsBox,
    h('div', { class: 'controls' }, h('button', { class: 'btn', onclick: () => { st.conds.push(blank()); drawConds(); } }, '+ Add a condition'), h('span', null, ' Years ', yrSel('y0'), ' to ', yrSel('y1')),
      h('input', { type: 'search', placeholder: 'Name', oninput: (e) => { st.q = e.target.value.trim().toLowerCase(); run(); } }),
      h('button', { class: 'btn', onclick: () => { st.conds = [blank()]; st.y0 = YS[0]; st.y1 = YS[YS.length - 1]; drawConds(); run(); } }, 'Reset')),
    mix, res);
  window.PE_SET = (tier, y) => { st.conds = [{ neg: false, tier, fmt: '', min: 1, max: '' }]; st.y0 = y; st.y1 = y; drawConds(); el.querySelectorAll('select').forEach((s) => { if (s.options[0] && /^\d{4}$/.test(s.options[0].value)) s.value = String(y); }); run(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  return el;
}
{ const base = ROUTES.engage; ROUTES.engage = async () => { const out = await base(); const pe = await peopleExplorer(); if (pe) out.splice(Math.min(3, out.length), 0, pe); return out; }; }

// ---------- Tournament journeys (Max, 17 Oct): a team's game-by-game path through one event, then on to the whole event ----------
let _games; async function games() { if (_games === undefined) _games = await getJSON('games.json').catch(() => null); return _games; }
const teLink = (ev, div, team) => '#/te/' + enc(ev + '|' + div + '|' + team);
ROUTES.te = async (arg) => {
  const [ev, div, team] = decodeURIComponent(arg).split('|'); const G = await games(); const E = G && G[ev]; const C = COL(), I = await index();
  const L = (E && E.teams[div + '|' + team]) || [];
  const R = (await getJSON('e/' + enc(E ? E.k : '') + '.json').catch(() => ({ results: [] }))).results.filter((r) => r.event === ev && String(r.division) === div);
  const me = R.find((r) => r.team === team) || {}; const tid = new Map(I.teams.map((t) => [t.n + '|' + t.d, t.id]));
  const sc = L.filter((g) => g[2] != null), w = sc.filter((g) => g[2] > g[3]).length, l = sc.filter((g) => g[2] < g[3]).length;
  const out = [h('h1', null, `${team} at ${ev}`), h('p', { class: 'sub' }, `${div} division${me.place ? ' · finished ' + ord(me.place) + (me.field ? ' of ' + me.field : '') : ''}. `,
    h('a', { href: '#/e/' + enc(E ? E.k : '') + '/' + (E ? E.year : '') }, 'Whole event →'), '  ', tid.get(team + '|' + div) ? h('a', { href: '#/t/' + enc(tid.get(team + '|' + div)) }, team + ' team page →') : '')];
  out.push(tiles([['Finish', me.place ? ord(me.place) : '—', me.field ? 'of ' + me.field + ' teams' : ''], ['Games with a score', sc.length, sc.length ? `${w} won · ${l} lost` : 'scores not published for this event'],
    ['Points', sc.length ? `${d3.sum(sc, (g) => g[2])}–${d3.sum(sc, (g) => g[3])}` : '—', sc.length ? 'for–against' : ''], ['Spirit received', L.some((g) => g[5] != null) ? f1(d3.mean(L.filter((g) => g[5] != null), (g) => g[5])) : '—', 'average out of 20, from opponents']]));
  if (!L.length) { out.push(card('No game list', 'We have the finish for this team here but not its games. Game lists come from the EUCS ranking (2024+ tours, Elite Invite, Tom’s, Windmill, Nationals 2024), WUCC 2014 / 2022, the EUF schedule site for EUCF, and UKU spirit sheets (opponents only).', null)); return out; }
  if (sc.length) out.push(card('Game by game', 'Each bar is one game in order: above the line a win, below a loss, by the margin. Hover for the score.',
    barChart(sc.map((g, i) => ({ x: `${i + 1}. ${g[1]}`.slice(0, 22), win: g[2] > g[3] ? g[2] - g[3] : 0, loss: g[2] < g[3] ? g[3] - g[2] : 0 })), [{ key: 'win', name: 'Won by', color: C[2] }, { key: 'loss', name: 'Lost by', color: '#c0504d', neg: true }], { W: 1000, H: 240, diverge: true })));
  const hasSp = L.some((g) => g[4] != null || g[5] != null), hasSc = sc.length > 0;
  out.push(card('Results', 'Source: ' + [...new Set(L.map((g) => g[6]))].join(', ') + '. Click an opponent for their journey here.', table(['#', 'Round / date', 'Opponent', ...(hasSc ? ['Score', 'Result'] : []), ...(hasSp ? ['Spirit given', 'Spirit received'] : [])], L.map((g, i) => { const rs = g[2] == null ? '' : g[2] > g[3] ? 'W' : g[2] < g[3] ? 'L' : 'D';
    return { go: G[ev].teams[div + '|' + g[1]] ? teLink(ev, div, g[1]) : null, cells: [i + 1, g[0] || '—', h('b', null, g[1]), ...(hasSc ? [g[2] == null ? '—' : `${g[2]}–${g[3]}`, rs ? h('span', { style: `font-weight:700;color:${rs === 'W' ? C[2] : rs === 'L' ? '#c0504d' : 'inherit'}` }, rs) : '—'] : []), ...(hasSp ? [g[4] == null ? '—' : f1(g[4]), g[5] == null ? '—' : f1(g[5])] : [])] }; }), { num: [0] })));
  if (R.length) out.push(card('Final standings', 'The whole division at this event. Click a team for its journey here.', table(['Place', 'Team', 'Players'], R.slice().sort((a, b) => (a.place || 999) - (b.place || 999)).map((r) => ({ go: G[ev].teams[div + '|' + r.team] ? teLink(ev, div, r.team) : null, cls: r.team === team ? 'hl' : null, cells: [ord(r.place), r.team === team ? h('b', null, r.team) : r.team, r.players || '—'] })), { num: [2] })));
  return out;
};
// team pages: every event we hold games for, newest first
{ const base = ROUTES.t; ROUTES.t = async (id) => { const out = await base(id); const ix = (await index()).teams.find((x) => x.id === id); const G = await games(); if (!ix || !G) return out;
    const L = Object.entries(G).filter(([ev, E]) => E.teams[ix.d + '|' + ix.n]).map(([ev, E]) => { const g = E.teams[ix.d + '|' + ix.n], sc = g.filter((x) => x[2] != null); return { ev, y: E.year, n: g.length, w: sc.filter((x) => x[2] > x[3]).length, l: sc.filter((x) => x[2] < x[3]).length, sc: sc.length }; }).sort((a, b) => b.y - a.y || a.ev.localeCompare(b.ev));
    if (L.length) out.splice(Math.min(4, out.length), 0, card('Tournament journeys', 'Every event where we hold the game list. Click one for the game-by-game path, then on to the whole event.',
      table(['Year', 'Event', 'Games', 'Won–lost'], L.map((x) => ({ go: teLink(x.ev, ix.d, ix.n), cells: [x.y, x.ev, x.n, x.sc ? `${x.w}–${x.l}` : 'opponents only'] })), { num: [0, 2], max: '22rem' })));
    return out; }; }

// ---------- Acquisition and churn (Max, 17 Oct): under the squad flow, where joiners came from and where leavers went ----------
const FIN = [['Returning to this team', '#5b9bd5'], ['Same club, other team', '#7fb08f'], ['From another club team', null], ['From university', '#8e5bb5'], ['From youth', '#2e9e6b'], ['Sessions & hats only before', '#9aa39a'], ['GB squad only', '#24407a'], ['New to our data', '#d9c27a']];
const FOUT = [['Back later (gap year)', '#9fc3e6'], ['Same club, other team', '#7fb08f'], ['To another club team', '#e08a3c'], ['Only university after', '#b99ad3'], ['Only GB squad after', '#24407a'], ['Only youth after', '#c4c9c4'], ['Only sessions & hats after', '#c4c9c4'], ['Not seen again', '#c0504d'], ['Not seen this season', '#e6a3a1']];
let _flows; async function flows() { if (_flows === undefined) _flows = await getJSON('flows.json').catch(() => null); return _flows; }
async function churnCard(tid, title) {
  const F = (await flows() || {})[tid]; if (!F) return null; const C = COL(); const ys = Object.keys(F).sort();
  const fin = FIN.map(([k, c]) => [k, c || C[2]]), key = (s) => 'k' + s.replace(/\W+/g, '');
  const data = ys.map((y) => { const o = { x: y }; fin.forEach(([k]) => { o[key(k)] = (F[y].in[k] || []).length; }); FOUT.forEach(([k]) => { o[key(k)] = (F[y].out[k] || []).length; }); return o; });
  const who = h('p', { class: 'note' }, 'Click a block for the players and where they came from or went.');
  const show = (ev, y, k, side) => peopleDrill(ev, `${title} ${y}: ${k.toLowerCase()} (${(F[y][side][k] || []).length})`, (F[y][side][k] || []).map(([pk, n, d]) => ({ k: pk, n, d })));
  const keys = [...fin.map(([k, c]) => ({ key: key(k), name: k, color: c, lab: k, side: 'in' })), ...FOUT.map(([k, c]) => ({ key: key(k), name: k, color: c, neg: true, lab: k, side: 'out' }))].filter((k) => data.some((d) => d[k.key]));
  const tops = (side, cat) => { const c = {}; ys.forEach((y) => (F[y][side][cat] || []).forEach((r) => { const t = r[2].replace(/\s+\d{4}$/, ''); if (t) c[t] = (c[t] || 0) + 1; })); return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 8); };
  const fromC = tops('in', 'From another club team'), toC = tops('out', 'To another club team');
  return card('Where players came from and where they went', 'Each season: above the line, players new to the squad, by where they came from; below, last season’s players who aren’t on it, by where they went. A club team always wins over anything else (someone who played Fire of London and then a hat "came from Fire of London"); university, youth, GB and sessions only count when there is no club team within three years. "New to our data" = no earlier record anywhere; "not seen again" = no later record anywhere (rosters are thin before 2022, so treat it as an upper bound). The latest season can’t show long-run leavers yet. This uses the same rule as the "joined from" column on this page.',
    barChart(data, keys, { W: 1000, H: 300, diverge: true, onClick: (d, k, ev) => show(ev, d.x, k.name, k.side) }), who,
    (fromC.length || toC.length) ? h('div', { class: 'grid2' },
      h('div', null, h('h3', null, 'Clubs that fed this team'), fromC.length ? hbars(fromC.map(([t, n]) => ({ label: t, v: n })), { W: 480, labW: 170, fmt: (v) => v + (v === 1 ? ' player' : ' players') }) : h('p', { class: 'note' }, 'None in the data.')),
      h('div', null, h('h3', null, 'Clubs its leavers went to'), toC.length ? hbars(toC.map(([t, n]) => ({ label: t, v: n })), { W: 480, labW: 170, fmt: (v) => v + (v === 1 ? ' player' : ' players') }) : h('p', { class: 'note' }, 'None in the data.'))) : null);
}
{ const base = ROUTES.t; ROUTES.t = async (id) => { const out = await base(id); const ix = (await index()).teams.find((x) => x.id === id); const cc = await churnCard(id, ix ? ix.n : '');
    if (cc) { const i = out.findIndex((n) => n && n.querySelector && /Squad flow/.test((n.querySelector('h2') || {}).textContent || '')); out.splice(i >= 0 ? i + 1 : out.length, 0, cc); } return out; }; }
{ const base = ROUTES.c; ROUTES.c = async (id) => { const out = await base(id); const I = await index(), F = await flows() || {}; const ts = I.teams.filter((t) => t.c === id && F[t.id]); if (!ts.length) return out;
    const sel = h('select', { onchange: async () => box.replaceChildren(await churnCard(sel.value, ts.find((t) => t.id === sel.value).n) || '') }, ts.map((t) => h('option', { value: t.id }, t.n + ' (' + t.d + ')'))), box = h('div');
    box.replaceChildren(await churnCard(ts[0].id, ts[0].n)); const i = out.findIndex((n) => n && n.querySelector && /Squad flow/.test((n.querySelector('h2') || {}).textContent || ''));
    out.splice(i >= 0 ? i + 1 : out.length, 0, h('div', null, ts.length > 1 ? h('div', { class: 'controls' }, h('span', { class: 'note' }, 'Team: '), sel) : null, box)); return out; }; }

// ---------- GB origins (Max, 17 Oct): what players did before their first GB squad ----------
{ const base = ROUTES.programme; ROUTES.programme = async () => { const out = await base(); const D = await getJSON('gb_origins.json').catch(() => null); if (!D) return out;
    const C = COL(), R = [['GB youth squad', C[1]], ['Youth club / junior', C[2]], ['University', '#8e5bb5'], ['Club', C[0]], ['Sessions & recreational', '#9aa39a'], ['Nothing before', '#d5d8dc']];
    const st = { w: 'senior', f: 'all' }, box = h('div'), who = h('p', { class: 'note' }, 'Click a block for the players.');
    const fmtOf = (sq) => /beach/i.test(sq) ? 'beach' : /indoor/i.test(sq) ? 'indoor' : 'grass';
    const draw = () => { const Y = D[st.w], ys = Object.keys(Y).filter((y) => +y >= 2010).sort();
      const rowsOf = (y, r) => (Y[y][r] || []).filter((x) => st.f === 'all' || fmtOf(x[3]) === st.f);
      const data = ys.map((y) => { const o = { x: y }; R.forEach(([r], i) => { o['r' + i] = rowsOf(y, r).length; }); return o; }).filter((o) => R.some((_, i) => o['r' + i]));
      box.replaceChildren(barChart(data, R.map(([r, c], i) => ({ key: 'r' + i, name: r, color: c })).filter((k) => data.some((d) => d[k.key])), { W: 1000, H: 280, onClick: (d, k, ev) => { const L = rowsOf(d.x, k.name);
        peopleDrill(ev, `${d.x}, first ${st.w === 'senior' ? 'senior ' : ''}GB squad${st.f === 'all' ? '' : ' (' + st.f + ')'}: ${k.name.toLowerCase()} (${L.length})`, L.map(([pk, n, det, sq]) => ({ k: pk, n, d: `${sq}${det ? ' · before: ' + det : ''}` }))); } })); };
    draw();
    out.splice(Math.min(2, out.length), 0, card('Where GB players came from', 'Each bar is the players whose first GB squad was that year, coloured by what we last saw them do before it, in this order: an earlier GB youth squad (senior view only), youth club, university, club, sessions and recreational, or nothing. "Nothing before" is mostly a data gap: our club rosters are thin before 2022, junior club events have no names, and we hold named university squads for only five universities from 2021-22. So read the recent years, and the blue and orange blocks, as the solid part.',
      h('div', { class: 'controls' }, h('div', { class: 'seg' }, ...[['senior', 'First senior squad'], ['first', 'First squad of any age']].map(([k, l]) => h('button', { class: k === st.w ? 'on' : null, onclick: (e) => { st.w = k; e.target.parentNode.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === e.target)); draw(); } }, l))),
        h('div', { class: 'seg' }, ...[['all', 'All surfaces'], ['grass', 'Grass'], ['beach', 'Beach'], ['indoor', 'Indoor']].map(([k, l]) => h('button', { class: k === st.f ? 'on' : null, onclick: (e) => { st.f = k; e.target.parentNode.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === e.target)); draw(); } }, l)))), box, who));
    return out; }; }

// ---------- University ↔ club flows for Moves and Connections (Max, 17 Oct) ----------
async function uniClubFlow(title, blurb) {
  const UJ = await getJSON('uni_journeys.json').catch(() => null); if (!UJ) return null;
  const NMU = (i) => i === 'kcl' ? 'KCL' : i[0].toUpperCase() + i.slice(1);
  const st = { s: 'after', min: 1 }, box = h('div'), who = h('p', { class: 'note' }, 'Click a band for the players.');
  const clubsOf = (p) => (st.s === 'after' ? (p.to || []) : ((p[st.s === 'before' ? 'pre' : 'mid'] || {}).clubs || [])).filter((c) => !/\(USA\)|\(.*\)$|^GB /.test(c));
  const draw = () => { const M = {};
    Object.entries(UJ.people).forEach(([u, P]) => P.forEach((p) => [...new Set(clubsOf(p))].forEach((c) => { const k = u + '|' + c; (M[k] = M[k] || []).push(p); })));
    const links = Object.entries(M).filter(([, L]) => L.length >= st.min).map(([k, L]) => { const [u, c] = k.split('|'); return { a: NMU(u), b: c, v: L.length, tip: [`${NMU(u)} → ${c}`, `${L.length} player${L.length > 1 ? 's' : ''}`],
      onclick: (ev) => peopleDrill(ev, `${NMU(u)} and ${c}, ${st.s} university (${L.length})`, L.map((p) => ({ k: p.k, n: p.n, d: `${p.s0}–${p.s1}` }))) }; });
    box.replaceChildren(links.length ? flow2(links, { W: 1000, labW: 170 }) : h('p', { class: 'note' }, 'Nothing at this threshold.')); };
  draw();
  return card(title, blurb + ' Universities with named squads only: ' + Object.keys(UJ.people).map(NMU).join(', ') + '.',
    h('div', { class: 'controls' }, h('div', { class: 'seg' }, ...[['before', 'Club before university'], ['during', 'Club while at university'], ['after', 'Club after university']].map(([k, l]) => h('button', { class: k === st.s ? 'on' : null, onclick: (e) => { st.s = k; e.target.parentNode.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === e.target)); draw(); } }, l))),
      h('label', null, ' at least ', h('select', { onchange: (e) => { st.min = +e.target.value; draw(); } }, [1, 2, 3].map((n) => h('option', { value: n }, n + (n > 1 ? ' players' : ' player')))))), box, who);
}
{ const base = ROUTES.moves; ROUTES.moves = async () => { const out = await base(); const c = await uniClubFlow('University → club', 'Where university players go: each band joins a university to a club team its players played for, before, during or after university. Thicker = more players.'); if (c) out.splice(Math.min(2, out.length), 0, c); return out; }; }
{ const base = ROUTES.connections; ROUTES.connections = async () => { const out = await base(); const c = await uniClubFlow('Universities and clubs', 'Which clubs share players with which universities. A band means at least one player was on that university’s squad and on that club team in the chosen period.'); if (c) out.push(c); return out; }; }

// ---------- Trends: the university pathway season by season (Max, 17 Oct) ----------
{ const base = ROUTES.trends; ROUTES.trends = async () => { const out = await base(); const UJ = await getJSON('uni_journeys.json').catch(() => null); if (!UJ) return out;
    const C = COL(), P = Object.entries(UJ.people).flatMap(([u, L]) => L.map((p) => ({ ...p, u }))), S = [...new Set(P.flatMap((p) => p.ys))].sort();
    const by = S.map((s) => { const L = P.filter((p) => p.ys.includes(s)), n = L.length || 1, fr = L.filter((p) => p.s0 === s);
      return { x: s, n: L.length, fresh: fr.length, before: L.filter((p) => p.before).length / n, during: L.filter((p) => p.during || p.uni_club).length / n, gby: L.filter((p) => p.gb_youth_before).length / n, gb: L.filter((p) => p.gb).length / n, _L: L }; });
    const who = h('p', { class: 'note' }, 'Click a point for the players.');
    const line = (k, name, col) => ({ name, color: col, pts: by.map((b) => ({ x: b.x, y: b[k], tip: [b.x, `${name}: ${d3.format('.0%')(b[k])} of ${b.n} squad players`], onclick: (ev) => { const L = b._L.filter((p) => k === 'before' ? p.before : k === 'during' ? (p.during || p.uni_club) : k === 'gby' ? p.gb_youth_before : p.gb);
      peopleDrill(ev, `${b.x}: ${name.toLowerCase()} (${L.length})`, L.map((p) => ({ k: p.k, n: p.n, d: (p.u === 'kcl' ? 'KCL' : p.u[0].toUpperCase() + p.u.slice(1)) + (k === 'before' && p.pre ? ' · before: ' + p.pre.top + (p.pre.clubs.length ? ' (' + p.pre.clubs.slice(0, 3).join(', ') + ')' : '') : k === 'during' && p.mid ? ' · during: ' + (p.mid.top || '') + (p.mid.clubs.length ? ' (' + p.mid.clubs.slice(0, 3).join(', ') + ')' : '') : '') }))); } })) });
    const i = out.findIndex((n) => n && n.querySelector && /University leavers/.test((n.querySelector('h2') || {}).textContent || ''));
    out.splice(i >= 0 ? i : out.length, 0, card('The university pathway, season by season', `Everyone on the named squads of ${Object.keys(UJ.people).length} universities each season: how many there are (and how many are first-years), and what share already played club before university, play club while there, came through GB youth, or have been on any GB squad. Small, strong programmes only, so read the direction rather than the level.`,
      h('div', { class: 'grid2' }, barChart(by.map((b) => ({ x: b.x, old: b.n - b.fresh, fresh: b.fresh })), [{ key: 'fresh', name: 'First season on a squad', color: '#8e5bb5' }, { key: 'old', name: 'Returning', color: '#c9b3dd' }], { W: 480, H: 240 }),
        lineChart([line('before', 'Club before university', C[0]), line('during', 'Club while at university', C[2]), line('gby', 'GB youth before university', C[1]), line('gb', 'Any GB squad', '#c0504d')], { W: 480, H: 240, xs: S, labels: false, yDomain: [0, 0.6], yFmt: d3.format('.0%') })), who));
    return out; }; }
