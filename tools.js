/* TraumaKine · herramientas con sensores del teléfono (v1.9)
   Marcha/TUG con acelerómetro o con toques, golpeteo de dedos, temblor y metrónomo de claves.
   Son medidas complementarias: no reemplazan los tests validados ni el cronómetro del protocolo. */

const SENS = { cad: null };
try { SENS.cad = Number(localStorage.getItem('tk_cad')) || null; } catch (e) { }
const setCad = c => { SENS.cad = c; try { localStorage.setItem('tk_cad', String(c)); } catch (e) { } };
const fx = (v, d) => v == null || isNaN(v) ? '—' : (Math.round(v * 10 ** d) / 10 ** d).toFixed(d).replace('.', ',');

async function motionPerm() {
  if (typeof DeviceMotionEvent === 'undefined') return 'nosensor';
  if (typeof DeviceMotionEvent.requestPermission === 'function') {
    try { return (await DeviceMotionEvent.requestPermission()) === 'granted' ? 'ok' : 'denied'; } catch (e) { return 'denied'; }
  }
  return 'ok';
}
function listenMotion(cb) {
  const f = e => { const g = e.accelerationIncludingGravity || {}, a = e.acceleration || {}; cb({ t: performance.now(), gx: g.x || 0, gy: g.y || 0, gz: g.z || 0, ax: a.x, ay: a.y, az: a.z }); };
  window.addEventListener('devicemotion', f); return () => window.removeEventListener('devicemotion', f);
}
let AC = null;
function beep(freq, dur, when) {
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
    const o = AC.createOscillator(), g = AC.createGain(); const t0 = when || AC.currentTime; o.frequency.value = freq || 880; o.type = 'square';
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t0 + (dur || 0.06));
    o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + (dur || 0.06) + 0.02); } catch (e) { }
}
const rr = pr => pr.then(() => { if (R.v === 'pac') render(); });
const median = a => { const b = [...a].sort((x, y) => x - y); const n = b.length; return n ? (n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2) : null; };
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const sd = a => { const m = mean(a); return a.length > 1 ? Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)) : 0; };

/* ---------- análisis de marcha a partir de la magnitud de aceleración ---------- */
function gaitAnalyze(S) {
  if (S.length < 20) return null;
  const t = S.map(s => s.t / 1000), mag = S.map(s => Math.hypot(s.gx, s.gy, s.gz));
  const win = (arr, i, w) => { let a = 0, n = 0; for (let j = Math.max(0, i - w); j <= Math.min(arr.length - 1, i + w); j++) { a += arr[j]; n++; } return a / n; };
  const dt = (t[t.length - 1] - t[0]) / (t.length - 1) || 0.016;
  const wb = Math.max(1, Math.round(0.5 / dt)), ws = Math.max(1, Math.round(0.05 / dt));
  const hp = mag.map((v, i) => v - win(mag, i, wb)); const sm = hp.map((v, i) => win(hp, i, ws));
  // actividad: desviación móvil de 0,5 s
  const act = sm.map((v, i) => { let a = 0, n = 0; for (let j = Math.max(0, i - wb); j <= Math.min(sm.length - 1, i + wb); j++) { a += sm[j] * sm[j]; n++; } return Math.sqrt(a / n); });
  const thrA = 0.35; let on = act.findIndex(a => a > thrA), off = -1;
  for (let i = act.length - 1; i >= 0; i--) if (act[i] > thrA) { off = i; break; }
  if (on < 0 || off <= on) return { dur: 0, steps: 0 };
  const seg = sm.slice(on, off + 1), segT = t.slice(on, off + 1); const thrP = Math.max(0.6, 0.5 * sd(seg));
  const peaks = []; for (let i = 1; i < seg.length - 1; i++) if (seg[i] > thrP && seg[i] >= seg[i - 1] && seg[i] > seg[i + 1] && (!peaks.length || segT[i] - peaks[peaks.length - 1] > 0.28)) peaks.push(segT[i]);
  const iv = peaks.slice(1).map((x, i) => x - peaks[i]).filter(x => x < 2);
  const mi = median(iv);
  return { dur: t[off] - t[on], steps: peaks.length, cad: mi ? 60 / mi : null, cvStep: iv.length > 3 ? sd(iv) / mean(iv) * 100 : null };
}

function toolGait() {
  let mode = 'sensor', test = '10mwt', run = false, S = [], stop = null, t0 = 0, taps = [], timer = null, lastMove = 0, moved = false, part = 'beep', dm = '10', endFn = null;
  const body = h('div'); const out = h('div', { class: 'resbox' }); const big = h('div', { class: 'bigt' }, '0,0 s');
  const dist = h('input', { type: 'text', inputmode: 'decimal', value: '10' });
  const info = h('div', { class: 'small mt6' });
  const setInfo = () => { const lz = test === '10mwt' && dm === '6';
    info.textContent = mode === 'sensor' ? ('Fija el teléfono a la zona lumbar (cinturón o banda elástica, pantalla hacia afuera). ' + (part === 'mov' ? 'Pulsa Iniciar con el paciente quieto: cuando aparezca "LISTO" dale la señal (gesto, toque en el hombro; en Android el teléfono vibra en su espalda). El tiempo parte solo cuando empieza a moverse.' : 'Pulsa Iniciar: tras 3 pitidos el paciente parte.') + ' Se detiene solo al quedar quieto 2 s (o con Detener).' + (lz ? ' Ojo: el sensor no sabe dónde están las marcas de 2 y 8 m; para la partida lanzada usa el cronómetro con toques.' : ''))
      : (lz ? 'Partida lanzada: el paciente camina los 10 m completos. Toca el botón grande cuando su primer pie cruce la marca de 2 m; si quieres cadencia, toca en cada paso; Detener cuando cruce la marca de 8 m.' : 'Sostén el teléfono. Primer toque en el botón grande = partida; luego un toque por cada paso que veas (opcional); Detener al cruzar la meta.');
    drawPc(); pc.style.display = mode === 'sensor' ? '' : 'none'; dmc.style.display = test === '10mwt' ? '' : 'none'; };
  const pc = h('div'); const drawPc = () => { pc.innerHTML = ''; pc.append(h('div', { class: 'lbl mt12' }, 'Partida'), chips([['beep', '3 pitidos'], ['mov', 'Al empezar a moverse (sin pitido)']], v => part === v, v => { part = v; setInfo(); reset(); })); };
  const dmc = h('div', null, h('div', { class: 'lbl mt12' }, 'Tramo cronometrado'), chips([['10', '10 m (partida detenida)'], ['6', '6 m centrales (2 m para acelerar y 2 para frenar)']], v => dm === v, v => { dm = v; dist.value = v; setInfo(); reset(); }, 'wrap'));
  const modes = chips([['sensor', 'Sensor en el paciente'], ['tap', 'Cronómetro + toques por paso']], v => mode === v, v => { mode = v; setInfo(); reset(); });
  const tests = chips([['10mwt', 'Marcha (10MWT)'], ['tug', 'TUG']], v => test === v, v => { test = v; if (v === 'tug' && mode === 'sensor') part = 'mov'; setInfo(); reset(); });
  const tapBtn = h('button', { type: 'button', class: 'tapbig' }, 'Toca para partir');
  const startBtn = h('button', { type: 'button', class: 'btn pr' }, 'Iniciar'), stopBtn = h('button', { type: 'button', class: 'btn' }, 'Detener');
  const reset = () => { if (stop) stop(); stop = null; run = false; endFn = null; S = []; taps = []; clearInterval(timer); big.textContent = '0,0 s'; big.classList.remove('flash'); out.innerHTML = ''; tapBtn.textContent = 'Toca para partir'; tapBtn.style.display = mode === 'tap' ? '' : 'none'; startBtn.style.display = mode === 'sensor' ? '' : 'none'; };
  const tickT = () => { clearInterval(timer); timer = setInterval(() => { big.textContent = fx((performance.now() - t0) / 1000, 1) + ' s'; }, 100); };
  const finish = r => {
    run = false; clearInterval(timer); if (stop) stop(); stop = null; beep(660, 0.15);
    if (!r || !r.dur) { out.innerHTML = ''; out.append(h('div', { class: 'dn' }, 'No se detectó movimiento suficiente. Revisa la fijación del teléfono o usa el modo con toques.')); return; }
    const d = num(dist.value) || 10; const sp = test === '10mwt' ? d / r.dur : null;
    big.textContent = fx(r.dur, 1) + ' s'; out.innerHTML = '';
    out.append(h('b', null, fx(r.dur, 1) + ' s · ' + r.steps + ' pasos'),
      h('div', null, 'Cadencia: ' + (r.cad ? fx(r.cad, 0) + ' pasos/min' : '—') + (sp ? ' · Velocidad: ' + fx(sp, 2) + ' m/s' : '') + (sp && r.steps ? ' · Longitud de paso ≈ ' + fx(d / r.steps, 2) + ' m' : '')),
      r.cvStep != null ? h('div', { class: 'small' }, 'Variabilidad del intervalo de paso (CV): ' + fx(r.cvStep, 1) + ' %') : null,
      h('div', { class: 'small mut mt6' }, mode === 'sensor' ? (part === 'mov' ? 'Tiempo desde que empieza a moverse hasta que queda quieto: no incluye el tiempo de reacción a la orden, por eso puede ser algunas décimas menor que con cronómetro. ' : '') + (test === '10mwt' ? 'Incluye la aceleración inicial y la detención (partida detenida). ' : '') + 'Valida contra tu cronómetro.' : 'Tiempo según tus toques' + (test === '10mwt' && dm === '6' ? ' entre las marcas de 2 y 8 m (partida lanzada).' : '.')),
      h('div', { class: 'row mt12' },
        r.cad ? h('button', { class: 'btn sm', onclick: () => { setCad(Math.round(r.cad)); toast('Cadencia guardada para el metrónomo'); } }, 'Usar cadencia en metrónomo') : null,
        h('button', { class: 'btn sm pr', onclick: () => { closeTop(); rr(testModal(cur(), test === '10mwt' ? '10mwt' : 'tug', { pre: test === '10mwt' ? { s: String(fx(r.dur, 2)), dist: String(d), pasos: String(r.steps) } : { v: String(fx(r.dur, 1)) }, nota: 'Medido con ' + (mode === 'sensor' ? 'sensor' : 'cronómetro de la app') })); } }, 'Registrar como ' + (test === '10mwt' ? '10MWT' : 'TUG'))));
  };
  startBtn.onclick = async () => {
    if (run) return; const pm = await motionPerm();
    if (pm !== 'ok') { out.innerHTML = ''; out.append(h('div', { class: 'dn' }, pm === 'denied' ? 'Permiso de movimiento denegado. En iPhone: Ajustes > Safari > Movimiento y orientación.' : 'Este dispositivo no entrega datos de acelerómetro: usa el modo con toques.')); return; }
    run = true; S = []; out.innerHTML = '';
    const mag = q => Math.hypot(q.gx, q.gy, q.gz);
    const devOf = (s2) => { const k = S.length; if (k < 6) return 0; const prev = S.slice(-6, -1).map(mag); return Math.abs(mag(s2) - mean(prev)); };
    const goOn = s2 => { if (moved && s2.t - lastMove > 2000 && s2.t - t0 > 3000) end(); if (s2.t - t0 > 180000) end(); };
    const end = endFn = () => { if (!moved) { reset(); return; } const r = gaitAnalyze(S); if (r && mode === 'sensor') r.dur = (motionEnd(S, t0, lastMove) - t0) / 1000; finish(r); };
    if (part === 'mov') {
      let st = 'base', b0 = performance.now(), calm = b0; big.textContent = 'Quieto…'; big.classList.remove('flash');
      stop = listenMotion(s2 => { S.push(s2); const dv = devOf(s2);
        if (st === 'base') { if (dv > 0.5) calm = s2.t; if (s2.t - calm > 1000 && s2.t - b0 > 1200) { st = 'ready'; big.textContent = 'LISTO'; big.classList.add('flash'); beep(1320, 0.12); try { navigator.vibrate && navigator.vibrate([400]); } catch (e) { } } return; }
        if (st === 'ready') { if (dv > 0.8) { st = 'go'; t0 = s2.t; lastMove = s2.t; moved = true; big.classList.remove('flash'); tickT(); } return; }
        if (dv > 0.6) lastMove = s2.t; goOn(s2); });
      return;
    }
    big.textContent = '3'; beep(880); try { navigator.vibrate && navigator.vibrate(150); } catch (e) { } await new Promise(r => setTimeout(r, 800)); big.textContent = '2'; beep(880); try { navigator.vibrate && navigator.vibrate(150); } catch (e) { } await new Promise(r => setTimeout(r, 800)); big.textContent = '1'; beep(880); try { navigator.vibrate && navigator.vibrate(150); } catch (e) { } await new Promise(r => setTimeout(r, 800));
    if (!run) return; beep(1320, 0.2); try { navigator.vibrate && navigator.vibrate(500); } catch (e) { } t0 = performance.now(); lastMove = t0; moved = false; tickT();
    stop = listenMotion(s2 => { S.push(s2); if (devOf(s2) > 0.6) { lastMove = s2.t; moved = true; } goOn(s2); });
  };
  stopBtn.onclick = () => { if (mode === 'sensor' && run) (endFn ? endFn() : finish(gaitAnalyze(S))); else if (mode === 'tap' && taps.length) { const dur = (performance.now() - t0) / 1000; const iv = taps.slice(1).map((x, i) => (x - taps[i]) / 1000); const mi = median(iv); finish({ dur, steps: taps.length - 1, cad: mi ? 60 / mi : null, cvStep: iv.length > 3 ? sd(iv) / mean(iv) * 100 : null }); } else reset(); };
  tapBtn.addEventListener('pointerdown', e => { e.preventDefault(); if (mode !== 'tap') return; const now = performance.now(); if (!taps.length) { t0 = now; taps.push(now); run = true; tickT(); tapBtn.textContent = 'Toca en cada paso'; beep(1320, 0.05); } else { taps.push(now); tapBtn.textContent = (taps.length - 1) + ' pasos'; } });
  body.append(modes, h('div', { class: 'lbl mt12' }, 'Prueba'), tests, dmc, pc, info, field('Distancia cronometrada (m)', dist), big, tapBtn, h('div', { class: 'row mt12' }, startBtn, stopBtn), out);
  setInfo(); reset();
  modal('Marcha y TUG con el teléfono', body, [{ l: 'Cerrar', v: null }], 'tall').then(() => { run = false; if (stop) stop(); clearInterval(timer); });
}

/* ---------- golpeteo alternado de dedos ---------- */
function toolTap() {
  let dur = 10, hand = 'd', st = 'idle', taps = [], miss = 0, t0 = 0, last = null, timer = null; const R = {};
  const body = h('div'); const out = h('div'); const big = h('div', { class: 'bigt' }, '10,0 s');
  const area = h('div', { class: 'taparea locked' }); const A = h('div', { class: 'tgt' }, 'A'), B = h('div', { class: 'tgt' }, 'B'); area.append(A, B);
  const msg = h('div', { class: 'tapmsg' });
  const arm = h('button', { type: 'button', class: 'btn pr full' }, 'Preparar intento');
  const handC = h('div'), durC = h('div');
  const drawSel = () => { handC.innerHTML = ''; durC.innerHTML = '';
    handC.append(chips([['d', 'Mano derecha' + (R.d ? ' ✓' : '')], ['i', 'Mano izquierda' + (R.i ? ' ✓' : '')]], v => hand === v, v => { if (st === 'run') return; hand = v; setSt('idle'); drawSel(); }));
    durC.append(chips([[10, '10 s'], [20, '20 s'], [30, '30 s']], v => dur === v, v => { if (st === 'run') return; dur = v; setSt('idle'); })); };
  const setSt = x => { st = x; clearInterval(timer); A.classList.remove('on'); B.classList.remove('on');
    area.classList.toggle('locked', st === 'idle' || st === 'done');
    if (st === 'idle') { big.textContent = fx(dur, 1) + ' s'; msg.textContent = 'Bloqueado. Pulsa "Preparar intento" cuando el paciente esté listo.'; arm.textContent = 'Preparar intento'; arm.disabled = false; }
    if (st === 'armed') { taps = []; miss = 0; last = null; big.textContent = fx(dur, 1) + ' s'; msg.textContent = 'Listo: el tiempo parte con el primer toque en A o B (' + (hand === 'd' ? 'mano derecha' : 'mano izquierda') + ').'; arm.textContent = 'Cancelar'; }
    if (st === 'run') { msg.textContent = '¡Toca A y B alternadamente!'; arm.textContent = 'Detener'; }
    if (st === 'done') { big.textContent = '0,0 s'; msg.textContent = 'Terminado y bloqueado: el resultado quedó guardado. Pulsa "Preparar intento" para otra medición.'; arm.textContent = 'Preparar intento'; } };
  arm.onclick = () => { if (st === 'idle' || st === 'done') setSt('armed'); else if (st === 'armed') setSt('idle'); else if (st === 'run') { setSt('idle'); toast('Intento cancelado'); } };
  const end = () => {
    if (st !== 'run') return; clearInterval(timer); beep(660, 0.15);
    const iv = taps.slice(1).map((x, i) => x - taps[i]); const n = taps.length; const third = Math.max(1, Math.floor(iv.length / 3));
    const r1 = mean(iv.slice(0, third)), r3 = mean(iv.slice(-third)); const dec = r1 && r3 ? Math.round((r3 - r1) / r1 * 100) : null;
    R[hand] = { n, per10: Math.round(n / dur * 10), hz: n / dur, cv: iv.length > 3 ? sd(iv) / mean(iv) * 100 : null, dec, miss, dur };
    setSt('done'); drawSel(); draw();
  };
  const draw = () => {
    out.innerHTML = ''; const rows = [['d', 'Derecha'], ['i', 'Izquierda']].filter(([k]) => R[k]);
    if (!rows.length) return;
    out.append(h('div', { class: 'card mt12' }, rows.map(([k, l]) => h('div', { class: 'li' }, h('b', null, l + ': ' + R[k].n + ' toques en ' + R[k].dur + ' s (' + R[k].per10 + ' en 10 s · ' + fx(R[k].hz, 1) + ' Hz)'),
      h('div', { class: 'small' }, 'Regularidad (CV del intervalo): ' + fx(R[k].cv, 1) + ' % · Decremento final: ' + (R[k].dec == null ? '—' : R[k].dec + ' %') + ' · Fuera del círculo: ' + R[k].miss))),
      R.d && R.i ? h('div', { class: 'small mt6' }, 'Asimetría: ' + Math.round(Math.abs(R.d.per10 - R.i.per10) / Math.max(R.d.per10, R.i.per10) * 100) + ' % (más lenta: ' + (R.d.per10 < R.i.per10 ? 'derecha' : 'izquierda') + ')') : null,
      h('div', { class: 'small mut mt6' }, 'Decremento positivo = intervalos más largos al final (efecto secuencia de la bradicinesia).'),
      h('button', { class: 'btn sm pr mt12', onclick: () => { closeTop(); rr(testModal(cur(), 'tap', { pre: { d: R.d ? String(R.d.per10) : '', i: R.i ? String(R.i.per10) : '', decD: R.d ? R.d.dec : null, decI: R.i ? R.i.dec : null, cvD: R.d ? Math.round(R.d.cv) : null, cvI: R.i ? Math.round(R.i.cv) : null, dur } })); } }, 'Registrar como test')));
  };
  area.addEventListener('pointerdown', e => {
    e.preventDefault(); if (st === 'idle' || st === 'done') return; const tg = e.target.closest('.tgt');
    if (st === 'armed') { if (!tg) return; st = 'run'; setSt('run'); taps = []; miss = 0; t0 = performance.now(); beep(1320, 0.05);
      timer = setInterval(() => { const el = dur - (performance.now() - t0) / 1000; if (el <= 0) { end(); return; } big.textContent = fx(el, 1) + ' s'; }, 50); }
    if ((performance.now() - t0) / 1000 >= dur) { end(); return; }
    if (!tg) { miss++; return; } if (tg === last) return; last = tg; taps.push(performance.now()); A.classList.toggle('on', tg === A); B.classList.toggle('on', tg === B);
  });
  body.append(h('div', { class: 'small' }, 'Teléfono sobre la mesa. El paciente toca alternadamente A y B con el índice, lo más rápido y amplio posible. Solo cuentan los toques que alternan. Al terminar el tiempo la pantalla se bloquea.'),
    h('div', { class: 'lbl mt12' }, 'Mano'), handC, h('div', { class: 'lbl mt12' }, 'Duración'), durC, big, msg, area, arm, out);
  drawSel(); setSt('idle');
  modal('Golpeteo de dedos', body, [{ l: 'Cerrar', v: null }], 'tall').then(() => { st = 'idle'; clearInterval(timer); });
}

/* ---------- temblor ---------- */
function tremorAnalyze(S) {
  if (S.length < 100) return null;
  const t = S.map(s => s.t / 1000); const t00 = t[0];
  const hasLin = S.every(s => s.ax != null);
  const comp = ['x', 'y', 'z'].map(c => S.map(s => hasLin ? s['a' + c] : s['g' + c]));
  const dt = (t[t.length - 1] - t00) / (t.length - 1); const w = Math.max(1, Math.round(0.25 / dt));
  const hpf = a => a.map((v, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - w); j <= Math.min(a.length - 1, i + w); j++) { s += a[j]; n++; } return v - s / n; });
  const H = comp.map(hpf);
  let best = { f: 0, p: 0 }, tot = 0; const spec = [];
  for (let f = 2; f <= 14.01; f += 0.1) {
    let p = 0; for (const a of H) { let c = 0, s = 0; for (let i = 0; i < a.length; i++) { const ph = 2 * Math.PI * f * (t[i] - t00); c += a[i] * Math.cos(ph); s += a[i] * Math.sin(ph); } p += c * c + s * s; }
    spec.push([f, p]); tot += p; if (p > best.p) best = { f, p };
  }
  const near = spec.filter(([f]) => Math.abs(f - best.f) <= 0.5).reduce((a, [, p]) => a + p, 0);
  const rms = Math.sqrt(H.reduce((acc, a) => acc + a.reduce((x, y) => x + y * y, 0) / a.length, 0));
  return { hz: Math.round(best.f * 10) / 10, rms, conc: near / tot, spec, fs: 1 / dt };
}
function toolTremor() {
  let cond = 'Reposo', lado = 'Derecho', run = false, stop = null, S = [];
  const body = h('div'); const out = h('div', { class: 'resbox' }); const big = h('div', { class: 'bigt' }, '10 s');
  const conds = chips(['Reposo', 'Postural', 'Acción'], v => cond === v, v => { cond = v; }); const lados = chips(['Derecho', 'Izquierdo'], v => lado === v, v => { lado = v; });
  const go1 = h('button', { type: 'button', class: 'btn pr' }, 'Iniciar (10 s)');
  go1.onclick = async () => {
    if (run) return; const pm = await motionPerm(); if (pm !== 'ok') { out.innerHTML = ''; out.append(h('div', { class: 'dn' }, pm === 'denied' ? 'Permiso de movimiento denegado. En iPhone: Ajustes > Safari > Movimiento y orientación.' : 'Este dispositivo no entrega datos de acelerómetro.')); return; }
    run = true; S = []; out.innerHTML = ''; big.textContent = 'Prepárate…'; beep(880); await new Promise(r => setTimeout(r, 2000)); beep(1320, 0.15);
    const t0 = performance.now(); stop = listenMotion(s => S.push(s));
    const iv = setInterval(() => { const el = 10 - (performance.now() - t0) / 1000; big.textContent = Math.max(0, Math.ceil(el)) + ' s'; if (el <= 0) { clearInterval(iv); stop(); stop = null; run = false; beep(660, 0.15); show(tremorAnalyze(S)); } }, 100);
  };
  const show = r => {
    out.innerHTML = ''; if (!r) { out.append(h('div', { class: 'dn' }, 'Muy pocas muestras: repite la medición.')); return; }
    const rhythmic = r.conc > 0.25 && r.rms > 0.05;
    const W = 300, Hh = 80, mx = Math.max(...r.spec.map(x => x[1]));
    const pts = r.spec.map(([f, p]) => `${(10 + (f - 2) / 12 * (W - 20)).toFixed(1)},${(Hh - p / mx * (Hh - 6)).toFixed(1)}`).join(' ');
    const svg = `<svg viewBox="0 0 ${W} ${Hh + 14}" width="100%" class="spec"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="1.6"/>${[2, 4, 6, 8, 10, 12, 14].map(f => `<text x="${10 + (f - 2) / 12 * (W - 20)}" y="${Hh + 12}" font-size="9" text-anchor="middle">${f}</text>`).join('')}</svg>`;
    const sp = h('div'); sp.innerHTML = svg;
    out.append(h('b', null, rhythmic ? 'Oscilación rítmica: ' + fx(r.hz, 1) + ' Hz' : 'Sin oscilación rítmica clara'), h('div', null, 'Amplitud RMS: ' + fx(r.rms, 3) + ' m/s² · concentración del espectro: ' + Math.round(r.conc * 100) + ' %'), sp, h('div', { class: 'small mut' }, 'Espectro 2–14 Hz · muestreo ≈ ' + Math.round(r.fs) + ' Hz · ' + cond + ' · ' + lado),
      h('button', { class: 'btn sm pr mt12', onclick: () => { closeTop(); rr(testModal(cur(), 'temblor', { pre: { v: fx(r.rms, 3), hz: rhythmic ? fx(r.hz, 1) : '', cond, lado } })); } }, 'Registrar como test'));
  };
  body.append(h('div', { class: 'small' }, 'Reposo: teléfono en la mano relajada, apoyada sobre el muslo. Postural: brazos extendidos al frente sosteniendo el teléfono. Mantén siempre la misma forma de tomarlo.'), h('div', { class: 'lbl mt12' }, 'Condición'), conds, h('div', { class: 'lbl mt12' }, 'Lado'), lados, big, h('div', { class: 'row mt12' }, go1), out);
  modal('Temblor con acelerómetro', body, [{ l: 'Cerrar', v: null }], 'tall').then(() => { run = false; if (stop) stop(); });
}

/* ---------- metrónomo de claves ---------- */
function toolMetro() {
  let bpm = SENS.cad ? Math.round(SENS.cad) : 100, on = false, next = 0, sch = null, n = 0, acc = 0;
  const body = h('div'); const disp = h('div', { class: 'bigt' }); const dot = h('div', { class: 'metdot' });
  const set = v => { bpm = Math.max(30, Math.min(200, Math.round(v))); disp.textContent = bpm + ' pasos/min'; rng.value = bpm; };
  const rng = h('input', { type: 'range', min: '30', max: '200', step: '1', value: String(bpm) }); rng.oninput = () => set(+rng.value);
  const accs = chips([[0, 'Sin acento'], [2, 'Acento cada 2'], [4, 'Cada 4']], v => acc === v, v => { acc = v; });
  const schedule = () => { while (next < AC.currentTime + 0.12) { const strong = acc && n % acc === 0; beep(strong ? 1320 : 990, 0.05, next); const d = (next - AC.currentTime) * 1000; setTimeout(() => { dot.classList.add('on'); setTimeout(() => dot.classList.remove('on'), 90); }, Math.max(0, d)); next += 60 / bpm; n++; } };
  const tg = h('button', { type: 'button', class: 'btn pr' }, 'Iniciar');
  tg.onclick = () => { if (on) { on = false; clearInterval(sch); tg.textContent = 'Iniciar'; return; } AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); on = true; n = 0; next = AC.currentTime + 0.05; sch = setInterval(schedule, 25); tg.textContent = 'Detener'; };
  const pc = p => h('button', { type: 'button', class: 'chip', onclick: () => set((SENS.cad || bpm) * (1 + p / 100)) }, (p > 0 ? '+' : '') + p + ' %');
  body.append(h('div', { class: 'small' }, SENS.cad ? 'Cadencia medida: ' + Math.round(SENS.cad) + ' pasos/min (desde Marcha y TUG).' : 'Mide la cadencia en Marcha y TUG para partir desde ella, o ajústala a mano.'),
    disp, dot, rng, h('div', { class: 'chips mt6' }, pc(-10), pc(-5), h('button', { type: 'button', class: 'chip', onclick: () => set(SENS.cad || bpm) }, 'Cadencia medida'), pc(5), pc(10)), h('div', { class: 'lbl mt12' }, 'Acento'), accs, h('div', { class: 'row mt12' }, tg),
    h('div', { class: 'small mut mt6' }, 'Claves auditivas: en Parkinson se suele partir de la cadencia preferida y ajustar ±10 % según el objetivo (congelamiento, festinación o velocidad). Usa audífonos o parlante si hay ruido.'));
  set(bpm);
  modal('Metrónomo de claves', body, [{ l: 'Cerrar', v: null }], 'tall').then(() => { on = false; clearInterval(sch); });
}

/* ---------- repeticiones de pararse de la silla o sentadilla: tiempo y velocidad de cada subida ----------
   Aceleración lineal proyectada en la vertical (dirección de la gravedad que entrega el sistema).
   Segmenta cada fase de subida con un integrador con fuga; luego reintegra la subida con velocidad cero al inicio y al final (ZUPT). */
/* fin real del movimiento: último impacto (p. ej., al sentarse) antes de quedar quieto; ignora el acomodo suave posterior */
function motionEnd(S, t0, tEnd) {
  const W = S.filter(q => q.t >= t0 - 200 && q.t <= tEnd + 50); if (W.length < 10) return tEnd;
  const mag = q => Math.hypot(q.gx, q.gy, q.gz); const n0 = Math.min(20, S.length); const base = S.slice(0, n0).map(mag).sort((x, y) => x - y)[Math.floor(n0 / 2)] || 9.81;
  const e = W.map(mag).map(m => Math.abs(m - base)); const es = e.map((v, i) => ((e[i - 1] ?? v) + v + (e[i + 1] ?? v)) / 3);
  const p95 = es.slice().sort((x, y) => x - y)[Math.floor(es.length * 0.95)] || 0; const thr = Math.max(1.0, 0.3 * p95);
  for (let i = W.length - 1; i >= 0; i--) if (es[i] > thr) return Math.max(W[i].t, t0 + 500);
  return tEnd;
}
function repSegments(S) {
  if (S.length < 30) return [];
  const N = S.length, T = S.map(q => q.t / 1000), av = new Array(N).fill(0);
  let gx = S[0].gx, gy = S[0].gy, gz = S[0].gz;
  for (let i = 0; i < N; i++) { const q = S[i]; let lx, ly, lz, ux, uy, uz;
    if (q.ax != null && q.ay != null && q.az != null) { lx = q.ax; ly = q.ay; lz = q.az; ux = q.gx - q.ax; uy = q.gy - q.ay; uz = q.gz - q.az; }
    else { const k = 0.06; gx += k * (q.gx - gx); gy += k * (q.gy - gy); gz += k * (q.gz - gz); ux = gx; uy = gy; uz = gz; lx = q.gx - gx; ly = q.gy - gy; lz = q.gz - gz; }
    const m = Math.hypot(ux, uy, uz) || 9.81; av[i] = (lx * ux + ly * uy + lz * uz) / m; }
  const sm = av.map((v, i) => { let a = 0, n = 0; for (let j = Math.max(0, i - 2); j <= Math.min(N - 1, i + 2); j++) { a += av[j]; n++; } return a / n; });
  const vl = new Array(N).fill(0); for (let i = 1; i < N; i++) { const dt = Math.min(0.1, T[i] - T[i - 1]); vl[i] = vl[i - 1] * (1 - dt / 1.2) + sm[i] * dt; }
  const reps = []; let i = 1, prevB = 0;
  while (i < N - 1) {
    if (vl[i] > 0.12 && vl[i] >= vl[i - 1] && vl[i] >= vl[i + 1]) {
      let a = prevB; if (T[i] - T[a] > 4) { let lo = i; while (lo > a && T[i] - T[lo] < 4) lo--; let found = -1; for (let r = i; r > Math.max(lo, a) + 10; r--) { let mx = 0; for (let q = r - 10; q <= r; q++) mx = Math.max(mx, Math.abs(sm[q])); if (mx < 0.25 && vl[r] < 0.05) { found = r; break; } } a = found >= 0 ? found : Math.max(a, lo + Math.round((i - lo) * 0.4)); }
      const v = [0]; let b = a, pkv = 0, pkj = a;
      for (let j = a + 1; j < N; j++) { const nv = v[v.length - 1] + sm[j] * (T[j] - T[j - 1]); v.push(nv); b = j; if (nv > pkv) { pkv = nv; pkj = j; } if (j > pkj && pkv > 0.1 && (nv <= 0 || T[j] - T[pkj] > 1.5)) break; if (T[j] - T[a] > 6) break; }
      const W = T[b] - T[a];
      if (pkv > 0.1 && W > 0.25 && W < 6.5) {
        const drift = v[v.length - 1]; const vc = v.map((x, k) => x - drift * (T[a + k] - T[a]) / (W || 1));
        const pk = Math.max(...vc), pi = vc.indexOf(pk); let ia = pi, ib = pi; while (ia > 0 && vc[ia - 1] > 0.05 * pk) ia--; while (ib < vc.length - 1 && vc[ib + 1] > 0.05 * pk) ib++;
        let dsp = 0; for (let k = ia + 1; k <= ib; k++) dsp += (vc[k] + vc[k - 1]) / 2 * (T[a + k] - T[a + k - 1]);
        const dur = T[a + ib] - T[a + ia];
        if (dsp > 0.08 && dur > 0.2) reps.push({ ta: T[a + ia], tb: T[a + ib], peakT: T[a + pi], dur, vmean: dsp / dur, vpk: pk, dsp });
      }
      prevB = Math.max(prevB, b); i = Math.max(i, b) + 1; continue;
    }
    i++;
  }
  return reps;
}
function toolReps() {
  let kind = 'sts', lim = 'free', part = 'beep', thr = 20, fin = 'down', run = false, S = [], stop = null, t0 = 0, timer = null, lastMove = 0, moved = false, nLive = 0, best = 0, st = 'idle';
  const body = h('div'), out = h('div', { class: 'resbox' }), big = h('div', { class: 'bigt' }, '0'), live = h('div', { class: 'small mut center' }), tm = h('div', { class: 'small center' });
  const info = h('div', { class: 'small mt6' });
  const setInfo = () => { info.textContent = 'Fija el teléfono a la zona lumbar (cinturón o banda elástica) o al esternón con los brazos cruzados. ' + (part === 'mov' ? 'Pulsa Iniciar con el paciente quieto; con "LISTO" dale la señal (en Android vibra). ' : 'Tras 3 pitidos el paciente parte. ') + (lim === '5' ? 'Se detiene solo al terminar la 5.ª repetición y quedar quieto.' : lim === '30' ? 'Se detiene a los 30 s.' : 'Se detiene al quedar quieto 3 s o con Detener.'); };
  const c1 = chips([['sts', 'Pararse de la silla'], ['sq', 'Sentadilla']], v => kind === v, v => { kind = v; });
  const c2 = chips([['free', 'Libre'], ['5', '5 repeticiones (5×STS)'], ['30', '30 segundos']], v => lim === v, v => { lim = v; setInfo(); drawC5(); }, 'wrap');
  const c3 = chips([['beep', '3 pitidos'], ['mov', 'Al empezar a moverse']], v => part === v, v => { part = v; setInfo(); });
  const c5 = h('div'); const drawC5 = () => { c5.innerHTML = ''; if (lim !== '5') return; c5.append(h('div', { class: 'lbl mt12' }, 'Detener el tiempo'), chips([['down', 'Al sentarse tras la 5.ª (5×STS, ANPT)'], ['up', 'Al pararse la 5.ª vez (SPPB)']], v => fin === v, v => { fin = v; }, 'wrap')); };
  const c4 = chips([[10, '10 %'], [20, '20 %'], [30, '30 %'], [0, 'Sin aviso']], v => thr === v, v => { thr = v; });
  const startBtn = h('button', { type: 'button', class: 'btn pr' }, 'Iniciar'), stopBtn = h('button', { type: 'button', class: 'btn' }, 'Detener');
  const tickT = () => { clearInterval(timer); timer = setInterval(() => { const e = (performance.now() - t0) / 1000; tm.textContent = '⏱ ' + fx(e, 1) + ' s' + (lim === '30' ? ' de 30' : ''); if (lim === '30' && e >= 30) end(); }, 100); };
  const reset = () => { if (stop) stop(); stop = null; run = false; st = 'idle'; clearInterval(timer); S = []; nLive = 0; best = 0; big.textContent = '0'; big.classList.remove('flash'); live.textContent = 'repeticiones'; tm.textContent = ''; };
  const scan = () => { const R = repSegments(S.filter(q => q.t >= t0 - 300)); if (R.length > nLive) { const r = R[R.length - 1]; nLive = R.length; big.textContent = String(nLive);
      best = Math.max(best, r.vmean); const loss = best ? (best - r.vmean) / best * 100 : 0;
      if (thr && nLive > 1 && loss >= thr) { beep(330, 0.35); live.textContent = 'Rep. ' + nLive + ': ' + fx(r.vmean, 2) + ' m/s · pérdida ' + Math.round(loss) + ' %'; } else { beep(1100, 0.05); live.textContent = 'Rep. ' + nLive + ': ' + fx(r.vmean, 2) + ' m/s'; } }
    return R; };
  const end = () => {
    if (!run) return; run = false; clearInterval(timer); if (stop) stop(); stop = null; beep(660, 0.15);
    let R = repSegments(S.filter(q => q.t >= t0 - 300)); if (lim === '30') R = R.filter(r => r.tb * 1000 <= t0 + 30000 + 150); if (lim === '5') R = R.slice(0, 5);
    out.innerHTML = '';
    if (!moved || !R.length) { out.append(h('div', { class: 'dn' }, 'No se detectaron repeticiones. Revisa la fijación del teléfono (bien firme, sin rebotar) y que cada subida sea completa.')); return; }
    const bv = Math.max(...R.map(r => r.vmean)), last = R[R.length - 1].vmean, vl = Math.round((bv - last) / bv * 100);
    const tot = lim === '5' && R.length >= 5 ? ((fin === 'up' ? R[4].tb * 1000 : motionEnd(S, t0, lastMove)) - t0) / 1000 : null;
    big.textContent = String(R.length); live.textContent = 'repeticiones';
    out.append(h('b', null, R.length + ' repeticiones' + (tot ? ' · ' + fx(tot, 1) + ' s en total' : '')),
      h('div', null, 'Velocidad media de subida: mejor ' + fx(bv, 2) + ' m/s · promedio ' + fx(mean(R.map(r => r.vmean)), 2) + ' m/s · última ' + fx(last, 2) + ' m/s'),
      h('div', null, 'Pérdida de velocidad (mejor → última): ' + vl + ' %'),
      h('div', { class: 'tblw mt6' }, h('table', { class: 'tbl' }, h('tr', null, h('th', null, '#'), h('th', null, 'Subida (s)'), h('th', null, 'Vel. media (m/s)'), h('th', null, 'Vel. máx.'), h('th', null, 'Ciclo (s)')),
        R.map((r, k) => h('tr', { class: thr && (bv - r.vmean) / bv * 100 >= thr ? 'wn' : '' }, h('td', null, k + 1), h('td', null, fx(r.dur, 2)), h('td', null, fx(r.vmean, 2)), h('td', null, fx(r.vpk, 2)), h('td', null, k ? fx(r.peakT - R[k - 1].peakT, 2) : '—'))))),
      h('div', { class: 'small mut mt6' }, 'Velocidad estimada del tronco (no de una barra): útil para comparar repeticiones y sesiones del mismo paciente con el teléfono en el mismo lugar, no como valor absoluto. ' + (tot ? (fin === 'up' ? 'Tiempo desde que empieza a moverse hasta quedar de pie la 5.ª vez (como el SPPB); ' : 'Tiempo desde que empieza a moverse hasta el apoyo al sentarse tras la 5.ª; ') + 'no incluye el tiempo de reacción a la orden. Compáralo con tu cronómetro.' : '')),
      h('div', { class: 'row mt12' }, lim === '5' && R.length >= 5 ? h('button', { class: 'btn sm pr', onclick: () => { closeTop(); rr(testModal(cur(), '5sts', { pre: { v: String(fx(tot, 1)) }, nota: 'Medido con sensor (velocidad media ' + fx(mean(R.map(r => r.vmean)), 2) + ' m/s, pérdida ' + vl + ' %)' })); } }, 'Registrar como 5×STS') : null,
        lim === '30' && TESTS.sts30 ? h('button', { class: 'btn sm pr', onclick: () => { closeTop(); rr(testModal(cur(), 'sts30', { pre: { v: String(R.length) }, nota: 'Contado con sensor' })); } }, 'Registrar como 30 s') : null));
  };
  startBtn.onclick = async () => {
    if (run) return; const pm = await motionPerm();
    if (pm !== 'ok') { out.innerHTML = ''; out.append(h('div', { class: 'dn' }, pm === 'denied' ? 'Permiso de movimiento denegado. En iPhone: Ajustes > Safari > Movimiento y orientación.' : 'Este dispositivo no entrega datos de acelerómetro.')); return; }
    reset(); run = true; out.innerHTML = '';
    const mag = q => Math.hypot(q.gx, q.gy, q.gz); const devOf = q => { const k = S.length; if (k < 6) return 0; return Math.abs(mag(q) - mean(S.slice(-6, -1).map(mag))); };
    const go = q => { st = 'go'; t0 = q ? q.t : performance.now(); lastMove = t0; moved = !!q; big.classList.remove('flash'); big.textContent = '0'; tickT(); };
    let b0 = performance.now(), calm = b0, k = 0;
    stop = listenMotion(q => { S.push(q); const dv = devOf(q);
      if (st === 'base') { if (dv > 0.5) calm = q.t; if (q.t - calm > 1000 && q.t - b0 > 1200) { st = 'ready'; big.textContent = 'LISTO'; big.classList.add('flash'); beep(1320, 0.12); try { navigator.vibrate && navigator.vibrate([400]); } catch (e) { } } return; }
      if (st === 'ready') { const w0 = S.slice(-20).map(mag); if (dv > 0.8 || (w0.length >= 20 && sd(w0) > 0.3)) go(q); return; }
      if (st !== 'go') return;
      const w = S.slice(-30).map(mag); if (dv > 0.6 || (w.length >= 20 && sd(w) > 0.15)) { lastMove = q.t; moved = true; }
      if (++k % 15 === 0) { const R = scan(); if (lim === '5' && R.length >= 5 && (fin === 'up' || q.t - lastMove > 1200)) end(); }
      if (lim !== '30' && moved && q.t - lastMove > 3000) end();
      if (q.t - t0 > 300000) end(); });
    if (part === 'mov') { st = 'base'; big.textContent = 'Quieto…'; return; }
    st = 'count'; big.textContent = '3'; beep(880); await new Promise(r => setTimeout(r, 800)); big.textContent = '2'; beep(880); await new Promise(r => setTimeout(r, 800)); big.textContent = '1'; beep(880); await new Promise(r => setTimeout(r, 800));
    if (!run) return; beep(1320, 0.2); try { navigator.vibrate && navigator.vibrate(500); } catch (e) { } go(null);
  };
  stopBtn.onclick = () => { if (run && st === 'go') end(); else reset(); };
  body.append(h('div', { class: 'lbl' }, 'Ejercicio'), c1, h('div', { class: 'lbl mt12' }, 'Duración'), c2, h('div', { class: 'lbl mt12' }, 'Partida'), c3,
    c5, h('div', { class: 'lbl mt12' }, 'Avisar con un tono grave si la velocidad cae'), c4, info, big, live, tm, h('div', { class: 'row mt12' }, startBtn, stopBtn), out);
  setInfo(); drawC5(); reset();
  modal('Sentadillas y pararse de la silla', body, [{ l: 'Cerrar', v: null }], 'tall').then(() => { run = false; if (stop) stop(); clearInterval(timer); });
}

/* ---------- temporizador de series y descansos ---------- */
const ITV_PRE = [['30/30 × 5', 30, 30, 5], ['45/15 × 8', 45, 15, 8], ['60/60 × 3', 60, 60, 3], ['20/10 × 8', 20, 10, 8], ['2 min / 1 min × 4', 120, 60, 4]];
function toolInterval(o) {
  o = o || {}; let C = { w: 30, r: 30, n: 5, p: 5 };
  try { Object.assign(C, JSON.parse(localStorage.getItem('tk_itv') || '{}')); } catch (e) { }
  if (o.w) Object.assign(C, { w: o.w, r: o.r || C.r, n: o.n || C.n });
  let st = 'idle', ph = 'pre', serie = 1, left = 0, tEnd = 0, timer = null, lastBeep = -1, workDone = 0, lock = null;
  const body = h('div'); const phase = h('div', { class: 'itvph' }); const big = h('div', { class: 'bigt itvt' }); const sub = h('div', { class: 'small mut', style: 'text-align:center' });
  const num = (k, l, step) => { const i = h('input', { type: 'text', inputmode: 'numeric', value: String(C[k]) }); i.oninput = () => { const v = parseInt(i.value, 10); if (v > 0 || (k === 'r' && v === 0)) { C[k] = v; save(); paintIdle(); } }; return field(l, i); };
  const save = () => { try { localStorage.setItem('tk_itv', JSON.stringify(C)); } catch (e) { } };
  const cfg = h('div');
  const drawCfg = () => { cfg.innerHTML = ''; cfg.append(h('div', { class: 'chips' }, ITV_PRE.map(([l, w, r, n]) => h('button', { type: 'button', class: 'chip' + (C.w === w && C.r === r && C.n === n ? ' on' : ''), onclick: () => { Object.assign(C, { w, r, n }); save(); drawCfg(); paintIdle(); } }, l))),
    h('div', { class: 'grid2 mt6' }, num('w', 'Trabajo (s)'), num('r', 'Descanso (s)')), h('div', { class: 'grid2' }, num('n', 'Series'), num('p', 'Preparación (s)'))); };
  const fmt = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const paintIdle = () => { phase.textContent = o.name ? o.name : 'Listo'; phase.className = 'itvph'; big.textContent = fmt(C.w); sub.textContent = C.n + ' series de ' + fmt(C.w) + ' con ' + fmt(C.r) + ' de descanso · total ≈ ' + fmt(C.n * C.w + (C.n - 1) * C.r + C.p); };
  const go = (p2, dur) => { ph = p2; tEnd = performance.now() + dur * 1000; lastBeep = -1; phase.textContent = p2 === 'pre' ? 'Prepárate' : p2 === 'w' ? 'Trabajo' : 'Descanso'; phase.className = 'itvph ' + p2; if (p2 === 'w') { beep(1320, 0.35); vib([200]); } else if (p2 === 'r') { beep(660, 0.35); vib([100, 80, 100]); } };
  const vib = pat => { try { navigator.vibrate && navigator.vibrate(pat); } catch (e) { } };
  const tick = () => { if (st !== 'run') return; left = (tEnd - performance.now()) / 1000; big.textContent = fmt(left); sub.textContent = 'Serie ' + serie + ' de ' + C.n;
    const sec = Math.ceil(left); if (sec <= 3 && sec >= 1 && sec !== lastBeep) { lastBeep = sec; beep(880, 0.08); }
    if (left <= 0) { if (ph === 'pre') go('w', C.w); else if (ph === 'w') { workDone += C.w; if (serie >= C.n) return finish(); if (C.r > 0) go('r', C.r); else { serie++; go('w', C.w); } } else { serie++; go('w', C.w); } } };
  const finish = () => { st = 'done'; clearInterval(timer); phase.textContent = '¡Terminado!'; phase.className = 'itvph done'; big.textContent = '0:00'; sub.textContent = C.n + ' series completadas'; beep(1320, 0.2); setTimeout(() => beep(1320, 0.2), 300); setTimeout(() => beep(1760, 0.5), 600); vib([300, 100, 300]); btn.textContent = 'Reiniciar'; relLock(); if (o.onDone) o.onDone({ series: C.n, work: workDone }); };
  const relLock = () => { try { lock && lock.release(); } catch (e) { } lock = null; };
  const btn = h('button', { type: 'button', class: 'btn pr big full' }, 'Iniciar');
  btn.onclick = async () => {
    if (st === 'idle' || st === 'done') { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); serie = 1; workDone = 0; st = 'run'; cfg.style.display = 'none'; go(C.p > 0 ? 'pre' : 'w', C.p > 0 ? C.p : C.w); timer = setInterval(tick, 100); btn.textContent = 'Pausa'; try { lock = navigator.wakeLock ? await navigator.wakeLock.request('screen') : null; } catch (e) { } }
    else if (st === 'run') { st = 'pause'; left = (tEnd - performance.now()) / 1000; btn.textContent = 'Continuar'; }
    else if (st === 'pause') { st = 'run'; tEnd = performance.now() + left * 1000; btn.textContent = 'Pausa'; } };
  const rst = h('button', { type: 'button', class: 'btn full mt6' }, 'Detener y configurar'); rst.onclick = () => { st = 'idle'; clearInterval(timer); relLock(); cfg.style.display = ''; btn.textContent = 'Iniciar'; paintIdle(); };
  const skip = h('button', { type: 'button', class: 'btn sm' }, 'Saltar fase'); skip.onclick = () => { if (st === 'run') tEnd = performance.now(); };
  body.append(cfg, phase, big, sub, h('div', { class: 'row mt12', style: 'justify-content:center' }, skip), btn, rst, h('div', { class: 'small mut mt12' }, 'Pitidos en los últimos 3 s de cada fase y al cambiar. La pantalla se mantiene encendida mientras corre (si el navegador lo permite). Sube el volumen del teléfono.'));
  drawCfg(); paintIdle();
  modal('Temporizador de series', body, [{ l: 'Cerrar', v: null }], 'tall').then(() => { st = 'idle'; clearInterval(timer); relLock(); });
}
