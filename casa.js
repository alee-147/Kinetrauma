/* TraumaKine · Plan para la casa (v1.12): armar, imprimir en PDF y entregar por QR sin correo ni celular. */
'use strict';
let HP = null; const HP_K = 'tk_casa_draft', HH_K = 'tk_casa_hist';
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
const hpNew = o => Object.assign({ n: '', f: today(), c: '', pr: CFG.prof || '', ce: CFG.centro || '', fr: CASA_FREC[0], du: CASA_DUR[1], in: CASA_INT[0], no: '', vr: true, sg: true, ds: true, es: ['d'], ez: {}, cm: [], cmm: 's', cq: {}, lp: '180/110', sp: '88', rt: '', pt: '', av: true, rg: true, k: [], ed: [], tz: {}, ev: {}, x: [] }, o || {});
function hpGet() { if (!HP) HP = lsGet(HP_K, null) || hpNew(); if (!Array.isArray(HP.es)) HP.es = ['d']; if (HP.sg == null) HP.sg = true; if (HP.ds == null) HP.ds = true; if (!HP.ez) HP.ez = {}; if (!Array.isArray(HP.cm)) HP.cm = []; if (!HP.lp) HP.lp = '180/110'; if (!HP.sp) HP.sp = '88'; if (!HP.cmm) HP.cmm = 's'; if (!HP.cq) HP.cq = {}; if (HP.av == null) HP.av = true; if (HP.rg == null) HP.rg = true; if (!HP.k) HP.k = []; if (!HP.ed) HP.ed = []; if (!HP.tz) HP.tz = {}; if (!HP.ev) HP.ev = {}; return HP; }
const hpSave = () => lsSet(HP_K, HP);
function openHomePlan(ids, name, p) {
  HP = hpNew({ n: name || '', x: [...new Set(ids)].filter(id => CASA[id]).map(id => ({ id, d: '', o: '' })), pid: p ? p.id : '', pt: p ? patOf(p).id : '', cm: p ? comKeys(p) : [] }); RQ.pt = null; RQ.obj = ''; hpSave(); go('casa');
  const miss = ids.filter(id => !CASA[id]).length; if (miss) setTimeout(() => toast(miss + ' ejercicio(s) de la sesión no tienen versión para la casa'), 300);
}
function homeBase() {
  let b = (CFG.pubUrl || '').trim(); if (b) return b.replace(/[#?].*$/, '').replace(/index\.html$/, '').replace(/\/?$/, '/');
  return location.origin + location.pathname.replace(/[^/]*$/, '');
}
const homeBaseOk = () => !!CFG.pubUrl || (!window.NK_PREVIEW && location.protocol === 'https:');
async function homeUrl(pl) { return homeBase() + 'casa/#' + await NKP.encode(pl); }
function hpHist(pl) {
  const H = lsGet(HH_K, []); const k = NKP.pack(pl); const i = H.findIndex(x => x.k === k); if (i >= 0) H.splice(i, 1);
  H.unshift({ k, ts: Date.now(), n: pl.n, c: pl.x.length, pl: JSON.parse(JSON.stringify(pl)) }); lsSet(HH_K, H.slice(0, 15));
}
const pdfName = (pre, nm) => pre + (nm ? '-' + nm.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() : '') + '-' + today() + '.pdf';
/* entrega de PDF: compartir, descargar o abrir; sin depender del diálogo de impresión */
function pdfModal(blob, name, fallback) {
  const D = NKP.deliver(blob, name);
  const b = h('div', null, h('p', { class: 'mt0' }, 'Archivo listo: ' + (NKP.pages() ? NKP.pages() + ' página' + (NKP.pages() > 1 ? 's' : '') + ' · ' : '') + Math.round(D.size / 1024) + ' KB.'),
    h('div', { class: 'chips col' },
      D.canShare ? h('button', { class: 'btn pr full', onclick: D.share }, 'Compartir o guardar (impresora, Archivos, Drive…)') : null,
      h('button', { class: 'btn full' + (D.canShare ? '' : ' pr'), onclick: D.dl }, 'Descargar PDF'),
      h('button', { class: 'btn full', onclick: D.open }, 'Abrir PDF para ver o imprimir')),
    h('div', { class: 'small mut mt12' }, 'Para imprimir en el centro: descárgalo y envíalo a la impresora desde el visor de PDF, o compártelo con el computador de la impresora.'),
    fallback ? h('button', { class: 'btn sm mt12', onclick: () => { closeTop(); fallback(); } }, 'Usar la impresión del navegador') : null);
  return modal('PDF', b, [{ l: 'Cerrar', v: true }]);
}
async function hpPdf(pl) {
  if (!pl.x.length) { toast('Agrega al menos un ejercicio'); return; }
  toast('Generando PDF…');
  try { const logo = await NKP.imgPng('icon-192.png'); const url = homeBaseOk() ? await homeUrl(pl) : ''; const blob = await NKP.planPdf(pl, Object.assign({ logo, url }, CFG.prn || {}));
    hpHist(pl); pdfModal(blob, pdfName('ejercicios-casa', pl.n), () => hpPrint(pl));
  } catch (e) { console.error(e); modal('No se pudo crear el PDF', h('p', null, (e && e.message) || 'Error desconocido', h('br'), 'Puedes usar la impresión del navegador.'), [{ l: 'Cerrar', v: null }, { l: 'Imprimir', c: 'pr', v: () => { hpPrint(pl); return true; } }]); }
}
async function hpPrint(pl) {
  const pr = $('#print'); pr.innerHTML = ''; pr.className = 'casa';
  const url = homeBaseOk() ? await homeUrl(pl) : '';
  pr.append(h('div', { class: 'phead' }, h('div', null, h('h1', null, 'Mis ejercicios para la casa'), h('p', null, [pl.n, NKP.fmtF(pl.f), pl.pr, pl.ce].filter(Boolean).join(' · ')), pl.c ? h('p', null, 'Próximo control: ' + NKP.fmtF(pl.c)) : null),
    url ? h('div', { class: 'pqr', html: NKP.qrSVG(url) + '<div>Escanee con el celular</div>' }) : null),
    h('p', null, [pl.fr, pl.du, pl.in].filter(Boolean).join(' · ')), pl.no ? h('p', null, pl.no) : null);
  let i = 0; pl.x.forEach(e => { const c = CASA[e.id]; if (!c) return; i++;
    pr.append(h('div', { class: 'pex' }, pic(e.id, 'pr'), h('h2', null, i + '. ' + c.n), h('p', null, h('b', null, 'Cuánto: '), e.d || c.d), c.mat ? h('p', null, h('b', null, 'Material: '), c.mat) : null,
      h('ol', null, c.p.map(s => h('li', null, s))), c.s ? h('p', null, h('b', null, 'Cuidado: '), c.s) : null, e.o ? h('p', null, h('b', null, 'Nota: '), e.o) : null, h('div', { class: 'boxes' }, 'L ☐  M ☐  M ☐  J ☐  V ☐  S ☐  D ☐'))); });
  pr.append(h('p', { class: 'warn' }, CASA_ALTO));
  setTimeout(() => { try { window.print(); } catch (e) { toast('No se pudo abrir la impresión'); } }, 150);
}
async function hpQR(pl) {
  if (!pl.x.length) { toast('Agrega al menos un ejercicio'); return; }
  const url = await homeUrl(pl); hpHist(pl);
  let q; try { q = NKP.qr(url, 'M'); } catch (e) { modal('QR', h('p', null, 'El plan es demasiado largo para un QR. Acorta las notas o quita ejercicios.'), [{ l: 'Cerrar', v: true }]); return; }
  const n = q.getModuleCount();
  const box = h('div', { class: 'qrbig', html: NKP.qrSVG(url) });
  modal('QR para el paciente', h('div', null, box,
    h('p', { class: 'center mt6' }, h('b', null, 'Pídele que abra la cámara del celular y apunte al código.'), h('br'), 'Se abrirán sus ejercicios con dibujos; puede guardarlos y verlos sin internet después.'),
    !homeBaseOk() ? h('div', { class: 'alert' }, window.NK_PREVIEW ? 'Estás en la vista previa: este QR no abrirá en el celular del paciente. Úsalo desde tu app publicada en GitHub.' : 'Configura en Ajustes la dirección pública de la app (tu enlace de GitHub Pages) para que el QR funcione.') : null,
    n > 85 ? h('div', { class: 'banner' }, 'QR muy denso (' + n + ' módulos): si al paciente le cuesta leerlo, acorta las notas.') : null,
    h('div', { class: 'small mut' }, 'El plan va dentro del código: no se sube a ningún servidor ni se guarda fuera de este teléfono. ' + (pl.n ? 'Incluye el nombre "' + pl.n + '"; usa iniciales si prefieres.' : '')),
    h('div', { class: 'row mt6' }, h('button', { class: 'btn sm', onclick: () => (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => toast('Enlace copiado'), () => toast(url)) }, 'Copiar enlace'), h('button', { class: 'btn sm', onclick: () => window.open(url, '_blank') }, 'Probar aquí'))), [{ l: 'Listo', v: true }], 'tall');
}
function hpExModal(id) {
  const c = CASA[id], e = EX.find(x => x.id === id); if (!c) return;
  return modal(c.n, h('div', null, pic(id, 'lg'), h('p', null, h('b', null, 'Cuánto: '), c.d), c.mat ? h('p', null, h('b', null, 'Material: '), c.mat) : null, h('ol', null, c.p.map(s => h('li', null, s))),
    c.s ? h('div', { class: 'alert' }, c.s) : null, c.f ? h('p', null, h('b', null, 'Más fácil: '), c.f) : null, c.m ? h('p', null, h('b', null, 'Más difícil: '), c.m) : null,
    e ? h('p', { class: 'small mut' }, 'Versión clínica: ' + e.n + ' · ' + DOMS[e.dom]) : null), [{ l: 'Cerrar', v: true }]);
}
function hpSuggest(patId, lv, n) {
  const pt = PAT[patId]; if (!pt) return []; const f = [...pt.f].sort((a, b) => Math.abs(a.lv - lv) - Math.abs(b.lv - lv))[0];
  return f.x.map(fxId).filter(id => CASA[id]).slice(0, n);
}
/* ---------- Rutinas (v1.17): biblioteca por patología y objetivo, sin datos del paciente ---------- */
function rutOwn() { if (!CFG.casaRut) { CFG.casaRut = (CFG.casaPl || []).map((t, i) => ({ id: 'u' + Date.now() + i, n: t.n, pat: '', obj: '', lv: [0, 4], x: t.x, fr: t.fr, du: t.du, in: t.in, no: t.no || '', es: null, ez: null, nota: '' })); delete CFG.casaPl; saveCfg(); } return CFG.casaRut; }
const rutAll = () => rutOwn().map(r => Object.assign({ own: true }, r)).concat(CASA_RUT);
const rutTags = id => (PAT[id] && PAT[id].tags) || [];
function rutRel(r, pt) { if (!pt) return 0; if (r.pat === pt) return 2; const a = rutTags(pt), b = rutTags(r.pat); return 0; }
const rutLv = r => r.lv ? (r.lv[0] === r.lv[1] ? NIVELES[r.lv[0]] : NIVELES[r.lv[0]] + ' a ' + NIVELES[r.lv[1]].toLowerCase()) : '';
/* dosis más suave / más exigente: cambia repeticiones, tiempos y distancias; no toca series, veces al día ni días por semana */
const DNICE = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 45, 50, 60, 75, 90, 100, 120, 150, 200, 250, 300];
function doseStep(str, dir) {
  let ch = false;
  const out = String(str || '').replace(/\d+/g, (m, off, all) => {
    const before = all.slice(0, off); if ((before.match(/\(/g) || []).length > (before.match(/\)/g) || []).length) return m;
    const unit = all.slice(off + m.length).replace(/^(\s*(a|o|y|-)\s*\d+)+/, '').trim().toLowerCase().slice(0, 24);
    if (/^(series?|tandas?|veces? al d|vez al d|d[ií]as?|veces? por semana|o m[aá]s veces|horas?)/.test(unit) || /semana/.test(unit)) return m;
    const n = +m; let v = n;
    if (dir > 0) v = DNICE.find(x => x >= n * 1.2) || Math.round(n * 1.25); else { const c = DNICE.filter(x => x <= n * 0.85); v = c.length ? c[c.length - 1] : n; }
    if (v !== n) ch = true; return String(v);
  });
  if (!ch) return null;
  return out.replace(/\b(\d+) a \1\b/g, '$1').replace(/\b1 (minuto|segundo|tramo|metro|recorrido)s\b/g, '1 $1').replace(/\b1 veces\b/g, '1 vez');
}
function rutApply(pl, r) {
  pl.x = r.x.filter(e => CASA[e.id]).map(e => ({ id: e.id, d: e.d || '', o: e.o || '' }));
  ['fr', 'du', 'in'].forEach(k => { if (r[k]) pl[k] = r[k]; }); pl.no = r.no || '';
  const tz = typeof tzEval === 'function' ? tzEval(pl.tz) : null; if (tz && tz.int) pl.in = CASA_INT[1];
  if (Array.isArray(r.es)) pl.es = r.es.slice(); if (r.ez) pl.ez = JSON.parse(JSON.stringify(r.ez)); if (r.sg != null) pl.sg = r.sg; if (r.rg != null) pl.rg = r.rg; if (r.av != null) pl.av = r.av; if (r.rs) pl.rs = true; if (r.ds != null) pl.ds = r.ds;
  pl.rt = r.id; pl.rn = r.n; if (!pl.pt && r.pat) pl.pt = r.pat;
}
function rutFile(list, name) {
  const data = JSON.stringify({ app: 'traumakine-rutinas', v: 1, at: new Date().toISOString(), rutinas: list }, null, 1);
  const file = new File([data], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] }) && /Android|iPhone|iPad/i.test(navigator.userAgent)) { navigator.share({ files: [file] }).catch(() => { }); return; }
  const a = h('a', { href: URL.createObjectURL(file), download: name }); document.body.append(a); a.click(); setTimeout(() => a.remove(), 1500);
}
function rutMerge(list) { const own = rutOwn(); let n = 0; (list || []).forEach(r => { if (!r || !r.n || !Array.isArray(r.x)) return; const clean = { id: r.id || 'u' + Date.now() + n, n: String(r.n), pat: r.pat || '', obj: r.obj || '', lv: r.lv || [0, 4], x: r.x.filter(e => e && CASA[e.id]).map(e => ({ id: e.id, d: e.d || '', o: e.o || '' })), fr: r.fr, du: r.du, in: r.in, no: r.no || '', es: r.es || null, ez: r.ez || null, nota: r.nota || '' };
  const i = own.findIndex(x => x.id === clean.id); if (i >= 0) own[i] = clean; else own.push(clean); n++; }); CFG.casaRut = own; saveCfg(); return n; }
let HQ = { q: '', dom: '', lv: -1 }, RQ = { pt: null, obj: '' };
function vCasa(app) {
  const pl = hpGet();
  app.append(topbar('Plan para la casa', 'Ejercicios con dibujos, en PDF o con QR', ''));
  const m = h('main'); app.append(m);
  const sv = () => hpSave();
  /* datos */
  m.append(h('div', { class: 'card' }, field('Nombre o iniciales (opcional)', inp(pl, 'n', { placeholder: 'Ej.: Sra. Ana o A. P.' }, sv)),
    h('div', { class: 'grid2' }, field('Fecha', inp(pl, 'f', { type: 'date' }, sv)), field('Próximo control (opcional)', inp(pl, 'c', { type: 'date' }, sv)))));
  /* tamizaje previo al ejercicio */
  m.append(tzCard(pl.tz, sv, { onSoft: () => { pl.in = CASA_INT[1]; sv(); render(); toast('Intensidad: suave'); }  , hint: (pl.cm.includes('dm') || pl.cm.includes('ic')) ? 'Marcaste diabetes o insuficiencia cardíaca en comorbilidades: cuentan como enfermedad conocida.' : '' }));
  /* comorbilidades */
  const cmb = h('div');
  const drawCom = () => { cmb.innerHTML = '';
    if (!pl.cm.length) return;
    cmb.append(h('div', { class: 'lbl mt12' }, 'Tipo de consejos'), chips([['s', 'Sencillos: por signos y síntomas'], ['m', 'Con mediciones (glucómetro, presión, oxímetro)']], v => pl.cmm === v, v => { if (pl.cmm !== v) { pl.cmm = v; pl.cq = {}; sv(); drawCom(); } }, 'wrap'),
      h('div', { class: 'small mut' }, pl.cmm === 'm' ? 'Incluye cifras de glicemia, presión o saturación: úsalo solo si el paciente tiene cómo medirse y sabe hacerlo.' : 'Consejos genéricos para reconocer cuándo detenerse, sin necesidad de medir nada.'));
    const md = pl.cmm === 'm' ? 'm' : 's';
    pl.cm.forEach(k => { const C = CASA_COM[k]; const tot = ['t', 'r'].reduce((x, g) => x + (md === 'm' ? C[g] : C[g + 's']).length, 0), qx = ['t', 'r'].reduce((x, g) => x + (pl.cq[k + '.' + g + md] || []).length, 0);
      const sm = h('summary', { class: 'small' }, h('b', null, C.n), ' · ' + (tot - qx) + ' de ' + tot + ' consejos (toca para elegir)'); const box = h('details', { class: 'comsel' }, sm);
      [['t', 'Cuide'], ['r', 'Deténgase o consulte si']].forEach(([g, lab]) => { const arr = md === 'm' ? C[g] : C[g + 's']; const key = k + '.' + g + md; const ex = pl.cq[key] || [];
        box.append(h('div', { class: 'small mt6' }, h('b', null, lab + ':')));
        arr.forEach((txt, i) => { const cb = h('input', { type: 'checkbox' }); cb.checked = !ex.includes(i); cb.onchange = () => { const cur = new Set(pl.cq[key] || []); cb.checked ? cur.delete(i) : cur.add(i); pl.cq[key] = [...cur].sort((x, y) => x - y); sv(); const q2 = ['t', 'r'].reduce((x, g) => x + (pl.cq[k + '.' + g + md] || []).length, 0); sm.lastChild.textContent = ' · ' + (tot - q2) + ' de ' + tot + ' consejos (toca para elegir)'; };
          box.append(h('label', { class: 'row small comit' }, cb, comTxt(txt, pl))); }); });
      cmb.append(box); });
    if (pl.cmm === 'm' && pl.cm.includes('hta')) cmb.append(field('Presión en reposo sobre la cual no debe hacer ejercicio', inp(pl, 'lp', { placeholder: '180/110' }, sv), 'ACSM indica no hacer ejercicio con presión en reposo sobre 220/105; muchos programas de rehabilitación usan un límite más conservador. Ajústalo a lo indicado por el médico.'));
    if (pl.cmm === 'm' && pl.cm.includes('epoc')) cmb.append(field('Saturación mínima (%) para detenerse', inp(pl, 'sp', { placeholder: '88', inputmode: 'numeric' }, sv)));
    if (pl.cm.includes('op')) { const ev = pl.x.filter(e => CASA_COM.op.ev.includes(e.id)).map(e => CASA[e.id].n); if (ev.length) cmb.append(h('div', { class: 'alert' }, 'Con osteoporosis, revisa estos ejercicios del plan (flexión o giro de columna): ' + ev.join(', ') + '.')); }
    cmb.append(comPro(pl.cm)); };
  m.append(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Comorbilidades del paciente'), h('div', { class: 'small mut' }, pl.pid && P.get(pl.pid) && comKeys(P.get(pl.pid)).length ? 'Cargadas desde la ficha. Suman consejos y señales de alarma al PDF y a la página del QR.' : 'Marca las que tenga: suman consejos y señales de alarma al PDF y a la página del QR.'),
    chips(CASA_COM_ORD.map(k => [k, CASA_COM[k].n]), k => pl.cm.includes(k), k => { pl.cm = pl.cm.includes(k) ? pl.cm.filter(x => x !== k) : CASA_COM_ORD.filter(x => x === k || pl.cm.includes(x)); sv(); drawCom(); }, 'wrap'), cmb,
    h('button', { class: 'btn sm mt6', onclick: () => comPreview(pl) }, 'Ver los consejos')));
  drawCom();
  /* rutinas preestablecidas */
  const rc = h('div', { class: 'card' }); m.append(rc);
  if (RQ.pt == null) RQ.pt = pl.pt || '';
  const drawRut = () => {
    rc.innerHTML = '';
    rc.append(h('div', { class: 'row sb' }, h('div', { class: 'ct' }, 'Rutinas por condición y fase'), h('span', { class: 'small mut' }, rutAll().length + ' rutinas')),
      h('div', { class: 'small mut' }, 'Elige una rutina de partida y ajusta dosis y control al paciente. Las rutinas no guardan datos del paciente.'));
    const ps = h('select', { 'aria-label': 'Patología' }, h('option', { value: '' }, 'Todas las condiciones'), PATS.filter(x => x.id !== 'otra').map(x => h('option', { value: x.id }, x.n.split(' (')[0])));
    ps.value = RQ.pt; ps.onchange = () => { RQ.pt = ps.value; RQ.obj = ''; drawRut(); };
    rc.append(h('div', { class: 'mt6' }), ps);
    let L = rutAll().map(r => ({ r, k: rutRel(r, RQ.pt) })).filter(o => !RQ.pt || o.k > 0);
    const objs = [...new Set(L.map(o => o.r.obj).filter(Boolean))];
    if (objs.length > 1) rc.append(h('div', { class: 'mt6' }), chips([['', 'Todos']].concat(objs.map(o => [o, o])), v => RQ.obj === v, v => { RQ.obj = v; drawRut(); }, 'scroll'));
    if (RQ.obj) L = L.filter(o => o.r.obj === RQ.obj);
    L.sort((a, b) => (b.k - a.k) || ((b.r.own ? 1 : 0) - (a.r.own ? 1 : 0)));
    if (!L.length) rc.append(h('div', { class: 'empty' }, 'No hay rutinas para esta patología. Arma un plan y guárdalo como rutina.'));
    const pn = id => PAT[id] ? PAT[id].n.split(' (')[0] : 'General'; 
    L.forEach(({ r, k }) => rc.append(h('div', { class: 'pi' + (pl.rt === r.id ? ' on' : ''), onclick: () => rutView(r) },
      h('div', { class: 'grow' }, h('div', { class: 'nm' }, (r.own ? '★ ' : '') + r.n), h('div', { class: 'mt' }, [RQ.pt && k === 1 ? pn(r.pat) : (!RQ.pt ? pn(r.pat) : ''), r.obj, rutLv(r), r.x.length + ' ejercicios'].filter(Boolean).join(' · '))),
      h('span', { class: 'tag' + (r.own ? '' : ' mu') }, r.own ? 'Mía' : 'Base'))));
    rc.append(h('div', { class: 'row mt12' },
      h('button', { class: 'btn sm', onclick: () => rutSave() }, 'Guardar plan como rutina'),
      rutOwn().length ? h('button', { class: 'btn sm', onclick: () => { rutFile(rutOwn(), 'traumakine-rutinas-' + today() + '.json'); toast(rutOwn().length + ' rutinas exportadas'); } }, 'Exportar mis rutinas') : null,
      h('button', { class: 'btn sm', onclick: () => { const i = h('input', { type: 'file', accept: '.json,application/json' }); i.onchange = async () => { try { const j = JSON.parse(await i.files[0].text()); const list = j.app === 'traumakine-rutinas' ? j.rutinas : j.rut; if (!Array.isArray(list)) throw new Error('El archivo no tiene rutinas de TraumaKine'); toast(rutMerge(list) + ' rutinas importadas'); drawRut(); } catch (e) { toast(e.message || 'Archivo no válido'); } }; i.click(); } }, 'Importar')),
      h('div', { class: 'small mut mt6' }, 'Tus rutinas quedan en este dispositivo y en el respaldo. Para pasarlas a otro equipo: Exportar e Importar.'));
  };
  const rutView = async r => {
    const pn = PAT[r.pat] ? PAT[r.pat].n.split(' (')[0] : 'General';
    const zt = (r.es || []).filter(k => ESC[k] && ESC[k].min != null).map(k => ESC[k].n.split(' (')[0].split(':')[0] + (r.ez && r.ez[k] ? ': zona ' + r.ez[k][0] + ' a ' + r.ez[k][1] : ''));
    const b = h('div', null,
      h('div', { class: 'small mut' }, [pn, r.obj, rutLv(r)].filter(Boolean).join(' · ')),
      h('div', { class: 'kv mt6' }, h('div', null, h('b', null, 'Frecuencia: '), r.fr || '—'), h('div', null, h('b', null, 'Duración: '), r.du || '—'), h('div', null, h('b', null, 'Intensidad: '), r.in || '—'), zt.length ? h('div', null, h('b', null, 'Control: '), zt.join(' · ')) : null),
      r.nota ? h('div', { class: 'banner mt6' }, h('div', null, h('b', null, 'Para el profesional: '), r.nota)) : null,
      r.pc ? h('div', { class: 'small mt6' }, h('b', null, 'Progresión: '), r.pc) : null,
      r.no ? h('div', { class: 'small mt6' }, h('b', null, 'Indicación al paciente: '), r.no) : null,
      !r.own && revGet('r:' + r.id) ? h('div', { class: 'small mt6' }, '✓ Revisada por ti · ' + fmtD(revGet('r:' + r.id).f) + (revGet('r:' + r.id).n ? ' · ' + revGet('r:' + r.id).n : '')) : null,
      h('div', { class: 'mt6' }, r.x.filter(e => CASA[e.id]).map((e, i) => h('div', { class: 'row hpi' }, pic(e.id, 'sm'), h('div', { class: 'grow' }, h('div', { class: 'nm' }, (i + 1) + '. ' + CASA[e.id].n), h('div', { class: 'small mut' }, e.d || CASA[e.id].d), e.o ? h('div', { class: 'small' }, e.o) : null)))),
      h('div', { class: 'small mut mt6' }, 'Recuerda revisar dosis, banderas rojas y contraindicaciones de cada paciente.'));
    const bt = [{ l: 'Cerrar', v: null }];
    if (r.own) bt.push({ l: 'Borrar', v: 'del' }); else bt.push({ l: 'Duplicar', v: 'dup' });
    bt.push({ l: 'Usar rutina', c: 'pr', v: 'use' });
    const v = await modal(r.n, b, bt);
    if (v === 'del') { if (await ask('Borrar rutina', '¿Borrar "' + r.n + '"?', 'Borrar', true)) { CFG.casaRut = rutOwn().filter(x => x.id !== r.id); saveCfg(); if (pl.rt === r.id) pl.rt = ''; sv(); drawRut(); } return; }
    if (v === 'dup') { const c = JSON.parse(JSON.stringify(r)); delete c.own; c.id = 'u' + Date.now(); c.n = r.n + ' (mi versión)'; CFG.casaRut = rutOwn().concat([c]); saveCfg(); toast('Rutina duplicada en "Mías"'); drawRut(); return; }
    if (v === 'use') {
      if (pl.x.length && !(await ask('Usar rutina', 'Se reemplazarán los ejercicios, la frecuencia, la intensidad y las escalas del plan actual. Se mantienen el nombre, las fechas y las comorbilidades.', 'Usar'))) return;
      rutApply(pl, r); sv(); render(); toast('Rutina cargada: ajusta dosis y control'); setTimeout(() => { const t = document.querySelector('.selcard'); if (t) window.scrollTo({ top: t.offsetTop - 70, behavior: 'smooth' }); }, 60);
    }
  };
  const rutSave = async () => {
    if (!pl.x.length) { toast('Plan vacío'); return; }
    const own = rutOwn(); const ex = own.find(x => x.id === pl.rt);
    const base = ex || CASA_RUT.find(x => x.id === pl.rt) || {};
    const o = { n: ex ? ex.n + ' (2)' : (base.n ? base.n + ' (mi versión)' : ''), pat: base.pat || pl.pt || '', obj: base.obj || '', a: String((base.lv || [0, 4])[0]), b: String((base.lv || [0, 4])[1]), nota: base.nota || '', no: !!pl.no, mode: 'new' };
    const sp = h('select', null, h('option', { value: '' }, 'General (varias patologías)'), PATS.filter(x => x.id !== 'otra').map(x => h('option', { value: x.id }, x.n.split(' (')[0]))); sp.value = o.pat; sp.onchange = () => { o.pat = sp.value; };
    const lvs = k => { const e = h('select', null, NIVELES.map((n, i) => h('option', { value: String(i) }, n))); e.value = o[k]; e.onchange = () => { o[k] = e.value; }; return e; };
    const oi = inp(o, 'obj', { placeholder: 'Ej.: Fase 2', list: 'objl' });
    const ta = h('textarea', { rows: 4, class: 'full', placeholder: 'Criterios de uso, progresión, precauciones…' }, o.nota); ta.oninput = () => { o.nota = ta.value; };
    const cb = h('input', { type: 'checkbox' }); cb.checked = o.no; cb.onchange = () => { o.no = cb.checked; };
    const nIn = inp(o, 'n', { placeholder: 'Ej.: Hombro: fuerza con banda roja' });
    const b = h('div', null, field('Nombre de la rutina', nIn), field('Patología', sp),
      field('Objetivo', oi), h('datalist', { id: 'objl' }, OBJS.map(x => h('option', { value: x }))),
      h('div', { class: 'grid2' }, field('Nivel desde', lvs('a')), field('Nivel hasta', lvs('b'))),
      field('Nota para el profesional (no se imprime)', ta),
      pl.no ? h('label', { class: 'row small' }, cb, 'Incluir las indicaciones generales al paciente') : null,
      ex ? h('div', { class: 'mt6' }, h('div', { class: 'lbl' }, 'Este plan viene de tu rutina "' + ex.n + '"'), chips([['new', 'Guardar como rutina nueva (conserva la original)'], ['upd', 'Reemplazar la original']], v => o.mode === v, v => { o.mode = v; if (v === 'upd' && o.n === ex.n + ' (2)') o.n = ex.n; if (v === 'new' && o.n === ex.n) o.n = ex.n + ' (2)'; nIn.value = o.n; }, 'wrap')) : null,
      h('div', { class: 'small mut mt6' }, 'Se guardan los ejercicios con su dosis y nota, la frecuencia, la duración, la intensidad, las escalas y las zonas. No se guardan el nombre, las fechas ni las comorbilidades del paciente. Revisa que las notas de los ejercicios no tengan datos personales.'));
    const r = await modal(ex ? 'Guardar rutina' : 'Guardar como rutina', b, [{ l: 'Cancelar', v: null }, { l: 'Guardar', c: 'pr', v: true }]);
    if (!r || !o.n.trim()) { if (r) toast('Falta el nombre'); return; }
    if (ex && o.mode === 'upd' && !(await ask('Reemplazar rutina', 'Se reemplazará "' + ex.n + '" con los ejercicios y la dosis de este plan. La versión anterior no se puede recuperar.', 'Reemplazar', true))) return;
    if (ex && o.mode === 'new' && o.n.trim() === ex.n) o.n = ex.n + ' (2)';
    let a = +o.a, z = +o.b; if (z < a) [a, z] = [z, a];
    const R2 = { id: o.mode === 'upd' && ex ? ex.id : 'u' + Date.now(), n: o.n.trim(), pat: o.pat, obj: o.obj.trim(), lv: [a, z], x: pl.x.map(e => ({ id: e.id, d: e.d || '', o: e.o || '' })), fr: pl.fr, du: pl.du, in: pl.in, no: o.no ? pl.no : '', es: pl.es.slice(), ez: JSON.parse(JSON.stringify(pl.ez || {})), sg: pl.sg, rg: pl.rg, av: pl.av, rs: pl.rs, ds: pl.ds, nota: o.nota.trim() };
    const L = rutOwn(); const i = L.findIndex(x => x.id === R2.id); if (i >= 0) L[i] = R2; else L.push(R2); CFG.casaRut = L; saveCfg();
    pl.rt = R2.id; pl.rn = R2.n; sv(); toast('Rutina guardada'); drawRut();
  };
  drawRut();
  const sel = h('div', { class: 'card selcard' }); m.append(sel);
  const drawSel = () => {
    sel.innerHTML = ''; sel.append(h('div', { class: 'row sb' }, h('div', { class: 'ct' }, 'Ejercicios del plan (' + pl.x.length + ')'), pl.x.length ? h('button', { class: 'btn sm', onclick: async () => { if (await ask('Vaciar plan', 'Se quitarán todos los ejercicios del plan.', 'Vaciar', true)) { pl.x = []; sv(); drawSel(); drawCat(); } } }, 'Vaciar') : null));
    if (!pl.x.length) { sel.append(h('div', { class: 'empty' }, 'Elige una rutina o plantilla, o agrega ejercicios del catálogo. Lo ideal son 3 a 6.')); return; }
    if (pl.rt && pl.rn) sel.append(h('div', { class: 'small mut' }, 'Basado en la rutina: ' + pl.rn));
    const R0 = pl.rt ? rutAll().find(x => x.id === pl.rt) : null;
    if (R0 && (R0.up || R0.dn || R0.pc)) { const fx = id => rutAll().find(x => x.id === id);
      sel.append(h('div', { class: 'progbox' }, h('div', { class: 'small' }, h('b', null, 'Progresión: '), R0.pc || ''),
        h('div', { class: 'row mt6' }, R0.dn && fx(R0.dn) ? h('button', { class: 'btn sm', onclick: () => rutView(fx(R0.dn)) }, '↓ ' + fx(R0.dn).n) : null, R0.up && fx(R0.up) ? h('button', { class: 'btn sm', onclick: () => rutView(fx(R0.up)) }, '↑ ' + fx(R0.up).n) : null))); }
    const allStep = dir => { let n = 0; pl.x.forEach(e => { const c = CASA[e.id]; if (!c) return; const v = doseStep(e.d || c.d, dir); if (v) { e.d = v; n++; } }); sv(); drawSel(); toast(n ? 'Dosis ajustada en ' + n + ' ejercicio(s)' : 'No hay dosis numéricas para ajustar'); };
    sel.append(h('div', { class: 'lbl mt6' }, 'Ajuste rápido de dosis (repeticiones, tiempos y distancias)'), h('div', { class: 'grid2' }, h('button', { class: 'btn sm', onclick: () => allStep(-1) }, '− Todo más suave'), h('button', { class: 'btn sm', onclick: () => allStep(1) }, 'Todo más exigente +')));
    if (pl.x.length > 8) sel.append(h('div', { class: 'banner' }, 'Son muchos ejercicios: con 3 a 6 es más probable que el paciente los haga.'));
    pl.x.forEach((e, i) => { const c = CASA[e.id]; if (!c) return;
      const dose = h('input', { value: e.d || '', placeholder: c.d }); dose.oninput = () => { e.d = dose.value; sv(); };
      const note = h('input', { value: e.o || '', placeholder: 'Nota para el paciente (opcional)' }); note.oninput = () => { e.o = note.value; sv(); };
      const mv = d => { const j = i + d; if (j < 0 || j >= pl.x.length) return; [pl.x[i], pl.x[j]] = [pl.x[j], pl.x[i]]; sv(); drawSel(); };
      sel.append(h('div', { class: 'hpi' }, h('div', { class: 'row' }, pic(e.id, 'sm'), h('div', { class: 'grow', onclick: () => hpExModal(e.id) }, h('div', { class: 'nm' }, (i + 1) + '. ' + c.n), h('div', { class: 'small mut' }, DOMS[EX.find(x => x.id === e.id).dom])),
        h('button', { class: 'ib', 'aria-label': 'Subir', onclick: () => mv(-1) }, '↑'), h('button', { class: 'ib', 'aria-label': 'Bajar', onclick: () => mv(1) }, '↓'), h('button', { class: 'ib', 'aria-label': 'Quitar', onclick: () => { pl.x.splice(i, 1); sv(); drawSel(); drawCat(); } }, '✕')),
        h('label', { class: 'fld' }, h('span', { class: 'lbl' }, 'Cuánto'), h('div', { class: 'row dsr' }, h('button', { class: 'ib', 'aria-label': 'Dosis más suave', onclick: () => { const v = doseStep(e.d || c.d, -1); if (!v) { toast('Ajusta esta dosis a mano'); return; } e.d = v; dose.value = v; sv(); } }, '−'), dose, h('button', { class: 'ib', 'aria-label': 'Dosis más exigente', onclick: () => { const v = doseStep(e.d || c.d, 1); if (!v) { toast('Ajusta esta dosis a mano'); return; } e.d = v; dose.value = v; sv(); } }, '+'))), note)); });
  };
  const add = ids => { ids.forEach(id => { if (CASA[id] && !pl.x.some(x => x.id === id)) pl.x.push({ id, d: '', o: '' }); }); sv(); drawSel(); drawCat(); };
  const useSet = async (ids, label) => {
    if (pl.x.length) { const r = await modal(label, h('p', { class: 'mt0' }, '¿Reemplazar los ejercicios actuales o agregarlos?'), [{ l: 'Cancelar', v: null }, { l: 'Agregar', v: 'a' }, { l: 'Reemplazar', c: 'pr', v: 'r' }]); if (!r) return; if (r === 'r') pl.x = []; }
    add(ids); toast(label + ': ' + ids.length + ' ejercicios'); window.scrollTo({ top: sel.offsetTop - 70, behavior: 'smooth' });
  };
  /* plantillas y sugerencias */
  const tp = h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Plantillas generales por objetivo'),
    h('div', { class: 'chips wrap' }, CASA_PL.map(t => h('button', { class: 'chip', onclick: () => useSet(t.x, t.n) }, t.n))),
    null);
  const sp = { pat: '', lv: 1 };
  const ps = h('select', null, h('option', { value: '' }, 'Elige condición…'), PATS.filter(x => x.id !== 'otra').map(x => h('option', { value: x.id }, x.n))); ps.onchange = () => { sp.pat = ps.value; };
  tp.append(h('div', { class: 'lbl mt12' }, 'Sugerir según condición y nivel de carga'), ps, h('div', { class: 'mt6' }), chips([0, 1, 2, 3, 4].map(i => [i, NIVELES[i]]), v => sp.lv === v, v => { sp.lv = v; }, 'scroll'),
    h('button', { class: 'btn sm', onclick: () => { if (!sp.pat) { toast('Elige una patología'); return; } const ids = hpSuggest(sp.pat, sp.lv, 6); if (!ids.length) { toast('Sin sugerencias para ese nivel'); return; } useSet(ids, 'Sugerencia'); } }, 'Sugerir 6 ejercicios'),
    h('div', { class: 'small mut mt6' }, 'Revisa siempre que cada ejercicio sea seguro para hacerlo solo o con su cuidador.'));
  m.append(tp);
  /* catálogo */
  const cat = h('div', { class: 'card flush' });
  const si = h('input', { class: 'search', type: 'search', placeholder: 'Buscar ejercicio (ej.: escalón, hombro, banda)', value: HQ.q });
  const doms = [...new Set(Object.keys(CASA).map(id => EX.find(x => x.id === id).dom))];
  const ds = h('select', null, h('option', { value: '' }, 'Todos los tipos'), doms.map(k => h('option', { value: k }, DOMS[k]))); ds.value = HQ.dom;
  const lvc = h('div', { class: 'mt6' });
  const drawLv = () => { lvc.innerHTML = ''; lvc.append(chips([[-1, 'Todos los niveles']].concat(NIVELES.map((n, i) => [i, n])), v => HQ.lv === v, v => { HQ.lv = v; drawLv(); drawCat(); }, 'scroll')); };
  drawLv();
  m.append(h('div', { class: 'lbl mt12' }, 'Catálogo para la casa (' + Object.keys(CASA).length + ')'), si, h('div', { class: 'mt6' }), ds, lvc, cat);
  const drawCat = () => {
    cat.innerHTML = ''; const q = HQ.q.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const rows = Object.values(CASA).filter(c => { const e = EX.find(x => x.id === c.id); return (!HQ.dom || e.dom === HQ.dom) && (HQ.lv < 0 || (HQ.lv >= e.lv[0] && HQ.lv <= e.lv[1])) && (!q || (c.n + ' ' + c.p.join(' ') + ' ' + e.n + ' ' + (c.mat || '')).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q)); });
    if (!rows.length) cat.append(h('div', { class: 'empty' }, 'Sin resultados.'));
    rows.forEach(c => { const on = pl.x.some(x => x.id === c.id);
      cat.append(h('div', { class: 'pi' + (on ? ' sel' : '') }, pic(c.id, 'sm'), h('div', { class: 'grow', onclick: () => hpExModal(c.id) }, h('div', { class: 'nm' }, c.n), h('div', { class: 'mt' }, c.d + ' · ' + lvTxt(c.id))),
        h('button', { class: 'btn sm' + (on ? ' pr' : ''), onclick: () => { if (on) pl.x = pl.x.filter(x => x.id !== c.id); else pl.x.push({ id: c.id, d: '', o: '' }); sv(); drawSel(); drawCat(); } }, on ? '✓' : '+'))); });
  };
  si.oninput = () => { HQ.q = si.value; drawCat(); }; ds.onchange = () => { HQ.dom = ds.value; drawCat(); };
  /* indicaciones */
  const pick = (k, opts, lab) => { const other = h('input', { value: opts.includes(pl[k]) ? '' : pl[k], placeholder: 'Otro (escribe)' }); other.oninput = () => { pl[k] = other.value; sv(); cg.querySelectorAll('.chip').forEach(c => c.classList.remove('on')); };
    const cg = chips(opts.map(x => [x, x]).concat(k === 'du' ? [['', 'No indicar']] : []), v => pl[k] === v, v => { pl[k] = v; other.value = ''; sv(); }, 'wrap'); return h('div', null, h('div', { class: 'lbl mt12' }, lab), cg, other); };
  const noT = h('textarea', { rows: 3, placeholder: 'Indicación general (opcional). Ej.: Haga los ejercicios después de tomar sus medicamentos.' }, pl.no || ''); noT.oninput = () => { pl.no = noT.value; sv(); };
  m.append(h('div', { class: 'card mt12' }, h('div', { class: 'ct' }, 'Indicaciones'), pick('fr', CASA_FREC, 'Frecuencia'), pick('du', CASA_DUR, 'Duración'), pick('in', CASA_INT, 'Intensidad'),
    h('div', { class: 'lbl mt12' }, 'Nota general'), noT,
    h('label', { class: 'row mt12' }, inp(pl, 'vr', { type: 'checkbox' }, sv), 'Incluir "más fácil" y "más difícil" en cada ejercicio'),
    h('label', { class: 'row mt6' }, inp(pl, 'rg', { type: 'checkbox' }, sv), 'Incluir registro para marcar los días (tabla de semanas y casillas "Hecho" en cada ejercicio). Desmárcalo en planes de alta para que sea solo su rutina.'),
    h('label', { class: 'row mt6' }, inp(pl, 'ds', { type: 'checkbox' }, sv), 'Incluir "¿Cuánto debo descansar entre series?" (una tabla al inicio: suave 1–2 min, moderado 2–3 min, muy agotador 3–4 min)'),
    h('label', { class: 'row mt6' }, inp(pl, 'rs', { type: 'checkbox' }, sv), 'Recordar la respiración: "bote el aire al hacer la fuerza" (un recuadro al inicio y una línea en cada ejercicio de fuerza y tronco). Para quienes aguantan la respiración.'),
    h('label', { class: 'row mt6' }, inp(pl, 'av', { type: 'checkbox' }, () => { if (pl.av) pl.vr = true; sv(); render(); }), 'Incluir "Cómo avanzar por su cuenta" (para seguir sin controles)'),
    h('div', { class: 'grid2 mt6' }, field('Profesional', inp(pl, 'pr', { placeholder: 'Klgo. Nombre' }, sv)), field('Centro', inp(pl, 'ce', { placeholder: 'Opcional' }, sv)))));
  /* seguridad y automonitoreo */
  const ZDEF = { d: [0, 3], b: [12, 14], c: [3, 4], m: [1, 4], f: [0, 4] };
  const zbox = h('div', { class: 'zbox' });
  const drawZones = () => { zbox.innerHTML = ''; const ks = pl.es.filter(k => ESC[k] && ESC[k].min != null); if (!ks.length) return;
    zbox.append(h('div', { class: 'lbl mt12' }, 'Zona de trabajo de cada escala (se marca encerrada en el PDF y en la página del QR)'));
    ks.forEach(k => { const E = ESC[k]; const z = pl.ez[k]; const nums = []; for (let v = E.min; v <= E.max; v++) nums.push(v);
      const mk = (val, i) => { const sl = h('select', null, i === 0 ? h('option', { value: '' }, 'Sin zona') : null, nums.map(v => h('option', { value: v }, String(v)))); sl.value = val == null ? '' : String(val); return sl; };
      const a = mk(z ? z[0] : null, 0), b2 = mk(z ? z[1] : (ZDEF[k] || [E.min, E.max])[1], 1);
      const upd = () => { if (a.value === '') { delete pl.ez[k]; b2.disabled = true; } else { let x = +a.value, y = +b2.value; if (y < x) { y = x; b2.value = x; } pl.ez[k] = [x, y]; b2.disabled = false; } sv(); prev(); };
      const pv = h('div', { class: 'escrow' }); const prev = () => { pv.innerHTML = ''; const zz = pl.ez[k]; nums.forEach(v => { const c = escCol(v, E.min, E.max); pv.append(h('span', { class: zz && v >= zz[0] && v <= zz[1] ? 'zon' : 'zoff', style: `background:rgb(${c.join(',')})` }, String(v))); }); };
      a.onchange = upd; b2.onchange = upd; b2.disabled = !z;
      zbox.append(h('div', { class: 'zrow' }, h('div', { class: 'small' }, h('b', null, EL[k])), h('div', { class: 'row' }, h('span', { class: 'small' }, 'Desde'), a, h('span', { class: 'small' }, 'hasta'), b2,
        !z ? h('button', { class: 'btn sm', onclick: () => { pl.ez[k] = (ZDEF[k] || [E.min, E.max]).slice(); sv(); drawZones(); } }, 'Usar habitual (' + (ZDEF[k] || []).join('–') + ')') : null), pv)); prev(); }); };
  /* láminas con imágenes: caídas */
  const edBox = h('div');
  const drawEd = () => { edBox.innerHTML = ''; edBox.append(chips(EDU_ORD.map(k => [k, EDU[k].n]), k => pl.ed.includes(k), k => { pl.ed = pl.ed.includes(k) ? pl.ed.filter(x => x !== k) : EDU_ORD.filter(x => x === k || pl.ed.includes(x)); sv(); }, 'wrap')); };
  const edView = () => { const body = h('div', null, h('div', { class: 'small mut' }, 'Morado: paciente · Verde: cuidador. Toca un título para agregarlo o quitarlo del plan.'),
      EDU_ORD.map(k => { const S = EDU[k]; return h('div', { class: 'card' }, h('div', { class: 'ct' }, S.n + (pl.ed.includes(k) ? ' ✓' : '')), h('div', { class: 'edug', html: S.pnl.map(p => `<figure>${eduSVG(p.s)}<figcaption>${p.c}</figcaption></figure>`).join('') }),
        S.r ? h('div', { class: 'alert mt6' }, S.r.map(x => h('div', { class: 'small' }, x))) : null, h('div', { class: 'banner mt6' }, h('div', null, h('b', null, 'Para ti: '), EDU_NOTA[k])), revBox('e:' + k)); }));
    return modal('Caídas: láminas con imágenes', body, [{ l: 'Cerrar', v: true }], 'tall'); };
  m.append(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Caídas: láminas con imágenes'), h('div', { class: 'small mut' }, 'Pasos con dibujos y poco texto para el paciente y el cuidador. Se agregan al PDF y a la página del QR.'), edBox,
    h('div', { class: 'row mt6' }, h('button', { class: 'btn sm', onclick: () => edView() }, 'Ver las láminas'),
      h('button', { class: 'btn sm', onclick: async () => { const ks = pl.ed.length ? pl.ed : EDU_ORD; toast('Preparando PDF…'); try { const blob = await NKP.eduPdf(ks, Object.assign({ logo: await NKP.imgPng('icon-192.png'), pr: pl.pr, ce: pl.ce }, CFG.prn || {})); pdfModal(blob, pdfName('caidas-que-hacer', '')); } catch (e) { toast('No se pudo crear el PDF'); } } }, 'PDF solo de las láminas'))));
  drawEd();
  const EL = { d: 'Dolor 0–10', b: 'Borg 6–20', c: 'Borg modificada 0–10', m: 'Mareo 0–10', f: 'Cansancio 0–10', h: 'Prueba del habla', r: 'Registro diario' };
  m.append(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Seguridad y automonitoreo'),
    h('label', { class: 'row' }, inp(pl, 'sg', { type: 'checkbox' }, sv), 'Incluir guía de seguridad: cuándo no hacerlos, qué es normal y semáforo'),
    h('div', { class: 'small mut mt6' }, 'Siempre se incluye el recuadro "Cuándo detenerse" con las señales de alarma y el 131.'),
    h('div', { class: 'lbl mt12' }, 'Escalas para que el paciente se automonitoree (en el PDF y en la página del QR)'),
    chips(ESC_ORD.map(k => [k, EL[k]]), k => pl.es.includes(k), k => { pl.es = pl.es.includes(k) ? pl.es.filter(x => x !== k) : ESC_ORD.filter(x => x === k || pl.es.includes(x)); sv(); drawZones(); }, 'wrap'),
    zbox,
    h('button', { class: 'btn sm mt6', onclick: () => escPreview() }, 'Ver cómo se explican'),
    h('div', { class: 'small mut mt6' }, 'Las escalas de Borg se presentan con descripciones simples redactadas para pacientes, no con las anclas verbales oficiales (protegidas por derechos de autor). Si tu centro tiene la versión oficial con licencia, puedes entregarla impresa junto al plan.')));
  /* entregar */
  const PR = CFG.prn || (CFG.prn = { bn: false, lg: false, cp: false });
  const prChips = chips([['bn', 'Blanco y negro'], ['lg', 'Letra más grande'], ['cp', 'Compacto (menos páginas)']], k => !!PR[k], k => { PR[k] = !PR[k]; CFG.prn = PR; saveCfg(); }, 'wrap');
  m.append(h('div', { class: 'card' }, h('div', { class: 'ct' }, 'Entregar al paciente'),
    h('div', { class: 'lbl' }, 'Impresión del PDF (queda guardada para los próximos planes)'), prChips,
    h('div', { class: 'small mut mb8' }, 'Con "Blanco y negro", el PDF que abres en pantalla se ve igual a como saldrá impreso. "Compacto" achica los dibujos y quita las casillas por ejercicio (queda la tabla de registro). Para menos páginas, también puedes desmarcar secciones (guía de seguridad, escalas, cuidador, láminas).'),
    h('div', { class: 'grid2' }, h('button', { class: 'btn pr', onclick: () => hpQR(pl) }, '▦ Mostrar QR'), h('button', { class: 'btn pr', onclick: () => hpPdf(pl) }, '📄 PDF para imprimir')),
    h('div', { class: 'row mt6' }, h('button', { class: 'btn sm', onclick: () => { const t = NKP.planText(pl); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Texto copiado'), () => modal('Texto', h('textarea', { rows: 14, class: 'full' }, t), [{ l: 'Cerrar', v: true }])); } }, 'Copiar texto'),
      h('button', { class: 'btn sm', onclick: () => rutSave() }, 'Guardar como rutina'),
      h('button', { class: 'btn sm', onclick: async () => { if (await ask('Nuevo plan', 'Se borrará el borrador actual.', 'Nuevo')) { HP = hpNew(); RQ.pt = null; RQ.obj = ''; hpSave(); render(); } } }, 'Nuevo plan')),
    h('div', { class: 'small mut mt6' }, 'El QR abre una página con sus ejercicios, dibujos y un registro diario. Funciona sin cuenta, sin correo y sin guardar datos en internet.')));
  const H = lsGet(HH_K, []);
  if (H.length) m.append(h('div', { class: 'card flush' }, h('div', { class: 'ct', style: 'padding:12px 14px 0' }, 'Planes recientes'), H.map(x => h('div', { class: 'pi', onclick: async () => { if (pl.x.length && !(await ask('Abrir plan', 'Se reemplazará el borrador actual.', 'Abrir'))) return; HP = Object.assign(hpNew(), x.pl); hpSave(); render(); window.scrollTo(0, 0); } },
    h('div', { class: 'grow' }, h('div', { class: 'nm' }, x.n || 'Sin nombre'), h('div', { class: 'mt' }, x.c + ' ejercicios · ' + new Date(x.ts).toLocaleDateString('es-CL'))), h('span', { class: 'tag mu' }, 'Abrir')))));
  drawSel(); drawCat(); drawZones();
}

function escPreview() {
  const body = h('div', null, ESC_ORD.map(k => { const E = ESC[k];
    return h('div', { class: 'card' }, h('div', { class: 'ct' }, E.n), h('div', { class: 'small mut' }, E.uso),
      E.min != null ? h('div', { class: 'escrow' }, Array.from({ length: E.max - E.min + 1 }, (_, i) => { const v = E.min + i, c = escCol(v, E.min, E.max); return h('span', { style: `background:rgb(${c.join(',')})` }, String(v)); })) : null,
      E.z && !E.hab ? h('div', { class: 'small mt6' }, E.z.map(z => (z[0] === z[1] ? z[0] : z[0] + '–' + z[1]) + ': ' + z[2]).join(' · ')) : null,
      E.hab ? h('ul', { class: 'small' }, E.z.map(z => h('li', null, h('b', null, z[1] + ': '), z[2]))) : null,
      E.meta ? h('div', { class: 'small mt6' }, h('b', null, E.meta)) : null); }));
  return modal('Escalas para el paciente', body, [{ l: 'Cerrar', v: true }], 'tall');
}

function lvTxt(id) { const e = EX.find(x => x.id === id); if (!e) return ''; const a = NIVELES[e.lv[0]], b = NIVELES[e.lv[1]]; return e.lv[0] === e.lv[1] ? a : a + ' a ' + b.toLowerCase(); }

function comPreview(pl) {
  return modal('Consejos por comorbilidad (' + (pl.cmm === 'm' ? 'con mediciones' : 'sencillos') + ')', h('div', null, CASA_COM_ORD.map(k => { const C = CASA_COM[k];
    const I = comItems(Object.assign({}, pl, { cq: pl.cm.includes(k) ? pl.cq : {} }), k); return h('div', { class: 'card' }, h('div', { class: 'ct' }, C.n + (pl.cm.includes(k) ? ' ✓' : '')), h('div', { class: 'small' }, h('b', null, 'Cuide:')), h('ul', { class: 'small' }, I.t.map(x => h('li', null, x))), h('div', { class: 'alert' }, h('b', null, 'Deténgase o consulte si:'), h('ul', { class: 'small' }, I.r.map(x => h('li', null, x))))); }),
    h('div', { class: 'small mut' }, 'Fuentes: Mayo Clinic (diabetes y ejercicio; estatinas), ACSM (hipertensión y EPOC), planes de acción de insuficiencia cardíaca (Alberta Health Services, HSE) y consensos de ejercicio en osteoporosis.')), [{ l: 'Cerrar', v: true }], 'tall');
}
