/* TraumaKine · app */
'use strict';
/* ================= utilidades ================= */
const $ = (s, el = document) => el.querySelector(s);
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v; else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el[k] = v; else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(9)) { if (c == null || c === false) continue; el.append(c instanceof Node ? c : document.createTextNode(String(c))); }
  return el;
}
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const fmtD = s => { if (!s) return ''; const [y, m, d] = s.split('-'); return d ? `${d}-${m}-${y}` : s; };
const fmtN = (n, dec = 2) => n == null || isNaN(n) ? '—' : String(Math.round(n * 10 ** dec) / 10 ** dec).replace('.', ',');
const num = v => { if (v == null || v === '') return null; const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? null : n; };
function age(fn) { if (!fn) return null; const b = new Date(fn + 'T12:00'), r = new Date(); let a = r.getFullYear() - b.getFullYear(); const m = r.getMonth() - b.getMonth(); if (m < 0 || (m === 0 && r.getDate() < b.getDate())) a--; return isNaN(a) ? null : a; }
function evol(from) { if (!from) return ''; const d = Math.round((Date.now() - new Date(from + 'T12:00')) / 864e5); if (isNaN(d) || d < 0) return ''; if (d < 14) return d + ' días'; if (d < 60) return Math.round(d / 7) + ' semanas'; if (d < 730) return Math.round(d / 30.4) + ' meses'; return Math.floor(d / 365) + ' años'; }
const initials = n => (n || '?').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
const mmss = s => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const IC = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="4"/><path d="M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1"/><path d="M16 4a4 4 0 0 1 0 8M22 21v-1a6 6 0 0 0-4-5.6"/></svg>',
  dumb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5V21h16"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>',
  clip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/></svg>',
  swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3l4 4-4 4M3 7h18M7 21l-4-4 4-4M21 17H3"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4v16l13-8z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>',
};
const ico = n => h('span', { class: 'ico', html: IC[n] });

/* ================= almacenamiento local ================= */
const DB = {
  db: null, mem: { p: new Map(), kv: new Map() },
  async open() {
    try { this.db = await new Promise((res, rej) => { const r = indexedDB.open('traumakine', 1); r.onupgradeneeded = () => { r.result.createObjectStore('patients', { keyPath: 'id' }); r.result.createObjectStore('kv'); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); } catch (e) { this.db = null; }
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { }
  },
  st(s, m) { return this.db.transaction(s, m).objectStore(s); },
  rq(r) { return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  async all() { return this.db ? this.rq(this.st('patients', 'readonly').getAll()) : [...this.mem.p.values()]; },
  async put(p) { const c = JSON.parse(JSON.stringify(p)); if (!this.db) { this.mem.p.set(p.id, c); return; } return this.rq(this.st('patients', 'readwrite').put(c)); },
  async del(id) { if (!this.db) { this.mem.p.delete(id); return; } return this.rq(this.st('patients', 'readwrite').delete(id)); },
  async get(k) { return this.db ? this.rq(this.st('kv', 'readonly').get(k)) : this.mem.kv.get(k); },
  async set(k, v) { if (!this.db) { this.mem.kv.set(k, v); return; } return this.rq(this.st('kv', 'readwrite').put(v, k)); },
};
let P = new Map(), CFG = {};
const timers = {};
function save(p) { p = p || cur(); if (!p) return; p.updatedAt = Date.now(); clearTimeout(timers[p.id]); timers[p.id] = setTimeout(() => DB.put(p).catch(e => toast('Error al guardar: ' + e.message)), 300); }
function flush() { for (const id in timers) { clearTimeout(timers[id]); const p = P.get(id); if (p) DB.put(p); } }
const saveCfg = () => DB.set('cfg', CFG);

/* ================= modales y avisos ================= */
function modal(title, body, buttons, cls) {
  return new Promise(res => {
    const ov = h('div', { class: 'ov' }), md = h('div', { class: 'md ' + (cls || ''), role: 'dialog' });
    const close = v => { ov.remove(); document.removeEventListener('keydown', esc); res(v); };
    const esc = e => { if (e.key === 'Escape') close(null); };
    document.addEventListener('keydown', esc);
    md.append(h('div', { class: 'mdh' }, h('h2', null, title), h('button', { class: 'x', 'aria-label': 'Cerrar', onclick: () => close(null) }, '×')), body,
      buttons && buttons.length ? h('div', { class: 'acts' }, buttons.map(b => h('button', { type: 'button', class: 'btn ' + (b.c || ''), onclick: () => { const v = typeof b.v === 'function' ? b.v() : b.v; if (v !== undefined) close(v); } }, b.l))) : null);
    md._close = close; ov.onclick = e => { if (e.target === ov) close(null); }; ov.append(md); document.body.append(ov);
  });
}
const ask = (t, m, ok, danger) => modal(t, h('p', { class: 'mt0' }, m), [{ l: 'Cancelar', v: false }, { l: ok || 'Aceptar', v: true, c: danger ? 'dn' : 'pr' }]);
function closeTop() { const md = [...document.querySelectorAll('.md')].pop(); if (md && md._close) md._close(null); }
function toast(m) { const t = h('div', { class: 'toast' }, m); document.body.append(t); setTimeout(() => t.remove(), 2600); }
function chips(opts, isOn, onTap, cls) { const g = h('div', { class: 'chips ' + (cls || '') }); opts.forEach(o => { const [val, lab] = Array.isArray(o) ? o : [o, o]; const c = h('button', { type: 'button', class: 'chip' + (isOn(val) ? ' on' : '') }, lab); c.onclick = () => { onTap(val); [...g.children].forEach((x, i) => { const v2 = Array.isArray(opts[i]) ? opts[i][0] : opts[i]; x.classList.toggle('on', isOn(v2)); }); }; g.append(c); }); return g; }
function field(label, input, hint) { return h('label', { class: 'fld' }, h('span', { class: 'lbl' }, label), input, hint ? h('span', { class: 'hint' }, hint) : null); }
function inp(obj, k, attrs, after) { const i = h('input', Object.assign({ type: 'text', value: obj[k] ?? '' }, attrs || {})); i.oninput = () => { obj[k] = i.type === 'checkbox' ? i.checked : i.value; after && after(); }; if (i.type === 'checkbox') i.checked = !!obj[k]; return i; }

/* ================= dominio clínico ================= */
const cur = () => R.pid ? P.get(R.pid) : null;
const patOf = p => PAT[p.d.pat] || PAT.otra;
function measures(p, t) { return (p.med || []).filter(m => m.t === t).sort((a, b) => (a.fecha || '').localeCompare(b.fecha || '') || a.ts - b.ts); }
function latestAll(p) { const L = {}; for (const m of (p.med || [])) { const x = L[m.t]; if (!x || (m.fecha || '') > (x.fecha || '') || ((m.fecha || '') === (x.fecha || '') && m.ts > x.ts)) L[m.t] = m; } return L; }
function mcidFor(T, pat) { if (!T || !T.mcid) return null; return [].concat(T.mcid).find(M => !M.only || M.only.includes(pat)) || null; }
function interp(t, m, p) { const T = TESTS[t]; if (!T || !T.interp || m.v == null) return null; try { return T.interp(m.v, m.det, { pat: p.d.pat, age: age(p.d.fechaNac) }); } catch (e) { return null; } }
function fmtVal(t, m) {
  const T = TESTS[t]; if (!m) return '—';
  if (T.fv && m.v != null) return T.fv(m.v);
  if (T.t === 'sel') { const o = T.o.find(x => x[0] === m.v); return o ? o[1].split(' · ')[0] : String(m.v); }
  if (T.t === 'list') return (m.det && m.det.rows ? m.det.rows.filter(r => r[0]).length : 0) + ' registros';
  if (T.t === 'lsi' && m.v != null) return m.v + ' %' + (m.det && m.det.d ? ` (D ${fmtN(num(m.det.d), 1)} · I ${fmtN(num(m.det.i), 1)}${m.det.u ? ' ' + m.det.u : ''})` : '');
  if (T.t === 'bil' && m.det) return `D ${fmtN(num(m.det.d), 1)} · I ${fmtN(num(m.det.i), 1)} ${T.unit}`;
  if (T.t === 'orto' && m.det) return `${m.det.ps}/${m.det.pd} → ${m.det.bs}/${m.det.bd}`;
  return fmtN(m.v, T.unit === 'm/s' ? 2 : 1) + (T.unit && T.unit[0] === '/' ? '' : ' ') + (T.unit || '');
}
function trend(t, p) {
  const T = TESTS[t]; const ms = measures(p, t).filter(m => m.v != null && typeof m.v === 'number');
  if (ms.length < 2 || !T.dir) return null;
  const a = ms[0].v, b = ms[ms.length - 1].v, d = b - a, good = T.dir === 'up' ? d > 0 : d < 0;
  let rel = null;
  const MC = mcidFor(T, p.d.pat); if (MC) rel = Math.abs(d) >= MC.v ? (good ? 'Supera MCID' : 'Empeora ≥ MCID') : null;
  else if (T.pct && a) rel = Math.abs(d / a * 100) >= T.pct ? (good ? `Mejora ≥ ${T.pct} %` : `Empeora ≥ ${T.pct} %`) : null;
  return { d, good, rel, n: ms.length };
}
function battery(p) { const pat = patOf(p); const set = [...pat.bat]; (p.extraTests || []).forEach(t => { if (!set.includes(t)) set.push(t); }); return set.filter(t => TESTS[t]); }
function pending(p) { const L = latestAll(p); return battery(p).filter(t => !L[t]); }
function stale(p) { const L = latestAll(p); return battery(p).filter(t => L[t] && (Date.now() - new Date(L[t].fecha + 'T12:00')) / 864e5 > 42); }
/* ---------- gráficos de evolución ---------- */
function cutsFor(t, pat) {
  const T = TESTS[t]; if (T && T.t === 'lsi') return [[70, 'trote'], [90, 'retorno']];
  return ({ dolor: [[3, 'aceptable'], [5, 'límite']], odi: [[20, 'mínima']], '5sts': [[12, 'meta'], [15, 'bajo']], tug: [[13.5, 'riesgo']], cait: [[25, 'inestabilidad']], aclrsi: [[56, 'corte'], [65, 'meta']], flexcer: [[25, 'meta']], frt: [[32, 'corte']], vel: [[0.8, 'comunidad']], sqz: [[2, 'verde'], [5, 'rojo']], cts6: [[12, 'corte']], ckc: [[21, 'corte']] })[t] || [];
}
function chart(t, ms, pat, compact) {
  const T = TESTS[t]; const pts = ms.filter(m => typeof m.v === 'number' && !isNaN(m.v)); if (pts.length < 2) return null;
  const W = 600, H = compact ? 150 : 210, pl = 44, pr = 14, pt = 14, pb = 26;
  const xs = pts.map(m => new Date(m.fecha + 'T12:00').getTime() + (m.ts % 1e5)); const x0 = Math.min(...xs), x1 = Math.max(...xs);
  const cuts = cutsFor(t, pat); const vals = pts.map(m => m.v).concat(cuts.map(c => c[0]));
  let lo = Math.min(...vals), hi = Math.max(...vals); if (T.max && !T.mean) { hi = Math.max(hi, T.max * 0.6); } const padv = (hi - lo) * 0.12 || 1; lo = Math.max(0, lo - padv); hi = hi + padv; if (T.max && hi > T.max && T.max >= Math.max(...vals)) hi = T.max;
  const X = v => x1 === x0 ? (pl + W - pr) / 2 : pl + (v - x0) / (x1 - x0) * (W - pl - pr), Y = v => pt + (hi - v) / (hi - lo) * (H - pt - pb);
  const dec = hi - lo < 3 ? 2 : hi - lo < 10 ? 1 : 0; const f = v => String(Math.round(v * 10 ** dec) / 10 ** dec).replace('.', ',');
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolución ${T.n}">`;
  for (let i = 0; i <= 3; i++) { const v = lo + (hi - lo) * i / 3; s += `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="#e8ebf2"/><text x="${pl - 6}" y="${Y(v) + 4}" font-size="12" text-anchor="end" fill="#5b6478">${f(v)}</text>`; }
  const mc = mcidFor(T, pat) ? mcidFor(T, pat).v : (T.pct ? Math.abs(pts[0].v) * T.pct / 100 : null);
  if (mc) { const a = Y(Math.min(hi, pts[0].v + mc)), b = Y(Math.max(lo, pts[0].v - mc)); s += `<rect x="${pl}" y="${a}" width="${W - pl - pr}" height="${Math.max(0, b - a)}" fill="#0f4c5c" opacity=".07"/><text x="${W - pr - 4}" y="${a + 13}" font-size="11" text-anchor="end" fill="#0f4c5c">± ${T.mcid && (!T.mcid.only || T.mcid.only.includes(pat)) ? 'MCID' : T.pct + ' %'} desde la basal</text>`; }
  cuts.forEach(([v, l]) => { if (v < lo || v > hi) return; s += `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="#b42318" stroke-dasharray="5 4" opacity=".7"/><text x="${pl + 4}" y="${Y(v) - 4}" font-size="11" fill="#b42318">${f(v)} ${l}</text>`; });
  s += `<polyline fill="none" stroke="#0f4c5c" stroke-width="2.5" stroke-linejoin="round" points="${pts.map((m, i) => X(xs[i]) + ',' + Y(m.v)).join(' ')}"/>`;
  pts.forEach((m, i) => { s += `<circle cx="${X(xs[i])}" cy="${Y(m.v)}" r="5" fill="#fff" stroke="#0f4c5c" stroke-width="2.5"><title>${fmtD(m.fecha)}: ${f(m.v)}</title></circle>`; });
  const step = Math.ceil(pts.length / 5); pts.forEach((m, i) => { if (i % step === 0 || i === pts.length - 1) s += `<text x="${X(xs[i])}" y="${H - 6}" font-size="11" text-anchor="middle" fill="#5b6478">${fmtD(m.fecha).slice(0, 5)}</text>`; });
  return h('div', { class: 'chart', html: s + '</svg>' });
}
const ASIS = ['Independiente', 'Supervisión', 'Asist. mínima', 'Asist. moderada', 'Asist. máxima'];
const DOM_ORDER = ['edu', 'mov', 'act', 'aer', 'tendon', 'fuerza', 'core', 'equi', 'plio', 'rts'];

/* ================= generador de sesión ================= */
function makeItem(e, mins) {
  let n = e.meta.n; const u = e.meta.u;
  if (u === 'min' && mins) n = Math.max(3, Math.min(n * 2, Math.round(mins)));
  if (u === 'pasos' && mins) n = Math.round(n * Math.max(0.6, Math.min(2.5, mins / 8)) / 50) * 50 || n;
  return { k: uid(), ex: e.id, n: e.n, dom: e.dom, dosis: e.dosis, meta: { n, u }, count: 0, time: 0, borg: '', asis: '', nota: '', done: false };
}
function swapItem(p, s, it) {
  const lv = nivelOf(p); const used = new Set(s.items.map(i => i.ex));
  const c = candidates(p, it.dom, lv).filter(e => !used.has(e.id));
  if (!c.length) { toast('No hay otra alternativa para este nivel'); return; }
  const e = c[Math.floor(Math.random() * c.length)]; Object.assign(it, makeItem(e), { k: it.k });
}
function sessionTotals(s) {
  const t = { pasos: 0, rep: 0, eess: 0, min: 0 };
  (s.items || []).forEach(i => { if (i.meta.u === 'pasos') t.pasos += i.count; else if (i.meta.u === 'rep') { t.rep += i.count; if (i.dom === 'eess') t.eess += i.count; } t.min += (i.time || 0) / 60; });
  return t;
}
function safety(p, pre) {
  const r = [], w = []; const pas = num(pre.pas), pad = num(pre.pad), fc = num(pre.fc), sp = num(pre.spo2), gl = num(pre.gli);
  if (pas != null && pas >= 200 || pad != null && pad >= 110) r.push('PA ≥ 200/110');
  if (fc != null && fc > 120) r.push('FC de reposo > 120');
  if (sp != null && sp < 90) r.push('SpO₂ < 90 % (no iniciar si no es su basal)');
  if (gl != null && (gl < 70 || gl > 300)) r.push('Glicemia < 70 o > 300 mg/dl');
  (pre.sint || []).forEach(x => r.push(x));
  if (p.d.dm && gl == null) w.push('Paciente diabético: mide glicemia.');
  return { stop: r, warn: w };
}

/* ================= rutas ================= */
let R = { v: 'list' };
function parse() {
  const a = (location.hash || '').replace(/^#\/?/, '').split('/');
  if (a[0] === 'p' && P.has(a[1])) return { v: 'pac', pid: a[1], tab: a[2] || 'hoy' };
  if (a[0] === 's' && P.has(a[1])) return { v: 'ses', pid: a[1], sid: a[2], step: a[3] || 'antes' };
  if (a[0] === 'lib') return { v: 'lib' };
  if (a[0] === 'evaluar') return { v: 'evs' };
  if (a[0] === 'guia') return { v: 'guia', id: a[1] };
  if (a[0] === 'ajustes') return { v: 'cfg' };
  if (a[0] === 'casa') return { v: 'casa' };
  if (a[0] === 'centro') return { v: 'cen' };
  return { v: 'list' };
}
function go(hash, replace) { if (replace) { history.replaceState(null, '', '#' + hash); route(); } else location.hash = hash; }
function route() { flush(); stopTick(); R = parse(); render(); window.scrollTo(0, 0); }
window.addEventListener('hashchange', route);
function render() {
  const app = $('#app'); app.innerHTML = '';
  ({ list: vList, pac: vPac, ses: vSes, lib: vLib, guia: vGuia, cfg: vCfg, evs: vEvs, casa: vCasa, cen: vCen })[R.v](app);
  if (['list', 'lib', 'guia', 'cfg', 'evs', 'casa', 'cen'].includes(R.v)) app.append(nav());
}
function tabCenter(tb) { requestAnimationFrame(() => { const on = tb.querySelector('.on'); if (on) tb.scrollLeft = on.offsetLeft - (tb.clientWidth - on.offsetWidth) / 2; }); }
function topbar(title, sub, back, right) {
  return h('header', { class: 'top' }, back != null ? h('button', { class: 'ib', 'aria-label': 'Volver', onclick: () => go(back) }, ico('back')) : h('div', { class: 'brand' }, h('img', { src: 'icon-192.png', alt: 'TraumaKine' })),
    h('div', { class: 'tt' }, h('h1', null, title), sub ? h('div', { class: 'sub' }, sub) : null), right || null);
}
function nav() {
  const it = (v, hash, i, l) => h('button', { class: 'nb' + (R.v === v ? ' on' : ''), onclick: () => go(hash) }, ico(i), h('span', null, l));
  return h('nav', { class: 'bnav' }, it('list', '', 'users', 'Pacientes'), it('evs', 'evaluar', 'clip', 'Evaluar'), it('lib', 'lib', 'dumb', 'Ejercicios'), it('guia', 'guia', 'book', 'Guía'), it('cfg', 'ajustes', 'gear', 'Ajustes'));
}

/* ================= lista de pacientes ================= */
let LQ = '';
function vList(app) {
  app.append(topbar('TraumaKine', CFG.prof || 'Rehabilitación musculoesquelética'));
  const m = h('main'); app.append(m);
  const all = [...P.values()];
  const days = CFG.lastBackup ? (Date.now() - CFG.lastBackup) / 864e5 : Infinity;
  if (all.length && days > 7) m.append(h('div', { class: 'banner' }, h('span', { class: 'grow' }, CFG.lastBackup ? `Último respaldo hace ${Math.floor(days)} días.` : 'Aún no hay respaldo.', ' Los datos viven solo en este dispositivo.'), h('button', { class: 'btn sm', onclick: exportBackup }, 'Respaldar')));
  const q = h('input', { class: 'search', type: 'search', placeholder: 'Buscar paciente o condición', value: LQ });
  const list = h('div', { class: 'card flush' }); m.append(h('button', { class: 'card hpcta', onclick: () => go('casa') }, h('span', { class: 'hpic' }, '🏠'), h('span', { class: 'grow' }, h('b', null, 'Plan para la casa'), h('span', { class: 'small mut' }, 'Arma ejercicios con dibujos y entrégalos en PDF o con QR, sin crear ficha')), '›'), h('button', { class: 'card hpcta', onclick: () => go('centro') }, h('span', { class: 'hpic' }, '🏃'), h('span', { class: 'grow' }, h('b', null, 'Sesión en el centro'), h('span', { class: 'small mut' }, 'Rutinas de sesión con conteo y tiempo, sin crear ficha')), '›'), q, list);
  const draw = () => {
    list.innerHTML = ''; const s = LQ.toLowerCase();
    const rows = all.filter(p => !s || [p.d.nombre, patOf(p).n, p.d.dx].join(' ').toLowerCase().includes(s)).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    if (!rows.length) { list.append(h('div', { class: 'empty' }, all.length ? 'Sin resultados.' : h('div', null, h('b', null, 'Aún no hay pacientes'), h('p', null, 'Crea el primero o mira un ejemplo ficticio.'), h('button', { class: 'btn sm', onclick: loadDemo }, 'Ver paciente de ejemplo')))); return; }
    rows.forEach(p => {
      const ls = p.ses[p.ses.length - 1];
      list.append(h('div', { class: 'pi', onclick: () => go('p/' + p.id) }, h('div', { class: 'av' }, initials(p.d.nombre)),
        h('div', { class: 'grow' }, h('div', { class: 'nm' }, CFG.priv ? initials(p.d.nombre) : (p.d.nombre || 'Sin nombre')), h('div', { class: 'mt' }, patOf(p).n.split(' (')[0]),
          h('div', { class: 'mt' }, `Fase ${faseOf(p).i + 1} de ${faseOf(p).n} · ${faseOf(p).f.n}` + (ls ? ' · última sesión ' + fmtD(ls.fecha) : ''))),
        (() => { const r = critResumen(p), v = r.n ? Math.round(r.ok / r.n * 100) : 0; return h('div', { class: 'ring', style: `--p:${v}`, title: 'Criterios de la fase cumplidos' }, h('span', null, r.ok + '/' + r.n)); })()));
    });
  };
  q.oninput = () => { LQ = q.value; draw(); }; draw();
  app.append(h('button', { class: 'fab', onclick: newPatient }, ico('plus'), 'Nuevo paciente'));
}
async function newPatient() {
  const d = { pat: '' }; const body = h('div');
  body.append(field('Nombre', inp(d, 'nombre', { placeholder: 'Nombre y apellido' })));
  const sel = h('select', null, h('option', { value: '' }, 'Elige la condición…'), REGS.map(([k, l]) => h('optgroup', { label: l }, PATS.filter(x => x.reg === k).map(x => h('option', { value: x.id }, x.n)))), h('option', { value: 'otra' }, PAT.otra.n)); sel.onchange = () => d.pat = sel.value;
  body.append(field('Condición', sel), h('div', { class: 'grid2' }, field('Fecha de nacimiento', inp(d, 'fechaNac', { type: 'date' })), field('Cirugía, lesión o inicio', inp(d, 'fechaEvento', { type: 'date' }))));
  const r = await modal('Nuevo paciente', body, [{ l: 'Cancelar', v: null }, { l: 'Crear', c: 'pr', v: () => { if (!d.nombre || !d.pat) { toast('Falta nombre o patología'); return undefined; } return true; } }]);
  if (!r) return;
  const p = { id: uid(), createdAt: Date.now(), updatedAt: Date.now(), d: Object.assign({ fechaIngreso: today() }, d), perfil: {}, med: [], ses: [], goals: [] };
  P.set(p.id, p); await DB.put(p); go('p/' + p.id + '/eval');
}

/* ================= ficha del paciente ================= */
function vPac(app) {
  const p = cur(), pat = patOf(p), a = age(p.d.fechaNac);
  app.append(topbar(CFG.priv ? initials(p.d.nombre) : p.d.nombre, [pat.n.split(' (')[0], a != null ? a + ' años' : null, p.d.fechaEvento ? evol(p.d.fechaEvento) + ' desde el inicio' : null].filter(Boolean).join(' · '), ''));
  const m = h('main'); app.append(m);
  const tabs = [['hoy', 'Hoy'], ['eval', 'Evaluación'], ['ses', 'Sesiones'], ['reg', 'Carga'], ['datos', 'Datos']];
  const tb = h('div', { class: 'tabs' }, tabs.map(([k, l]) => h('button', { class: 'tab' + (R.tab === k ? ' on' : ''), onclick: () => go('p/' + p.id + '/' + k, true) }, l))); m.append(tb); tabCenter(tb);
  ({ hoy: tHoy, eval: tEval, ses: tSes, reg: tReg, datos: tDatos })[R.tab](m, p);
}
function testRow(p, t, L) {
  const T = TESTS[t], m = L[t], it = m ? interp(t, m, p) : null, tr = m ? trend(t, p) : null;
  return h('button', { class: 'trow', onclick: () => testModal(p, t).then(render) },
    h('span', { class: 'dot ' + (m ? (it ? it[1] : 'ok') : 'pend') }),
    h('span', { class: 'grow' }, h('span', { class: 'tn' }, T.n, typeof CORE !== 'undefined' && CORE.includes(t) ? h('span', { class: 'core', title: 'Core set ANPT' }, ' ★') : null), m ? h('span', { class: 'small mut' }, fmtD(m.fecha) + (it ? ' · ' + it[0] : '')) : h('span', { class: 'small mut' }, 'Pendiente · ~' + T.min + ' min')),
    m ? h('span', { class: 'tv' }, fmtVal(t, m), tr && tr.rel ? h('span', { class: 'small ' + (tr.good ? 'ok' : 'dn') }, tr.rel) : null) : h('span', { class: 'tag mu' }, 'Medir'));
}
/* ---------- registro de un test ---------- */
function testModal(p, t, opt) {
  opt = opt || {}; const pat = p ? p.d.pat : (opt.pat || ''); const T = TESTS[t]; const m = { t, fecha: today(), nota: opt.nota || '', det: opt.pre ? Object.assign({}, opt.pre) : {} }; const body = h('div');
  const PR = PROTO[t];
  if (PR) body.append(h('details', { class: 'proto', open: !p || CFG.protoOpen ? true : null }, h('summary', null, 'Cómo se realiza'),
    PR.mat ? h('div', { class: 'small' }, h('b', null, 'Material: '), PR.mat) : null,
    PR.pos ? h('div', { class: 'small mt6' }, h('b', null, 'Posición inicial: '), PR.pos) : null,
    PR.ins ? h('div', { class: 'small mt6 pins' }, h('b', null, 'Instrucción al paciente: '), '"' + PR.ins + '"') : null,
    h('ol', { class: 'small' }, PR.pasos.map(x => h('li', null, x))),
    PR.punt ? h('div', { class: 'small' }, h('b', null, 'Puntuación: '), PR.punt) : null,
    PR.crit && PR.crit.length ? h('div', { class: 'small mt6' }, h('b', null, 'Criterios de puntaje'), h('ul', { class: 'pcrit' }, PR.crit.map(x => h('li', null, x)))) : null,
    PR.int && PR.int.length ? h('div', { class: 'small mt6' }, h('b', null, 'Interpretación'), h('ul', { class: 'pcrit' }, PR.int.map(x => h('li', null, x)))) : null,
    PR.ojo && PR.ojo.length ? h('div', { class: 'ojo' }, PR.ojo.map(x => h('div', null, '• ' + x))) : null,
    typeof revBox === 'function' ? revBox('t:' + t) : null));
  const res = h('div', { class: 'resbox' });
  const show = () => { const v = compute(); res.innerHTML = ''; if (v == null) return; const it = T.interp ? (() => { try { return T.interp(v, m.det, { pat }); } catch (e) { return null; } })() : null; res.append(h('b', null, fmtVal(t, Object.assign({}, m, { v })))); if (it) res.append(h('div', { class: it[1] }, it[0])); };
  let compute = () => num(m.det.v);
  if (T.ref) body.append(h('div', { class: 'ref' }, T.ref));
  if (T.mcid) { const ML = [].concat(T.mcid).filter(M => !pat || !M.only || M.only.includes(pat)); const sel = pat ? ML.slice(0, 1) : ML; if (sel.length) body.append(h('div', { class: 'ref' }, h('b', null, 'Cambio relevante: '), sel.map(M => (/MDC/.test(M.src) ? '' : 'MCID ') + String(M.v).replace('.', ',') + ' ' + (T.unit || '') + ' (' + M.src + ')').join(' · '))); }
  const numIn = (k, l, ph) => { const i = h('input', { type: 'text', inputmode: 'decimal', placeholder: ph || '', value: m.det[k] ?? '' }); i.oninput = () => { m.det[k] = i.value; show(); }; return field(l, i); };
  if (T.ask) T.ask.forEach(([k, l, opts]) => { if (k === 'edad' && p && p.d && p.d.fechaNac) m.det.edad = Math.floor((Date.now() - new Date(p.d.fechaNac)) / 31557600000); body.append(opts ? h('div', null, h('div', { class: 'lbl' }, l), chips(opts, v => m.det[k] === v, v => { m.det[k] = v; show(); })) : (() => { const i = h('input', { type: 'text', inputmode: 'decimal', value: m.det[k] ?? '' }); i.oninput = () => { m.det[k] = i.value; show(); }; return field(l, i); })()); });
  switch (T.t) {
    case 'num': { const fi = numIn('v', 'Resultado (' + (T.unit || '') + ')'); body.append(fi); const cb = typeof calcBox === 'function' ? calcBox(t, v => { m.det.v = v == null ? '' : String(v); fi.querySelector('input').value = m.det.v; show(); }) : null; if (cb) body.append(cb); break; }
    case 'moca': { body.append(numIn('v', 'Puntaje bruto (/30)')); const cb = h('input', { type: 'checkbox' }); cb.onchange = () => { m.det.edu = cb.checked; show(); }; body.append(h('label', { class: 'row' }, cb, '≤ 12 años de escolaridad (+1)')); compute = () => { const n = num(m.det.v); return n == null ? null : Math.min(30, n + (m.det.edu ? 1 : 0)); }; break; }
    case 'sel': body.append(chips(T.o, v => m.det.v === v, v => { m.det.v = v; show(); }, 'col opt')); compute = () => m.det.v ?? null; break;
    case 'multi': T.f.forEach(f => body.append(numIn(f.k, f.l))); compute = () => T.calc ? T.calc(m.det) : T.sumk ? (T.sumk.some(k => num(m.det[k]) != null) ? T.sumk.reduce((a, k) => a + (num(m.det[k]) || 0), 0) : null) : T.sum ? (T.f.some(f => num(m.det[f.k]) != null) ? T.f.reduce((a, f) => a + (num(m.det[f.k]) || 0), 0) : null) : num(m.det.v); break;
    case 'bil': body.append(h('div', { class: 'grid2' }, numIn('d', 'Derecha (' + T.unit + ')'), numIn('i', 'Izquierda (' + T.unit + ')')));
      compute = () => { const d = num(m.det.d), i = num(m.det.i); if (T.vmin) return d != null && i != null ? Math.min(d, i) : (d ?? i); const lado = p && p.perfil && p.perfil.lado; if (lado === 'Derecho' && d != null) return d; if (lado === 'Izquierdo' && i != null) return i; if (d != null && i != null) return (d + i) / 2; return d ?? i; }; break;
    case 'lsi': { m.det.lado = m.det.lado || (p && p.perfil && /Der|Izq/.test(p.perfil.lado || '') ? p.perfil.lado : '');
      body.append(h('div', { class: 'grid2' }, numIn('d', 'Derecho'), numIn('i', 'Izquierdo')), h('div', { class: 'lbl' }, 'Lado afectado'), chips(['Derecho', 'Izquierdo'], v => m.det.lado === v, v => { m.det.lado = v; show(); }), field('Unidad (opcional)', inp(m.det, 'u', { placeholder: 'kg, N, cm, repeticiones' })));
      compute = () => { const d = num(m.det.d), i = num(m.det.i); if (d == null || i == null || !m.det.lado) return null; const a = m.det.lado === 'Derecho' ? d : i, s = m.det.lado === 'Derecho' ? i : d; return s > 0 ? Math.round(a / s * 100) : null; }; break; }
    case 'walk': { const vs = h('select', null, [['', 'Velocidad…'], ['comoda', 'Cómoda'], ['rapida', 'Rápida']].map(([k, l]) => h('option', { value: k }, l))); vs.value = m.det.vel || ''; vs.onchange = () => { m.det.vel = vs.value; };
      const as = h('select', null, [['', 'Asistencia…'], ['7', '7 · Independiente'], ['6', '6 · Indep. modificado (ayuda técnica u órtesis)'], ['5', '5 · Supervisión'], ['4', '4 · Mínima (hace 75–99 %)'], ['3', '3 · Moderada (50–74 %)'], ['2', '2 · Máxima (25–49 %)'], ['1', '1 · Total (0–24 %): registra 0 m/s']].map(([k, l]) => h('option', { value: k }, l))); as.value = m.det.asis7 || ''; as.onchange = () => { m.det.asis7 = as.value; };
      body.append(h('div', { class: 'grid2' }, numIn('s', 'Tiempo (s)'), numIn('dist', 'Distancia cronometrada (m)', '6')), h('div', { class: 'grid2' }, field('Condición', vs), field('Asistencia (ANPT, 7 puntos)', as)), h('div', { class: 'grid2' }, numIn('pasos', 'N.º de pasos (opcional)'), field('Ayuda técnica u órtesis', inp(m.det, 'ayuda')))); }
      compute = () => { const s = num(m.det.s), d = num(m.det.dist) || 6; if (!s) return null; m.det.cad = num(m.det.pasos) ? Math.round(num(m.det.pasos) / s * 60) : null; return Math.round(d / s * 100) / 100; }; break;
    case 'tugdt': body.append(h('div', { class: 'grid2' }, numIn('s', 'TUG simple (s)'), numIn('c', 'TUG cognitivo (s)')));
      compute = () => { const s = num(m.det.s), c = num(m.det.c); if (!c) return null; m.det.costo = s ? Math.round((c - s) / s * 100) : null; return c; }; break;
    case 'orto': body.append(h('div', { class: 'grid2' }, numIn('ps', 'PAS acostado'), numIn('pd', 'PAD acostado'), numIn('bs', 'PAS de pie 3 min'), numIn('bd', 'PAD de pie 3 min')));
      compute = () => { const a = num(m.det.ps), b = num(m.det.pd), c = num(m.det.bs), d = num(m.det.bd); if (a == null || c == null) return null; m.det.hipo = a - c >= 20 || (b != null && d != null && b - d >= 10); return a - c; }; break;
    case 'items': {
      m.det.items = T.items.map(() => null);
      if (T.sm && T.od) body.append(h('div', { class: 'hint' }, Object.entries(T.od).map(([k, v]) => k + ' ' + v).join(' · ')));
      T.items.forEach(([l, max, opts, dsc], i) => { const o = opts || Array.from({ length: max + 1 }, (_, k) => k); const ih = PR && PR.ih && PR.ih[i]; const lab = dsc ? o.map((v, k) => [v, String(v).replace('.', ',') + ' · ' + dsc[k]]) : T.od && !T.sm ? o.map(v => [v, v + ' · ' + T.od[v]]) : o; body.append(h('div', { class: 'item' }, h('div', { class: 'il' }, (i + 1) + '. ' + l), ih ? h('div', { class: 'ih' }, ih) : null, chips(lab, v => m.det.items[i] === v, v => { m.det.items[i] = v; show(); }, dsc ? (dsc.every(d => String(d).length <= 14) ? '' : 'col opt') : (T.od && !T.sm) ? 'col opt' : 'sm'))); });
      compute = () => { if (T.calc) return T.calc(m.det.items, m.det); const a = m.det.items.filter(x => x != null); if (!a.length) return null; const s = a.reduce((x, y) => x + y, 0); return T.mean ? Math.round(s / a.length * 10) / 10 : s; }; break;
    }
    case 'sara': {
      const it = [['Marcha', 8], ['Postura', 6], ['Sedestación', 4], ['Habla', 6]], bi = [['Persecución del dedo', 4], ['Dedo–nariz', 4], ['Movimientos alternantes', 4], ['Talón–rodilla', 4]];
      m.det.a = it.map(() => null); m.det.b = bi.map(() => [null, null]);
      it.forEach(([l, mx], i) => body.append(h('div', { class: 'item' }, h('div', { class: 'il' }, l), PR && PR.ih ? h('div', { class: 'ih' }, PR.ih[i]) : null, chips([...Array(mx + 1).keys()].map(k => [k, k + ' · ' + SARA_D.a[i][k]]), v => m.det.a[i] === v, v => { m.det.a[i] = v; show(); }, 'col opt'))));
      bi.forEach(([l, mx], i) => ['D', 'I'].forEach((s, j) => body.append(h('div', { class: 'item' }, h('div', { class: 'il' }, l + ' ' + s), PR && PR.ih && !j ? h('div', { class: 'ih' }, PR.ih[i + 4]) : null, chips([...Array(mx + 1).keys()].map(k => [k, k + ' · ' + SARA_D.b[i][k]]), v => m.det.b[i][j] === v, v => { m.det.b[i][j] = v; show(); }, 'col opt')))));
      compute = () => { if (m.det.a.some(x => x == null) || m.det.b.some(x => x[0] == null || x[1] == null)) return null; return m.det.a.reduce((a, b) => a + b, 0) + m.det.b.reduce((a, x) => a + (x[0] + x[1]) / 2, 0); }; break;
    }
    case 'list': {
      const LC = T.lc || [{ l: T.cols[0] }, { l: T.cols[1], o: T.o }, { l: T.cols[2], o: T.o }]; const blank = () => LC.map(() => '');
      const prev = p ? L0(p, t) : null; m.det.rows = prev ? JSON.parse(JSON.stringify(prev.det.rows || [])) : T.rows0 ? T.rows0.map(g => { const r = blank(); r[0] = g; return r; }) : [blank(), blank()];
      if (T.leg) body.append(h('div', { class: 'leg' }, T.leg.map(([k, d]) => h('div', null, h('b', null, k), h('span', null, d)))));
      const dlid = 'dl-' + t; if (T.sug || T.rows0) body.append(h('datalist', { id: dlid }, (T.sug || T.rows0).map(x => h('option', { value: x }))));
      if (T.rows0 && !prev) body.append(h('div', { class: 'small mut mb8' }, 'Grupos sugeridos: completa los que evalúes y elimina (×) los que no.'));
      const tb = h('div'); const draw = () => { tb.innerHTML = ''; m.det.rows.forEach((r, i) => {
        const cells = LC.map((c, j) => { if (c.o) { const x = h('select', null, h('option', { value: '' }, c.l + ' —'), c.o.map(o => h('option', { value: o }, (j ? c.l + ' ' : '') + o))); x.value = r[j] || ''; x.onchange = () => r[j] = x.value; return x; } const x = h('input', { type: 'text', value: r[j] || '', placeholder: c.l, inputmode: c.n ? 'decimal' : 'text', list: j === 0 && (T.sug || T.rows0) ? dlid : null }); x.oninput = () => r[j] = x.value; return x; });
        if (T.rows0 || T.sug) { cells[0].style.gridColumn = '1 / -1'; cells[0].classList.add('lname'); }
        tb.append(h('div', { class: 'lrow' + (T.rows0 || T.sug ? ' wide' : ''), style: T.rows0 || T.sug ? `grid-template-columns:${LC.slice(1).map(() => '1fr').join(' ')} 36px` : `grid-template-columns:1.3fr ${LC.slice(1).map(() => '1fr').join(' ')} 36px` }, cells, h('button', { class: 'x', onclick: () => { m.det.rows.splice(i, 1); draw(); } }, '×'))); });
        tb.append(h('button', { class: 'btn sm', onclick: () => { m.det.rows.push(blank()); draw(); } }, '+ Fila')); };
      draw(); body.append(tb); compute = () => null; break;
    }
  }
  body.append(h('div', { class: 'grid2 mt12' }, field('Fecha', inp(m, 'fecha', { type: 'date' })), field('Nota', inp(m, 'nota', { placeholder: 'Ayuda técnica, condiciones…' }))), res);
  if (opt.pre) show();
  const hist = p ? measures(p, t).reverse() : [];
  if (p) { const ch = chart(t, measures(p, t), pat); if (ch) body.append(h('div', { class: 'gl mt12' }, 'Evolución'), ch); }
  let target = null;
  if (!p && P.size) { const ps = h('select', null, h('option', { value: '' }, 'No guardar (solo calcular)'), [...P.values()].map(x => h('option', { value: x.id }, CFG.priv ? initials(x.d.nombre) : x.d.nombre))); ps.onchange = () => target = ps.value ? P.get(ps.value) : null; body.append(field('Guardar en un paciente (opcional)', ps)); }
  if (hist.length) body.append(h('div', { class: 'gl mt12' }, 'Historial'), hist.map(x => h('div', { class: 'hrow' }, h('span', null, fmtD(x.fecha)), h('b', { class: 'grow' }, fmtVal(t, x)), x.nota ? h('span', { class: 'small mut' }, x.nota) : null, h('button', { class: 'x', title: 'Eliminar', onclick: async e => { e.stopPropagation(); if (await ask('Eliminar registro', '¿Eliminar el registro del ' + fmtD(x.fecha) + '?', 'Eliminar', true)) { p.med = p.med.filter(y => y !== x); save(p); closeTop(); } } }, '×'))));
  const btns = [{ l: 'Cerrar', v: null }];
  if (p || P.size) btns.push({ l: 'Guardar', c: 'pr', v: () => { const q = p || target; if (!q) { toast('Elige un paciente o usa Cerrar: el resultado ya está calculado'); return undefined; } const v = compute(); if (v == null && T.t !== 'list') { toast('Completa el resultado'); return undefined; } q.med.push({ id: uid(), t, fecha: m.fecha || today(), ts: Date.now(), v, det: m.det, nota: m.nota || '' }); save(q); toast('Registrado' + (p ? '' : ' en ' + (q.d.nombre || 'paciente'))); return true; } });
  return modal(T.n, body, btns, 'tall');
}
const L0 = (p, t) => latestAll(p)[t];

/* ---------- sesiones ---------- */
function tSes(m, p) {
  const list = [...p.ses].reverse(); const c = h('div', { class: 'card flush' }); m.append(c);
  if (!list.length) c.append(h('div', { class: 'empty' }, 'Sin sesiones aún.'));
  list.forEach(s => { const t = sessionTotals(s); c.append(h('div', { class: 'pi', onclick: () => go(`s/${p.id}/${s.id}/${s.estado === 'cerrada' ? 'cierre' : s.estado === 'curso' ? 'sesion' : 'antes'}`) }, h('div', { class: 'av sm' }, s.n),
    h('div', { class: 'grow' }, h('div', { class: 'nm' }, fmtD(s.fecha), ' ', h('span', { class: 'tag ' + (s.estado === 'cerrada' ? 'ok' : 'wn') }, s.estado === 'cerrada' ? 'Cerrada' : 'Abierta')),
      h('div', { class: 'mt' }, [`${(s.items || []).length} ejercicios`, t.pasos ? t.pasos + ' pasos' : null, t.rep ? t.rep + ' rep' : null, s.af && s.af.length ? s.af.map(a => AF[a.id] ? AF[a.id].n.split(' (')[0] : a.id).join(', ') : null, s.post && s.post.borg ? 'Borg ' + s.post.borg : null].filter(Boolean).join(' · '))))); });
  m.append(h('button', { class: 'fab', onclick: () => newSession(p) }, ico('plus'), 'Nueva sesión'));
}
function newSession(p) {
  const n = p.ses.length + 1; const s = { id: uid(), n, fecha: today(), estado: 'plan', pre: { sint: [] }, dur: CFG.dur || 45, foco: [], items: [], post: {}, domic: [] };
  p.ses.push(s); save(p); go(`s/${p.id}/${s.id}/antes`);
}
function tDatos(m, p) {
  const d = p.d; const c = h('div', { class: 'card' });
  const sel = h('select', null, PATS.map(x => h('option', { value: x.id }, x.n))); sel.value = d.pat; sel.onchange = () => { d.pat = sel.value; save(p); };
  c.append(field('Nombre', inp(d, 'nombre', null, () => save(p))), field('Condición', sel), field('Diagnóstico médico (texto)', inp(d, 'dx', { placeholder: 'Ej.: Rotura parcial de supraespinoso derecho' }, () => save(p))),
    h('div', { class: 'grid2' }, field('Fecha de nacimiento', inp(d, 'fechaNac', { type: 'date' }, () => save(p))), field(patOf(p).ev, inp(d, 'fechaEvento', { type: 'date' }, () => save(p)))),
    field('Restricciones del cirujano o médico', inp(d, 'restr', { placeholder: 'Rango, carga, plazos, injerto…' }, () => save(p))),
    comPicker(p),
    h('div', { class: 'grid2' }, field('Contacto', inp(d, 'cuidador', null, () => save(p))), field('Teléfono', inp(d, 'tel', { type: 'tel' }, () => save(p)))),
    field('Notas', (() => { const t = h('textarea', { rows: 3 }); t.value = d.notas || ''; t.oninput = () => { d.notas = t.value; save(p); }; return t; })()));
  m.append(c);
  m.append(goalsEditor(p));
  m.append(h('div', { class: 'row mt12' }, h('button', { class: 'btn sm', onclick: () => exportBackup([p]) }, 'Exportar paciente'), h('button', { class: 'btn sm dn', onclick: async () => { if (await ask('Eliminar paciente', 'Se borrará la ficha completa de este dispositivo.', 'Eliminar', true)) { P.delete(p.id); await DB.del(p.id); go('', true); } } }, 'Eliminar paciente')));
}

/* ================= sesión ================= */
let tick = null; function stopTick() { clearInterval(tick); tick = null; }
function vSes(app) {
  const p = cur(), s = p.ses.find(x => x.id === R.sid); if (!s) { go('p/' + p.id + '/ses', true); return; }
  const steps = [['antes', '1 Antes'], ['plan', '2 Plan'], ['sesion', '3 Sesión'], ['cierre', '4 Cierre']];
  app.append(topbar('Sesión ' + s.n, (CFG.priv ? initials(p.d.nombre) : p.d.nombre) + ' · ' + fmtD(s.fecha), 'p/' + p.id + '/hoy'));
  const m = h('main'); app.append(m);
  m.append(h('div', { class: 'steps' }, steps.map(([k, l]) => h('button', { class: 'st' + (R.step === k ? ' on' : ''), onclick: () => go(`s/${p.id}/${s.id}/${k}`, true) }, l))));
  ({ antes: sAntes, plan: sPlan, sesion: sRun, cierre: sCierre })[R.step](m, p, s);
}
function pickExercise(p, s) {
  const pat = patOf(p); let q = '', dom = ''; const box = h('div');
  const list = h('div', { class: 'plist' });
  const draw = () => { list.innerHTML = ''; EX.filter(e => (!dom || e.dom === dom) && (!q || (e.n + ' ' + e.desc).toLowerCase().includes(q)) && true).slice(0, 80).forEach(e => list.append(h('button', { class: 'trow', onclick: () => { s.items.push(makeItem(e)); s.items.sort((a, b) => DOM_ORDER.indexOf(a.dom) - DOM_ORDER.indexOf(b.dom)); save(p); closeTop(); render(); } }, h('span', { class: 'grow' }, h('span', { class: 'tn' }, e.n), h('span', { class: 'small mut' }, DOMS[e.dom] + ' · ' + NIVELES[e.lv[0]] + '+')), h('span', { class: 'tag' }, '+')))); };
  const si = h('input', { class: 'search', type: 'search', placeholder: 'Buscar ejercicio' }); si.oninput = () => { q = si.value.toLowerCase(); draw(); };
  const ds = h('select', null, h('option', { value: '' }, 'Todos los dominios'), Object.entries(DOMS).map(([k, v]) => h('option', { value: k }, v))); ds.onchange = () => { dom = ds.value; draw(); };
  box.append(si, h('div', { class: 'mt6' }, ds), list); draw();
  modal('Agregar ejercicio', box, [], 'tall');
}
function sRun(m, p, s) {
  if (!s.items.length) { m.append(h('div', { class: 'empty' }, 'Primero arma el plan.'), h('button', { class: 'btn pr full', onclick: () => go(`s/${p.id}/${s.id}/plan`, true) }, 'Ir al plan')); return; }
  if (s.estado === 'plan') { s.estado = 'curso'; s.t0 = Date.now(); save(p); }
  const z = hrZone(p, s.pre.fc);
  const hdr = h('div', { class: 'runhdr' }); const tot = h('div', { class: 'tots' });
  hdr.append(h('div', { class: 'row sb' }, h('div', null, h('div', { class: 'k' }, 'Tiempo'), h('div', { class: 'clock', id: 'clk' }, '0:00')), tot), h('div', { class: 'zone' }, z.txt));
  m.append(hdr);
  const drawTot = () => { const t = sessionTotals(s); tot.innerHTML = ''; tot.append(h('div', null, h('b', null, t.pasos), h('span', null, 'pasos')), h('div', null, h('b', null, t.rep), h('span', null, 'rep')), h('div', null, h('b', null, (s.items.filter(i => i.done).length) + '/' + s.items.length), h('span', null, 'hechos'))); };
  drawTot();
  const cards = [];
  s.items.forEach((it, idx) => {
    const e = EX.find(x => x.id === it.ex) || {}; const timed = it.meta.u === 'min' || it.meta.u === 's';
    const target = it.meta.u === 'min' ? it.meta.n * 60 : it.meta.n;
    const val = h('div', { class: 'cnt' }); const bar = h('i');
    const paint = () => { const cur = timed ? it.time : it.count; val.textContent = timed ? `${mmss(it.time)} / ${it.meta.u === 'min' ? it.meta.n + ':00' : mmss(it.meta.n)}` : `${it.count} / ${it.meta.n} ${it.meta.u}`; bar.style.width = Math.min(100, cur / (target || 1) * 100) + '%'; card.classList.toggle('done', !!it.done); };
    const add = n => { it.count = Math.max(0, it.count + n); if (navigator.vibrate) try { navigator.vibrate(8); } catch (e) { } paint(); drawTot(); save(p); };
    let ctr;
    if (timed) {
      const pb = h('button', { class: 'btn big' + (it._run ? ' on' : '') }, ico(it._run ? 'pause' : 'play'), it._run ? 'Pausa' : 'Iniciar');
      pb.onclick = () => { if (it._run) { it.time += (Date.now() - it._run) / 1000; it._run = null; } else { s.items.forEach(x => { if (x._run) { x.time += (Date.now() - x._run) / 1000; x._run = null; } }); it._run = Date.now(); } save(p); render(); };
      ctr = h('div', { class: 'ctr' }, pb, h('button', { class: 'btn', onclick: () => { it.time = Math.max(0, it.time - 30); paint(); save(p); } }, '−30 s'), h('button', { class: 'btn', onclick: () => { it.time += 60; paint(); save(p); } }, '+1 min'), h('button', { class: 'btn', title: 'Series con descanso', onclick: () => toolInterval({ name: it.n, onDone: r => { it.time += r.work; it.series = (it.series || 0) + r.series; save(p); paint(); drawTot(); toast('+' + mmss(r.work) + ' de trabajo registrado'); } }) }, '⏱'));
    } else ctr = h('div', { class: 'ctr' }, h('button', { class: 'btn', onclick: () => add(-1) }, '−1'), h('button', { class: 'btn big pr', onclick: () => add(1) }, '+1'), h('button', { class: 'btn', onclick: () => add(5) }, '+5'), h('button', { class: 'btn', onclick: () => add(10) }, '+10'), h('button', { class: 'btn', title: 'Series con descanso', onclick: () => toolInterval({ name: it.n, onDone: r => { it.series = (it.series || 0) + r.series; save(p); toast(r.series + ' series completadas'); } }) }, '⏱'));
    const borg = h('select', null, h('option', { value: '' }, 'Borg'), [...Array(15).keys()].map(k => h('option', { value: k + 6 }, 'Borg ' + (k + 6)))); borg.value = it.borg; borg.onchange = () => { it.borg = borg.value; save(p); };
    const asis = h('select', null, h('option', { value: '' }, 'Asistencia'), ASIS.map(a => h('option', { value: a }, a))); asis.value = it.asis; asis.onchange = () => { it.asis = asis.value; save(p); };
    const nota = h('input', { type: 'text', placeholder: 'Nota (progresión, compensaciones…)', value: it.nota }); nota.oninput = () => { it.nota = nota.value; save(p); };
    const how = h('details', { class: 'how' }, h('summary', null, 'Cómo hacerlo'), h('div', { class: 'small' }, e.desc), e.prog ? h('div', { class: 'small mt6' }, h('b', null, 'Progresar: '), e.prog) : null, e.reg ? h('div', { class: 'small' }, h('b', null, 'Facilitar: '), e.reg) : null, e.prec ? h('div', { class: 'small dn mt6' }, '⚠ ' + e.prec) : null, e.tip ? h('div', { class: 'small mut mt6' }, e.tip) : null);
    const card = h('div', { class: 'rcard' + (it._run ? ' running' : '') },
      h('div', { class: 'row sb' }, pic(it.ex, 'sm'), h('div', { class: 'grow' }, h('div', { class: 'small mut' }, (idx + 1) + ' · ' + DOMS[it.dom]), h('div', { class: 'en' }, it.n)), h('button', { class: 'chk', 'aria-label': 'Marcar hecho', onclick: () => { it.done = !it.done; if (it._run) { it.time += (Date.now() - it._run) / 1000; it._run = null; } save(p); paint(); drawTot(); } }, '✓')),
      h('div', { class: 'small mut' }, it.dosis), h('div', { class: 'pbar' }, bar), val, ctr, h('div', { class: 'grid2 mt6' }, borg, asis), nota, how);
    card._paint = paint; cards.push({ card, it, paint }); paint(); m.append(card);
  });
  m.append(h('div', { class: 'row mt12' }, h('button', { class: 'btn', onclick: () => pickExercise(p, s) }, '+ Ejercicio'), h('button', { class: 'btn pr grow', onclick: () => { s.items.forEach(x => { if (x._run) { x.time += (Date.now() - x._run) / 1000; x._run = null; } }); save(p); go(`s/${p.id}/${s.id}/cierre`, true); } }, 'Terminar → cierre')));
  m.append(h('details', { class: 'card det' }, h('summary', null, 'Detener el ejercicio si…'), STOP.map(x => h('div', { class: 'li dn' }, x))));
  stopTick(); tick = setInterval(() => { const c = $('#clk'); if (c) c.textContent = mmss((Date.now() - (s.t0 || Date.now())) / 1000); cards.forEach(({ it, paint }) => { if (it._run) { const base = it.time; it.time = base + (Date.now() - it._run) / 1000; paint(); it.time = base; } }); }, 1000);
}
function sCierre(m, p, s) {
  s.post = s.post || {}; const po = s.post; const t = sessionTotals(s);
  m.append(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Resumen de la práctica'), h('div', { class: 'stat' }, h('div', null, h('b', null, t.pasos), h('span', null, 'pasos')), h('div', null, h('b', null, t.rep), h('span', null, 'repeticiones')), h('div', null, h('b', null, Math.round(t.min)), h('span', null, 'min cronometrados')))));
  const c = h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Al terminar'), h('div', { class: 'lbl' }, 'Dolor (0–10)'), chips([...Array(11).keys()], v => po.dol === v, v => { po.dol = v; save(p); }, 'sm'), h('div', { class: 'mt12' }), h('div', { class: 'grid4' }, ...[['pas', 'PAS'], ['pad', 'PAD'], ['fc', 'FC'], ['spo2', 'SpO₂ %']].map(([k, l]) => field(l, inp(po, k, { inputmode: 'decimal' }, () => save(p))))));
  const bs = h('select', null, h('option', { value: '' }, '—'), [...Array(15).keys()].map(k => h('option', { value: k + 6 }, k + 6))); bs.value = po.borg || ''; bs.onchange = () => { po.borg = bs.value; save(p); };
  c.append(h('div', { class: 'grid2' }, field('Borg de la sesión (6–20)', bs), field('Evento adverso', (() => { const x = h('select', null, ['Ninguno', 'Caída', 'Mareo / presíncope', 'Dolor', 'Fatiga excesiva', 'Otro'].map(o => h('option', { value: o }, o))); x.value = po.evento || 'Ninguno'; x.onchange = () => { po.evento = x.value; save(p); }; return x; })())));
  const ta = h('textarea', { rows: 3, placeholder: 'Respuesta a la intervención, ajustes para la próxima sesión…' }); ta.value = s.notas || ''; ta.oninput = () => { s.notas = ta.value; save(p); };
  c.append(field('Evolución / observaciones', ta)); m.append(c);
  if (!s.domic || !s.domic.length) s.domic = s.items.filter(i => i.done || i.count || i.time).map(i => i.ex).filter((v, i, a) => a.indexOf(v) === i).slice(0, 5);
  const hc = h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Programa para la casa'), h('div', { class: 'small mut mb8' }, 'Elige 3–5 ejercicios que pueda hacer solo. '));
  const exIds = [...new Set(s.items.map(i => i.ex))];
  exIds.forEach(id => { const e = EX.find(x => x.id === id); if (!e) return; const cb = h('input', { type: 'checkbox' }); cb.checked = s.domic.includes(id); cb.onchange = () => { const i = s.domic.indexOf(id); i >= 0 ? s.domic.splice(i, 1) : s.domic.push(id); save(p); }; hc.append(h('label', { class: 'chkrow' }, cb, h('span', null, e.n))); });
  hc.append(h('div', { class: 'row mt12' }, h('button', { class: 'btn', onclick: () => homeProgram(p, s, 'copy') }, 'Copiar texto'), h('button', { class: 'btn pr', onclick: () => openHomePlan(s.domic, CFG.priv ? initials(p.d.nombre) : (p.d.nombre || '').split(' ')[0], p) }, 'PDF o QR para la casa')));
  m.append(hc);
  m.append(h('button', { class: 'btn pr full', onclick: () => { s.estado = 'cerrada'; save(p); flush(); toast('Sesión cerrada'); go('p/' + p.id + '/hoy', true); } }, s.estado === 'cerrada' ? 'Guardar cambios' : 'Cerrar sesión'));
}
function homeProgram(p, s, mode) {
  const ex = s.domic.map(id => EX.find(e => e.id === id)).filter(Boolean);
  if (!ex.length) { toast('Elige al menos un ejercicio'); return; }
  const nm = (p.d.nombre || '').split(' ')[0];
  const head = `Programa de ejercicios para la casa${nm ? ' · ' + nm : ''}\n${fmtD(today())}\n\nHazlos con calma y de forma segura. Lo más importante es repetir muchas veces, todos los días que puedas.\n`;
  const body = ex.map((e, i) => `${i + 1}. ${e.n}\n   Cuánto: ${e.dosis}\n   Cómo: ${e.desc}${e.prec ? '\n   Cuidado: ' + e.prec : ''}`).join('\n\n');
  const foot = `\n\nDetente y avisa si sientes dolor en el pecho, falta de aire que no pasa, mareo fuerte, o si aparece algo nuevo como debilidad, hinchazón de la pierna o fiebre.\n${CFG.prof ? '\n' + CFG.prof : ''}`;
  const txt = head + '\n' + body + foot;
  if (mode === 'copy') { (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Copiado: pégalo en WhatsApp o correo'), () => modal('Programa', h('textarea', { rows: 14, class: 'full' }, txt), [{ l: 'Cerrar', v: true }])); return; }
  const pr = $('#print'); pr.innerHTML = ''; pr.className = ''; pr.append(h('h1', null, 'Programa de ejercicios para la casa'), h('p', null, (nm ? nm + ' · ' : '') + fmtD(today())), h('p', null, 'Hazlos con calma y de forma segura. Lo más importante es repetir muchas veces, todos los días que puedas.'),
    ...ex.map((e, i) => h('div', { class: 'pex' }, pic(e.id, 'pr'), h('h2', null, (i + 1) + '. ' + e.n), h('p', null, h('b', null, 'Cuánto: '), e.dosis), h('p', null, h('b', null, 'Cómo: '), e.desc), e.prec ? h('p', null, h('b', null, 'Cuidado: '), e.prec) : null, h('div', { class: 'boxes' }, 'L ☐  M ☐  M ☐  J ☐  V ☐  S ☐  D ☐'))),
    h('p', { class: 'warn' }, 'Detente y avisa si sientes dolor en el pecho, falta de aire que no pasa, mareo fuerte, o si aparece algo nuevo como debilidad, hinchazón de la pierna o fiebre.'), CFG.prof ? h('p', null, CFG.prof) : null);
  setTimeout(() => { try { window.print(); } catch (e) { toast('No se pudo abrir la impresión'); } }, 80);
}

/* ================= evaluaciones sin paciente ================= */
let LE = { q: '', pat: '' };
function vEvs(app) {
  app.append(topbar('Evaluar', 'Tests con protocolo y cálculo, sin abrir un paciente')); const m = h('main'); app.append(m);
  m.append(h('div', { class: 'ref' }, 'Calcula e interpreta cualquier test. El resultado no se guarda salvo que elijas un paciente al final.'));
  m.append(toolsCard());
  m.append(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Seguridad primero'), h('div', { class: 'chips' }, ['cauda', 'wells', 'canad', 'ottt', 'ottr', 'fxvb', 'budap'].map(t => h('button', { class: 'chip', onclick: () => testModal(null, t) }, ({ cauda: 'Cauda equina', wells: 'TVP (Wells)', ottt: 'Ottawa tobillo y pie', ottr: 'Ottawa rodilla', budap: 'SDRC (Budapest)', canad: 'Columna cervical (canadiense)', fxvb: 'Fractura vertebral' })[t])))));
  const ps = h('select', null, h('option', { value: '' }, 'Todas las condiciones'), PATS.filter(x => x.id !== 'otra').map(x => h('option', { value: x.id }, x.n))); ps.value = LE.pat;
  const si = h('input', { class: 'search', type: 'search', placeholder: 'Buscar test (ej.: SPADI, cuádriceps, Ottawa)', value: LE.q });
  const list = h('div'); m.append(si, ps, list);
  const row = t => { const T = TESTS[t]; return h('button', { class: 'trow', onclick: () => testModal(null, t, { pat: LE.pat }) }, h('span', { class: 'grow' }, h('span', { class: 'tn' }, T.n), h('span', { class: 'small mut' }, T.dom + ' · ~' + T.min + ' min' + (PROTO[t] ? ' · con protocolo' : ''))), h('span', { class: 'tag mu' }, 'Abrir')); };
  const draw = () => {
    list.innerHTML = ''; const q = LE.q.toLowerCase(); const match = t => !q || (TESTS[t].n + ' ' + TESTS[t].dom).toLowerCase().includes(q);
    const rec = LE.pat ? PAT[LE.pat].bat.filter(t => TESTS[t] && match(t)) : [];
    if (rec.length) list.append(h('div', { class: 'gl' }, 'Recomendados · ' + PAT[LE.pat].n.split(' (')[0]), h('div', { class: 'card flush pad' }, rec.map(row)));
    const rest = Object.keys(TESTS).filter(t => !rec.includes(t) && match(t)); const groups = {};
    rest.forEach(t => (groups[TESTS[t].dom] = groups[TESTS[t].dom] || []).push(t));
    if (LE.pat && rest.length) list.append(h('div', { class: 'gl mt12' }, 'Otros tests'));
    Object.entries(groups).forEach(([g, ts]) => list.append(h('div', { class: 'sg' }, g), h('div', { class: 'card flush pad' }, ts.map(row))));
    if (!rec.length && !rest.length) list.append(h('div', { class: 'empty' }, 'Sin resultados.'));
  };
  si.oninput = () => { LE.q = si.value; draw(); }; ps.onchange = () => { LE.pat = ps.value; draw(); }; draw();
}

const pic = (id, cls) => { const el = h('span', { class: 'pic ' + (cls || '') }); el.innerHTML = typeof pictSVG === 'function' ? pictSVG(id) : ''; return el.innerHTML ? el : null; };
/* ================= biblioteca ================= */
let LB = { q: '', dom: '', lv: null, pat: '' };
function exModal(e) {
  if (!e) return;
  modal(e.n, h('div', null, pic(e.id, 'lg'), h('div', { class: 'row' }, h('span', { class: 'tag' }, DOMS[e.dom]), h('span', { class: 'tag mu' }, NIVELES[e.lv[0]] + ' → ' + NIVELES[e.lv[1]])),
    h('p', null, e.desc), h('p', null, h('b', null, 'Dosis: '), e.dosis), h('p', null, h('b', null, 'Progresar: '), e.prog), h('p', null, h('b', null, 'Facilitar: '), e.reg),
    e.prec ? h('div', { class: 'alert' }, e.prec) : null, e.tip ? h('p', { class: 'small mut' }, e.tip) : null,
    (() => { const u = PATS.filter(x => x.f.some(f => f.x.map(fxId).includes(e.id))).map(x => x.n.split(' (')[0]); return u.length ? h('p', { class: 'small mut' }, 'Se usa en: ' + u.join(', ')) : null; })()), [{ l: 'Cerrar', v: true }]);
}
function vLib(app) {
  app.append(topbar('Ejercicios', EX.length + ' ejercicios con dosis, progresión y regresión'));
  const m = h('main'); app.append(m);
  const si = h('input', { class: 'search', type: 'search', placeholder: 'Buscar (ej.: banda, talón, isométrico)', value: LB.q });
  const ds = h('select', null, h('option', { value: '' }, 'Todos los dominios'), Object.entries(DOMS).map(([k, v]) => h('option', { value: k }, v))); ds.value = LB.dom;
  const ps = h('select', null, h('option', { value: '' }, 'Todas las condiciones'), PATS.map(x => h('option', { value: x.id }, x.n))); ps.value = LB.pat;
  const lvC = chips(NIVELES.map((l, i) => [i, l]), v => LB.lv === v, v => { LB.lv = LB.lv === v ? null : v; draw(); }, 'scroll');
  const list = h('div', { class: 'card flush' }); m.append(h('div', { class: 'grid2 mb8' }, h('button', { class: 'btn', onclick: () => go('casa') }, '🏠 Plan para la casa'), h('button', { class: 'btn', onclick: () => go('centro') }, '🏃 Sesión en el centro')), si, h('div', { class: 'grid2 mt6' }, ds, ps), h('div', { class: 'lbl mt12' }, 'Nivel de carga'), lvC, list);
  const draw = () => {
    list.innerHTML = ''; const q = LB.q.toLowerCase(); const pt = LB.pat ? PAT[LB.pat] : null;
    const rows = EX.filter(e => (!LB.dom || e.dom === LB.dom) && (LB.lv == null || (LB.lv >= e.lv[0] && LB.lv <= e.lv[1])) && (!pt || pt.f.some(f => f.x.map(fxId).includes(e.id))) && (!q || (e.n + ' ' + e.desc + ' ' + (e.tip || '')).toLowerCase().includes(q)));
    if (!rows.length) list.append(h('div', { class: 'empty' }, 'Sin resultados.'));
    rows.forEach(e => list.append(h('div', { class: 'pi', onclick: () => exModal(e) }, pic(e.id, 'sm'), h('div', { class: 'grow' }, h('div', { class: 'nm' }, e.n), h('div', { class: 'mt' }, DOMS[e.dom] + ' · ' + e.dosis)), h('span', { class: 'tag mu' }, e.meta.n + ' ' + e.meta.u))));
  };
  si.oninput = () => { LB.q = si.value; draw(); }; ds.onchange = () => { LB.dom = ds.value; draw(); }; ps.onchange = () => { LB.pat = ps.value; draw(); }; draw();
}

/* ================= ajustes y respaldo ================= */
function vCfg(app) {
  app.append(topbar('Ajustes')); const m = h('main'); app.append(m);
  if (typeof revStats === 'function') { const rs = revStats(); m.append(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Revisión clínica'), h('div', { class: 'small mut' }, 'Marca los tests y rutinas que ya revisaste y anota tus ajustes (cortes del centro, fuentes).'), h('div', { class: 'small mt6' }, `Tests ${rs.t[0]}/${rs.t[1]} · Rutinas para la casa ${rs.r[0]}/${rs.r[1]} · Sesiones en el centro ${rs.c[0]}/${rs.c[1]}`), h('button', { class: 'btn sm mt6', onclick: async () => { await revModal(); render(); } }, 'Ver pendientes'))); }
  m.append(h('div', { class: 'card' }, field('Tu nombre (aparece en el programa para la casa y en los informes)', inp(CFG, 'prof', { placeholder: 'Klgo. Nombre Apellido' }, saveCfg)),
    h('div', { class: 'grid2' }, field('RUT o registro SIS (informes)', inp(CFG, 'rut', { placeholder: 'Opcional' }, saveCfg)), field('Centro', inp(CFG, 'centro', { placeholder: 'Opcional' }, saveCfg))),
    field('Dirección pública de la app (para los QR)', inp(CFG, 'pubUrl', { placeholder: homeBase(), type: 'url' }, saveCfg), 'Tu enlace de GitHub Pages, por ejemplo https://usuario.github.io/traumakine/. Si lo dejas vacío se usa la dirección actual.'),
    h('label', { class: 'row mt12' }, inp(CFG, 'priv', { type: 'checkbox' }, saveCfg), 'Mostrar solo iniciales de los pacientes'),
    h('label', { class: 'row mt12' }, inp(CFG, 'protoOpen', { type: 'checkbox' }, saveCfg), 'Mostrar siempre abierto el protocolo "Cómo se realiza"')));
  m.append(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Respaldo'), h('div', { class: 'small mut mb8' }, 'Los datos quedan solo en este dispositivo. Exporta un respaldo seguido y guárdalo en un lugar protegido. ' + (CFG.lastBackup ? 'Último: ' + new Date(CFG.lastBackup).toLocaleString('es-CL') + '.' : '')),
    h('div', { class: 'row' }, h('button', { class: 'btn pr', onclick: () => exportBackup() }, 'Exportar respaldo'), h('button', { class: 'btn', onclick: importBackup }, 'Importar'))));
  m.append(h('div', { class: 'card' }, h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: loadDemo }, 'Cargar paciente de ejemplo'), h('button', { class: 'btn sm dn', onclick: async () => { if (await ask('Borrar todo', 'Se eliminarán todos los pacientes de este dispositivo.', 'Borrar', true)) { for (const id of P.keys()) await DB.del(id); P.clear(); go('', true); } } }, 'Borrar todo'))));
  m.append(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Actualizar la app'), h('div', { class: 'small mut mb8' }, 'Si subiste una versión nueva a GitHub y aquí abajo sigue la anterior, toca este botón. Tus pacientes y datos no se borran.'),
    h('button', { class: 'btn full', onclick: async () => { toast('Buscando la versión nueva…'); try { const r = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (r) await r.update(); const ks = await caches.keys(); await Promise.all(ks.filter(k => k.startsWith('traumakine-')).map(k => caches.delete(k))); } catch (e) { } setTimeout(() => location.reload(), 600); } }, '⟳ Buscar actualización')));
  m.append(h('div', { class: 'small mut center' }, `TraumaKine v0.2 · ${PATS.length - 1} condiciones · ${Object.keys(TESTS).length} tests · ${EX.length} ejercicios`, h('br'), 'Herramienta de apoyo: no reemplaza el juicio clínico ni las guías originales.'));
}
async function exportBackup(list) {
  flush(); const pts = Array.isArray(list) ? list : [...P.values()];
  const data = JSON.stringify(Object.assign({ app: 'traumakine', v: 1, at: new Date().toISOString(), patients: pts }, Array.isArray(list) ? {} : { rut: (CFG.casaRut || []), cen: (CFG.cenRut || []), rev: (CFG.rev || {}) }));
  const name = 'traumakine-' + (Array.isArray(list) ? initials(pts[0].d.nombre) + '-' : 'respaldo-') + today() + '.json';
  const file = new File([data], name, { type: 'application/json' });
  try { if (navigator.canShare && navigator.canShare({ files: [file] }) && /Android|iPhone|iPad/i.test(navigator.userAgent)) { await navigator.share({ files: [file] }); } else throw 0; }
  catch (e) { if (e && e.name === 'AbortError') return; const a = h('a', { href: URL.createObjectURL(file), download: name }); document.body.append(a); a.click(); setTimeout(() => a.remove(), 1500); }
  if (!Array.isArray(list)) { CFG.lastBackup = Date.now(); saveCfg(); }
  toast('Respaldo generado');
}
function importBackup() {
  const i = h('input', { type: 'file', accept: '.json,application/json' });
  i.onchange = async () => { try { const j = JSON.parse(await i.files[0].text()); if (j.app !== 'traumakine') throw new Error('No es un respaldo de TraumaKine'); if (Array.isArray(j.rut) && j.rut.length && typeof rutMerge === 'function') rutMerge(j.rut); if (Array.isArray(j.cen) && j.cen.length) { const own = CFG.cenRut || []; j.cen.forEach(r => { if (r && r.id && Array.isArray(r.b)) { const i = own.findIndex(x => x.id === r.id); i >= 0 ? own[i] = r : own.push(r); } }); CFG.cenRut = own; saveCfg(); } if (j.rev && typeof j.rev === 'object') { CFG.rev = Object.assign({}, j.rev, CFG.rev || {}); saveCfg(); } let n = 0; for (const p of j.patients) { const ex = P.get(p.id); if (!ex || (p.updatedAt || 0) > (ex.updatedAt || 0)) { P.set(p.id, p); await DB.put(p); n++; } } toast(n + ' pacientes importados'); render(); } catch (e) { modal('No se pudo importar', h('p', null, e.message), [{ l: 'OK', v: true }]); } };
  i.click();
}
/* ================= inicio ================= */
(async () => {
  await DB.open(); try { CFG = (await DB.get('cfg')) || {}; } catch (e) { CFG = {}; }
  try { (await DB.all()).forEach(p => P.set(p.id, p)); } catch (e) { }
  route();
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  window.addEventListener('pagehide', flush);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
})();
