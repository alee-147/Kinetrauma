/* TraumaKine · fases con criterios, semáforo de carga, registro de carga, guía e inclinómetro (v0.1) */
'use strict';
const NOTA_IA = 'Apoyo a la decisión: verifica dosis, contraindicaciones y la indicación del cirujano.';
/* ================= fases ================= */
const semanas = p => { if (!p.d.fechaEvento) return null; const w = (Date.now() - new Date(p.d.fechaEvento + 'T12:00')) / 6048e5; return isNaN(w) || w < -0.2 ? null : Math.max(0, w); };
function fasePorTiempo(p) { const w = semanas(p), F = patOf(p).f; if (w == null || !F.every(f => f.s)) return 0; let i = 0; F.forEach((f, k) => { if (w >= f.s[0]) i = k; }); return i; }
function faseOf(p) { const F = patOf(p).f; const i = Math.min(F.length - 1, p.fase && p.fase.pat === p.d.pat ? p.fase.i : 0); return { i, f: F[i], n: F.length, F }; }
function setFase(p, i, why) { p.fase = { pat: p.d.pat, i, f: today() }; (p.faseH = p.faseH || []).push({ pat: p.d.pat, i, f: today(), why: why || '' }); save(p); }
const OPS = { '<=': (a, b) => a <= b, '<': (a, b) => a < b, '>=': (a, b) => a >= b, '>': (a, b) => a > b };
const critKey = (p, i, c) => p.d.pat + ':' + i + ':' + c;
/* estado de un criterio: automático desde el último test, manual con casilla */
function critEst(p, i, c, L) {
  if (Array.isArray(c)) { const m = L[c[1]]; if (!m || typeof m.v !== 'number') return { auto: true, ok: null, t: c[1] }; return { auto: true, ok: OPS[c[2]](m.v, c[3]), t: c[1], v: fmtVal(c[1], m), f: m.fecha }; }
  return { auto: false, ok: !!(p.crk || {})[critKey(p, i, c)] };
}
const critTxt = c => Array.isArray(c) ? c[0] : c;
function critResumen(p) { const { i, f } = faseOf(p), L = latestAll(p); const e = f.cr.map(c => critEst(p, i, c, L)); return { ok: e.filter(x => x.ok).length, n: e.length, e }; }
const nivelOf = p => faseOf(p).f.lv;
const hrZone = p => { const { i, f } = faseOf(p); return { txt: `Fase ${i + 1}: ${f.ca}`, lo: null }; };

function faseBar(p) {
  const { i, F } = faseOf(p); return h('div', { class: 'fbar', role: 'img', 'aria-label': `Fase ${i + 1} de ${F.length}` }, F.map((x, k) => h('i', { class: k < i ? 'p' : k === i ? 'a' : '' })));
}
function critCard(p) {
  const c = h('div', { class: 'card' });
  const draw = () => {
    const { i, f, n, F } = faseOf(p), L = latestAll(p), r = critResumen(p); c.innerHTML = '';
    c.append(h('div', { class: 'row sb' }, h('div', { class: 'ct' }, i < n - 1 ? 'Criterios para avanzar' : 'Criterios de alta'), h('span', { class: 'tag ' + (r.ok === r.n ? 'ok' : 'mu') }, r.ok + '/' + r.n)));
    f.cr.forEach(x => { const e = critEst(p, i, x, L);
      if (e.auto) c.append(h('button', { class: 'trow', onclick: () => testModal(p, e.t).then(render) }, h('span', { class: 'cbx ' + (e.ok ? 'ok' : e.ok === false ? 'no' : '') }, e.ok ? '✓' : e.ok === false ? '✗' : ''), h('span', { class: 'grow' }, critTxt(x), h('span', { class: 'small mut', style: 'display:block' }, e.v ? 'Último: ' + e.v + ' · ' + fmtD(e.f) : 'Sin medir')), h('span', { class: 'tag mu' }, 'Medir')));
      else c.append(h('button', { class: 'trow', 'aria-pressed': e.ok ? 'true' : 'false', onclick: () => { p.crk = p.crk || {}; const k = critKey(p, i, x); p.crk[k] ? delete p.crk[k] : p.crk[k] = today(); save(p); draw(); } }, h('span', { class: 'cbx ' + (e.ok ? 'ok' : '') }, e.ok ? '✓' : ''), h('span', { class: 'grow' }, critTxt(x)))); });
    const w = semanas(p); const nx = F[i + 1];
    if (nx) {
      const antes = patOf(p).tipo === 'post' && nx.s && w != null && w < nx.s[0];
      if (antes) c.append(h('div', { class: 'li wn mt12' }, `Semana ${Math.floor(w)}: la fase siguiente suele empezar desde la semana ${nx.s[0]}. Confirma con el cirujano antes de avanzar.`));
      c.append(h('button', { class: 'btn full mt12' + (r.ok === r.n && !antes ? ' pr' : ''), onclick: async () => {
        const falta = r.n - r.ok; if ((falta || antes) && !(await ask('Avanzar de fase', [falta ? `Faltan ${falta} criterios por cumplir.` : '', antes ? 'El tiempo biológico es menor al habitual.' : '', '¿Avanzar igual a "' + nx.n + '"?'].filter(Boolean).join(' '), 'Avanzar'))) return;
        setFase(p, i + 1, falta ? 'Con ' + falta + ' criterios pendientes' : 'Criterios cumplidos'); toast('Fase ' + (i + 2) + ': ' + nx.n); render(); } }, `Avanzar a fase ${i + 2}: ${nx.n}`));
    } else if (r.ok === r.n) c.append(h('div', { class: 'sem ok' }, h('b', null, 'Cumple los criterios de alta'), h('div', null, 'Deja un plan permanente para la casa y pauta de recaída.')));
    if (i > 0) c.append(h('button', { class: 'btn sm mt6', onclick: async () => { if (await ask('Volver de fase', `Vuelve a la fase ${i}: ${F[i - 1].n}. Útil si hay una crisis o aumentó el derrame.`, 'Volver')) { setFase(p, i - 1, 'Retroceso'); render(); } } }, '← Volver a la fase anterior'));
  };
  draw(); return c;
}

/* ================= respuesta a la carga ================= */
const R24 = [['mejor', 'Mejor'], ['igual', 'Igual'], ['corto', 'Más dolor, pasó antes de 24 h'], ['largo', 'Más dolor por más de 24 h']];
const EDE = [['no', 'Sin hinchazón'], ['igual', 'Igual'], ['sube', 'Aumentó']];
function semaforo(o) {
  const d = num(o.d0); if (d == null && !o.d24 && !o.ed) return null;
  if ((d != null && d > 5) || o.d24 === 'largo' || o.ed === 'sube') return { c: 'dn', h: 'Baja la carga', s: 'Vuelve a la última dosis bien tolerada o reduce el volumen. Si se repite en dos sesiones, reevalúa.' };
  if ((d != null && d > 3) || o.d24 === 'corto') return { c: 'am', h: 'Mantén la carga', s: 'Repite la misma dosis hoy y vuelve a controlar a las 24 h.' };
  return { c: 'ok', h: 'Puedes progresar', s: 'Cambia una sola variable: repeticiones, carga, rango o velocidad.' };
}
const semBox = r => r ? h('div', { class: 'sem ' + r.c }, h('b', null, r.h), h('div', null, r.s)) : null;

/* ================= pestaña Hoy ================= */
function tHoy(m, p) {
  const pat = patOf(p), L = latestAll(p), { i, f, n } = faseOf(p), w = semanas(p);
  const open = p.ses.find(s => s.estado !== 'cerrada');
  m.append(h('div', { class: 'card hero' },
    h('div', { class: 'k' }, `Fase ${i + 1} de ${n} · ${f.t}`), h('div', { class: 'big' }, f.n), faseBar(p),
    h('div', { class: 'small mt6' }, f.ob.join(' · ')),
    w != null ? h('div', { class: 'small mut mt6' }, `Semana ${Math.floor(w)} desde ${pat.ev.toLowerCase().replace('fecha de ', '')}`) : null,
    h('button', { class: 'btn pr full mt12', onclick: () => open ? go(`s/${p.id}/${open.id}/${open.estado === 'curso' ? 'sesion' : 'antes'}`) : newSession(p) }, open ? 'Continuar sesión en curso' : 'Iniciar sesión de hoy')));
  const sug = fasePorTiempo(p);
  if (!p.fase && sug > 0) m.append(h('div', { class: 'banner' }, h('span', { class: 'grow' }, `Por el tiempo transcurrido podría estar en la fase ${sug + 1}: ${pat.f[sug].n}. Revisa los criterios antes de ubicarlo.`), h('button', { class: 'btn sm', onclick: () => { setFase(p, sug, 'Ubicación inicial'); render(); } }, 'Ubicar')));
  const alerts = [];
  [['wells', x => x.v >= 2, 'Wells ≥ 2: TVP probable. No hagas ejercicio; deriva a urgencia hoy.'], ['cauda', x => x.v >= 1, 'Signos de cauda equina: derivar a urgencia ahora.'], ['ottt', x => x.v >= 1, 'Ottawa de tobillo positivo: radiografía antes de cargar.'], ['ottr', x => x.v >= 1, 'Ottawa de rodilla positivo: radiografía antes de cargar.']].forEach(([t, fn, tx]) => { if (L[t] && typeof L[t].v === 'number' && fn(L[t])) alerts.push(tx); });
  if (L.budap) { const it = interp('budap', L.budap, p); if (it && it[1] === 'dn') alerts.push('Cumple criterios de Budapest: sospecha de SDRC, coordina con el médico.'); }
  alerts.forEach(a => m.append(h('div', { class: 'alert' }, a)));
  if (p.d.restr) m.append(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Restricciones indicadas'), h('div', { class: 'li wn' }, p.d.restr)));
  m.append(critCard(p));
  { const ck = comKeys(p); if (ck.length) m.append(h('details', { class: 'card det' }, h('summary', null, 'Comorbilidades: ' + ck.map(k => CASA_COM[k].n).join(', ')), comPro(ck, true))); }
  if (f.ev.length) m.append(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Evita en esta fase'), f.ev.map(x => h('div', { class: 'li wn' }, x))));
  const pend = pending(p).sort((a, b) => TESTS[a].min - TESTS[b].min).slice(0, 3), st = stale(p).slice(0, 1);
  if (pend.length + st.length) m.append(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Mide hoy (lo más corto primero)'), [...pend, ...st].map(t => h('button', { class: 'trow', onclick: () => testModal(p, t).then(render) }, h('span', { class: 'grow' }, TESTS[t].n), h('span', { class: 'tag ' + (st.includes(t) ? 'wn' : 'mu') }, st.includes(t) ? 'reevaluar' : '~' + TESTS[t].min + ' min')))));
  const keys = battery(p).filter(t => L[t]);
  if (keys.length) { const c = h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Resultados clave'));
    keys.slice(0, 8).forEach(t => { const it = interp(t, L[t], p), tr = trend(t, p); c.append(h('button', { class: 'res', style: 'border-width:0 0 1px;background:none', onclick: () => testModal(p, t).then(render) }, h('div', { class: 'grow' }, h('div', { class: 'rn' }, TESTS[t].n.split(' · ')[0]), it ? h('div', { class: 'small ' + it[1] }, it[0]) : null), h('div', { class: 'rv' }, fmtVal(t, L[t]).split(' (')[0], tr ? h('div', { class: 'small ' + (tr.good ? 'ok' : tr.d ? 'dn' : 'mut') }, tr.d ? (tr.good ? 'Mejora ' : 'Empeora ') + fmtN(Math.abs(tr.d), 1) : 'Sin cambio') : null))); }); m.append(c); }
  const gsum = goalsSummary(p); if (gsum) m.append(gsum);
  m.append(h('details', { class: 'card det' }, h('summary', null, 'Precauciones y banderas rojas'), [...pat.prec.map(x => h('div', { class: 'li wn' }, x)), ...pat.red.map(x => h('div', { class: 'li dn' }, '⚠ ' + x))]));
}

/* ================= pestaña Evaluación ================= */
function tEval(m, p) {
  p.perfil = p.perfil || {}; const pf = p.perfil, pat = patOf(p), fs = faseOf(p);
  if (!comKeys(p).length && !(p.d.comNo)) m.append(h('div', { class: 'banner' }, h('span', { class: 'grow' }, 'Registra las comorbilidades: ajustan consejos y seguridad de los agentes físicos.'), h('button', { class: 'btn sm', onclick: () => comModal(p).then(render) }, 'Registrar')));
  const c = h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Perfil'),
    h('div', { class: 'lbl' }, 'Lado afectado'), chips(['Derecho', 'Izquierdo', 'Bilateral'], v => pf.lado === v, v => { pf.lado = pf.lado === v ? '' : v; save(p); }),
    h('div', { class: 'lbl mt12' }, 'Demanda a la que quiere volver'), chips(['Vida diaria', 'Trabajo físico', 'Deporte recreativo', 'Deporte competitivo'], v => pf.dem === v, v => { pf.dem = pf.dem === v ? '' : v; save(p); }),
    h('div', { class: 'lbl mt12' }, 'Fase actual'), chips(fs.F.map((x, i) => [i, `${i + 1}. ${x.n}`]), v => faseOf(p).i === v, v => { setFase(p, v, 'Ajuste manual'); }, 'wrap'),
    h('div', { class: 'grid2 mt12' }, field('Ayuda técnica u órtesis', inp(pf, 'ayuda', { placeholder: 'Bastones, tobillera…' }, () => save(p))), field('Meta del paciente', inp(pf, 'meta', { placeholder: '¿Qué quiere volver a hacer?' }, () => save(p)))));
  m.append(c);
  m.append(h('button', { class: 'btn full mb8', onclick: () => reportModal(p) }, '📄 Informe de evaluación (PDF)'));
  m.append(h('button', { class: 'btn full mb8', onclick: () => { const f = faseOf(p).f; openHomePlan(f.x, CFG.priv ? initials(p.d.nombre) : (p.d.nombre || '').split(' ')[0], p); const r = CASA_RUT.find(x => x.id === p.d.pat + '-f' + (faseOf(p).i + 1)); if (r) { rutApply(HP, r); hpSave(); } } }, '🏠 Plan para la casa de esta fase'));
  const L = latestAll(p), bat = battery(p), done = bat.filter(t => L[t]).length;
  const b = h('div', { class: 'card' }, h('div', { class: 'row sb' }, h('div', { class: 'ct' }, 'Batería sugerida'), h('span', { class: 'tag' }, done + '/' + bat.length)), h('div', { class: 'bar' }, h('i', { style: `width:${bat.length ? done / bat.length * 100 : 0}%` })));
  const groups = {}; bat.forEach(t => (groups[TESTS[t].dom] = groups[TESTS[t].dom] || []).push(t));
  Object.entries(groups).forEach(([g, ts]) => { b.append(h('div', { class: 'gl' }, g)); ts.forEach(t => b.append(testRow(p, t, L))); });
  const sel = h('select', { 'aria-label': 'Agregar test' }, h('option', { value: '' }, '+ Agregar otro test…'), Object.keys(TESTS).filter(t => !bat.includes(t)).map(t => h('option', { value: t }, TESTS[t].n)));
  sel.onchange = () => { if (!sel.value) return; p.extraTests = [...(p.extraTests || []), sel.value]; save(p); render(); };
  b.append(h('div', { class: 'mt12' }, sel)); m.append(b);
  m.append(examCard(p));
  const evo = Object.keys(TESTS).filter(t => measures(p, t).filter(x => typeof x.v === 'number').length >= 2);
  if (evo.length) { const e = h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Evolución'), h('div', { class: 'small mut mb8' }, 'Línea roja: punto de corte. Banda: cambio menor que el mínimo relevante desde la primera medición.'));
    evo.forEach(t => { const ms = measures(p, t), tr = trend(t, p); e.append(h('div', { class: 'evo', onclick: () => testModal(p, t).then(render) }, h('div', { class: 'row sb' }, h('b', null, TESTS[t].n.split(' · ')[0]), tr && tr.d ? h('span', { class: 'small ' + (tr.good ? 'ok' : 'dn') }, (tr.good ? 'Mejora ' : 'Empeora ') + fmtN(Math.abs(tr.d), 1) + (tr.rel ? ' · ' + tr.rel : '')) : null), chart(t, ms, p.d.pat, true))); }); m.append(e); }
  if (pat.ex.length) m.append(h('details', { class: 'card det' }, h('summary', null, 'Claves del examen físico'), pat.ex.map(x => h('div', { class: 'li' }, x))));
  m.append(cifCard(p)); m.append(toolsCard());
}

/* ================= sesión: antes y plan ================= */
function sAntes(m, p, s) {
  const pre = s.pre, pat = patOf(p); const out = h('div'), sem = h('div');
  const upd = () => { save(p); const r = safety(p, pre); out.innerHTML = ''; out.append(r.stop.length ? h('div', { class: 'sem dn' }, h('b', null, 'No iniciar'), r.stop.map(x => h('div', null, '• ' + x))) : h('div', { class: 'sem ok' }, h('b', null, 'Sin alertas de seguridad'))); sem.innerHTML = ''; const b = semBox(semaforo(pre)); if (b) sem.append(b); };
  const tog = (k, o) => chips(o, v => pre[k] === v, v => { pre[k] = pre[k] === v ? '' : v; upd(); }, 'wrap');
  m.append(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Respuesta a la última carga'),
    h('div', { class: 'lbl' }, 'Dolor hoy con el gesto más sensible (0–10)'), chips([...Array(11).keys()], v => pre.d0 === v, v => { pre.d0 = pre.d0 === v ? null : v; upd(); }, 'sm'),
    h('div', { class: 'lbl mt12' }, 'Las 24 h después de la última sesión'), tog('d24', R24),
    ['rod', 'tob', 'cod'].includes(pat.reg) ? [h('div', { class: 'lbl mt12' }, 'Hinchazón o derrame'), tog('ed', EDE)] : null, sem));
  const sint = ['Dolor torácico', 'Fiebre o herida con secreción', 'Pantorrilla hinchada y dolorosa', 'Disnea de reposo', 'Debilidad nueva', 'Trauma reciente sin evaluar'].concat(pat.reg === 'col' ? ['Retención urinaria o anestesia en silla de montar'] : []);
  const vi = (k, l) => field(l, inp(pre, k, { inputmode: 'decimal' }, upd));
  m.append(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Seguridad'), h('div', { class: 'lbl' }, 'Síntomas hoy (cualquiera = no iniciar)'), chips(sint, v => pre.sint.includes(v), v => { const i = pre.sint.indexOf(v); i >= 0 ? pre.sint.splice(i, 1) : pre.sint.push(v); upd(); }, 'wrap'),
    h('details', { class: 'mt12' }, h('summary', null, 'Signos vitales (si corresponde)'), h('div', { class: 'grid4 mt6' }, vi('pas', 'PAS'), vi('pad', 'PAD'), vi('fc', 'FC'), vi('spo2', 'SpO₂ %')), p.d.dm ? vi('gli', 'Glicemia (mg/dl)') : null), out)); upd();
  if (p.d.restr) m.append(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Restricciones indicadas'), h('div', { class: 'li wn' }, p.d.restr)));
  m.append(h('details', { class: 'card det' }, h('summary', null, 'Precauciones y banderas rojas'), pat.prec.map(x => h('div', { class: 'li wn' }, x)), pat.red.map(x => h('div', { class: 'li dn' }, '⚠ ' + x))));
  { const ck = comKeys(p); if (ck.length) m.append(h('details', { class: 'card det', open: true }, h('summary', null, 'Según sus comorbilidades'), comPro(ck, true))); }
  m.append(h('button', { class: 'btn pr full', onclick: () => go(`s/${p.id}/${s.id}/plan`, true) }, 'Continuar al plan →'));
}
function genPlan(p, s) {
  const { f } = faseOf(p); const max = s.dur <= 30 ? 4 : s.dur <= 45 ? 6 : 8; const last = [...p.ses].filter(x => x.id !== s.id && x.fase === faseOf(p).i && (x.items || []).length).pop();
  let ids = f.x.map(fxId); if (max < ids.length) ids = ids.filter(id => (EX.find(e => e.id === id) || {}).dom !== 'edu').slice(0, max);
  return ids.map(id => { const e = EX.find(x => x.id === id); if (!e) return null; const it = makeItem(e); const pr = last && last.items.find(x => x.ex === id); if (pr) { it.meta = { ...pr.meta }; it.prev = [pr.nota, pr.count || pr.time ? 'hizo ' + (pr.count ? pr.count + ' ' + pr.meta.u : mmss(pr.time)) : ''].filter(Boolean).join(' · '); it.nota = ''; } return it; }).filter(Boolean);
}
function candidates(p, dom, lv) { return EX.filter(e => e.dom === dom && lv >= e.lv[0] && lv <= e.lv[1]); }
function sPlan(m, p, s) {
  const { i, f, n } = faseOf(p); const sm = semaforo(s.pre);
  m.append(h('div', { class: 'card' }, h('div', { class: 'k' }, `Fase ${i + 1} de ${n}`), h('div', { class: 'ct' }, f.n), h('div', { class: 'zone' }, f.ca), semBox(sm),
    h('div', { class: 'lbl mt12' }, 'Duración'), chips([[30, '30 min'], [45, '45 min'], [60, '60 min']], v => s.dur === v, v => { s.dur = v; CFG.dur = v; saveCfg(); save(p); }),
    h('button', { class: 'btn full mt12' + (s.items.length ? '' : ' pr'), onclick: () => { s.items = genPlan(p, s); s.fase = i; save(p); render(); } }, s.items.length ? '↻ Volver a cargar los ejercicios de la fase' : 'Cargar ejercicios de la fase')));
  if (!s.items.length) { m.append(h('button', { class: 'btn full', onclick: () => pickExercise(p, s) }, '+ Elegir ejercicios de la biblioteca')); return; }
  const list = h('div'); let cd = null;
  s.items.forEach((it, k) => { if (it.dom !== cd) { cd = it.dom; list.append(h('div', { class: 'gl' }, DOMS[it.dom])); }
    list.append(h('div', { class: 'ex' }, pic(it.ex, 'sm'), h('div', { class: 'grow', onclick: () => exModal(EX.find(e => e.id === it.ex)) }, h('div', { class: 'en' }, it.n), h('div', { class: 'small mut' }, it.dosis), h('div', { class: 'small' }, 'Meta: ' + it.meta.n + ' ' + it.meta.u), it.prev ? h('div', { class: 'small mut' }, 'Sesión anterior: ' + it.prev) : null),
      h('div', { class: 'col' }, h('button', { class: 'ib sm', 'aria-label': 'Cambiar por otro', onclick: () => { swapItem(p, s, it); save(p); render(); } }, ico('swap')), h('button', { class: 'x', 'aria-label': 'Quitar', onclick: () => { s.items.splice(k, 1); save(p); render(); } }, '×')))); });
  m.append(h('div', { class: 'card' }, list, h('button', { class: 'btn sm mt12', onclick: () => pickExercise(p, s) }, '+ Agregar ejercicio')));
  { s.af = s.af || []; const a = afCard(p.d.pat, ciKeys(p), [], s.af, () => save(p)); if (a) m.append(a); }
  m.append(h('button', { class: 'btn pr full', onclick: () => { s.fase = i; s.estado = 'curso'; s.t0 = s.t0 || Date.now(); save(p); go(`s/${p.id}/${s.id}/sesion`, true); } }, '▶ Comenzar sesión'));
}

/* ================= registro de carga ================= */
const lunes = s => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.toISOString().slice(0, 10); };
function tReg(m, p) {
  p.carga = p.carga || []; const c = h('div', { class: 'card' }); m.append(c);
  const xs = [...p.carga].sort((a, b) => a.fecha.localeCompare(b.fecha)); const wk = {}; xs.forEach(x => { const k = lunes(x.fecha); const o = wk[k] = wk[k] || { ua: 0, n: 0, d: [] }; o.ua += (num(x.min) || 0) * (num(x.rpe) || 0); o.n++; if (num(x.dol) != null) o.d.push(num(x.dol)); });
  const W = Object.entries(wk).slice(-8);
  c.append(h('div', { class: 'ct' }, 'Carga semanal'), h('div', { class: 'small mut mb8' }, 'Minutos × esfuerzo (0–10) de cada actividad: trote, entrenamiento, trabajo o ejercicios en la casa.'));
  if (!W.length) c.append(h('div', { class: 'empty' }, 'Aún no hay registros.'));
  else { const mx = Math.max(...W.map(x => x[1].ua), 1); W.forEach(([k, o], i) => { const pv = i ? W[i - 1][1].ua : null; const ch = pv ? Math.round((o.ua - pv) / pv * 100) : null; const dm = o.d.length ? Math.max(...o.d) : null;
      c.append(h('div', { class: 'cgr' }, h('span', { class: 'small mut' }, fmtD(k).slice(0, 5)), h('div', { class: 'bar' }, h('i', { style: `width:${o.ua / mx * 100}%` })), h('span', { class: 'small' }, h('b', null, o.ua), ch != null ? ` ${ch > 0 ? '+' : ''}${ch} %` : '', dm != null ? h('span', { class: dm > 5 ? 'dn' : dm > 3 ? 'wn' : 'ok' }, ` · dolor ${dm}`) : null))); });
    c.append(h('div', { class: 'small mut mt6' }, 'La barra es la carga de la semana; el dolor es el máximo registrado. Usa los saltos bruscos como señal para conversar, no como regla fija.')); }
  c.append(h('button', { class: 'btn pr full mt12', onclick: () => cargaModal(p).then(r => r && render()) }, '+ Registrar actividad'));
  if (xs.length) m.append(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Actividades'), [...xs].reverse().slice(0, 20).map(x => { const r = semaforo({ d0: x.dol, d24: x.d24 }); return h('div', { class: 'hrow' }, h('span', { class: 'dot ' + (r ? (r.c === 'am' ? 'wn' : r.c) : 'pend') }), h('span', { class: 'grow' }, h('b', null, x.act || 'Actividad'), h('span', { class: 'small mut', style: 'display:block' }, [fmtD(x.fecha), x.min ? x.min + ' min' : '', x.rpe !== '' ? 'esfuerzo ' + x.rpe : '', x.dol != null ? 'dolor ' + x.dol : '', r ? r.h.toLowerCase() : ''].filter(Boolean).join(' · '))), h('button', { class: 'x', 'aria-label': 'Eliminar', onclick: async () => { if (await ask('Eliminar', '¿Eliminar este registro?', 'Eliminar', true)) { p.carga = p.carga.filter(y => y !== x); save(p); render(); } } }, '×')); })));
  const H = p.faseH || []; if (H.length) m.append(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Historial de fases'), [...H].reverse().map(x => h('div', { class: 'hrow' }, h('span', null, fmtD(x.f)), h('span', { class: 'grow' }, h('b', null, 'Fase ' + (x.i + 1) + ' '), x.why)))));
}
function cargaModal(p) {
  const x = { fecha: today(), act: '', min: '', rpe: '', dol: null, d24: '' };
  const b = h('div', null, h('div', { class: 'grid2' }, field('Fecha', inp(x, 'fecha', { type: 'date' })), field('Minutos', inp(x, 'min', { inputmode: 'numeric' }))), field('Actividad', inp(x, 'act', { placeholder: 'Trote, fútbol, turno de bodega…' })),
    h('div', { class: 'lbl' }, 'Esfuerzo (0–10)'), chips([...Array(11).keys()], v => x.rpe === v, v => { x.rpe = v; }, 'sm'), h('div', { class: 'lbl mt12' }, 'Dolor durante (0–10)'), chips([...Array(11).keys()], v => x.dol === v, v => { x.dol = v; }, 'sm'), h('div', { class: 'lbl mt12' }, 'A las 24 h'), chips(R24, v => x.d24 === v, v => { x.d24 = v; }, 'wrap'));
  return modal('Registrar actividad', b, [{ l: 'Cancelar', v: null }, { l: 'Guardar', c: 'pr', v: () => { if (!num(x.min) || x.rpe === '') { toast('Faltan los minutos o el esfuerzo'); return undefined; } p.carga.push(x); save(p); return true; } }]);
}

/* ================= guía ================= */
function gPatList(m) {
  REGS.forEach(([k, l]) => { const xs = PATS.filter(x => x.reg === k); if (!xs.length) return; m.append(h('div', { class: 'gl' }, l), h('div', { class: 'card flush' }, xs.map(x => h('button', { class: 'pi', style: 'border-width:0 0 1px;background:none', onclick: () => go('guia/' + x.id) }, h('div', { class: 'grow' }, h('div', { class: 'nm' }, x.n), h('div', { class: 'mt' }, TIPO[x.tipo] + ' · ' + x.f.length + ' fases')), h('span', { class: 'mut' }, '›'))))); });
}
const TABLAS = [
  ['Semáforo del dolor y la carga', ['', 'Durante', 'A las 24 h', 'Qué hacer'], [['Verde', '0–3/10', 'Igual o mejor', 'Progresa una variable'], ['Amarillo', '4–5/10', 'Sube y vuelve a lo basal', 'Mantén la dosis'], ['Rojo', '> 5/10', 'Sube por más de 24 h o hay derrame', 'Baja a la última dosis tolerada']], 'Adaptado del modelo de monitorización del dolor (Thomeé; Silbernagel). En posoperatorio usa límites más bajos.'],
  ['Irritabilidad y dosis (hombro)', ['', 'Hallazgos', 'Movilidad', 'Carga'], [['Alta', 'Dolor ≥ 7, nocturno', '1–5 s sin dolor', 'Isométrico suave'], ['Moderada', 'Dolor 4–6, final del rango', '5–15 s tolerable', 'Rango medio'], ['Baja', 'Dolor ≤ 3, con sobrepresión', '≥ 30 s al final', 'Resistencia progresiva']], 'Basado en la guía de Kelley 2013.'],
  ['Plazos biológicos orientativos', ['Tejido', 'Inflamación', 'Reparación', 'Remodelación'], [['Músculo', '0–5 días', '1–3 semanas', 'Hasta 6 semanas o más'], ['Ligamento', '0–7 días', '1–6 semanas', 'Meses a 1 año'], ['Tendón suturado', '0–7 días', '1–6 semanas', '3–12 meses'], ['Hueso', '0–7 días', '2–8 semanas', 'Meses a años'], ['Plastia de LCA', '0–4 semanas', '4–12 semanas', '12–24 meses']], 'Rangos generales: varían por edad, tabaco, diabetes y calidad del tejido.'],
  ['Dosis de fuerza', ['Objetivo', 'Carga', 'Series × rep', 'Reserva'], [['Analgesia', 'Isométrico 20–70 %', '5 × 30–45 s', '—'], ['Resistencia', '40–60 % 1RM', '2–3 × 15–20', '3–4'], ['Hipertrofia', '60–80 % 1RM', '3–4 × 8–12', '1–3'], ['Fuerza', '≥ 80 % 1RM', '3–5 × 3–6', '1–2'], ['Potencia', '30–60 % 1RM rápido', '3–5 × 3–6', 'Sin fatiga']], 'Orientación general para adultos.'],
];
function gTablas(m) {
  TABLAS.forEach(([t, hd, rows, no], i) => m.append(h('details', { class: 'card det', open: i === 0 ? true : null }, h('summary', null, t), h('div', { class: 'tblw' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, hd.map(x => h('th', null, x)))), h('tbody', null, rows.map(r => h('tr', null, r.map((x, k) => h(k ? 'td' : 'th', null, x))))))), h('div', { class: 'ref mt6' }, no))));
}
function vGuia(app) {
  const x = R.id && PAT[R.id];
  if (!x) {
    app.append(topbar('Guía clínica', PATS.length - 1 + ' condiciones por región')); const m = h('main'); app.append(m);
    m.append(h('div', { class: 'tabs' }, [['', 'Condiciones'], ['pruebas', 'Pruebas'], ['agentes', 'Agentes físicos'], ['tablas', 'Tablas']].map(([k, l]) => h('button', { class: 'tab' + ((R.id || '') === k ? ' on' : ''), onclick: () => go(k ? 'guia/' + k : 'guia', true) }, l))));
    tabCenter(m.querySelector('.tabs'));
    if (R.id === 'tablas') gTablas(m); else if (R.id === 'pruebas') gPruebas(m); else if (R.id === 'agentes') gAgentes(m); else gPatList(m); return;
  }
  app.append(topbar(x.n, TIPO[x.tipo] + ' · ' + x.f.length + ' fases', 'guia')); const m = h('main'); app.append(m);
  m.append(h('div', { class: 'card' }, h('div', null, x.def), x.pron ? h('div', { class: 'ref mt12' }, h('b', null, 'Pronóstico: '), x.pron) : null));
  if (AFP[x.id]) m.append(gsBox(x.id));
  if (x.red.length) m.append(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Banderas rojas'), x.red.map(d => h('div', { class: 'li dn' }, '⚠ ' + d))));
  m.append(h('div', { class: 'gl' }, 'Fases y criterios'));
  x.f.forEach((f, i) => m.append(h('details', { class: 'card det', open: i === 0 ? true : null }, h('summary', null, `${i + 1}. ${f.n}`, h('span', { class: 'small mut', style: 'display:block;font-weight:400' }, f.t)),
    h('div', { class: 'small' }, f.ob.join(' · ')), h('div', { class: 'zone mt6' }, f.ca),
    h('div', { class: 'gl' }, 'Ejercicios'), f.x.map(fxId).map(id => EX.find(e => e.id === id)).filter(Boolean).map(e => h('button', { class: 'trow', onclick: () => exModal(e) }, pic(e.id, 'sm'), h('span', { class: 'grow' }, h('span', { class: 'tn' }, e.n), h('span', { class: 'small mut' }, e.dosis)))),
    h('div', { class: 'gl' }, i < x.f.length - 1 ? 'Avanza cuando' : 'Alta cuando'), f.cr.map(c => h('div', { class: 'li' }, critTxt(c))),
    f.ev.length ? [h('div', { class: 'gl' }, 'Evita'), f.ev.map(c => h('div', { class: 'li wn' }, c))] : null)));
  m.append(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Tratamiento y dosis'), x.dosis.map(d => h('div', { class: 'li' }, d))));
  { const a = afCard(x.id, [], [], null, null); if (a) m.append(a); }
  if (x.prec.length) m.append(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Precauciones'), x.prec.map(d => h('div', { class: 'li wn' }, d))));
  m.append(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Examen físico'), x.ex.map(d => h('div', { class: 'li' }, d)), h('div', { class: 'chips mt12' }, x.bat.map(t => h('button', { class: 'chip', onclick: () => testModal(null, t, { pat: x.id }) }, TESTS[t].n.split(' · ')[0])))));
  { const E = EXAM.filter(e => e.pats.includes(x.id)); if (E.length) m.append(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Pruebas clínicas'), E.map(e => examRow(e)))); }
  if (x.src.length) m.append(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Fuentes (PubMed)'), h('div', { class: 'src' }, x.src.map(([t, u]) => h('a', { href: u, target: '_blank', rel: 'noopener' }, t))), h('div', { class: 'small mut mt6' }, 'Las fases combinan estas guías con práctica clínica habitual; los umbrales sin fuente directa son orientativos.')));
  m.append(h('div', { class: 'small mut' }, NOTA_IA));
}

/* ================= inclinómetro ================= */
function toolGonio(p, t) {
  let g = null, z = null, mx = 0, cb = null, off = null; const big = h('div', { class: 'bigt itvt', 'aria-live': 'off' }, '—'), sub = h('div', { class: 'small mut center' }, 'Toca Activar sensor.');
  const ang = (a, b) => { const n = v => Math.hypot(...v); return Math.acos(Math.max(-1, Math.min(1, a.reduce((s, x, i) => s + x * b[i], 0) / (n(a) * n(b) || 1)))) * 180 / Math.PI; };
  const on = e => { const a = e.accelerationIncludingGravity; if (!a || a.x == null) return; const v = [a.x, a.y, a.z]; g = g ? g.map((x, i) => x * 0.8 + v[i] * 0.2) : v; if (!z) { big.textContent = 'Listo'; return; } const d = ang(z, g); mx = Math.max(mx, d); big.textContent = Math.round(d) + '°'; sub.textContent = 'Máximo: ' + Math.round(mx) + '°'; };
  const start = async () => { const r = await motionPerm(); if (r !== 'ok') { sub.textContent = r === 'denied' ? 'Permiso denegado. En iPhone: Ajustes > Safari > Movimiento y orientación.' : 'Este dispositivo no entrega datos del sensor.'; return; } if (!cb) { cb = on; window.addEventListener('devicemotion', cb); sub.textContent = 'Apoya el teléfono en el segmento, en la posición inicial, y toca Cero.'; setTimeout(() => { if (!g) sub.textContent = 'No llegan datos del sensor. Prueba desde la app publicada en tu teléfono.'; }, 1500); } };
  const b = h('div', null, h('ol', { class: 'small' }, ['Apoya el canto largo del teléfono sobre el segmento que se mueve.', 'En la posición inicial, toca Cero.', 'Pide el movimiento y lee el máximo.'].map(x => h('li', null, x))), big, sub,
    h('div', { class: 'grid3 mt12' }, h('button', { class: 'btn', onclick: start }, 'Activar sensor'), h('button', { class: 'btn pr', onclick: () => { if (!g) { toast('Activa el sensor primero'); return; } z = g.slice(); mx = 0; } }, 'Cero'), h('button', { class: 'btn', onclick: () => { mx = 0; sub.textContent = 'Máximo: 0°'; } }, 'Reiniciar')),
    h('div', { class: 'ref mt12' }, 'Mide movimientos en un plano vertical (flexión, abducción, dorsiflexión). No sirve para rotaciones en el plano horizontal, como la rotación cervical sentado. Función en prueba: compárala con tu goniómetro.'));
  return modal('Inclinómetro', b, [{ l: 'Cerrar', v: true }]).then(() => { if (cb) window.removeEventListener('devicemotion', cb); });
}
function toolsCard() {
  const b = (i, t, s, f) => h('button', { class: 'tool', onclick: () => f() }, h('span', { class: 'ti' }, i), h('span', { class: 'grow' }, h('b', null, t), h('span', { class: 'small mut' }, s)));
  return h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Herramientas con el teléfono'), b('📐', 'Inclinómetro', 'Rango articular con el sensor del teléfono', toolGonio), b('⏱️', 'Temporizador de series', 'Trabajo, descanso y series con aviso sonoro', toolInterval), b('🪑', 'Sentadillas y pararse de la silla', 'Repeticiones, tiempo y velocidad', toolReps), b('🚶', 'Marcha y TUG', 'Tiempo, pasos, cadencia y velocidad', toolGait), h('div', { class: 'small mut mt6' }, 'Medidas complementarias: no reemplazan los tests validados.'));
}

/* ================= paciente de ejemplo ================= */
async function loadDemo() {
  const iso = n => { const x = new Date(); x.setDate(x.getDate() - n); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); };
  const p = { id: uid(), createdAt: Date.now(), updatedAt: Date.now(), demo: true, d: { nombre: 'Paciente Ejemplo', pat: 'lca', dx: 'Reconstrucción de LCA derecho, injerto de isquiotibiales (ficticio)', fechaNac: '2001-05-14', fechaEvento: iso(75), fechaIngreso: iso(70), restr: 'Injerto de isquiotibiales: flexión resistida progresiva desde la semana 8.' }, perfil: { lado: 'Derecho', dem: 'Deporte recreativo', meta: 'Volver a jugar fútbol los sábados' }, med: [], ses: [], goals: [{ txt: 'Cuádriceps con simetría ≥ 80 % para comenzar a trotar', ok: false }], carga: [] };
  const add = (t, f, v, det) => p.med.push({ id: uid(), t, fecha: iso(f), ts: Date.now() - f * 1e5, v, det: det || {}, nota: '' });
  add('dolor', 68, 5); add('dolor', 40, 3); add('dolor', 5, 1); add('rext', 68, 8, { d: '8', i: '0' }); add('rext', 40, 0, { d: '0', i: '0' }); add('rflex', 68, 70, { d: '70', i: '140' }); add('rflex', 5, 132, { d: '132', i: '140' });
  add('derrame', 40, 1, { v: 1 }); add('derrame', 5, 0, { v: 0 }); add('qlsi', 33, 58, { d: '29', i: '50', lado: 'Derecho' }); add('qlsi', 5, 72, { d: '37', i: '51.4', lado: 'Derecho' }); add('ikdc', 40, 45); add('ikdc', 5, 61);
  p.fase = { pat: 'lca', i: 2, f: iso(33) }; p.faseH = [[0, 70, 'Ingreso'], [1, 60, 'Criterios cumplidos'], [2, 33, 'Criterios cumplidos']].map(([i, f, why]) => ({ pat: 'lca', i, f: iso(f), why }));
  [[23, 'Bicicleta', 20, 4, 1], [20, 'Fuerza en gimnasio', 40, 6, 2], [16, 'Bicicleta', 30, 5, 1], [13, 'Fuerza en gimnasio', 45, 6, 2], [9, 'Bicicleta', 35, 5, 1], [6, 'Fuerza en gimnasio', 50, 7, 3], [2, 'Bicicleta', 40, 5, 1]].forEach(([f, act, min, rpe, dol]) => p.carga.push({ fecha: iso(f), act, min, rpe, dol, d24: 'igual' }));
  P.set(p.id, p); await DB.put(p); toast('Paciente de ejemplo creado (ficticio)'); go('p/' + p.id);
}


/* ================= v0.2 · primera línea, agentes físicos, pruebas clínicas y comorbilidades ================= */
const gsBox = id => { const A = AFP[id]; return h('div', { class: 'gs' }, h('div', { class: 'k' }, 'Primera línea de tratamiento'), h('div', null, A.gs), h('div', { class: 'small mt6' }, 'Certeza de la evidencia: ' + A.c)); };
function afModal(id, keys) {
  const A = AF[id], R0 = afRisk(id, keys || []);
  return modal(A.n, h('div', null, R0.length ? h('div', { class: 'alert' }, h('b', null, 'En este paciente: '), R0.map(r => (r.x ? 'contraindicado por ' : r.loc ? 'contraindicado según el sitio por ' : 'precaución por ') + r.t.toLowerCase()).join('; ') + '.') : null,
    h('p', null, A.para), h('div', { class: 'ct' }, 'Cómo aplicarlo'), A.dos.map(x => h('div', { class: 'li' }, x)),
    A.cx.some(c => c[1] === 'x') ? [h('div', { class: 'ct mt12' }, 'Contraindicado'), A.cx.filter(c => c[1] === 'x').map(c => h('div', { class: 'li dn' }, CIX[c[0]] + (c[2] ? ' (' + c[2] + ')' : '')))] : null,
    A.cx.some(c => c[1] === 'p') ? [h('div', { class: 'ct mt12' }, 'Precaución'), A.cx.filter(c => c[1] === 'p').map(c => h('div', { class: 'li wn' }, CIX[c[0]] + (c[2] ? ' (' + c[2] + ')' : '')))] : null,
    A.gen ? h('div', { class: 'alert mt12' }, A.gen) : null, h('div', { class: 'ref mt12' }, h('b', null, 'Evidencia: '), A.ev, A.u ? [' ', h('a', { href: A.u, target: '_blank', rel: 'noopener' }, 'Ver fuente')] : null),
    h('div', { class: 'small mut mt6' }, 'Dosis de partida: confirma con el manual de tu equipo y prueba la sensibilidad antes.')), [{ l: 'Cerrar', v: true }], 'tall');
}
/* sel = arreglo donde se guardan los agentes usados (null en la guía); ci = seguridad; cm = comorbilidades marcadas */
function afCard(pid, ci, cm, sel, onCh) {
  const A = AFP[pid] || AFP.otra; if (!A) return null; const c = h('details', { class: 'card det' }, h('summary', null, 'Agentes físicos y complementos')); const box = h('div');
  const draw = () => { box.innerHTML = ''; const keys = [...new Set([...(ci || []), ...(typeof cm === 'function' ? cm() : cm || []).filter(k => ['ac', 'can', 'emb', 'epi'].includes(k))])];
    if (sel) box.append(h('div', { class: 'small mut' }, 'Marca lo que usarás hoy. Son complementos: el ejercicio es la base.'));
    if (sel && !R.pid) box.append(h('div', { class: 'lbl mt6' }, 'Seguridad: marca lo que tenga'), chips(Object.entries(CIX), k => ci.includes(k), k => { const i = ci.indexOf(k); i >= 0 ? ci.splice(i, 1) : ci.push(k); onCh(); draw(); }, 'wrap'));
    ['si', 'op', 'no'].forEach(v => A.a.filter(x => x[1] === v).forEach(([id, , tx]) => { const G = AF[id], rk = afRisk(id, keys), bad = rk.some(r => r.x), u = sel && sel.find(s => s.id === id);
      box.append(h('div', { class: 'afr' }, h('button', { onclick: () => afModal(id, keys) }, h('span', { class: 'grow' }, h('b', null, G.n), h('span', { class: 'small mut', style: 'display:block' }, tx)), h('span', { class: 'tag ' + VR[v][1] }, VR[v][0])),
        [['x', 'No usar: ', 'dn'], ['loc', 'Contraindicado según el sitio: ', 'dn'], ['p', 'Precaución: ', 'wn']].map(([z, lb, cl]) => { const L = rk.filter(r => z === 'x' ? r.x : z === 'loc' ? r.loc : !r.x && !r.loc); return L.length ? h('div', { class: 'small ' + cl }, lb + L.map(r => r.t).join('; ')) : null; }),
        sel && v !== 'no' && (u || !bad) ? h('div', { class: 'row mt6' }, h('button', { class: 'btn sm' + (u ? ' pr' : ''), 'aria-pressed': u ? 'true' : 'false', onclick: () => { if (u) sel.splice(sel.indexOf(u), 1); else sel.push({ id, nota: '' }); onCh(); draw(); } }, u ? '✓ Se usa hoy' : 'Usar hoy'), u ? inp(u, 'nota', { placeholder: 'Dosis: Hz, J, min…', 'aria-label': 'Dosis de ' + G.n }, onCh) : null) : null)); }));
    box.append(h('div', { class: 'small mut mt6' }, 'Toca cada uno para ver dosis, contraindicaciones y fuente.')); };
  draw(); AFDRAW = draw; c.append(box); return c;
}
let AFDRAW = null;
function gAgentes(m) {
  m.append(h('div', { class: 'card' }, h('div', { class: 'small' }, 'Dosis de partida, contraindicaciones y evidencia. En casi todas las condiciones son un complemento del ejercicio.')));
  [...new Set(Object.values(AF).map(a => a.g))].forEach(g => m.append(h('div', { class: 'gl' }, g), h('div', { class: 'card flush' }, Object.entries(AF).filter(([, a]) => a.g === g).map(([k, a]) => { const n = Object.values(AFP).filter(x => x.a.some(y => y[0] === k && y[1] === 'si')).length; return h('button', { class: 'pi', style: 'border-width:0 0 1px;background:none', onclick: () => afModal(k) }, h('div', { class: 'grow' }, h('div', { class: 'nm' }, a.n), h('div', { class: 'mt' }, a.para + (n ? ` Recomendado en ${n} ${n === 1 ? 'condición' : 'condiciones'}.` : ''))), h('span', { class: 'mut' }, '›')); }))));
  m.append(h('div', { class: 'small mut' }, NOTA_IA));
}
function examRow(e, p) {
  const st = p ? ((p.exm = p.exm || {})[e.id] || {}) : null; const tg = h('span', { class: 'tag mu' }); const upT = () => { if (!st) return; tg.textContent = st.v === '+' ? 'Positiva' + (st.l ? ' ' + st.l : '') : st.v === '-' ? 'Negativa' : st.v === '?' ? 'Dudosa' : 'Aplicar'; tg.className = 'tag ' + (st.v === '+' ? 'dn' : st.v === '-' ? 'ok' : st.v ? 'wn' : 'mu'); }; upT();
  const set = () => { st.f = today(); if (!st.v) delete p.exm[e.id]; else p.exm[e.id] = st; save(p); upT(); };
  return h('details', { class: 'exm' }, h('summary', null, h('span', { class: 'grow' }, h('b', null, e.n)), st ? tg : null), h('ol', { class: 'small' }, e.pasos.map(x => h('li', null, x))), h('div', { class: 'small' }, h('b', null, 'Positiva si: '), e.pos), h('div', { class: 'small mt6' }, h('b', null, 'Utilidad: '), e.val, e.src ? [' ', h('a', { href: e.src[1], target: '_blank', rel: 'noopener' }, e.src[0])] : null),
    st ? [h('div', { class: 'mt6' }), chips([['+', 'Positiva'], ['-', 'Negativa'], ['?', 'Dudosa']], v => st.v === v, v => { st.v = st.v === v ? '' : v; set(); }), chips([['D', 'Derecha'], ['I', 'Izquierda'], ['Bil', 'Ambas']], v => st.l === v, v => { st.l = st.l === v ? '' : v; set(); })] : null);
}
function examCard(p) {
  const L = EXAM.filter(e => e.pats.includes(p.d.pat)), rs = EXAM.filter(e => !e.pats.includes(p.d.pat) && e.reg === patOf(p).reg); if (!L.length && !rs.length) return null;
  return h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Pruebas clínicas'), h('div', { class: 'small mut' }, 'Toca una prueba para ver cómo aplicarla y registrar el resultado.'), L.map(e => examRow(e, p)), rs.length ? h('details', { class: 'mt6' }, h('summary', null, 'Otras de la región'), rs.map(e => examRow(e, p))) : null);
}
const examTxt = p => Object.entries(p.exm || {}).filter(([k, x]) => x.v && EXAM.find(e => e.id === k)).map(([k, x]) => EXAM.find(e => e.id === k).n + ' ' + ({ '+': 'positiva', '-': 'negativa', '?': 'dudosa' })[x.v] + (x.l ? ' (' + x.l + ')' : '')).join('; ');
let PQ = '';
function gPruebas(m) {
  const si = h('input', { class: 'search', type: 'search', placeholder: 'Buscar prueba', 'aria-label': 'Buscar prueba', value: PQ }), box = h('div');
  const draw = () => { box.innerHTML = ''; const s = PQ.toLowerCase(); REGS.forEach(([k, l]) => { const L = EXAM.filter(e => e.reg === k && (!s || (e.n + e.pos + e.pats.map(x => PAT[x] ? PAT[x].n : '').join()).toLowerCase().includes(s))); if (L.length) box.append(h('div', { class: 'gl' }, l), h('div', { class: 'card' }, L.map(e => examRow(e)))); }); if (!box.children.length) box.append(h('div', { class: 'empty' }, 'Sin resultados.')); };
  si.oninput = () => { PQ = si.value; draw(); }; draw(); m.append(si, box, h('div', { class: 'small mut' }, 'Ninguna prueba aislada confirma un diagnóstico: combínalas con la historia. LR+: cuánto aumenta la probabilidad si es positiva. LR−: cuánto la baja si es negativa.'));
}
/* claves para el kinesiólogo */
const comPro = (ks, open) => { const L = ks.filter(k => CASA_COM[k] && CASA_COM[k].k); if (!L.length) return h('div'); const inner = L.map(k => h('div', { class: 'mt6' }, h('b', { class: 'small' }, CASA_COM[k].n), CASA_COM[k].k.map(x => h('div', { class: 'li' }, x)))); return open ? h('div', null, inner) : h('details', { class: 'comsel' }, h('summary', { class: 'small' }, h('b', null, 'Para ti: claves de tratamiento'), ' (no se entregan al paciente)'), inner); };
const LEG = { dm: 'dm', ac: 'anticoag', op: 'op', ct: 'cort', tab: 'tab' };
function comPicker(p) {
  const d = p.d; d.cm = comKeys(p); d.ci = d.ci || []; const box = h('div');
  const draw = () => { box.innerHTML = ''; box.append(comPro(d.cm)); };
  const tog = k => { d.cm = d.cm.includes(k) ? d.cm.filter(x => x !== k) : [...d.cm, k]; Object.entries(LEG).forEach(([a, b]) => { d[b] = d.cm.includes(a); }); save(p); draw(); };
  draw();
  return h('div', null, h('div', { class: 'lbl mt12' }, 'Comorbilidades'), chips(CASA_COM_ORD.map(k => [k, CASA_COM[k].n]), k => d.cm.includes(k), tog, 'wrap'), box,
    h('div', { class: 'lbl mt12' }, 'Seguridad para agentes físicos'), chips(Object.entries(CIX).filter(([k]) => !['ac', 'can', 'emb', 'epi'].includes(k)), k => d.ci.includes(k), k => { d.ci = d.ci.includes(k) ? d.ci.filter(x => x !== k) : [...d.ci, k]; save(p); }, 'wrap'),
    h('label', { class: 'row mt6' }, inp(d, 'bbloq', { type: 'checkbox' }, () => save(p)), 'Usa betabloqueador'));
}
const comModal = p => modal('Comorbilidades', comPicker(p), [{ l: 'No tiene', v: () => { p.d.comNo = true; save(p); return true; } }, { l: 'Listo', c: 'pr', v: true }], 'tall');
function cenCom() {
  CSN.cm = CSN.cm || []; const box = h('div'); const draw = () => { box.innerHTML = ''; box.append(CSN.cm.length ? comPro(CSN.cm, true) : ''); }; draw();
  return h('details', { class: 'card det' }, h('summary', null, 'Comorbilidades'), h('div', { class: 'small mut' }, 'No se guardan con datos del paciente.'), chips(CASA_COM_ORD.map(k => [k, CASA_COM[k].n]), k => CSN.cm.includes(k), k => { CSN.cm = CSN.cm.includes(k) ? CSN.cm.filter(x => x !== k) : [...CSN.cm, k]; csSave(); draw(); if (AFDRAW) AFDRAW(); }, 'wrap'), box);
}
