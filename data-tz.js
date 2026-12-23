/* TraumaKine · tamizaje previo al ejercicio (ACSM 2015) */
'use strict';
const TZ_SIG = ['Dolor o molestia en el pecho, cuello, mandíbula o brazos de posible origen isquémico', 'Disnea en reposo o con esfuerzo leve', 'Mareo o síncope', 'Ortopnea o disnea paroxística nocturna', 'Edema de tobillos', 'Palpitaciones o taquicardia', 'Claudicación intermitente', 'Soplo cardíaco conocido', 'Fatiga o disnea inusual con actividades habituales'];
function tzEval(t) {
  t = t || {}; const sx = (t.ss || []).length > 0;
  if (!t.re || !t.en || (!sx && !t.sn)) return null;
  const reg = t.re === 'si', dis = t.en === 'si', sym = sx;
  if (!reg) {
    if (sym) return { c: 'dn', h: 'Evaluación médica antes de iniciar', s: 'Tiene signos o síntomas sugerentes de enfermedad cardiovascular, metabólica o renal. Tras la autorización: intensidad suave a moderada, con progresión gradual.', int: 1 };
    if (dis) return { c: 'wn', h: 'Evaluación médica recomendada antes de iniciar', s: 'Enfermedad conocida, sin síntomas. Tras la autorización: intensidad suave a moderada, con progresión gradual según las guías del ACSM.', int: 1 };
    return { c: 'ok', h: 'No requiere evaluación médica', s: 'Inicie con intensidad suave a moderada y progrese de forma gradual a vigorosa según tolerancia.', int: 0 };
  }
  if (sym) return { c: 'dn', h: 'Suspender y solicitar evaluación médica', s: 'Hace ejercicio y presenta signos o síntomas: suspenda el ejercicio y reanude solo con autorización médica.', int: 1 };
  if (dis) return { c: 'wn', h: 'Moderado sin evaluación; vigoroso con evaluación', s: 'Enfermedad conocida, sin síntomas: puede continuar a intensidad moderada. Se recomienda evaluación médica antes de progresar a vigoroso (si la tuvo en los últimos 12 meses y nada cambió, puede continuar).', int: 0 };
  return { c: 'ok', h: 'No requiere evaluación médica', s: 'Continúe a intensidad moderada o vigorosa, con progresión gradual.', int: 0 };
}

