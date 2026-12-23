/* TraumaKine · núcleo compartido (v1.12): codificar planes para QR, generar PDF con jsPDF y entregar archivos.
   Lo usan la app del profesional (index.html) y la página del paciente (casa/index.html).
   El plan viaja en el "#" del enlace: esa parte no se envía a ningún servidor. */
'use strict';
const NKP = (() => {
  const KEYS = ['n', 'f', 'c', 'pr', 'ce', 'fr', 'du', 'in', 'no', 'lp', 'sp'];
  /* ---------- codificación ---------- */
  const utf8 = s => new TextEncoder().encode(s), unutf8 = b => new TextDecoder().decode(b);
  const b64u = b => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const r = atob(s), b = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) b[i] = r.charCodeAt(i); return b; };
  async function stream(bytes, cs) { const r = new Response(new Blob([bytes]).stream().pipeThrough(cs)); return new Uint8Array(await r.arrayBuffer()); }
  function pack(pl) {
    const o = { v: 1, x: (pl.x || []).map(e => { const def = typeof CASA !== 'undefined' && CASA[e.id] ? CASA[e.id].d : ''; const d = e.d && e.d !== def ? e.d : ''; const a = [e.id]; if (d || e.o) a.push(d); if (e.o) a.push(e.o); return a; }) };
    KEYS.forEach(k => { if (pl[k]) o[k] = pl[k]; });
    if (pl.vr) o.vr = 1;
    if (pl.es && pl.es.length) o.e = pl.es.join('');
    if (pl.sg === false) o.g = 0;
    if (pl.cm && pl.cm.length) o.m = pl.cm.join('.');
    if (pl.av) o.a = 1; if (pl.rs) o.b = 1; if (pl.ds) o.d = 1; if (pl.k && pl.k.length) o.k = pl.k.join('.'); if (pl.ed && pl.ed.length) o.l = pl.ed.join('.');
    if (!(pl.cm || []).includes('hta')) delete o.lp; if (!(pl.cm || []).includes('epoc')) delete o.sp;
    if ((pl.cm || []).length && pl.cmm === 'm') o.mm = 'm';
    const cq = Object.keys(pl.cq || {}).filter(k => (pl.cm || []).includes(k.split('.')[0]) && (pl.cq[k] || []).length).map(k => k + ':' + pl.cq[k].join('-')); if (cq.length) o.q = cq.join(';');
    const zs = Object.keys(pl.ez || {}).filter(k => (pl.es || []).includes(k) && Array.isArray(pl.ez[k])).map(k => k + pl.ez[k][0] + '-' + pl.ez[k][1]); if (zs.length) o.z = zs.join('.');
    return JSON.stringify(o);
  }
  function unpack(o) {
    const pl = { x: (o.x || []).map(a => ({ id: a[0], d: a[1] || '', o: a[2] || '' })) };
    KEYS.forEach(k => { pl[k] = o[k] || ''; }); pl.vr = !!o.vr; pl.es = (o.e || '').split('').filter(Boolean); pl.sg = o.g !== 0; pl.av = !!o.a; pl.rs = !!o.b; pl.ds = !!o.d; pl.k = (o.k || '').split('.').filter(Boolean); pl.ed = (o.l || '').split('.').filter(Boolean); pl.cm = (o.m || '').split('.').filter(Boolean); pl.cmm = o.mm === 'm' ? 'm' : 's'; pl.cq = {}; (o.q || '').split(';').filter(Boolean).forEach(t => { const [k, v] = t.split(':'); pl.cq[k] = (v || '').split('-').filter(x => x !== '').map(Number); }); pl.ez = {}; (o.z || '').split('.').forEach(t => { const m = t.match(/^([a-z])(\d+)-(\d+)$/); if (m) pl.ez[m[1]] = [+m[2], +m[3]]; }); return pl;
  }
  async function encode(pl) {
    const raw = utf8(pack(pl)); let best = 'j' + b64u(raw);
    if (typeof CompressionStream === 'function') { try { const z = await stream(raw, new CompressionStream('deflate-raw')); const s = 'z' + raw.length.toString(36) + '.' + b64u(z); if (s.length < best.length) best = s; } catch (e) { } }
    return best;
  }
  async function decode(s) {
    s = (s || '').replace(/^#/, '').trim(); if (!s) return null;
    let raw;
    if (s[0] === 'j') raw = unb64u(s.slice(1));
    else if (s[0] === 'z') {
      const i = s.indexOf('.'); const len = parseInt(s.slice(1, i), 36); const z = unb64u(s.slice(i + 1));
      if (typeof tinyInflate === 'function') { const out = new Uint8Array(len); raw = tinyInflate(z, out); }
      else if (typeof DecompressionStream === 'function') raw = await stream(z, new DecompressionStream('deflate-raw'));
      else throw new Error('Sin descompresor');
    } else throw new Error('Formato desconocido');
    return unpack(JSON.parse(unutf8(raw)));
  }
  /* ---------- QR ---------- */
  function qr(text, ec) { const q = qrcode(0, ec || 'M'); q.addData(text, 'Byte'); q.make(); return q; }
  function qrSVG(text, ec) {
    const q = qr(text, ec), n = q.getModuleCount(), m = 4; let d = '';
    for (let r = 0; r < n; r++) { let c = 0; while (c < n) { if (q.isDark(r, c)) { const s = c; while (c < n && q.isDark(r, c)) c++; d += `M${s + m} ${r + m}h${c - s}v1h${s - c}z`; } else c++; } }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" shape-rendering="crispEdges" role="img" aria-label="Código QR"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  }
  /* ---------- imágenes ---------- */
  const PCSS = '.pb{fill:none;stroke:#0f4c5c;stroke-width:4.5;stroke-linecap:round;stroke-linejoin:round}.ph{fill:#0f4c5c}.pp{fill:none;stroke:#7d929a;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}.pa{fill:none;stroke:#c2410c;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}.pq{fill:#e1eef1;stroke:#7d929a;stroke-width:2}.pc{fill:#f59c3a;stroke:none}.pd{fill:none;stroke:#c2410c;stroke-width:2;stroke-dasharray:4 3}.pm{fill:#cfe3ff;stroke:#7d929a;stroke-width:1.5}.pt{font-size:9px;text-anchor:middle;fill:#0f4c5c;font-weight:700;font-family:Helvetica,Arial,sans-serif}.pn{font-size:18px;fill:#c2410c}.pf{fill:#0f4c5c}';
  function svgPng(svg, w, h, bg) {
    return new Promise(res => {
      if (!/xmlns=/.test(svg)) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
      const img = new Image(); img.onload = () => { try { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = bg || '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h); res(c.toDataURL('image/png')); } catch (e) { res(null); } };
      img.onerror = () => res(null); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }
  const pcache = {};
  const bnSvg = s => s.replace(/#0f4c5c/gi, '#000000').replace(/#c2410c/gi, '#4a4a4a').replace(/#e8710a/gi, '#4a4a4a').replace(/#f59c3a/gi, '#7a7a7a').replace(/#c62828/gi, '#000000').replace(/#7d929a/gi, '#5a5a5a').replace(/#(f3effa|f6f3fb|efe9f8|e9e4f5)/gi, '#ffffff').replace(/#cfe3ff/gi, '#e2e2e2');
  async function pictPng(id, bn) {
    const ck = id + (bn ? '|bn' : ''); if (ck in pcache) return pcache[ck];
    const s = typeof pictSVG === 'function' ? pictSVG(id) : ''; if (!s) return (pcache[ck] = null);
    let svg = s.replace(/<svg([^>]*)>/, `<svg$1 xmlns="http://www.w3.org/2000/svg" width="450" height="450"><style>${PCSS}</style><rect x="0" y="0" width="100" height="100" rx="10" fill="#eaf4f6"${bn ? ' stroke="#9a9a9a" stroke-width="1"' : ''}/>`); if (bn) svg = bnSvg(svg);
    return (pcache[ck] = await svgPng(svg, 450, 450));
  }
  function imgPng(src) { return new Promise(res => { const i = new Image(); i.onload = () => { try { const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); res(c.toDataURL('image/png')); } catch (e) { res(null); } }; i.onerror = () => res(null); i.src = src; }); }
  /* ---------- carga perezosa de jsPDF ---------- */
  let jsp = null;
  function loadPdf(base) {
    if (window.jspdf) return Promise.resolve(window.jspdf.jsPDF);
    if (jsp) return jsp;
    return (jsp = new Promise((res, rej) => { const s = document.createElement('script'); s.src = window.NK_JSPDF || ((base || '') + 'lib/jspdf.umd.min.js'); s.onload = () => res(window.jspdf.jsPDF); s.onerror = () => { jsp = null; rej(new Error('No se pudo cargar el generador de PDF')); }; document.head.append(s); }));
  }
  /* ---------- texto compatible con las fuentes estándar del PDF ---------- */
  const MAP = { '≥': '>=', '≤': '<=', '→': '->', '←': '<-', '↔': '<->', '≈': '~', '−': '-', '‑': '-', '✓': 'v', '✗': 'x', 'Δ': 'Delta ', 'μ': 'u', '⁄': '/', ' ': ' ', ' ': ' ', '​': '' };
  const clean = s => String(s == null ? '' : s).replace(/[≥≤→←↔≈−‑✓✗Δμ⁄  ​]/g, c => MAP[c]).replace(/[\u{1F000}-\u{1FFFF}☀-➿⏰-⏿️]/gu, '').replace(/[^\x00-\xFF–—‘’“”•…€]/g, '');
  /* ---------- motor de documento ---------- */
  const ecol = (v, a, b) => typeof escCol === 'function' ? escCol(v, a, b) : [120, 120, 120];
  const COL0 = { ac: [15, 76, 92], te: [194, 65, 12], mu: [91, 100, 120], dn: [180, 35, 24], bx: [234, 244, 246], wn: [255, 244, 214], ln: [210, 214, 224] };
  const COLBN = { ac: [0, 0, 0], te: [0, 0, 0], mu: [55, 55, 55], dn: [0, 0, 0], bx: [244, 244, 244], wn: [238, 238, 238], ln: [140, 140, 140] };
  let lastPages = 0;
  async function build(blocks, o) {
    o = o || {}; const JS = await loadPdf(o.base); const COL = o.bn ? COLBN : COL0; const F = o.lg ? 1.15 : 1;
    const doc = new JS({ unit: 'mm', format: 'a4', compress: true }); const W = 210, H = 297, M = 14, CW = W - 2 * M; let y = M;
    doc.setProperties({ title: clean(o.title || 'TraumaKine'), creator: 'TraumaKine' });
    const font = (sz, st, c) => { doc.setFont('helvetica', st || 'normal'); doc.setFontSize(sz * F); doc.setTextColor(...(o.bn && c ? c.map(v => Math.min(v, 60)) : (c || [20, 24, 36]))); };
    const lh = sz => sz * F * 0.3528 * 1.25;
    const room = hh => { if (y + hh > H - M - 6) { doc.addPage(); y = M; return true; } return false; };
    const wrap = (s, w, sz) => { doc.setFontSize(sz * F); return doc.splitTextToSize(clean(s), w); };
    const text = (s, x, w, sz, st, c, gap) => { font(sz, st, c); const L = wrap(s, w, sz); L.forEach(l => { room(lh(sz)); doc.text(l, x, y + lh(sz) * 0.8); y += lh(sz); }); y += gap == null ? 1 : gap; };
    /* texto con etiqueta en negrita al inicio */
    const rich = (k, v, x, w, sz) => {
      font(sz, 'bold'); const kw = doc.getTextWidth(clean(k) + ' '); font(sz, 'normal');
      const first = wrap(v, w - kw, sz); const rest = first.length > 1 ? wrap(first.slice(1).join(' '), w, sz) : [];
      room(lh(sz)); font(sz, 'bold'); doc.text(clean(k), x, y + lh(sz) * 0.8); font(sz, 'normal'); doc.text(first[0] || '', x + kw, y + lh(sz) * 0.8); y += lh(sz);
      rest.forEach(l => { room(lh(sz)); doc.text(l, x, y + lh(sz) * 0.8); y += lh(sz); }); y += 0.8;
    };
    const boxH = (lines, sz, pad) => lines * lh(sz) + 2 * pad;
    for (const b of blocks) {
      if (!b) continue;
      if (b.t === 'title') {
        let tx = M;
        if (b.logo) { try { doc.addImage(b.logo, 'PNG', M, y, 16, 16); tx = M + 20; } catch (e) { } }
        const rw = b.qr ? CW - 44 - (tx - M) : CW - (tx - M);
        font(17, 'bold', COL.ac); const L = wrap(b.s, rw, 17); L.forEach((l, i) => doc.text(l, tx, y + 6 + i * lh(17)));
        let yy = y + 6 + L.length * lh(17) - 1.5;
        (b.sub || []).filter(Boolean).forEach(s => { font(10, 'normal', COL.mu); wrap(s, rw, 10).forEach(l => { doc.text(l, tx, yy + 3); yy += lh(10); }); });
        if (b.ind && b.ind.length) { yy += 1.5; const iw = b.qr ? CW - 44 : CW; const ix = M;
          b.ind.forEach(([k, v]) => { if (!v) return; if (k) { font(10, 'bold', COL.ac); const kw = doc.getTextWidth(clean(k) + ' '); font(10, 'normal'); const first = wrap(v, iw - kw, 10); const rest = first.length > 1 ? wrap(first.slice(1).join(' '), iw, 10) : [];
              font(10, 'bold', COL.ac); doc.text(clean(k), ix, yy + 3); font(10, 'normal'); doc.text(first[0] || '', ix + kw, yy + 3); yy += lh(10); rest.forEach(l => { doc.text(l, ix, yy + 3); yy += lh(10); }); }
            else { font(10, 'normal'); wrap(v, iw, 10).forEach(l => { doc.text(l, ix, yy + 3); yy += lh(10); }); } }); yy += 1; }
        if (b.qr) { const q = qr(b.qr, 'M'), n = q.getModuleCount(), sz = 38, cs = sz / n, qx = W - M - sz, qy = y; doc.setFillColor(0, 0, 0);
          for (let r = 0; r < n; r++) { let c = 0; while (c < n) { if (q.isDark(r, c)) { const s = c; while (c < n && q.isDark(r, c)) c++; doc.rect(qx + s * cs, qy + r * cs, (c - s) * cs + 0.02, cs + 0.02, 'F'); } else c++; } }
          font(7.5, 'normal', COL.mu); doc.text(wrap(b.qrCap || 'Escanee con la cámara del celular', sz + 4, 7.5), qx + sz / 2, qy + sz + 3, { align: 'center' });
          yy = Math.max(yy, qy + sz + 9); }
        y = Math.max(yy, y + 18) + 2; doc.setDrawColor(...COL.ac); doc.setLineWidth(0.6); doc.line(M, y, W - M, y); y += 4; continue;
      }
      if (b.t === 'h2') { room(lh(12.5) + 8); y += 2; font(12.5, 'bold', COL.ac); doc.text(clean(b.s), M, y + lh(12.5) * 0.8); y += lh(12.5) + 1.5; continue; }
      if (b.t === 'p') { text(b.s, M + (b.ind || 0), CW - (b.ind || 0), b.sz || 10.5, b.b ? 'bold' : 'normal', b.c ? COL[b.c] : null, b.gap); continue; }
      if (b.t === 'kv') { if (b.v) rich(b.k + ':', b.v, M, CW, b.sz || 10.5); continue; }
      if (b.t === 'ul') { (b.items || []).forEach(it => { font(10.5); const L = wrap(it, CW - 5, 10.5); room(lh(10.5)); doc.text('•', M + 1, y + lh(10.5) * 0.8); L.forEach(l => { room(lh(10.5)); doc.text(l, M + 5, y + lh(10.5) * 0.8); y += lh(10.5); }); y += 0.6; }); y += 1; continue; }
      if (b.t === 'box') {
        const sz = b.sz || 10, pad = 3, L = wrap(b.s, CW - 2 * pad, sz), tl = b.title ? 1 : 0; const hh = boxH(L.length + tl, sz, pad);
        room(Math.min(hh, 120)); const bg = COL[b.c || 'bx'];
        doc.setFillColor(...bg); doc.setDrawColor(...(b.c === 'wn' && !o.bn ? [233, 210, 138] : COL.ln)); doc.setLineWidth(0.3); doc.roundedRect(M, y, CW, hh, 2, 2, 'FD');
        let yy = y + pad; if (b.title) { font(sz, 'bold', b.c === 'wn' ? [107, 78, 0] : COL.ac); doc.text(clean(b.title), M + pad, yy + lh(sz) * 0.8); yy += lh(sz); }
        font(sz, 'normal', b.c === 'wn' ? [80, 60, 0] : null); L.forEach(l => { doc.text(l, M + pad, yy + lh(sz) * 0.8); yy += lh(sz); }); y += hh + 3; continue;
      }
      if (b.t === 'ex') {
        const IW = b.iw || 30, tx = M + IW + 4, tw = CW - IW - 4, sz = 10.5;
        /* altura estimada para no cortar el encabezado de la ficha */
        let est = wrap((b.i ? b.i + '. ' : '') + b.n, tw, 12.5).length * lh(12.5) + 1; (b.rows || []).forEach(([k, v]) => { if (v) est += wrap(k + ' ' + v, tw, sz).length * lh(sz) + 0.8; });
        if (b.steps && b.steps.length) { est += lh(sz) + 1; b.steps.forEach(s => { est += wrap(s, tw - 5, sz).length * lh(sz) + 0.5; }); }
        if (b.box) est += wrap(b.box, tw - 6, 9.5).length * lh(9.5) + 5; if (b.check) est += 7;
        room(Math.min(Math.max(IW + 4, est) + 5, H - 2 * M - 8));
        const y0 = y; if (b.img) { try { doc.addImage(b.img, 'PNG', M, y, IW, IW); } catch (e) { } }
        font(12.5, 'bold', [20, 24, 36]); const T = wrap((b.i ? b.i + '. ' : '') + b.n, tw, 12.5); T.forEach(l => { doc.text(l, tx, y + lh(12.5) * 0.8); y += lh(12.5); }); y += 1;
        const rows = b.rows || [];
        const put = (k, v) => { if (!v) return; font(sz, 'bold'); const kw = doc.getTextWidth(clean(k) + ' '); const first = wrap(v, tw - kw, sz); const rest = first.length > 1 ? wrap(first.slice(1).join(' '), tw, sz) : [];
          if (room(lh(sz))) { } font(sz, 'bold', COL.te); doc.text(clean(k), tx, y + lh(sz) * 0.8); font(sz, 'normal'); doc.text(first[0] || '', tx + kw, y + lh(sz) * 0.8); y += lh(sz); rest.forEach(l => { room(lh(sz)); doc.text(l, tx, y + lh(sz) * 0.8); y += lh(sz); }); y += 0.8; };
        rows.slice(0, 2).forEach(([k, v]) => put(k, v));
        if (b.steps && b.steps.length) { font(sz, 'bold', COL.te); room(lh(sz)); doc.text('Cómo:', tx, y + lh(sz) * 0.8); y += lh(sz);
          b.steps.forEach((s, i) => { font(sz); const L = wrap(s, tw - 5, sz); room(lh(sz)); doc.text((i + 1) + '.', tx + 0.5, y + lh(sz) * 0.8); L.forEach(l => { room(lh(sz)); doc.text(l, tx + 5, y + lh(sz) * 0.8); y += lh(sz); }); y += 0.5; }); y += 0.5; }
        rows.slice(2).forEach(([k, v]) => put(k, v));
        if (b.box) { const L = wrap(b.box, tw - 6, 9.5); const hh = L.length * lh(9.5) + 4; room(hh); doc.setFillColor(...COL.wn); doc.setDrawColor(...(o.bn ? COL.ln : [233, 210, 138])); doc.roundedRect(tx, y, tw, hh, 1.5, 1.5, 'FD'); font(9.5, 'normal', [80, 60, 0]); let yy = y + 2; L.forEach(l => { doc.text(l, tx + 3, yy + lh(9.5) * 0.8); yy += lh(9.5); }); y += hh + 1; }
        if (b.check) { room(7); font(9, 'normal', COL.mu); doc.text('Hecho:', tx, y + 4); const days = ['L', 'M', 'M', 'J', 'V', 'S', 'D']; days.forEach((d, i) => { const bx = tx + 13 + i * 11; doc.setDrawColor(...COL.mu); doc.setLineWidth(0.3); doc.rect(bx, y + 0.8, 4.2, 4.2); doc.text(d, bx + 5.2, y + 4); }); y += 7; }
        y = Math.max(y, y0 + IW + 2) + (b.iw ? 1 : 2); doc.setDrawColor(...COL.ln); doc.setLineWidth(0.25); doc.line(M, y, W - M, y); y += b.iw ? 2 : 3; continue;
      }
      if (b.t === 'table') {
        const ws = b.w || b.head.map(() => 1 / b.head.length), sz = b.sz || 9, pad = 1.4; const cw = ws.map(w => w * CW);
        const rowH = (cells, hd) => Math.max(hd ? 0 : (b.minH || 0), Math.max(...cells.map((c, i) => wrap(c, cw[i] - 2 * pad, sz).length)) * lh(sz) + 2 * pad);
        const drawRow = (cells, head) => { const hh = rowH(cells, head); if (room(hh) && !head) drawRow(b.head, true); let x = M; if (head) { doc.setFillColor(...COL.bx); doc.rect(M, y, CW, hh, 'F'); }
          cells.forEach((c, i) => { font(sz, head ? 'bold' : 'normal', head ? COL.ac : null); let yy = y + pad; wrap(c, cw[i] - 2 * pad, sz).forEach(l => { doc.text(l, x + pad, yy + lh(sz) * 0.8); yy += lh(sz); }); x += cw[i]; });
          doc.setDrawColor(...COL.ln); doc.setLineWidth(0.2); doc.line(M, y + hh, W - M, y + hh); y += hh; };
        if (b.keep) { const tot = rowH(b.head, true) + b.rows.reduce((a, r) => a + rowH(r.map(c => c == null ? '' : String(c))), 0); if (tot < H - 2 * M - 10) room(tot + (b.pre || 0)); }
        drawRow(b.head, true); b.rows.forEach(r => drawRow(r.map(c => c == null ? '' : String(c)))); y += 3; continue;
      }
      if (b.t === 'imgs') {
        const cols = b.cols || 2, gap = 5, iw = (CW - gap * (cols - 1)) / cols;
        for (let i = 0; i < b.items.length; i += cols) { const row = b.items.slice(i, i + cols); const hh = Math.max(...row.map(it => iw * (it.ar || 0.3))) + 7; room(hh);
          row.forEach((it, j) => { const x = M + j * (iw + gap); font(9.5, 'bold'); doc.text(clean(it.title || ''), x, y + 3.5); if (it.img) { try { doc.addImage(it.img, 'PNG', x, y + 5, iw, iw * (it.ar || 0.3)); } catch (e) { } } }); y += hh + 2; }
        continue;
      }
      if (b.t === 'strip') {
        const cols = b.cols || 3, gap = 5, iw = (CW - gap * (cols - 1)) / cols, sz = 10.5;
        for (let i = 0; i < b.items.length; i += cols) { const row = b.items.slice(i, i + cols); const caps = row.map(it => wrap(it.cap || '', iw, sz)); const hh = iw + 2 + Math.max(...caps.map(c => c.length)) * lh(sz) + 3; room(hh);
          row.forEach((it, j) => { const x = M + j * (iw + gap); if (it.img) { try { doc.addImage(it.img, 'PNG', x, y, iw, iw); } catch (e) { } } font(sz, 'bold', [30, 30, 40]); caps[j].forEach((l, k) => doc.text(l, x, y + iw + 2 + (k + 0.8) * lh(sz))); });
          y += hh; }
        continue;
      }
      if (b.t === 'weeks') {
        const n = b.n || 4, days = ['L', 'M', 'M', 'J', 'V', 'S', 'D'], cw = 14; room(8 + n * 8);
        font(9.5, 'bold', COL.mu); days.forEach((d, i) => doc.text(d, M + 26 + i * cw + 2, y + 4)); y += 6;
        for (let k = 0; k < n; k++) { font(9.5, 'normal'); doc.text('Semana ' + (k + 1), M, y + 5); days.forEach((d, i) => { doc.setDrawColor(...COL.mu); doc.setLineWidth(0.3); doc.rect(M + 26 + i * cw, y + 1, 6, 6); }); y += 8; }
        y += 2; continue;
      }
      if (b.t === 'sign') { room(24); y += 12; doc.setDrawColor(40, 40, 40); doc.setLineWidth(0.3); doc.line(M, y, M + 70, y); y += 1; (b.lines || []).filter(Boolean).forEach(l => text(l, M, 90, 10, 'normal', null, 0)); continue; }
      if (b.t === 'bul') {
        const sz = 10, pad = 3, P = (o.bn ? { ok: [[246, 246, 246], [150, 150, 150], [0, 0, 0]], dn: [[236, 236, 236], [40, 40, 40], [0, 0, 0]], wn: [[242, 242, 242], [130, 130, 130], [0, 0, 0]], bx: [[250, 250, 250], [150, 150, 150], [0, 0, 0]] } : { ok: [[232, 246, 238], [170, 215, 185], [20, 90, 50]], dn: [[253, 232, 230], [243, 193, 187], [122, 26, 18]], wn: [COL.wn, [233, 210, 138], [92, 67, 0]], bx: [COL.bx, COL.ln, COL.ac] })[b.c || 'bx'];
        const L = b.items.map(it => wrap(it, CW - 2 * pad - 5, sz)); const hh = (L.reduce((a, l) => a + l.length, 0) + (b.title ? 1.3 : 0)) * lh(sz) + 2 * pad + L.length * 0.6;
        room(Math.min(hh, 150)); doc.setFillColor(...P[0]); doc.setDrawColor(...P[1]); doc.setLineWidth(0.3); doc.roundedRect(M, y, CW, hh, 2, 2, 'FD');
        let yy = y + pad; if (b.title) { font(sz + 0.5, 'bold', P[2]); doc.text(clean(b.title), M + pad, yy + lh(sz) * 0.8); yy += lh(sz) * 1.3; }
        L.forEach(ls => { font(sz, 'normal', [30, 30, 40]); doc.text('•', M + pad + 0.5, yy + lh(sz) * 0.8); ls.forEach(l => { doc.text(l, M + pad + 5, yy + lh(sz) * 0.8); yy += lh(sz); }); yy += 0.6; });
        y += hh + 3; continue;
      }
      if (b.t === 'sem') {
        const SC = { v: [47, 158, 98], a: [235, 170, 40], r: [214, 72, 52] }, sz = 10;
        if (b.title) { room(lh(12) + 12); font(11.5, 'bold', COL.ac); doc.text(clean(b.title), M, y + lh(11.5) * 0.8); y += lh(11.5) + 1; }
        if (b.sub) { font(9.5, 'normal', COL.mu); wrap(b.sub, CW, 9.5).forEach(l => { doc.text(l, M, y + lh(9.5) * 0.8); y += lh(9.5); }); y += 1; }
        b.rows.forEach(([c, t, d]) => { const L = wrap(d, CW - 14, sz); const hh = Math.max(9, (L.length + 1) * lh(sz) + 2); room(hh);
          doc.setFillColor(...SC[c]); doc.circle(M + 4, y + 4.2, 3.4, 'F'); font(sz, 'bold'); doc.text(clean(t), M + 11, y + lh(sz) * 0.8 + 0.5); font(sz, 'normal'); L.forEach((l, i) => doc.text(l, M + 11, y + lh(sz) * (1.8 + i) + 0.5)); y += hh + 1; });
        y += 2; continue;
      }
      if (b.t === 'nscale') {
        const n = b.max - b.min + 1, cw = Math.min(CW / n, 15), x0 = M + (CW - cw * n) / 2, ch = 9;
        let zl = 0; b.z.forEach(([a, c, l]) => { zl = Math.max(zl, wrap(l, Math.max(cw * (c - a + 1) - 1, 13), 7.8).length); });
        const zt = b.zone ? 6 : 0; const hh = lh(11.5) + 1 + wrap(b.uso, CW, 9.3).length * lh(9.3) + zt + ch + 3 + zl * lh(7.8) + 2 + (b.meta ? lh(9.5) * 2 + 1 : 0) + 4; room(hh);
        font(11.5, 'bold', COL.ac); doc.text(clean(b.title), M, y + lh(11.5) * 0.8); y += lh(11.5) + 1;
        font(9.3, 'normal', COL.mu); wrap(b.uso, CW, 9.3).forEach(l => { doc.text(l, M, y + lh(9.3) * 0.8); y += lh(9.3); }); y += 1;
        if (b.zone) { const za = x0 + (b.zone[0] - b.min) * cw, zb = x0 + (b.zone[1] - b.min + 1) * cw; font(8.5, 'bold', COL.te); doc.text('SU ZONA DE TRABAJO', (za + zb) / 2, y + 3, { align: 'center' }); y += zt; }
        for (let i = 0; i < n; i++) { const v = b.min + i, inZ = b.zone && v >= b.zone[0] && v <= b.zone[1], c = o.bn ? (inZ ? [215, 215, 215] : [255, 255, 255]) : ecol(v, b.min, b.max); doc.setFillColor(...c); if (o.bn) doc.setDrawColor(130, 130, 130); else doc.setDrawColor(255, 255, 255); doc.setLineWidth(o.bn ? 0.3 : 0.6); doc.rect(x0 + i * cw, y, cw, ch, 'FD'); font(11, 'bold', o.bn ? [0, 0, 0] : [255, 255, 255]); doc.text(String(v), x0 + i * cw + cw / 2, y + 6.2, { align: 'center' }); }
        if (b.zone) { const za = x0 + (b.zone[0] - b.min) * cw, zb = x0 + (b.zone[1] - b.min + 1) * cw; doc.setDrawColor(...COL.te); doc.setLineWidth(1.1); doc.roundedRect(za - 1, y - 1, zb - za + 2, ch + 2, 1.6, 1.6, 'S'); }
        y += ch + 1.2;
        b.z.forEach(([a, c, l]) => { const xa = x0 + (a - b.min) * cw + 0.8, xb = x0 + (c - b.min + 1) * cw - 0.8; doc.setDrawColor(...COL.mu); doc.setLineWidth(0.25); doc.line(xa, y, xb, y); doc.line(xa, y - 0.8, xa, y); doc.line(xb, y - 0.8, xb, y);
          font(7.8, 'normal', [40, 40, 50]); const w = Math.max(xb - xa, 13); wrap(l, w, 7.8).forEach((t, k) => doc.text(t, (xa + xb) / 2, y + 3 + k * lh(7.8), { align: 'center' })); });
        y += 2 + zl * lh(7.8) + 1.5;
        if (b.meta) { font(9.5, 'bold', COL.te); wrap(b.meta, CW, 9.5).forEach(l => { doc.text(l, M, y + lh(9.5) * 0.8); y += lh(9.5); }); }
        y += 4; continue;
      }
      if (b.t === 'com') {
        const sz = 10, pad = 3, iw = CW - 2 * pad - 5;
        const Lt = b.t1.map(it => wrap(it, iw, sz)), Lr = b.r1.map(it => wrap(it, iw, sz));
        const n = a => a.reduce((x, l) => x + l.length, 0);
        const hh = (n(Lt) + n(Lr) + 1.3 + (Lt.length ? 1.1 : 0) + (Lr.length ? 1.1 : 0)) * lh(sz) + 2 * pad + (Lt.length + Lr.length) * 0.5 + 2;
        room(Math.min(hh, 200)); doc.setFillColor(...COL.bx); doc.setDrawColor(...COL.ln); doc.setLineWidth(0.3); doc.roundedRect(M, y, CW, hh, 2, 2, 'FD');
        let yy = y + pad; font(sz + 1, 'bold', COL.ac); doc.text(clean(b.title), M + pad, yy + lh(sz) * 0.85); yy += lh(sz) * 1.3;
        const list = (L, head, col) => { if (!L.length) return; font(sz, 'bold', col); doc.text(clean(head), M + pad, yy + lh(sz) * 0.8); yy += lh(sz) * 1.1;
          L.forEach(ls => { font(sz, 'normal', col === COL.dn ? [110, 20, 12] : [30, 30, 40]); doc.text('•', M + pad + 0.5, yy + lh(sz) * 0.8); ls.forEach(l => { doc.text(l, M + pad + 5, yy + lh(sz) * 0.8); yy += lh(sz); }); yy += 0.5; }); yy += 1; };
        list(Lt, 'Cuide:', COL.te); list(Lr, 'Deténgase o consulte si:', COL.dn);
        y += hh + 3; continue;
      }
      if (b.t === 'keep') { room(b.h); continue; }
      if (b.t === 'space') { y += b.h || 4; continue; }
    }
    const np = doc.getNumberOfPages();
    for (let i = 1; i <= np; i++) { doc.setPage(i); font(8, 'normal', COL.mu); doc.text(clean(o.foot || 'TraumaKine'), M, H - 8); doc.text(`Página ${i} de ${np}`, W - M, H - 8, { align: 'right' }); }
    lastPages = doc.getNumberOfPages(); return doc.output('blob');
  }
  /* ---------- plan para la casa → bloques ---------- */
  function exInfo(e) { const c = typeof CASA !== 'undefined' ? CASA[e.id] : null; return c ? { n: c.n, d: e.d || c.d, mat: c.mat, p: c.p, s: c.s, f: c.f, m: c.m } : null; }
  const fmtF = s => { if (!s) return ''; const [a, m, d] = s.split('-'); return d ? `${+d}/${+m}/${a}` : s; };
  async function planBlocks(pl, o) {
    o = o || {}; const B = [];
    const lc = s => s ? s[0].toLowerCase() + s.slice(1) : s;
    B.push({ t: 'title', ind: [['Cuándo:', pl.fr ? lc(pl.fr) + '.' : ''], ['Por cuánto tiempo:', pl.du ? lc(pl.du.replace(/^Por /, '')) + '.' : ''], ['Intensidad:', pl.in ? lc(pl.in) + '.' : ''], ['', pl.no || '']], s: 'Mis ejercicios para la casa', logo: o.logo, qr: o.url, qrCap: 'Escanee este código con la cámara del celular para ver sus ejercicios', sub: [[pl.n, pl.f ? fmtF(pl.f) : ''].filter(Boolean).join(' · '), [pl.pr, pl.ce].filter(Boolean).join(' · '), pl.c ? 'Próximo control: ' + fmtF(pl.c) : ''] });
    B.push({ t: 'p', s: 'Hágalos con calma y de forma segura. Lo más importante es practicar seguido. Si un ejercicio le parece muy difícil o le produce dolor, hágalo más suave o sáltelo, y coméntelo en su próximo control.', sz: 10, c: 'mu', gap: 3 });
    const RS = pl.rs && typeof CASA_RESP !== 'undefined'; const rsx = id => RS && CASA_RESP_X.has(id);
    if (pl.ds && typeof CASA_DESC !== 'undefined') B.push({ t: 'h2', s: CASA_DESC.t }, { t: 'table', head: CASA_DESC.head, w: [0.62, 0.38], sz: 10, keep: true, rows: CASA_DESC.rows }, { t: 'p', s: CASA_DESC.n, sz: 9.5, c: 'mu', gap: 3 });
    if (RS) B.push({ t: 'bul', c: 'ok', title: CASA_RESP.t, items: CASA_RESP.items });
    let i = 0;
    for (const e of pl.x) { const c = exInfo(e); if (!c) continue; i++;
      const rows = [['Cuánto:', c.d], ['Material:', c.mat || '']];
      if (pl.vr) { rows.push(['Más fácil:', c.f || ''], ['Más difícil:', c.m || '']); }
      if (rsx(e.id)) rows.push(['Respire:', CASA_RESP.c]);
      if (e.o) rows.push(['Nota:', e.o]);
      if (o.cp) { const R2 = [['Cuánto:', c.d + (c.mat ? '  ·  Material: ' + c.mat : '')], ['Cómo:', (c.p || []).map((x, k) => (k + 1) + ') ' + x).join('  ')]];
        if (rsx(e.id)) R2.push(['Respire:', CASA_RESP.c]);
        if (pl.vr && (c.f || c.m)) R2.push(['Más fácil:', (c.f || '-') + (c.m ? '  ·  Más difícil: ' + c.m : '')]); if (e.o) R2.push(['Nota:', e.o]); if (c.s) R2.push(['Cuidado:', c.s]);
        B.push({ t: 'ex', i, n: c.n, img: await pictPng(e.id, o.bn), rows: R2, steps: null, box: '', check: false, iw: 24 }); }
      else B.push({ t: 'ex', i, n: c.n, img: await pictPng(e.id, o.bn), rows, steps: c.p, box: c.s ? 'Cuidado: ' + c.s : '', check: pl.rg !== false }); }
    B.push(...safetyBlocks(pl));
    const es = typeof ESC !== 'undefined' ? (pl.es || []).filter(k => ESC[k]) : [];
    const sc = es.filter(k => !ESC[k].reg);
    if (sc.length) { B.push({ t: 'h2', s: 'Para anotar cómo se siente' });
      sc.forEach(k => { const E = ESC[k]; if (E.hab) B.push({ t: 'sem', title: E.n, sub: E.uso, rows: E.z }); else { const zn = pl.ez && pl.ez[k]; B.push({ t: 'nscale', title: E.n, uso: E.uso, meta: zn ? 'Su zona de trabajo: ' + (zn[0] === zn[1] ? zn[0] : zn[0] + ' a ' + zn[1]) + ' (' + zoneTxt(E, zn) + ').' : E.meta, min: E.min, max: E.max, z: E.z, zone: zn }); } }); }
    if (es.includes('r')) { const cols = es.filter(k => ESC[k].min != null); const cmx = pl.cmm === 'm' ? (pl.cm || []) : []; const head = ['Fecha', 'Hice mis ejercicios'].concat(cmx.includes('hta') ? ['Presión antes'] : []).concat(cmx.includes('dm') ? ['Glicemia antes'] : []).concat(cols.includes('d') ? ['Dolor antes', 'Dolor después'] : []).concat(cols.filter(k => k !== 'd').map(k => ESC[k].k[0].toUpperCase() + ESC[k].k.slice(1))).concat(['Notas']);
      const fixed = 0.13 + 0.15 + (head.length - 3) * 0.12; const w = head.map((hd, i) => i === 0 ? 0.13 : i === 1 ? 0.15 : i === head.length - 1 ? Math.max(0.12, 1 - fixed) : 0.12);
      B.push({ t: 'keep', h: 140 }, { t: 'h2', s: 'Registro diario' }, { t: 'p', s: ESC.r.uso, sz: 9.5, c: 'mu' }, { t: 'table', head, w, sz: 9, keep: true, minH: 9.5, rows: Array.from({ length: 14 }, () => head.map(() => ' ')) }); }
    else if (pl.rg !== false) B.push({ t: 'h2', s: 'Registro: marque cada día que hizo sus ejercicios' }, { t: 'weeks', n: /6/.test(pl.du) ? 6 : /2 sem/.test(pl.du) ? 2 : 4 });
    B.push(...extraBlocks(pl), ...(await eduBlocks(pl.ed, o.bn)));
    return B;
  }
  function safetyBlocks(pl) {
    const B = [];
    if (pl.sg !== false && typeof CASA_NO !== 'undefined') B.push({ t: 'h2', s: 'Su seguridad' }, { t: 'bul', c: 'bx', title: 'Antes de empezar', items: CASA_ANTES }, { t: 'bul', c: 'dn', title: 'No haga los ejercicios ese día si:', items: CASA_NO }, { t: 'bul', c: 'ok', title: 'Es normal y puede seguir si siente:', items: CASA_OK }, { t: 'sem', title: 'Semáforo para guiarse', rows: CASA_SEM });
    B.push({ t: 'box', c: 'wn', title: 'Cuándo detenerse', s: typeof CASA_ALTO !== 'undefined' ? CASA_ALTO : '', sz: 10 });
    const cm = typeof CASA_COM !== 'undefined' ? (pl.cm || []).filter(k => CASA_COM[k]) : [];
    if (cm.length) { B.push({ t: 'h2', s: 'Según su salud' }); cm.forEach(k => { const C = CASA_COM[k], I = comItems(pl, k); if (I.t.length || I.r.length) B.push({ t: 'com', title: 'Si tiene ' + C.s, t1: I.t, r1: I.r }); }); }
    return B;
  }
  /* v1.18: cómo avanzar por su cuenta + material para el cuidador */
  function extraBlocks(pl) {
    const B = [];
    if (pl.av && typeof CASA_AV !== 'undefined') B.push({ t: 'keep', h: 120 }, { t: 'h2', s: 'Cómo avanzar por su cuenta' }, { t: 'bul', c: 'ok', title: 'Cuándo avanzar', items: CASA_AV.cu }, { t: 'bul', c: 'bx', title: 'Cómo avanzar', items: CASA_AV.co }, { t: 'bul', c: 'wn', title: 'Cuándo volver atrás', items: CASA_AV.re });
    const K = typeof CASA_CUI !== 'undefined' ? (pl.k || []).filter(k => CASA_CUI[k]) : [];
    if (K.length) { B.push({ t: 'keep', h: 90 }, { t: 'h2', s: 'Para su cuidador o familiar' });
      K.forEach(k => { const C = CASA_CUI[k]; B.push({ t: 'keep', h: 20 + (C.t.length + (C.r || []).length) * 9 }); if (C.t.length) B.push({ t: 'bul', c: 'bx', title: C.n, items: C.t }); if (C.r && C.r.length) B.push({ t: 'bul', c: 'dn', title: C.t.length ? 'Atención' : C.n, items: C.r }); }); }
    return B;
  }
  /* v1.19: láminas de educación con imágenes */
  async function eduBlocks(keys, bn) {
    const B = []; if (typeof EDU === 'undefined') return B;
    for (const k of (keys || []).filter(k => EDU[k])) { const S = EDU[k];
      const items = []; for (const p of S.pnl) { let sv = eduSVG(p.s).replace('<svg ', '<svg width="450" height="450" '); if (bn) sv = bnSvg(sv); items.push({ img: await svgPng(sv, 450, 450), cap: p.c }); }
      B.push({ t: 'keep', h: S.pnl.length === 4 ? 80 : 110 }, { t: 'h2', s: S.n + (S.q === 'c' ? ' (para el cuidador)' : '') }, { t: 'strip', items, cols: items.length === 4 ? 4 : 3 });
      if (S.r && S.r.length) B.push({ t: 'bul', c: 'dn', title: 'Atención', items: S.r }); }
    return B;
  }
  async function eduPdf(keys, o) { o = o || {}; const B = [{ t: 'title', s: 'Caídas: qué hacer', logo: o.logo, sub: [[o.pr, o.ce].filter(Boolean).join(' · ')] }, ...(await eduBlocks(keys, o.bn))]; return build(B, { bn: o.bn, lg: o.lg, base: o.base, title: 'Caídas: qué hacer', foot: 'Educación para pacientes y cuidadores' + (o.pr ? ' · ' + o.pr : '') }); }
  function zoneTxt(E, zn) { const hit = E.z.filter(z => !(z[1] < zn[0] || z[0] > zn[1])).map(z => z[2].split(':')[0].toLowerCase()); return [...new Set(hit)].join(' a '); }
  async function planPdf(pl, o) { o = o || {}; return build(await planBlocks(pl, o), { bn: o.bn, lg: o.lg, base: o.base, title: 'Ejercicios para la casa', foot: 'Ejercicios para la casa' + (pl.pr ? ' · ' + pl.pr : '') }); }
  function planText(pl) {
    const L = ['Mis ejercicios para la casa' + (pl.n ? ' · ' + pl.n : ''), [fmtF(pl.f), pl.pr, pl.ce].filter(Boolean).join(' · ')];
    if (pl.fr || pl.du || pl.in) L.push('', [pl.fr, pl.du, pl.in].filter(Boolean).join(' · ')); if (pl.no) L.push(pl.no);
    if (pl.ds && typeof CASA_DESC !== 'undefined') L.push('', CASA_DESC.t, ...CASA_DESC.rows.map(r => '- ' + r[0] + ': ' + r[1]), CASA_DESC.n);
    if (pl.rs && typeof CASA_RESP !== 'undefined') L.push('', CASA_RESP.t + ':', ...CASA_RESP.items.map(x => '- ' + x));
    let i = 0; pl.x.forEach(e => { const c = exInfo(e); if (!c) return; i++; L.push('', `${i}. ${c.n}`, `   Cuánto: ${c.d}`, ...c.p.map((s, k) => `   ${k + 1}) ${s}`)); if (pl.rs && typeof CASA_RESP !== 'undefined' && CASA_RESP_X.has(e.id)) L.push('   Respire: ' + CASA_RESP.c); if (c.s) L.push('   Cuidado: ' + c.s); if (e.o) L.push('   Nota: ' + e.o); });
    if (pl.sg !== false && typeof CASA_NO !== 'undefined') L.push('', 'No haga los ejercicios ese día si:', ...CASA_NO.map(x => '- ' + x), '', 'Es normal y puede seguir si siente:', ...CASA_OK.map(x => '- ' + x), '', 'Semáforo:', ...CASA_SEM.map(x => '- ' + x[1] + '. ' + x[2]));
    L.push('', 'Cuándo detenerse: ' + (typeof CASA_ALTO !== 'undefined' ? CASA_ALTO : ''));
    (typeof CASA_COM !== 'undefined' ? (pl.cm || []) : []).filter(k => CASA_COM[k]).forEach(k => { const C = CASA_COM[k], I = comItems(pl, k); L.push('', 'Si tiene ' + C.s + ':', ...I.t.map(x => '- ' + x), 'Deténgase o consulte si:', ...I.r.map(x => '- ' + x)); });
    (typeof ESC !== 'undefined' ? (pl.es || []) : []).filter(k => ESC[k] && ESC[k].min != null).forEach(k => L.push('', ESC[k].n + ': ' + ESC[k].uso + ' ' + (ESC[k].meta || '')));
    if (pl.av && typeof CASA_AV !== 'undefined') L.push('', 'Cómo avanzar por su cuenta:', ...CASA_AV.cu.map(x => '- ' + x), ...CASA_AV.co.map(x => '- ' + x), 'Cuándo volver atrás:', ...CASA_AV.re.map(x => '- ' + x));
    (typeof EDU !== 'undefined' ? (pl.ed || []) : []).filter(k => EDU[k]).forEach(k => { const S = EDU[k]; L.push('', S.n + ':', ...S.pnl.map((p, i) => `${i + 1}. ${p.c}`), ...(S.r || []).map(x => '! ' + x)); });
    (typeof CASA_CUI !== 'undefined' ? (pl.k || []) : []).filter(k => CASA_CUI[k]).forEach((k, i) => { const C = CASA_CUI[k]; if (!i) L.push('', 'Para su cuidador o familiar'); L.push('', C.n + ':', ...C.t.map(x => '- ' + x), ...(C.r || []).map(x => '- ' + x)); });
    return L.join('\n');
  }
  /* ---------- entregar un archivo ---------- */
  function deliver(blob, name, ui) {
    const file = new File([blob], name, { type: 'application/pdf' }); const url = URL.createObjectURL(blob);
    const canShare = !!(navigator.canShare && navigator.canShare({ files: [file] }));
    const dl = () => { const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); };
    const share = () => navigator.share({ files: [file], title: name }).catch(e => { if (e && e.name !== 'AbortError') dl(); });
    const open = () => { const w = window.open(url, '_blank'); if (!w) dl(); };
    return { url, file, canShare, dl, share, open, size: blob.size, ui };
  }
  return { pages: () => lastPages, eduPdf, eduBlocks, zoneTxt, encode, decode, pack, qr, qrSVG, pictPng, svgPng, imgPng, build, planBlocks, planPdf, planText, deliver, loadPdf, clean, fmtF };
})();
