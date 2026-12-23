/* TraumaKine · objetivos con escala de logro (GAS), perfil CIF, registro de caídas y diario ON/OFF (v1.9) */

const fv = v => String(Math.round(v * 100) / 100).replace('.', ',');
const sg = l => (l > 0 ? '+' : l < 0 ? '−' : '') + Math.abs(l);
/* ---------- Perfil CIF ---------- */
const CIF_MAP = {
  f: ['dolor', 'hflex', 'hre', 'hri', 'rflex', 'rext', 'wblt', 'cadri', 'munext', 'cerrot', 'derrame', 'qlsi', 'hlsi', 'relsi', 'ablsi', 'calsi', 'grip', 'heel', 'sorensen', 'flexcer', 'neuro', 'irrit', 'budap', 'frt', 'ake', 'adlsi', 'pinza', 'heelh', 'sqz', 'bsss'],
  a: ['spadi', 'dash', 'prtee', 'prwe', 'odi', 'rmdq', 'ndi', 'lefs', 'koos', 'ikdc', 'akps', 'visap', 'visaa', 'visag', 'faam', 'hop', 'hop3', 'ybal', 'sls', 'unipodal', 'tug', '6mwt', '5sts', 'ckc', 'atrs', 'ihot', 'hagos', 'bfss', 'vel'],
  p: ['psfs'], per: ['aclrsi', 'tsk11'], amb: [], g: ['startb', 'cait', 'wells', 'ottt', 'ottr', 'cauda', 'wainner', 'cts6', 'cook5', 'laslett', 'canad', 'fxvb']
};
const CIF_T = { g: 'Clasificación global', f: 'Funciones y estructuras corporales', a: 'Actividad', p: 'Participación', per: 'Factores personales', amb: 'Factores ambientales' };
function cifOf(t) { for (const k of Object.keys(CIF_MAP)) if (CIF_MAP[k].includes(t)) return k; return 'f'; }
function cifData(p) {
  const L = latestAll(p); const out = { g: [], f: [], a: [], p: [], per: [], amb: [] };
  Object.keys(L).filter(t => TESTS[t]).forEach(t => { const it = interp(t, L[t], p); out[cifOf(t)].push({ t, n: TESTS[t].n.split(' · ')[0], v: fmtVal(t, L[t]), it, f: L[t].fecha }); });
  const pf = p.perfil || {}, d = p.d || {};
  if (pf.meta) out.p.unshift({ n: 'Meta del paciente', v: pf.meta });
  (p.goals || []).filter(g => g.txt).forEach(g => out.p.push({ n: 'Objetivo', v: g.txt }));
  const fall12 = (p.caidas || []).filter(c => (Date.now() - new Date(c.fecha + 'T12:00')) / 864e5 <= 365).length;
  if ((p.caidas || []).length) out.p.push({ n: 'Caídas registradas (12 meses)', v: String(fall12), it: fall12 >= 2 ? ['Caídas recurrentes', 'dn'] : fall12 ? ['1 caída', 'wn'] : null });
  const a = age(d.fechaNac); if (a != null) out.per.unshift({ n: 'Edad', v: a + ' años' });
  const com = [['dm', 'Diabetes'], ['bbloq', 'Betabloqueador'], ['anticoag', 'Anticoagulado'], ['op', 'Osteoporosis'], ['cort', 'Corticoides'], ['tab', 'Tabaquismo']].filter(([k]) => d[k]).map(([, l]) => l);
  if (com.length) out.per.push({ n: 'Comorbilidad / tratamiento', v: com.join(', ') });
  if (pf.ayuda) out.amb.unshift({ n: 'Ayuda técnica', v: pf.ayuda });
  if (d.cuidador) out.amb.push({ n: 'Cuidador / red', v: d.cuidador });
  return out;
}
function cifCard(p) {
  const D = cifData(p); const c = h('details', { class: 'card det cif' }, h('summary', null, 'Perfil CIF'), h('div', { class: 'small mut mt6' }, 'Se arma solo con los últimos resultados y los datos del paciente. Útil para el informe y para justificar objetivos.'));
  ['g', 'f', 'a', 'p', 'per', 'amb'].forEach(k => { if (!D[k].length) return; c.append(h('div', { class: 'gl' }, CIF_T[k]), ...D[k].map(x => h('div', { class: 'li' + (x.it ? ' ' + x.it[1] : '') }, h('b', null, x.n + ': '), x.v, x.it ? h('span', { class: 'small' }, ' · ' + x.it[0]) : null))); });
  if (!['f', 'a', 'p'].some(k => D[k].length)) c.append(h('div', { class: 'small mut mt6' }, 'Aún sin resultados registrados.'));
  return c;
}

/* ---------- Objetivos con GAS ---------- */
const GAS_L = { '-2': 'Mucho menos de lo esperado', '-1': 'Algo menos de lo esperado', '0': 'Logro esperado', '1': 'Algo más de lo esperado', '2': 'Mucho más de lo esperado' };
function gasAuto(p, g) {
  if (!g.t || !TESTS[g.t]) return null; const b = num(g.base), mt = num(g.meta); if (b == null || mt == null || b === mt) return null;
  const ms = measures(p, g.t).filter(x => typeof x.v === 'number' && (!g.desde || (x.fecha || '') >= g.desde)); if (!ms.length) return null;
  const v = ms[ms.length - 1].v; const r = (v - b) / (mt - b);
  return { v, r, lvl: r < 0.34 ? -2 : r < 1 ? -1 : r < 1.5 ? 0 : r < 2 ? 1 : 2, fecha: ms[ms.length - 1].fecha };
}
const gasLvl = (p, g) => g.lvl != null ? g.lvl : (gasAuto(p, g) || {}).lvl ?? null;
function gasT(p) {
  const xs = (p.goals || []).filter(g => g.txt).map(g => gasLvl(p, g)).filter(x => x != null); const n = xs.length; if (!n) return null;
  return Math.round((50 + 10 * xs.reduce((a, b) => a + b, 0) / Math.sqrt(0.7 * n + 0.3 * n * n)) * 10) / 10;
}
function goalsEditor(p) {
  const g = h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Objetivos (SMART + escala de logro GAS)'),
    h('div', { class: 'small mut mb8' }, 'Pacta el objetivo con el paciente. Si lo vinculas a un test con valor inicial y meta, la app sugiere el nivel de logro: −2 sin avance, −1 parcial, 0 meta lograda, +1 y +2 por sobre lo esperado.'));
  const list = h('div'); g.append(list);
  const allT = Object.keys(TESTS).filter(t => ['num', 'items', 'bil', 'lsi', 'multi', 'sel'].includes(TESTS[t].t)).sort((a, b) => TESTS[a].n.localeCompare(TESTS[b].n));
  const draw = () => {
    list.innerHTML = ''; (p.goals || []).forEach((x, i) => {
      const box = h('div', { class: 'goalbox' });
      const t = h('textarea', { rows: 2, placeholder: 'Ej.: Subir 3 pisos cargando una caja de 5 kg' }); t.value = x.txt || ''; t.oninput = () => { x.txt = t.value; save(p); };
      const ts = h('select', null, h('option', { value: '' }, 'Sin test vinculado'), allT.map(k => h('option', { value: k }, TESTS[k].n.split(' · ')[0]))); ts.value = x.t || '';
      ts.onchange = () => { x.t = ts.value; if (x.t && (x.base == null || x.base === '')) { const L = latestAll(p)[x.t]; if (L && typeof L.v === 'number') { x.base = String(L.v); x.desde = L.fecha; } } save(p); draw(); };
      const base = inp(x, 'base', { inputmode: 'decimal', placeholder: 'Valor inicial' }, () => save(p)), meta = inp(x, 'meta', { inputmode: 'decimal', placeholder: 'Meta (nivel 0)' }, () => { save(p); });
      const plazo = inp(x, 'plazo', { type: 'date' }, () => save(p));
      const au = gasAuto(p, x); const lv = gasLvl(p, x); const unit = x.t && TESTS[x.t] ? (TESTS[x.t].unit || '') : '';
      const venc = x.plazo && x.plazo < today() && (lv == null || lv < 0);
      box.append(h('div', { class: 'row sb' }, h('b', null, 'Objetivo ' + (i + 1)), h('div', { class: 'row' }, venc ? h('span', { class: 'tag wn' }, 'plazo vencido') : null, lv != null ? h('span', { class: 'tag ' + (lv >= 0 ? 'ok' : 'mu') }, 'GAS ' + sg(lv)) : null, h('button', { class: 'x', onclick: () => { p.goals.splice(i, 1); save(p); draw(); } }, '×'))),
        t, field('Test vinculado (opcional)', ts));
      if (x.t) {
        box.append(h('div', { class: 'grid3' }, field('Inicial ' + unit, base), field('Meta ' + unit, meta), field('Plazo', plazo)));
        if (au) { const pc = Math.max(0, Math.min(1, au.r)); box.append(h('div', { class: 'small mt6' }, 'Último: ' + fv(au.v) + ' ' + unit + ' (' + fmtD(au.fecha) + ') · avance ' + Math.round(au.r * 100) + ' % → sugerido ' + sg(au.lvl) + ' (' + GAS_L[au.lvl] + ')'), h('div', { class: 'bar' }, h('i', { style: `width:${pc * 100}%` }))); }
        else box.append(h('div', { class: 'small mut mt6' }, 'Completa valor inicial y meta, y mide el test para ver el avance.'));
      } else box.append(field('Plazo', plazo));
      box.append(h('div', { class: 'lbl mt6' }, 'Nivel de logro ' + (x.lvl != null ? '(manual)' : '(automático si hay test)')), chips([[-2, '−2'], [-1, '−1'], [0, '0'], [1, '+1'], [2, '+2']], v => x.lvl === v, v => { x.lvl = x.lvl === v ? null : v; x.ok = (x.lvl ?? -9) >= 0; save(p); draw(); }, 'sm'));
      list.append(box);
    });
    const T = gasT(p); if (T != null) list.append(h('div', { class: 'gas' }, h('b', null, 'Puntaje T de GAS: ' + String(T).replace('.', ',')), h('div', { class: 'small mut' }, '50 = objetivos logrados como se esperaba; > 50 por sobre lo esperado; < 50 bajo lo esperado (Kiresuk y Sherman, ρ = 0,3).')));
    list.append(h('button', { class: 'btn sm mt12', onclick: () => { (p.goals = p.goals || []).push({ txt: '', ok: false, lvl: null, desde: today() }); save(p); draw(); } }, '+ Objetivo'));
  };
  draw(); return g;
}
function goalsSummary(p) {
  const gs = (p.goals || []).filter(g => g.txt); if (!gs.length) return null; const T = gasT(p);
  return h('div', { class: 'card' }, h('div', { class: 'row sb' }, h('div', { class: 'ct' }, 'Objetivos'), T != null ? h('span', { class: 'tag' }, 'GAS T ' + String(T).replace('.', ',')) : null),
    gs.map(g => { const au = gasAuto(p, g), lv = gasLvl(p, g); return h('div', { class: 'goal' + (lv != null && lv >= 0 ? ' ok' : '') }, h('div', null, (lv != null && lv >= 0 ? '✓ ' : '○ ') + g.txt), au ? h('div', { class: 'small mut' }, TESTS[g.t].n.split(' · ')[0] + ': ' + fv(au.v) + ' → meta ' + g.meta + ' · nivel ' + sg(lv)) : lv != null ? h('div', { class: 'small mut' }, 'Nivel ' + sg(lv)) : null, g.plazo && g.plazo < today() && (lv == null || lv < 0) ? h('div', { class: 'small wn' }, 'Plazo vencido: reevalúa o ajusta el objetivo') : null); }));
}

