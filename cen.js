/* TraumaKine · v1.18: tamizaje previo al ejercicio, revisión clínica propia y sesiones en el centro sin datos del paciente. */
'use strict';

/* ---------- tamizaje ACSM 2015 (tarjeta reutilizable) ---------- */
function tzCard(t, onCh, o) {
  o = o || {}; const box = h('details', { class: 'card det tz' }); const res = h('div');
  const r0 = tzEval(t);
  const sum = h('summary', null, h('b', null, 'Tamizaje antes del ejercicio'), h('span', { class: 'small mut' }, r0 ? ' · ' + r0.h : ' · pendiente'));
  if (o.open || (r0 && r0.c !== 'ok')) box.open = true;
  const paint = () => { const r = tzEval(t); res.innerHTML = ''; sum.lastChild.textContent = r ? ' · ' + r.h : ' · pendiente';
    if (!r) { res.append(h('div', { class: 'small mut mt6' }, 'Responde las tres preguntas para ver la recomendación.')); return; }
    res.append(h('div', { class: 'sem ' + r.c + ' mt6' }, h('b', null, r.h), h('div', null, r.s)));
    if (r.int && o.onSoft) res.append(h('button', { class: 'btn sm mt6', onclick: o.onSoft }, 'Usar intensidad suave en el plan'));
  };
  const ch = () => { onCh && onCh(); paint(); };
  box.append(sum,
    h('div', { class: 'small mut' }, 'Algoritmo del ACSM (2015). Para tu decisión: no se imprime ni se guarda con el paciente.'),
    h('div', { class: 'lbl mt12' }, '1. ¿Hace ejercicio regularmente? (≥ 30 min de intensidad moderada, ≥ 3 días por semana, en los últimos 3 meses)'),
    chips([['si', 'Sí'], ['no', 'No']], v => t.re === v, v => { t.re = v; ch(); }),
    h('div', { class: 'lbl mt12' }, '2. ¿Enfermedad cardiovascular, metabólica o renal conocida?'),
    h('div', { class: 'hint' }, 'Cardiopatía, ACV u otra enfermedad cerebrovascular, enfermedad arterial periférica, diabetes tipo 1 o 2, enfermedad renal. La hipertensión sola no cuenta en este algoritmo.'),
    chips([['si', 'Sí'], ['no', 'No']], v => t.en === v, v => { t.en = v; ch(); }),
    o.hint ? h('div', { class: 'hint' }, o.hint) : '',
    h('div', { class: 'lbl mt12' }, '3. Signos o síntomas sugerentes'),
    chips([['__', 'Ninguno']].concat(TZ_SIG.map(s => [s, s])), v => v === '__' ? !!t.sn && !(t.ss || []).length : (t.ss || []).includes(v), v => { if (v === '__') { t.ss = []; t.sn = true; } else { t.ss = t.ss || []; const i = t.ss.indexOf(v); i >= 0 ? t.ss.splice(i, 1) : t.ss.push(v); t.sn = false; } ch(); }, 'wrap'),
    res, h('div', { class: 'small mut mt6' }, 'El tamizaje no reemplaza los criterios para no iniciar la sesión del día (PA, FC, SpO₂, síntomas).'));
  paint(); return box;
}

/* ---------- revisión clínica propia (tests y rutinas) ---------- */
const revGet = k => (CFG.rev || {})[k];
function revSet(k, v) { CFG.rev = CFG.rev || {}; if (v) CFG.rev[k] = v; else delete CFG.rev[k]; saveCfg(); }
function revBox(k) {
  const box = h('div', { class: 'revbox' });
  const draw = () => { box.innerHTML = ''; const r = revGet(k);
    const cb = h('input', { type: 'checkbox' }); cb.checked = !!r; cb.onchange = () => { revSet(k, cb.checked ? { f: today(), n: (r && r.n) || '' } : null); draw(); };
    box.append(h('label', { class: 'row small' }, cb, h('b', null, r ? 'Revisado por mí · ' + fmtD(r.f) : 'Marcar como revisado por mí')));
    if (r) { const ni = h('input', { type: 'text', placeholder: 'Nota de revisión (p. ej.: corte del centro, fuente, cambio)', value: r.n || '' }); ni.oninput = () => { r.n = ni.value; CFG.rev[k] = r; saveCfg(); }; box.append(ni); }
  };
  draw(); return box;
}
function revStats() {
  const tk = Object.keys(TESTS), rk = CASA_RUT.map(r => r.id), ck = CEN_RUT.map(r => r.id);
  const c = (arr, p) => arr.filter(id => revGet(p + id)).length;
  return { t: [c(tk, 't:'), tk.length], r: [c(rk, 'r:'), rk.length], c: [c(ck, 'c:'), ck.length] };
}
function revModal() {
  const s = revStats(); let tab = 't'; const body = h('div'); const list = h('div', { class: 'plist' });
  const draw = () => { list.innerHTML = '';
    const rows = tab === 't' ? Object.keys(TESTS).map(id => ({ k: 't:' + id, n: TESTS[id].n, go: () => testModal(null, id) }))
      : tab === 'r' ? CASA_RUT.map(r => ({ k: 'r:' + r.id, n: (PAT[r.pat] ? PAT[r.pat].n.split(' (')[0] + ' · ' : '') + r.n, go: () => rutInfo(r, 'r') }))
      : CEN_RUT.map(r => ({ k: 'c:' + r.id, n: (PAT[r.pat] ? PAT[r.pat].n.split(' (')[0] + ' · ' : 'General · ') + r.n, go: () => rutInfo(r, 'c') }));
    rows.sort((a, b) => (revGet(a.k) ? 1 : 0) - (revGet(b.k) ? 1 : 0));
    rows.forEach(x => { const r = revGet(x.k); list.append(h('button', { class: 'trow', onclick: async () => { await x.go(); draw(); } }, h('span', { class: 'grow' }, x.n, r && r.n ? h('div', { class: 'small mut' }, r.n) : null), h('span', { class: 'tag ' + (r ? 'ok' : 'mu') }, r ? '✓ ' + fmtD(r.f) : 'Pendiente'))); });
  };
  body.append(h('div', { class: 'small mut' }, 'Marca lo que ya revisaste y anota tus ajustes. Lo pendiente aparece primero.'),
    chips([['t', `Tests ${s.t[0]}/${s.t[1]}`], ['r', `Rutinas casa ${s.r[0]}/${s.r[1]}`], ['c', `Sesiones centro ${s.c[0]}/${s.c[1]}`]], v => tab === v, v => { tab = v; draw(); }, 'scroll'), list);
  draw(); return modal('Revisión clínica', body, [{ l: 'Cerrar', v: true }], 'tall');
}
function rutInfo(r, kind) {
  const body = h('div', null, h('div', { class: 'small mut' }, [PAT[r.pat] ? PAT[r.pat].n.split(' (')[0] : 'General', r.obj, r.lv ? NIVELES[r.lv[0]] + ' a ' + NIVELES[r.lv[1]].toLowerCase() : ''].filter(Boolean).join(' · ')),
    r.nota ? h('div', { class: 'banner mt6' }, h('div', null, h('b', null, 'Nota: '), r.nota)) : null,
    r.pc ? h('div', { class: 'small mt6' }, h('b', null, 'Progresión: '), r.pc) : null,
    kind === 'r' ? r.x.map((e, i) => h('div', { class: 'small mt6' }, (i + 1) + '. ' + (CASA[e.id] ? CASA[e.id].n : e.id) + ' · ' + (e.d || (CASA[e.id] || {}).d || ''))) :
      r.b.map(b => [h('div', { class: 'gl' }, b.t), b.x.map(x => { const e = EX.find(y => y.id === x.ex); return e ? h('div', { class: 'small' }, '• ' + e.n + ' · ' + (x.n || e.meta.n) + ' ' + (x.u || e.meta.u)) : null; })]),
    h('div', { class: 'mt12' }, revBox((kind === 'r' ? 'r:' : 'c:') + r.id)));
  return modal(r.n, body, [{ l: 'Cerrar', v: true }], 'tall');
}

/* ---------- sesiones en el centro (sin paciente) ---------- */
let CQ = { pt: '', obj: '' }, CSN = null;
const CSN_KEY = 'tk_cen_draft';
function csLoad() { if (CSN) return CSN; try { CSN = JSON.parse(localStorage.getItem(CSN_KEY) || 'null'); } catch (e) { CSN = null; } return CSN; }
function csSave() { try { CSN ? localStorage.setItem(CSN_KEY, JSON.stringify(CSN)) : localStorage.removeItem(CSN_KEY); } catch (e) { } }
const cenOwn = () => CFG.cenRut || (CFG.cenRut = []);
const cenAll = () => cenOwn().map(r => Object.assign({ own: true }, r)).concat(CEN_RUT);
function cenItems(r) { const out = []; r.b.forEach(b => b.x.forEach(x => { const e = EX.find(y => y.id === x.ex); if (!e) return; const it = makeItem(e); if (x.n) it.meta = { n: x.n, u: x.u || e.meta.u }; it.blk = b.t; out.push(it); })); return out; }
function cenStart(r) { CSN = { rt: r.id, rn: r.n, pat: r.pat || '', step: 'antes', items: cenItems(r), t0: null, pre: { sint: [] }, tz: {}, post: {} }; csSave(); render(); }
function cenView(r) {
  const body = h('div', null,
    h('div', { class: 'small mut' }, [PAT[r.pat] ? PAT[r.pat].n.split(' (')[0] : 'General', r.obj, r.lv ? NIVELES[r.lv[0]] + ' a ' + NIVELES[r.lv[1]].toLowerCase() : '', r.dur ? r.dur + ' min' : ''].filter(Boolean).join(' · ')),
    r.nota ? h('div', { class: 'banner mt6' }, h('div', null, h('b', null, 'Para el profesional: '), r.nota)) : null,
    r.b.map(b => [h('div', { class: 'gl' }, b.t), b.x.map(x => { const e = EX.find(y => y.id === x.ex); if (!e) return null; return h('div', { class: 'row hpi', onclick: () => exModal(e) }, pic(e.id, 'sm'), h('div', { class: 'grow' }, h('div', { class: 'nm' }, e.n), h('div', { class: 'small mut' }, 'Meta: ' + (x.n || e.meta.n) + ' ' + (x.u || e.meta.u) + ' · ' + e.dosis))); })]),
    revGet('c:' + r.id) ? h('div', { class: 'small mt6' }, '✓ Revisada por ti · ' + fmtD(revGet('c:' + r.id).f)) : null,
    h('div', { class: 'small mut mt6' }, 'Recuerda revisar dosis, banderas rojas y contraindicaciones.'));
  const bt = [{ l: 'Cerrar', v: null }]; if (r.own) bt.push({ l: 'Borrar', v: 'del' }); bt.push({ l: '▶ Iniciar sesión', c: 'pr', v: 'go' });
  modal(r.n, body, bt, 'tall').then(async v => {
    if (v === 'del') { if (await ask('Borrar sesión', '¿Borrar "' + r.n + '"?', 'Borrar', true)) { CFG.cenRut = cenOwn().filter(x => x.id !== r.id); saveCfg(); render(); } }
    if (v === 'go') { if (CSN && CSN.items.length && !(await ask('Nueva sesión', 'Hay una sesión en curso. ¿Reemplazarla?', 'Reemplazar'))) return; cenStart(r); }
  });
}
function cenPick(onPick) {
  let q = '', dom = ''; const list = h('div', { class: 'plist' }); const pt = CSN && CSN.pat && PAT[CSN.pat];
  const draw = () => { list.innerHTML = ''; EX.filter(e => (!dom || e.dom === dom) && (!q || (e.n + ' ' + e.desc).toLowerCase().includes(q)) && (!pt || !e.pat || e.pat.some(t => pt.tags.includes(t)))).slice(0, 80).forEach(e => list.append(h('button', { class: 'trow', onclick: () => { onPick(e); closeTop(); } }, pic(e.id, 'sm'), h('span', { class: 'grow' }, e.n, h('div', { class: 'small mut' }, DOMS[e.dom] + ' · ' + e.dosis))))); };
  const si = h('input', { class: 'search', type: 'search', placeholder: 'Buscar ejercicio' }); si.oninput = () => { q = si.value.toLowerCase(); draw(); };
  const ds = h('select', null, h('option', { value: '' }, 'Todos los dominios'), Object.entries(DOMS).map(([k, v]) => h('option', { value: k }, v))); ds.onchange = () => { dom = ds.value; draw(); };
  draw(); modal('Agregar ejercicio', h('div', null, si, h('div', { class: 'mt6' }, ds), list), [], 'tall');
}
function vCen(app) {
  csLoad();
  app.append(topbar('Sesión en el centro', CSN ? CSN.rn : 'Rutinas de sesión sin datos del paciente', CSN ? null : 'lib', CSN ? h('button', { class: 'btn sm', onclick: async () => { if (await ask('Salir de la sesión', 'Se descarta la sesión en curso (no tiene datos del paciente).', 'Salir')) { CSN = null; csSave(); render(); } } }, 'Salir') : null));
  const m = h('main'); app.append(m);
  if (!CSN) return cenLib(m);
  const steps = [['antes', '1 Antes'], ['sesion', '2 Sesión'], ['cierre', '3 Cierre']];
  m.append(h('div', { class: 'steps' }, steps.map(([k, l]) => h('button', { class: 'st' + (CSN.step === k ? ' on' : ''), onclick: () => { CSN.step = k; csSave(); render(); window.scrollTo(0, 0); } }, l))));
  ({ antes: cenAntes, sesion: cenRun, cierre: cenCierre })[CSN.step](m);
}
function cenLib(m) {
  const c = h('div', { class: 'card' }); m.append(c);
  const ps = h('select', null, h('option', { value: '' }, 'Todas las patologías'), PATS.filter(x => x.id !== 'otra').map(x => h('option', { value: x.id }, x.n.split(' (')[0]))); ps.value = CQ.pt;
  ps.onchange = () => { CQ.pt = ps.value; CQ.obj = ''; render(); };
  c.append(h('div', { class: 'small mut' }, 'Elige una sesión de partida. Se ejecuta con conteo de repeticiones y tiempo, sin crear un paciente. Al cerrar puedes copiar un resumen para tu evolución y llevar los ejercicios al plan para la casa.'), h('div', { class: 'mt6' }), ps);
  let L = cenAll().filter(r => !CQ.pt || !r.pat || r.pat === CQ.pt);
  const objs = [...new Set(L.map(r => r.obj).filter(Boolean))];
  if (objs.length > 1) c.append(h('div', { class: 'mt6' }), chips([['', 'Todos']].concat(objs.map(o => [o, o])), v => CQ.obj === v, v => { CQ.obj = v; render(); }, 'scroll'));
  if (CQ.obj) L = L.filter(r => r.obj === CQ.obj);
  L.sort((a, b) => ((b.pat === CQ.pt) - (a.pat === CQ.pt)) || ((b.own ? 1 : 0) - (a.own ? 1 : 0)));
  if (!L.length) c.append(h('div', { class: 'empty' }, 'No hay sesiones para esta patología.'));
  L.forEach(r => { const n = r.b.reduce((a, b) => a + b.x.length, 0); c.append(h('div', { class: 'pi', onclick: () => cenView(r) }, h('div', { class: 'grow' }, h('div', { class: 'nm' }, (r.own ? '★ ' : '') + r.n), h('div', { class: 'mt' }, [PAT[r.pat] ? PAT[r.pat].n.split(' (')[0] : 'General', r.obj, (r.dur || 45) + ' min', n + ' ejercicios'].filter(Boolean).join(' · '))), h('span', { class: 'tag' + (r.own ? '' : ' mu') }, r.own ? 'Mía' : 'Base'))); });
  m.append(h('button', { class: 'btn full', onclick: () => { CSN = { rt: '', rn: 'Sesión libre', pat: CQ.pt, step: 'antes', items: [], t0: null, pre: { sint: [] }, tz: {}, post: {} }; csSave(); render(); } }, '+ Sesión libre (elegir ejercicios)'));
}
function cenAntes(m) {
  const pre = CSN.pre; const out = h('div');
  const upd = () => { csSave(); const r = safety({ d: {}, id: '' }, pre); out.innerHTML = ''; out.append(r.stop.length ? h('div', { class: 'sem dn' }, h('b', null, 'No iniciar'), r.stop.map(x => h('div', null, '• ' + x))) : h('div', { class: 'sem ok' }, h('b', null, 'Puede iniciar'), r.warn.map(x => h('div', { class: 'small' }, x)))); };
  const vi = (k, l) => field(l, inp(pre, k, { inputmode: 'decimal' }, upd));
  m.append(tzCard(CSN.tz, csSave, {}));
  const c = h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Signos de reposo (no se guardan)'), h('div', { class: 'grid4' }, vi('pas', 'PAS'), vi('pad', 'PAD'), vi('fc', 'FC'), vi('spo2', 'SpO₂ %')), vi('gli', 'Glicemia (si tiene diabetes)'),
    h('div', { class: 'lbl mt12' }, 'Síntomas hoy (cualquiera = no iniciar)'), chips(['Dolor torácico', 'Fiebre', 'Déficit neurológico nuevo', 'Sospecha de TVP/TEP', 'Disnea de reposo'], v => pre.sint.includes(v), v => { const i = pre.sint.indexOf(v); i >= 0 ? pre.sint.splice(i, 1) : pre.sint.push(v); upd(); }, 'wrap'), out);
  m.append(c); upd();
  m.append(cenCom()); { const a = afCard(CSN.pat, CSN.ci || (CSN.ci = []), () => CSN.cm || [], CSN.af || (CSN.af = []), csSave); if (a) m.append(a); }
  const pt = PAT[CSN.pat]; if (pt && pt.prec && pt.prec.length) m.append(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Precauciones · ' + pt.n.split(' (')[0]), pt.prec.map(x => h('div', { class: 'li wn' }, x))));
  m.append(h('button', { class: 'btn pr full', onclick: () => { CSN.step = 'sesion'; CSN.t0 = CSN.t0 || Date.now(); csSave(); render(); window.scrollTo(0, 0); } }, 'Continuar a la sesión →'));
}
function cenRun(m) {
  if (!CSN.t0) { CSN.t0 = Date.now(); csSave(); }
  const tot = h('div', { class: 'tots' }); const hdr = h('div', { class: 'runhdr' }, h('div', { class: 'row sb' }, h('div', null, h('div', { class: 'k' }, 'Tiempo'), h('div', { class: 'clock', id: 'clk' }, '0:00')), tot)); m.append(hdr);
  const drawTot = () => { const t = sessionTotals(CSN); tot.innerHTML = ''; tot.append(h('div', null, h('b', null, t.pasos), h('span', null, 'pasos')), h('div', null, h('b', null, t.rep), h('span', null, 'rep')), h('div', null, h('b', null, CSN.items.filter(i => i.done).length + '/' + CSN.items.length), h('span', null, 'hechos'))); };
  drawTot(); const cards = []; let blk = null;
  CSN.items.forEach((it, idx) => {
    if (it.blk && it.blk !== blk) { blk = it.blk; m.append(h('div', { class: 'gl' }, blk)); }
    const e = EX.find(x => x.id === it.ex) || {}; const timed = it.meta.u === 'min' || it.meta.u === 's'; const target = it.meta.u === 'min' ? it.meta.n * 60 : it.meta.n;
    const val = h('div', { class: 'cnt' }); const bar = h('i');
    const paint = () => { const cur = timed ? it.time : it.count; val.textContent = timed ? `${mmss(it.time)} / ${it.meta.u === 'min' ? it.meta.n + ':00' : mmss(it.meta.n)}` : `${it.count} / ${it.meta.n} ${it.meta.u}`; bar.style.width = Math.min(100, cur / (target || 1) * 100) + '%'; };
    const add = n => { it.count = Math.max(0, it.count + n); if (navigator.vibrate) try { navigator.vibrate(8); } catch (er) { } paint(); drawTot(); csSave(); };
    let ctr;
    if (timed) { const pb = h('button', { class: 'btn big' + (it._run ? ' on' : '') }, ico(it._run ? 'pause' : 'play'), it._run ? 'Pausa' : 'Iniciar');
      pb.onclick = () => { if (it._run) { it.time += (Date.now() - it._run) / 1000; it._run = null; } else { CSN.items.forEach(x => { if (x._run) { x.time += (Date.now() - x._run) / 1000; x._run = null; } }); it._run = Date.now(); } csSave(); render(); };
      ctr = h('div', { class: 'ctr' }, pb, h('button', { class: 'btn', onclick: () => { it.time = Math.max(0, it.time - 30); paint(); csSave(); } }, '−30 s'), h('button', { class: 'btn', onclick: () => { it.time += 60; paint(); csSave(); } }, '+1 min')); }
    else ctr = h('div', { class: 'ctr' }, h('button', { class: 'btn', onclick: () => add(-1) }, '−1'), h('button', { class: 'btn big pr', onclick: () => add(1) }, '+1'), h('button', { class: 'btn', onclick: () => add(5) }, '+5'), h('button', { class: 'btn', onclick: () => add(10) }, '+10'));
    const mt = h('input', { type: 'number', inputmode: 'numeric', value: it.meta.n, 'aria-label': 'Meta', style: 'width:5.5em' }); mt.oninput = () => { const v = num(mt.value); if (v) { it.meta.n = v; paint(); csSave(); } };
    const borg = h('select', null, h('option', { value: '' }, 'Borg'), [...Array(15).keys()].map(k => h('option', { value: k + 6 }, 'Borg ' + (k + 6)))); borg.value = it.borg; borg.onchange = () => { it.borg = borg.value; csSave(); };
    const asis = h('select', null, h('option', { value: '' }, 'Asistencia'), ASIS.map(a => h('option', { value: a }, a))); asis.value = it.asis; asis.onchange = () => { it.asis = asis.value; csSave(); };
    const how = h('details', { class: 'how' }, h('summary', null, 'Cómo hacerlo'), h('div', { class: 'small' }, e.desc), e.prog ? h('div', { class: 'small mt6' }, h('b', null, 'Progresar: '), e.prog) : null, e.reg ? h('div', { class: 'small' }, h('b', null, 'Regresar: '), e.reg) : null);
    const card = h('div', { class: 'rcard' + (it._run ? ' running' : '') + (it.done ? ' done' : '') },
      h('div', { class: 'row sb' }, pic(it.ex, 'sm'), h('div', { class: 'grow' }, h('div', { class: 'small mut' }, (idx + 1) + ' · ' + DOMS[it.dom]), h('div', { class: 'en' }, it.n)),
        h('button', { class: 'chk' + (it.done ? ' on' : ''), 'aria-label': 'Marcar hecho', onclick: () => { it.done = !it.done; csSave(); render(); } }, '✓'),
        h('button', { class: 'x', 'aria-label': 'Quitar', onclick: () => { CSN.items.splice(idx, 1); csSave(); render(); } }, '×')),
      h('div', { class: 'small mut' }, it.dosis), h('div', { class: 'pbar' }, bar), val, ctr, h('div', { class: 'row small mt6' }, 'Meta:', mt, it.meta.u), h('div', { class: 'grid2 mt6' }, borg, asis), how);
    cards.push({ it, paint }); paint(); m.append(card);
  });
  if (!CSN.items.length) m.append(h('div', { class: 'empty' }, 'Agrega ejercicios para empezar.'));
  m.append(h('div', { class: 'row mt12' }, h('button', { class: 'btn', onclick: () => cenPick(e => { CSN.items.push(makeItem(e)); csSave(); render(); }) }, '+ Ejercicio'),
    h('button', { class: 'btn pr grow', onclick: () => { CSN.items.forEach(x => { if (x._run) { x.time += (Date.now() - x._run) / 1000; x._run = null; } }); CSN.step = 'cierre'; csSave(); render(); window.scrollTo(0, 0); } }, 'Terminar →')));
  m.append(h('details', { class: 'card det' }, h('summary', null, 'Detener el ejercicio si…'), STOP.map(x => h('div', { class: 'li dn' }, x))));
  stopTick(); tick = setInterval(() => { const c = $('#clk'); if (c) c.textContent = mmss((Date.now() - (CSN.t0 || Date.now())) / 1000); cards.forEach(({ it, paint }) => { if (it._run) { const b = it.time; it.time = b + (Date.now() - it._run) / 1000; paint(); it.time = b; } }); }, 1000);
}
function cenSummary() {
  const t = sessionTotals(CSN); const mins = CSN.t0 ? Math.round(((CSN.t1 || Date.now()) - CSN.t0) / 60000) : 0; const po = CSN.post || {};
  const L = ['Sesión: ' + CSN.rn + (mins ? ' · ' + mins + ' min' : ''), 'Totales: ' + [t.pasos ? t.pasos + ' pasos' : '', t.rep ? t.rep + ' repeticiones' : '', t.min >= 1 ? Math.round(t.min) + ' min con tiempo' : ''].filter(Boolean).join(', ')];
  CSN.items.filter(i => i.count || i.time || i.done).forEach(i => L.push('- ' + i.n + ': ' + (i.meta.u === 'min' || i.meta.u === 's' ? mmss(i.time) : i.count + ' ' + i.meta.u) + (i.borg ? ', Borg ' + i.borg : '') + (i.asis ? ', ' + i.asis.toLowerCase() : '')));
  (CSN.af || []).forEach(a => L.push('- ' + AF[a.id].n + (a.nota ? ': ' + a.nota : '')));
  if (po.borg) L.push('Borg de la sesión: ' + po.borg); if (po.ev && po.ev !== 'Ninguno') L.push('Evento: ' + po.ev); if (po.nota) L.push(po.nota);
  return L.join('\n');
}
function cenCierre(m) {
  CSN.post = CSN.post || {}; const po = CSN.post; if (!CSN.t1) { CSN.t1 = Date.now(); csSave(); }
  const t = sessionTotals(CSN);
  m.append(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Resumen de la práctica'), h('div', { class: 'stat' }, h('div', null, h('b', null, t.pasos), h('span', null, 'pasos')), h('div', null, h('b', null, t.rep), h('span', null, 'repeticiones')), h('div', null, h('b', null, Math.round(t.min)), h('span', null, 'min con tiempo'))),
    t.eess ? h('div', { class: 'small mut mt6' }, ``) : null));
  const bs = h('select', null, h('option', { value: '' }, '—'), [...Array(15).keys()].map(k => h('option', { value: k + 6 }, k + 6))); bs.value = po.borg || ''; bs.onchange = () => { po.borg = bs.value; csSave(); };
  const evs = h('select', null, ['Ninguno', 'Caída', 'Mareo / presíncope', 'Dolor', 'Fatiga excesiva', 'Otro'].map(o => h('option', { value: o }, o))); evs.value = po.ev || 'Ninguno'; evs.onchange = () => { po.ev = evs.value; csSave(); };
  const ta = h('textarea', { rows: 3, placeholder: 'Respuesta, ajustes para la próxima sesión (sin datos personales)…' }); ta.value = po.nota || ''; ta.oninput = () => { po.nota = ta.value; csSave(); };
  m.append(h('div', { class: 'card' }, h('div', { class: 'grid2' }, field('Borg de la sesión (6–20)', bs), field('Evento adverso', evs)), field('Observaciones', ta),
    h('button', { class: 'btn full mt6', onclick: () => { const txt = cenSummary(); (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Resumen copiado: pégalo en tu evolución'), () => modal('Resumen', h('textarea', { rows: 12, class: 'full' }, txt), [{ l: 'Cerrar', v: true }])); } }, 'Copiar resumen para la evolución')));
  const home = [...new Set(CSN.items.map(i => i.ex))].filter(id => CASA[id]);
  m.append(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Seguir en la casa'), h('div', { class: 'small mut' }, home.length + ' de estos ejercicios tienen versión para la casa.'),
    h('button', { class: 'btn pr full mt6', disabled: !home.length || null, onclick: () => { const done = CSN.items.filter(i => (i.done || i.count || i.time) && CASA[i.ex]).map(i => i.ex); const ids = (done.length ? done : home).slice(0, 6); const pt = CSN.pat; openHomePlan(ids, '', null); HP.pt = pt; hpSave(); } }, '🏠 Llevar al plan para la casa')));
  m.append(h('div', { class: 'row' }, h('button', { class: 'btn', onclick: async () => {
    const o = { n: CSN.rn && CSN.rt && !cenOwn().some(x => x.id === CSN.rt) ? CSN.rn + ' (mi versión)' : CSN.rn || '', obj: '', pat: CSN.pat || '' };
    const sp = h('select', null, h('option', { value: '' }, 'General'), PATS.filter(x => x.id !== 'otra').map(x => h('option', { value: x.id }, x.n.split(' (')[0]))); sp.value = o.pat; sp.onchange = () => { o.pat = sp.value; };
    const r = await modal('Guardar como mi sesión', h('div', null, field('Nombre', inp(o, 'n')), field('Patología', sp), field('Objetivo', inp(o, 'obj', { list: 'objl2' })), h('datalist', { id: 'objl2' }, OBJS.map(x => h('option', { value: x }))), h('div', { class: 'small mut' }, 'Se guardan los ejercicios y sus metas, sin datos del paciente.')), [{ l: 'Cancelar', v: null }, { l: 'Guardar', c: 'pr', v: true }]);
    if (!r || !o.n.trim()) return; const blocks = []; CSN.items.forEach(i => { const t = i.blk || 'Principal'; let b = blocks.find(x => x.t === t); if (!b) blocks.push(b = { t, x: [] }); b.x.push({ ex: i.ex, n: i.meta.n, u: i.meta.u }); });
    const own = cenOwn(); const ex = own.find(x => x.id === CSN.rt); const R2 = { id: ex ? ex.id : 'cu' + Date.now(), n: o.n.trim(), pat: o.pat, obj: o.obj.trim(), lv: (ex && ex.lv) || [0, 5], dur: 45, b: blocks, nota: (ex && ex.nota) || '' };
    if (ex) Object.assign(ex, R2); else own.push(R2); CFG.cenRut = own; saveCfg(); CSN.rt = R2.id; CSN.rn = R2.n; csSave(); toast('Sesión guardada en "Mías"');
  } }, 'Guardar como mi sesión'), h('button', { class: 'btn pr grow', onclick: () => { CSN = null; csSave(); toast('Sesión terminada'); render(); } }, 'Terminar')));
}
