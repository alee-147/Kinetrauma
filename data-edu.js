/* TraumaKine · v1.19 · Educación con imágenes: láminas de pasos con dibujos propios y poco texto.
   Estilos en línea (sirven igual en pantalla, en el PDF y en la página del paciente). Paciente en morado, cuidador en verde. */
'use strict';
const EDU = (() => {
  const ST = { b: 'fill="none" stroke="#0f4c5c" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"', c: 'fill="none" stroke="#c2410c" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"',
    p: 'fill="none" stroke="#7d929a" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"', a: 'fill="none" stroke="#e8710a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"' };
  const L = (s, ...pts) => `<polyline points="${pts.join(' ')}" ${ST[s]}/>`;
  const B = (...p) => L('b', ...p), C = (...p) => L('c', ...p), P = (...p) => L('p', ...p);
  const Hd = (x, y, cg) => `<circle cx="${x}" cy="${y}" r="7" fill="${cg ? '#c2410c' : '#0f4c5c'}"/>`;
  const G = () => P('4,90', '96,90');
  const Ar = (x1, y1, x2, y2) => { const a = Math.atan2(y2 - y1, x2 - x1), l = 7; const q = d => `${(x2 - l * Math.cos(a + d)).toFixed(1)},${(y2 - l * Math.sin(a + d)).toFixed(1)}`; return L('a', `${x1},${y1}`, `${x2},${y2}`) + L('a', q(0.5), `${x2},${y2}`, q(-0.5)); };
  const Cv = (x1, y1, cx, cy, x2, y2) => { const a = Math.atan2(y2 - cy, x2 - cx), l = 7; const q = d => `${(x2 - l * Math.cos(a + d)).toFixed(1)},${(y2 - l * Math.sin(a + d)).toFixed(1)}`; return `<path d="M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}" ${ST.a}/>` + L('a', q(0.5), `${x2},${y2}`, q(-0.5)); };
  const X = (x, y, s) => { s = s || 9; return `<g stroke="#c62828" stroke-width="5" stroke-linecap="round"><line x1="${x - s}" y1="${y - s}" x2="${x + s}" y2="${y + s}"/><line x1="${x + s}" y1="${y - s}" x2="${x - s}" y2="${y + s}"/></g>`; };
  const chair = x => P(`${x},62`, `${x + 22},62`) + P(`${x + 2},62`, `${x + 2},90`) + P(`${x + 20},62`, `${x + 20},90`) + P(`${x + 1},62`, `${x + 1},34`);
  const sup = (dx) => { dx = dx || 0; const f = s => s.split(' ').map(t => { const [x, y] = t.split(','); return `${+x + dx},${y}`; }); return Hd(16 + dx, 80) + B(...f('23,82 52,84')) + B(...f('52,84 64,70 76,88 82,88')) + B(...f('26,83 38,87 46,88')); };
  const pn = (n, s) => `<circle cx="10" cy="10" r="8" fill="#0f4c5c"/><text x="10" y="14" text-anchor="middle" font-size="11" font-weight="700" fill="#fff" font-family="Helvetica,Arial,sans-serif">${n}</text>` + s;
  const D = {
    sue: { n: 'Cómo levantarse del suelo', q: 'p', pnl: [
      ['Quédese quieto, respire y revise si le duele algo.', () => G() + sup()],
      ['Doble las rodillas y siéntese apoyado en una mano.', () => G() + Hd(24, 50) + B('27,58', '54,88') + B('27,58', '26,88', '19,88') + B('54,88', '68,72', '80,88', '86,88') + Cv(64, 56, 56, 36, 40, 36)],
      ['Estire el brazo y quede sentado de lado. Gire hacia sus manos.', () => G() + Hd(40, 50) + B('42,58', '50,88') + B('50,88', '66,78', '80,88') + B('42,62', '30,88') + B('43,62', '20,88') + Cv(78, 46, 62, 30, 46, 36)],
      ['Gatee hasta una silla firme. Una mano en la silla y la otra en el suelo.', () => G() + chair(2) + Hd(36, 46) + B('42,56', '74,58') + B('42,56', '42,89') + B('42,56', '32,56', '22,61') + B('74,58', '74,89', '94,89') + Ar(64, 32, 44, 32)],
      ['Manos en la silla. Adelante el pie de la pierna más fuerte.', () => G() + chair(2) + Hd(48, 27) + B('50,36', '58,64') + B('58,64', '64,89', '86,89') + B('58,64', '40,64', '40,89', '34,89') + B('50,40', '36,50', '24,60')],
      ['Empuje con los brazos y la pierna, gire y siéntese. Descanse.', () => G() + chair(12) + Hd(24, 26) + B('23,34', '22,60') + B('22,60', '42,61', '42,90', '48,90') + B('23,38', '30,50', '36,58') + Ar(66, 80, 66, 40) + Cv(80, 70, 94, 50, 82, 32)]
    ], r: ['Si se golpeó la cabeza, tiene un dolor fuerte o no puede mover una pierna: no se levante y pida ayuda (131).'] },
    cai: { n: 'Si siente que se va a caer', q: 'p', pnl: [
      ['Doble las rodillas y baje el cuerpo.', () => G() + Hd(48, 36) + B('48,44', '56,64') + B('56,64', '42,72', '46,90', '52,90') + B('56,64', '48,76', '58,90', '64,90') + B('49,48', '40,56', '34,52') + Ar(80, 26, 80, 62)],
      ['Mentón al pecho. Proteja la cabeza con los brazos.', () => G() + Hd(42, 50) + B('50,56', '64,72') + B('64,72', '50,80', '54,90', '60,90') + B('64,72', '58,84', '68,90') + B('50,56', '40,42', '32,46') + B('52,58', '44,46', '36,54')],
      ['Caiga de lado, sobre el muslo y el glúteo, y ruede.', () => G() + Hd(22, 78) + B('30,80', '56,82') + B('56,82', '68,88', '84,84') + B('56,83', '64,89', '78,89') + B('32,81', '36,89', '22,88') + Cv(26, 56, 52, 38, 78, 58)],
      ['No ponga el brazo estirado para frenar la caída.', () => G() + Hd(40, 38) + B('44,46', '58,66') + B('44,52', '32,70', '24,89') + B('58,66', '66,78', '68,90') + B('58,66', '72,76', '80,88') + X(30, 74, 10)]
    ], r: ['Practique cómo caer solo con su kinesiólogo(a), sobre una colchoneta.'] },
    nop: { n: 'Si no puede levantarse', q: 'p', pnl: [
      ['Pida ayuda: grite, golpee el suelo o use el teléfono.', () => G() + Hd(16, 80) + B('23,82', '52,84') + B('52,84', '64,72', '76,88', '82,88') + B('27,82', '32,70', '36,62') + `<rect x="31" y="46" width="10" height="16" rx="2" fill="#e1eef1" stroke="#7d929a" stroke-width="2"/>` + L('a', '50,48', '56,44') + L('a', '50,56', '58,56') + L('a', '50,64', '56,68')],
      ['Abríguese y ponga algo blando bajo la cabeza.', () => G() + `<ellipse cx="16" cy="86" rx="11" ry="4" fill="#e1eef1" stroke="#7d929a" stroke-width="2"/>` + Hd(16, 76) + B('23,80', '52,84') + B('52,84', '78,86') + `<path d="M28 72 Q50 62 84 74 L86 88 L28 88 Z" fill="#cfe3ff" stroke="#7d929a" stroke-width="2"/>`],
      ['Mueva los brazos y las piernas cada rato.', () => G() + sup() + Cv(66, 58, 76, 50, 86, 60) + Cv(30, 66, 38, 60, 46, 68)],
      ['Si puede, avance sentado hasta el teléfono o una puerta.', () => G() + `<rect x="4" y="22" width="16" height="68" fill="#eaf4f6" stroke="#7d929a" stroke-width="2.5"/>` + `<circle cx="16" cy="58" r="1.8" fill="#7d929a"/>` + Hd(56, 52) + B('57,60', '62,88') + B('62,88', '76,72', '86,88', '92,88') + B('57,64', '48,76', '44,88') + Ar(38, 60, 24, 60)]
    ], r: ['Si se golpeó la cabeza, tiene un dolor fuerte o está confundido: no se mueva y pida que llamen al 131.'] },
    ayu: { n: 'Cómo ayudar a levantarse a quien se cayó', q: 'c', pnl: [
      ['No lo levante tirando de los brazos.', () => G() + Hd(14, 82) + B('21,84', '48,86') + B('48,86', '58,78', '68,88') + B('26,84', '34,72', '42,62') + Hd(68, 14, 1) + C('68,22', '64,50') + C('64,50', '58,70', '56,90') + C('64,50', '70,70', '72,90') + C('68,28', '56,44', '44,58') + X(52, 46, 11)],
      ['Ayúdelo a doblar las rodillas y sentarse apoyado en una mano.', () => G() + Hd(16, 52) + B('19,60', '40,88') + B('19,60', '18,88', '11,88') + B('40,88', '50,74', '60,88') + Cv(48, 52, 42, 34, 28, 36) + Hd(80, 38, 1) + C('80,46', '82,68') + C('82,68', '84,89', '96,89') + C('82,68', '70,68', '70,89') + C('80,52', '66,62', '54,72')],
      ['Cuatro apoyos frente a una silla. Usted afirma la cadera.', () => G() + chair(2) + Hd(34, 46) + B('40,56', '64,58') + B('40,56', '40,89') + B('40,56', '31,56', '22,61') + B('64,58', '64,89', '76,89') + Hd(86, 40, 1) + C('86,48', '88,70') + C('88,70', '90,89') + C('88,70', '80,80', '80,89') + C('86,54', '76,58', '66,57')],
      ['Rodilla adelante. Él empuja; usted solo guía la cadera.', () => G() + chair(2) + Hd(46, 29) + B('48,38', '54,64') + B('54,64', '60,89', '76,89') + B('54,64', '38,64', '38,89', '32,89') + B('48,42', '34,52', '22,60') + Hd(84, 22, 1) + C('84,30', '86,58') + C('86,58', '82,90') + C('86,58', '92,90') + C('84,36', '72,52', '58,62')],
      ['Que se siente y descanse. Revise si se hizo daño.', () => G() + chair(12) + Hd(24, 26) + B('23,34', '22,60') + B('22,60', '42,61', '42,90', '48,90') + B('23,38', '30,50', '36,58') + Hd(66, 14, 1) + C('66,22', '66,52') + C('66,52', '62,90') + C('66,52', '72,90') + C('66,28', '56,40', '44,42')]
    ], r: ['Si se golpeó la cabeza, tiene un dolor fuerte, no puede mover una pierna o está confundido: no lo levante y llame al 131.', 'Si no puede levantarlo sin hacer fuerza con su espalda, pida ayuda.'] }
  };
  Object.values(D).forEach(s => { s.pnl = s.pnl.map(([c, f], i) => ({ c, s: pn(i + 1, f()) })); });
  return D;
})();
const EDU_ORD = ['sue', 'cai', 'nop', 'ayu'];
const EDU_NOTA = { sue: 'Enseñanza por encadenamiento hacia atrás: practica primero desde rodilla adelante a la silla, luego desde cuatro apoyos y al final desde el suelo (Reece y Simpson 1996). Practica en la sesión antes de indicarlo en la casa y siempre acompañado al inicio.',
  cai: 'La evidencia sobre enseñar técnicas de caída en adultos mayores es limitada (estrategias de "aterrizaje seguro": flexión de rodillas, protección de la cabeza, impacto lateral en muslo y glúteo, rodar; evitar el brazo extendido). Indícalo solo si lo practicaste con el paciente sobre colchoneta.',
  nop: 'Prevención de la "larga permanencia en el suelo" (long lie): pedir ayuda, mantener la temperatura, moverse. Sugiere un sistema de aviso (teléfono a mano, alarma personal) si vive solo.',
  ayu: 'Para el cuidador: el paciente hace la fuerza; el cuidador guía la cadera. Nunca traccionar de los brazos (riesgo de lesión de hombro, sobre todo con hemiparesia).' };
function eduSVG(s, cls) { return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" class="edupic ${cls || ''}" role="img"><rect x="0" y="0" width="100" height="100" rx="10" fill="#eaf4f6"/>${s}</svg>`; }
