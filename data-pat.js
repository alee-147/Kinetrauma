/* TraumaKine · condiciones musculoesqueléticas con fases y criterios de progresión (v0.2).
   Fase: n nombre · t plazo orientativo · s [semana desde, hasta] · lv nivel de carga 0–4 · ob objetivos · ca carga · x ejercicios [id, dosis] · cr criterios · ev evitar
   Criterio automático: [texto, test, operador, valor]. Criterio manual: texto.
   El plazo orienta; mandan los criterios, la biología del tejido y la indicación del cirujano. */
'use strict';
const REGS = [['hom', 'Hombro'], ['cod', 'Codo, muñeca y mano'], ['col', 'Columna'], ['cad', 'Cadera'], ['rod', 'Rodilla'], ['tob', 'Tobillo y pie']];
const TIPO = { ten: 'Tendinopatía', post: 'Posoperatorio', tra: 'Lesión traumática', deg: 'Artrosis', dol: 'Dolor mecánico' };
const STOP = ['Dolor torácico, disnea desproporcionada o presíncope', 'Dolor > 5/10 que no baja al reducir la carga', 'Chasquido con pérdida brusca de fuerza', 'Bloqueo articular o sensación de luxación', 'Aumento visible del derrame durante la sesión', 'Parestesias o debilidad nuevas'];
const D3 = ['Dolor con la carga ≤ 3/10', 'dolor', '<=', 3], D2 = ['Dolor con la carga ≤ 2/10', 'dolor', '<=', 2];
const DOI = d => 'https://doi.org/' + d;
const SRC = {
  rct: ['Desmeules 2025 · Guía de tendinopatía del manguito rotador (JOSPT)', DOI('10.2519/jospt.2025.13182')],
  asset: ['Thigpen 2016 · Consenso ASSET tras reparación artroscópica del manguito', DOI('10.1016/j.jse.2015.12.018')],
  caps: ['Kelley 2013 · Guía de capsulitis adhesiva (JOSPT)', DOI('10.2519/jospt.2013.0302')],
  art: ['Kearney 2024 · Ensayo ARTISAN, luxación anterior de hombro (BMJ)', DOI('10.1136/bmj-2023-076925')],
  cod: ['Lucado 2022 · Guía de dolor lateral de codo (JOSPT)', DOI('10.2519/jospt.2022.0302')],
  drf: ['Mehta 2024 · Guía de rehabilitación en fractura de radio distal (JOSPT)', DOI('10.2519/jospt.2024.0301')],
  lbp: ['George 2021 · Guía de dolor lumbar agudo y crónico (JOSPT)', DOI('10.2519/jospt.2021.0304')],
  mic: ['Ostelo 2008 · Cambio mínimo importante en lumbalgia (Spine)', DOI('10.1097/BRS.0b013e31815e3a10')],
  neck: ['Blanpied 2017 · Guía de cervicalgia (JOSPT)', DOI('10.2519/jospt.2017.0302')],
  oarsi: ['Bannuru 2019 · Guía OARSI de artrosis (Osteoarthritis Cartilage)', DOI('10.1016/j.joca.2019.06.011')],
  hipoa: ['Koc 2025 · Guía de artrosis de cadera (JOSPT)', DOI('10.2519/jospt.2025.0301')],
  aaos: ['Brophy 2022 · Guía AAOS de artrosis de rodilla', DOI('10.5435/JAAOS-D-21-01233')],
  atr: ['Jette 2020 · Guía de kinesiología en artroplastia total de rodilla (Phys Ther)', DOI('10.1093/ptj/pzaa099')],
  asp: ['Kotsifaki 2023 · Guía Aspetar tras reconstrucción de LCA (BJSM)', DOI('10.1136/bjsports-2022-106158')],
  gri: ['Grindem 2016 · Cohorte Delaware-Oslo, retorno al deporte (BJSM)', DOI('10.1136/bjsports-2016-096031')],
  ram: ['Rambaud 2018 · Criterios para volver a trotar tras LCA (BJSM)', DOI('10.1136/bjsports-2017-098602')],
  pfp: ['Willy 2019 · Guía de dolor femoropatelar (JOSPT)', DOI('10.2519/jospt.2019.0302')],
  bre: ['Breda 2021 · Carga progresiva en tendinopatía rotuliana (BJSM)', DOI('10.1136/bjsports-2020-103403')],
  leap: ['Mellor 2018 · Ensayo LEAP, tendinopatía glútea (BMJ)', DOI('10.1136/bmj.k1662')],
  esg: ['Martin 2021 · Guía de esguince lateral de tobillo (JOSPT)', DOI('10.2519/jospt.2021.0302')],
  paass: ['Smith 2021 · Marco PAASS, retorno al deporte en esguince (BJSM)', DOI('10.1136/bjsports-2021-104087')],
  aq: ['Chimenti 2024 · Guía de tendinopatía de Aquiles (JOSPT)', DOI('10.2519/jospt.2024.0302')],
  bey: ['Beyer 2015 · Carga lenta y pesada vs. excéntrico (AJSM)', DOI('10.1177/0363546515584760')],
  pri: ['Pringels 2025 · Menor compresión en Aquiles insercional (BJSM)', DOI('10.1136/bjsports-2024-109138')],
  fas: ['Koc 2023 · Guía de fasciopatía plantar (JOSPT)', DOI('10.2519/jospt.2023.0303')],
  /* v0.2 */
  laf: ['Lafrance 2024 · Metaanálisis: control motor en dolor de hombro (JOSPT)', DOI('10.2519/jospt.2024.12453')],
  maz: ['Mazuquin 2021 · Metaanálisis: movilidad temprana tras reparar el manguito (PLoS One)', DOI('10.1371/journal.pone.0252137')],
  cha: ['Challoumas 2020 · Metaanálisis en red: hombro congelado (JAMA Netw Open)', DOI('10.1001/jamanetworkopen.2020.29581')],
  kar: ['Karanasios 2021 · Metaanálisis: ejercicio en codo lateral (BJSM)', DOI('10.1136/bjsports-2020-102525')],
  hay: ['Hayden 2021 · Cochrane: ejercicio en lumbalgia crónica', DOI('10.1002/14651858.CD009790.pub2')],
  cash: ['Cashin 2025 · Metaanálisis: tratamientos no quirúrgicos en lumbalgia (BMJ EBM)', DOI('10.1136/bmjebm-2024-112974')],
  who: ['OMS 2023 · Guía de lumbalgia crónica primaria', 'https://www.ncbi.nlm.nih.gov/books/NBK599210/'],
  dov: ['Dove 2023 · Metaanálisis: fisioterapia en ciática (Eur Spine J)', DOI('10.1007/s00586-022-07356-y')],
  xie: ['Xie 2025 · Metaanálisis en red: ejercicio en cervicalgia (Spine J)', DOI('10.1016/j.spinee.2025.07.006')],
  kje: ['Kjeldsen 2024 · Metaanálisis: ejercicio en dolor trocantérico (Physiotherapy)', DOI('10.1016/j.physio.2024.01.001')],
  law: ['Lawford 2024 · Cochrane: ejercicio en artrosis de rodilla', DOI('10.1002/14651858.CD004376.pub4')],
  fon: ['Fontanier 2025 · Metaanálisis: cadena abierta tras LCA (Phys Ther Sport)', DOI('10.1016/j.ptsp.2025.02.005')],
  atr26: ['Bove 2026 · Guía APTA de artroplastia de rodilla, revisión 2026 (Phys Ther)', DOI('10.1093/ptj/pzag058')],
  neal: ['Neal 2024 · Guía de mejores prácticas en dolor femoropatelar (BJSM)', DOI('10.1136/bjsports-2024-108110')],
  lop: ['Lopes 2025 · Cochrane: ejercicio en tendinopatía rotuliana', DOI('10.1002/14651858.CD013078.pub2')],
  wag: ['Wagemans 2022 · Metaanálisis: ejercicio y recidiva de esguince (PLoS One)', DOI('10.1371/journal.pone.0262023')],
  vli: ['van der Vlist 2021 · Metaanálisis en red: Aquiles (BJSM)', DOI('10.1136/bjsports-2019-101872')],
  mor: ['Morrissey 2021 · Guía de mejores prácticas en dolor plantar del talón (BJSM)', DOI('10.1136/bjsports-2019-101970')],
  men1: ['Consenso EU-US 2024 · Rehabilitación tras cirugía de menisco (KSSTA)', DOI('10.1002/ksa.12674')],
  men2: ['Consenso EU-US 2024 · Manejo no quirúrgico y retorno en menisco (KSSTA)', DOI('10.1002/ksa.12689')],
  fer: ['Fernández-Matías 2023 · Metaanálisis: ejercicio y meniscectomía', DOI('10.1007/s00402-022-04579-y')],
  kor: ['Korfitsen 2023 · Metaanálisis: precauciones tras artroplastia de cadera (Acta Orthop)', DOI('10.2340/17453674.2023.11958')],
  wu: ['Wu 2019 · Metaanálisis: ejercicio tras artroplastia de cadera (Medicine)', DOI('10.1097/MD.0000000000014591')],
  mcd: ['McDonough 2021 · Guía de fractura de cadera (JOSPT)', DOI('10.2519/jospt.2021.0301')],
  fai22: ['Fairhall 2022 · Cochrane: movilidad tras fractura de cadera', DOI('10.1002/14651858.CD001704.pub5')],
  dai: ['Dai 2021 · Metaanálisis: rehabilitación no quirúrgica de rotura de Aquiles (JSAMS)', DOI('10.1016/j.jsams.2020.12.005')],
  xu: ['Xu 2025 · Metaanálisis: cirugía o manejo no quirúrgico en Aquiles (Ann Med)', DOI('10.1080/07853890.2025.2537349')],
  stc: ['Erickson 2026 · Guía de túnel carpiano (JOSPT)', DOI('10.2519/jospt.2026.0301')],
  spl: ['Karjalainen 2023 · Cochrane: férula en túnel carpiano', DOI('10.1002/14651858.CD010003.pub2')],
  amm: ['Ammendolia 2022 · Revisión sistemática: estenosis lumbar (BMJ Open)', DOI('10.1136/bmjopen-2021-057724')],
  bus: ['Bussières 2021 · Guía de claudicación neurogénica (J Pain)', DOI('10.1016/j.jpain.2021.03.147')],
  abd: ['Abdulridha 2025 · Metaanálisis: rehabilitación de isquiotibiales (JBMT)', DOI('10.1016/j.jbmt.2025.06.030')],
  pat: ['Paton 2023 · Consenso de Londres en isquiotibiales (BJSM)', DOI('10.1136/bjsports-2021-105384')],
  son: ['Baroni 2026 · Guía SONAFE de isquiotibiales (JOSPT)', DOI('10.2519/jospt.2026.14372')],
  chq: ['Challoumas 2023 · Metaanálisis en red: De Quervain (JAMA Netw Open)', DOI('10.1001/jamanetworkopen.2023.37001')],
  mar: ['Marotta 2021 · Metaanálisis: férulas en rizartrosis (APMR)', DOI('10.1016/j.apmr.2020.06.012')],
  hoi: ['Hoit 2020 · Metaanálisis: kinesiología en pinzamiento de cadera (AJSM)', DOI('10.1177/0363546519882668')],
  gat: ['Gatz 2020 · Metaanálisis: artroscopia o kinesiología en pinzamiento de cadera', DOI('10.1007/s00590-020-02675-6')],
  dmu: ['Muñoz Lazcano 2024 · Metaanálisis: ejercicio en latigazo (AJPMR)', DOI('10.1097/PHM.0000000000002460')],
  bin: ['Bini 2022 · Metaanálisis: cefalea cervicogénica (Chiropr Man Ther)', DOI('10.1186/s12998-022-00459-9')],
  hum: ['Handoll 2022 · Cochrane: fractura de húmero proximal', DOI('10.1002/14651858.CD000434.pub5')],
  fxt: ['Lewis 2024 · Cochrane: rehabilitación en fractura de tobillo', DOI('10.1002/14651858.CD005595.pub4')],
  mic2: ['Michener 2023 · Guía de artrosis glenohumeral (Phys Ther)', DOI('10.1093/ptj/pzad041')],
  gib: ['Gibbs 2019 · Cochrane: ejercicio tras fractura vertebral', DOI('10.1002/14651858.CD008618.pub3')],
  tho: ['Thorborg 2023 · Manejo de carga en aductores (J Athl Train)', DOI('10.4085/1062-6050-0496.21')],
  als: ['Alsirhani 2024 · Ensayo: aducción de Copenhague en dolor inguinal', DOI('10.1080/00913847.2024.2321958')],
};
const PATS = [];
function PT(id, reg, tipo, n, o) { PATS.push(Object.assign({ id, reg, tipo, n, tags: [reg, tipo], prec: [], red: [], dosis: [], bat: [], ex: [], w: {}, ev: 'Inicio de los síntomas', reev: 'Reevaluar cada 2 a 3 semanas.' }, o, { src: (o.src || []).map(k => SRC[k]) })); }
const RG = { onc: 'Antecedente de cáncer, baja de peso o dolor nocturno que no cede: evaluación médica.', inf: 'Fiebre, herida roja, caliente o con secreción: posible infección, derivar hoy.', tvp: 'Pantorrilla hinchada, dolorosa y caliente, o disnea súbita: posible TVP o TEP, urgencia.', fx: 'Trauma con deformidad, crépito o incapacidad de cargar: descartar fractura.', sdrc: 'Dolor desproporcionado, cambios de color, temperatura o sudoración: sospechar SDRC.', car: 'Dolor de hombro o brazo con opresión en el pecho, sudoración o disnea: posible origen cardíaco, 131.' };

/* ================= HOMBRO ================= */
PT('rcrsp', 'hom', 'ten', 'Tendinopatía del manguito rotador (dolor subacromial)', {
  def: 'Dolor y debilidad de hombro, sobre todo en elevación y rotación externa, atribuido a los tendones del manguito. Incluye el "pinzamiento" y las roturas parciales. Los hallazgos en imagen son frecuentes en personas sin dolor.',
  ex: ['Arco doloroso, dolor o debilidad en rotación externa resistida, Hawkins-Kennedy y Jobe: orientan en conjunto; ninguno es diagnóstico por sí solo.', 'Descarta rigidez (rotación externa pasiva conservada), dolor cervical referido y rotura completa traumática (lag signs, brazo caído).'],
  bat: ['dolor', 'spadi', 'psfs', 'hflex', 'hre', 'relsi', 'ablsi', 'irrit'],
  dosis: ['El ejercicio activo y la educación son la base del tratamiento.', 'Terapia manual como complemento de corto plazo, no aislada.', 'El ejercicio con foco en control motor fue algo mejor que el inespecífico en discapacidad a corto plazo (metaanálisis 2024); la diferencia es pequeña.', 'Mantén el programa al menos 12 semanas antes de concluir que falló.', 'Dolor hasta 3–4/10 durante el ejercicio, si vuelve a lo basal en 24 h.'],
  prec: ['Pérdida brusca de fuerza después de una caída en mayores de 40 años: sospecha rotura aguda y deriva pronto.', 'Dolor intenso de inicio rápido con rigidez: piensa en tendinitis cálcica en reabsorción o capsulitis.'],
  red: [RG.car, RG.onc, RG.inf], pron: 'Peor evolución con dolor alto inicial, larga duración y bajas expectativas de recuperación.', src: ['rct', 'laf'],
  f: [
    { n: 'Calmar y mover', t: '0–2 semanas', s: [0, 2], lv: 1, ob: ['Bajar la irritabilidad', 'Recuperar el movimiento activo', 'Ajustar actividades sobre la cabeza'], ca: 'Isométricos al 20–50 %, dolor ≤ 3/10', x: ['ho8', 'ho9', 'ho4', 'ho5', 'ed2'], cr: [['Dolor con la carga ≤ 4/10', 'dolor', '<=', 4], 'Duerme sin despertar por el hombro', 'Eleva el brazo a 90° sin compensar'], ev: ['Reposo total o cabestrillo', 'Trabajo repetido sobre la cabeza'] },
    { n: 'Cargar el manguito y la escápula', t: '2–8 semanas', s: [2, 8], lv: 2, ob: ['Ganar fuerza de rotadores y abductores', 'Mejorar el control escapular'], ca: '3×8–12, 2–3 repeticiones en reserva, 3 días por semana', x: ['ho12', 'fu15', 'ho11', 'fu11', 'ho15', 'ho13'], cr: [D3, ['Fuerza de rotadores externos ≥ 80 %', 'relsi', '>=', 80], 'Elevación completa o casi completa'], ev: ['Subir la carga más de una variable a la vez'] },
    { n: 'Carga alta y retorno a la tarea', t: '8–12 semanas o más', s: [8, 14], lv: 4, ob: ['Tolerar trabajo y deporte sobre la cabeza'], ca: '3–4×6–10, 1–2 en reserva', x: ['ho16', 'ho14', 'hl11', 'hl12', 'ho18', 'ho17', 'de3'], cr: [D2, ['Fuerza de rotadores externos ≥ 90 %', 'relsi', '>=', 90], ['SPADI ≤ 20', 'spadi', '<=', 20], 'Realiza su tarea meta sin dolor al día siguiente'], ev: [] }] });
PT('rcr', 'hom', 'post', 'Reparación artroscópica del manguito rotador', {
  ev: 'Fecha de la cirugía', def: 'Rehabilitación tras la sutura del manguito. La progresión depende del tamaño de la rotura, la calidad del tejido, la fijación y los factores del paciente (edad, tabaco, diabetes).',
  ex: ['Pide el protocolo operatorio: tendones reparados, tamaño, gestos sobre el bíceps y restricciones.', 'Revisa heridas, sensibilidad axilar y rango pasivo permitido.'],
  bat: ['dolor', 'hflex', 'hre', 'spadi', 'dash', 'psfs', 'relsi', 'ablsi'],
  dosis: ['Marco ASSET: 2 semanas de inmovilización estricta, movilidad pasiva protegida entre las semanas 2 y 6, luego activa, y fortalecimiento progresivo desde la semana 12.', 'Roturas grandes o masivas: cada etapa se retrasa según indicación del cirujano.', 'Mueve codo, muñeca y mano desde el primer día.'],
  prec: ['Sin contracción activa del manguito ni levantar objetos hasta que el cirujano lo autorice.', 'Subescapular reparado: limita la rotación externa pasiva y la interna resistida.', 'Tenodesis de bíceps: sin flexión de codo resistida las primeras 6–8 semanas, según indicación.'],
  red: [RG.inf, RG.tvp, 'Pérdida brusca de fuerza o chasquido: posible nueva rotura, avisar al cirujano.', RG.sdrc], pron: 'La rigidez inicial suele ceder dentro del primer año; proteger la cicatrización es prioritario.', src: ['asset', 'maz'],
  f: [
    { n: 'Protección', t: '0–2 semanas', s: [0, 2], lv: 0, ob: ['Proteger la reparación', 'Controlar dolor y edema'], ca: 'Sin carga en el hombro', x: ['cm7', 'cm5', 'ho9', 'ed3', 'ed4'], cr: ['Herida sana', 'Dolor de reposo controlado', 'Autorización del cirujano para iniciar movilidad pasiva'], ev: ['Movimiento activo del hombro', 'Apoyarse en el brazo', 'Quitarse el cabestrillo fuera de los ejercicios'] },
    { n: 'Movilidad pasiva protegida', t: '2–6 semanas', s: [2, 6], lv: 0, ob: ['Recuperar rango pasivo sin tensar la sutura'], ca: 'Pasivo, dolor ≤ 3/10', x: ['ho1', 'ho2', 'ho3', 'ho4', 'cm4'], cr: ['Flexión pasiva ≥ 120° o la autorizada', 'Rotación externa pasiva ≥ 30° o la autorizada', 'Autorización para iniciar movimiento activo'], ev: ['Forzar el rango', 'Mano a la espalda', 'Movimiento activo contra gravedad'] },
    { n: 'Movilidad activa', t: '6–12 semanas', s: [6, 12], lv: 1, ob: ['Elevación activa con buen control escapular', 'Dejar el cabestrillo'], ca: 'Activo-asistido a activo; isométricos submáximos si están autorizados', x: ['ho5', 'ho2', 'ho9', 'ho8', 'ho4', 'aer3'], cr: [D3, ['Flexión activa ≥ 140°', 'hflex', '>=', 140], 'Sin elevación compensatoria del hombro'], ev: ['Peso en la mano', 'Movimientos bruscos'] },
    { n: 'Fortalecimiento', t: '12–20 semanas', s: [12, 20], lv: 2, ob: ['Cargar el tendón de forma gradual'], ca: '3×12–15 liviano a 3×8–12 moderado, 3 días por semana', x: ['fu15', 'ho10', 'ho12', 'fu11', 'ho11', 'ho15', 'ho7'], cr: [D2, ['Fuerza de rotadores externos ≥ 75 %', 'relsi', '>=', 75], ['Fuerza de abducción ≥ 75 %', 'ablsi', '>=', 75]], ev: ['Cargas altas o rápidas sobre la cabeza'] },
    { n: 'Carga avanzada y retorno', t: '20–26 semanas o más', s: [20, 30], lv: 4, ob: ['Volver a trabajo pesado o deporte'], ca: '3–4×6–10', x: ['ho16', 'ho14', 'hl12', 'hl11', 'ho18', 'ho17', 'de3'], cr: [D2, ['Fuerza de rotadores externos ≥ 90 %', 'relsi', '>=', 90], ['Fuerza de abducción ≥ 90 %', 'ablsi', '>=', 90], 'Alta del cirujano para la tarea meta'], ev: [] }] });
PT('caps', 'hom', 'dol', 'Capsulitis adhesiva (hombro congelado)', {
  def: 'Dolor y pérdida progresiva del rango activo y pasivo, en especial de la rotación externa. Más frecuente entre 40 y 65 años, con diabetes o enfermedad tiroidea. El tratamiento se ajusta a la irritabilidad.',
  ex: ['Rotación externa pasiva muy limitada con radiografía normal (descarta artrosis y luxación posterior).', 'Compara rango en anestesia o relajación si sospechas defensa muscular.'],
  bat: ['irrit', 'dolor', 'hre', 'hflex', 'hri', 'spadi', 'psfs'],
  dosis: ['Educación sobre el curso natural y actividades sin dolor.', 'Intensidad de la elongación según la irritabilidad.', 'La infiltración intraarticular de corticoide junto con movilidad y elongación da más alivio a corto plazo (4–6 semanas): coordínala con el médico.', 'Movilización articular en irritabilidad moderada y baja.'],
  prec: ['Diabetes: pregunta por el control glicémico, sobre todo si se infiltra.', 'Forzar en fase irritable aumenta el dolor y no acelera la recuperación.'], red: [RG.onc, RG.inf, RG.car], pron: 'Puede durar entre 1 y 3 años; a veces queda pérdida leve de rango.', src: ['caps', 'cha'],
  f: [
    { n: 'Irritabilidad alta', t: 'Dolor ≥ 7/10 o nocturno', s: null, lv: 0, ob: ['Aliviar el dolor', 'Mantener el rango disponible'], ca: 'Elongación de 1–5 s sin dolor, 2–3 veces al día', x: ['ho1', 'ho2', 'ho4', 'ho3', 'ed4', 'ed2'], cr: ['Irritabilidad moderada: dolor 4–6/10', 'Dolor nocturno intermitente o ausente'], ev: ['Elongación intensa', 'Movilización de grado alto'] },
    { n: 'Irritabilidad moderada', t: 'Dolor 4–6/10', s: null, lv: 1, ob: ['Recuperar rango de forma gradual'], ca: 'Elongación de 5–15 s, dolor tolerable', x: ['ho2', 'ho3', 'ho5', 'ho6', 'ho9', 'ho8'], cr: [D3, 'Dolor solo al final del rango'], ev: ['Dolor que dura más de 4 h tras la sesión'] },
    { n: 'Irritabilidad baja', t: 'Dolor ≤ 3/10', s: null, lv: 2, ob: ['Rango final', 'Fuerza y función'], ca: 'Elongación prolongada de 30 s o más; fuerza 3×10–12', x: ['ho3', 'ho6', 'ho7', 'ho5', 'fu15', 'ho11', 'fu11'], cr: [D2, ['Flexión activa ≥ 150°', 'hflex', '>=', 150], ['SPADI ≤ 20', 'spadi', '<=', 20]], ev: [] }] });
PT('inest', 'hom', 'tra', 'Luxación o inestabilidad anterior de hombro (conservador)', {
  ev: 'Fecha de la luxación', def: 'Manejo no quirúrgico tras una luxación glenohumeral anterior. El riesgo de recidiva es mayor en menores de 25 años, hombres y deportes de contacto.',
  ex: ['Sensibilidad y fuerza del nervio axilar, pulsos.', 'Mayores de 40 años: busca rotura del manguito.', 'Aprensión y recolocación, Beighton para hiperlaxitud.'],
  bat: ['dolor', 'hflex', 'hre', 'dash', 'relsi', 'ckc', 'psfs'],
  dosis: ['En el ensayo ARTISAN (482 adultos tras la primera luxación), agregar un programa de kinesiología no superó a una buena sesión de consejo con material y opción de volver. Prioriza educación, autocuidado y refuerza a quien no evoluciona.', 'Deportistas jóvenes de contacto: conversa la opinión quirúrgica temprana.'],
  prec: ['Evita abducción con rotación externa combinadas en las primeras 6 semanas.', 'Hill-Sachs grande, Bankart óseo o segunda luxación: derivar a traumatología.'], red: ['Mano fría, sin pulso o sin sensibilidad: urgencia.', 'Debilidad persistente del deltoides: lesión axilar.', RG.fx], pron: 'La edad al primer episodio es el principal factor de recidiva.', src: ['art'],
  f: [
    { n: 'Protección', t: '0–3 semanas', s: [0, 3], lv: 0, ob: ['Controlar el dolor', 'Mantener codo, muñeca y mano'], ca: 'Isométricos suaves en neutro', x: ['ho1', 'ho8', 'ho9', 'cm4', 'ed4'], cr: [D3, 'Deja el cabestrillo sin inseguridad'], ev: ['Rotación externa > 0–30°', 'Abducción con rotación externa'] },
    { n: 'Rango y control', t: '3–6 semanas', s: [3, 6], lv: 1, ob: ['Elevación completa', 'Control escapular'], ca: 'Activo y banda liviana en neutro', x: ['ho2', 'ho5', 'fu15', 'ho10', 'fu11', 'ho15'], cr: [D3, ['Flexión activa ≥ 150°', 'hflex', '>=', 150], 'Sin aprensión a 45° de abducción'], ev: ['Posición de lanzamiento'] },
    { n: 'Fuerza y cadena cerrada', t: '6–12 semanas', s: [6, 12], lv: 3, ob: ['Fuerza en rangos altos', 'Estabilidad dinámica'], ca: '3×8–12', x: ['ho12', 'ho13', 'ho14', 'hl12', 'ho18', 'ho16'], cr: [['Fuerza de rotadores externos ≥ 85 %', 'relsi', '>=', 85], ['CKCUEST ≥ 21 toques', 'ckc', '>=', 21], 'Sin aprensión a 90° de abducción'], ev: [] },
    { n: 'Potencia y retorno al deporte', t: '12 semanas o más', s: [12, 20], lv: 4, ob: ['Volver al deporte con confianza'], ca: 'Potencia y gesto específico', x: ['ho17', 'ho14', 'ho18', 'hl12', 'de3'], cr: [['Fuerza de rotadores externos ≥ 90 %', 'relsi', '>=', 90], 'Aprensión negativa', 'Entrena completo sin inseguridad'], ev: [] }] });

/* ================= CODO, MUÑECA Y MANO ================= */
PT('epic', 'cod', 'ten', 'Epicondilalgia lateral (codo de tenista)', {
  def: 'Dolor en el epicóndilo lateral con la prensión y la extensión de muñeca, por sobrecarga del tendón común extensor, sobre todo del extensor radial corto del carpo.',
  ex: ['Dolor con extensión resistida de muñeca (Cozen) y del tercer dedo (Maudsley).', 'Prensión sin dolor en codo extendido.', 'Descarta origen cervical y atrapamiento del interóseo posterior (debilidad sin dolor local).'],
  bat: ['dolor', 'prtee', 'grip', 'psfs'],
  dosis: ['Carga progresiva de extensores de muñeca (isométrica, concéntrica o excéntrica) durante 8–12 semanas.', 'Movilización con movimiento, manipulación y tape como complemento de corto plazo.', 'Ajusta la prensión repetida y la forma de levantar (palma hacia arriba).'],
  prec: ['La infiltración de corticoide alivia a corto plazo, pero se asocia a peores resultados y más recurrencias a un año: que lo converse con su médico.'], red: [RG.onc, RG.inf], pron: 'Muchos mejoran dentro del año; la recurrencia es alta si no se recupera la fuerza.', src: ['cod', 'kar'],
  f: [
    { n: 'Calmar y activar', t: '0–2 semanas', s: [0, 2], lv: 0, ob: ['Bajar el dolor con la prensión'], ca: 'Isométricos 5×30–45 s, dolor ≤ 3/10', x: ['cm1', 'cm6', 'ho9', 'ed4', 'ed2'], cr: [['Dolor al apretar ≤ 4/10', 'dolor', '<=', 4]], ev: ['Levantar con la palma hacia abajo'] },
    { n: 'Carga progresiva', t: '2–8 semanas', s: [2, 8], lv: 2, ob: ['Fuerza de extensores y prensión'], ca: '3×15 a 4×8, bajando en 4 s', x: ['cm2', 'cm3', 'cm4', 'cm6', 'fu11', 'fu15'], cr: [D3, ['Prensión ≥ 80 %', 'grip', '>=', 80]], ev: ['Subir la carga si el dolor sigue al día siguiente'] },
    { n: 'Retorno a la tarea', t: '8–12 semanas', s: [8, 14], lv: 3, ob: ['Tolerar trabajo y deporte'], ca: '3×8–10 y gesto específico', x: ['cm2', 'cm3', 'hl4', 'hl11', 'de3'], cr: [D2, ['Prensión ≥ 90 %', 'grip', '>=', 90], ['PRTEE ≤ 20', 'prtee', '<=', 20]], ev: [] }] });
PT('radio', 'cod', 'tra', 'Fractura de radio distal', {
  ev: 'Fecha de la fractura o cirugía', def: 'Rehabilitación tras manejo ortopédico (yeso) o quirúrgico (placa u otra osteosíntesis). Con placa volar estable, la movilidad suele iniciarse antes.',
  ex: ['Confirma consolidación y restricciones con traumatología.', 'Edema, sensibilidad del mediano, rango de dedos, muñeca y antebrazo, y hombro.', 'En mayores de 50 años con caída de baja energía: pregunta por osteoporosis y riesgo de caídas.'],
  bat: ['dolor', 'prwe', 'munext', 'grip', 'budap', 'psfs'],
  dosis: ['Dedos, codo y hombro desde el primer día, aun con yeso.', 'Programa domiciliario guiado; más supervisión si hay dolor alto, rigidez o complicaciones.', 'Prensión como marcador de recuperación.'],
  prec: ['Sin carga ni fuerza hasta la autorización (habitualmente 6–8 semanas).', 'Movilización articular solo con consolidación.'], red: [RG.sdrc, 'Hormigueo o dolor nocturno en pulgar, índice y medio: compresión del mediano.', 'Imposibilidad de estirar el pulgar: rotura del extensor largo.', 'Dolor intenso, dedos fríos o morados con yeso: urgencia.'], pron: 'La mayor recuperación ocurre en los primeros 3–6 meses.', src: ['drf'],
  f: [
    { n: 'Inmovilización', t: '0–6 semanas (menos con placa estable)', s: [0, 6], lv: 0, ob: ['Evitar rigidez de dedos y hombro', 'Controlar el edema'], ca: 'Movimiento activo sin carga', x: ['cm7', 'ho2', 'ho9', 'aer3', 'ed3'], cr: ['Consolidación o autorización para mover la muñeca', 'Cierra el puño completo'], ev: ['Cabestrillo prolongado', 'Apoyarse en la mano'] },
    { n: 'Recuperar movilidad', t: '6–8 semanas', s: [6, 8], lv: 1, ob: ['Rango de muñeca y antebrazo'], ca: 'Activo y asistido, 3–5 veces al día', x: ['cm5', 'cm7', 'cm3', 'cm4', 'ho5'], cr: [D3, 'Extensión y supinación ≥ 50 % del lado sano', 'Autorización para cargar'], ev: ['Peso > 1–2 kg'] },
    { n: 'Fuerza y función', t: '8–12 semanas', s: [8, 12], lv: 2, ob: ['Prensión y apoyo de la mano'], ca: '3×10–15', x: ['cm4', 'cm2', 'cm3', 'cm6', 'fu12', 'fu13'], cr: [D3, ['Prensión ≥ 75 %', 'grip', '>=', 75]], ev: [] },
    { n: 'Carga y retorno', t: '12 semanas o más', s: [12, 20], lv: 3, ob: ['Apoyo de peso, trabajo y prevención de caídas'], ca: '3×8–12', x: ['hl12', 'ho18', 'hl4', 'cm2', 'eq4', 'de3'], cr: [['Prensión ≥ 90 %', 'grip', '>=', 90], ['PRWE ≤ 20', 'prwe', '<=', 20]], ev: [] }] });

/* ================= COLUMNA ================= */
PT('lbp', 'col', 'dol', 'Lumbalgia inespecífica', {
  def: 'Dolor lumbar sin causa específica identificable (90 % o más de los casos). Aguda < 6 semanas, subaguda 6–12, crónica > 12.',
  ex: ['Tamizaje de banderas rojas y examen neurológico si hay dolor en la pierna.', 'Preferencia direccional, control motor y tolerancia a la carga.', 'STarT Back para ajustar la intensidad del abordaje.'],
  bat: ['cauda', 'dolor', 'odi', 'startb', 'psfs', 'tsk11', 'sorensen', '5sts'],
  dosis: ['Aguda: consejo de mantenerse activo, movilización o manipulación y ejercicio según preferencia.', 'Crónica: ejercicio (fuerza de tronco, control motor, aeróbico, general) y terapia manual como complemento; educación activa, no solo informativa.', 'El mejor ejercicio es el que la persona mantiene.', 'No solicites imagen de rutina sin banderas rojas.'],
  prec: ['Osteoporosis o corticoides prolongados: descarta fractura vertebral.', 'Kinesiofobia alta: exposición gradual a lo temido.'], red: ['Retención urinaria, anestesia en silla de montar o debilidad progresiva: cauda equina, urgencia.', RG.onc, 'Fiebre, inmunosupresión o drogas endovenosas: infección vertebral.', 'Dolor abdominal pulsátil en mayores de 60 años: aneurisma, urgencia.', 'Rigidez matinal > 30 min en menores de 45 años que mejora con el ejercicio: evaluar espondiloartritis.'], pron: 'La mayoría mejora en 6 semanas; las recurrencias son frecuentes y no implican daño.', src: ['lbp', 'mic', 'hay', 'cash', 'who'],
  f: [
    { n: 'Control de síntomas', t: 'Aguda o en crisis', s: [0, 2], lv: 0, ob: ['Bajar el dolor', 'Mantenerse activo'], ca: 'Series cortas y frecuentes según preferencia', x: ['lu3', 'lu1', 'lu2', 'lu4', 'aer3', 'ed2'], cr: [['Dolor ≤ 4/10', 'dolor', '<=', 4], 'Camina 10–15 min', 'Sin signos neurológicos'], ev: ['Reposo en cama'] },
    { n: 'Reacondicionamiento', t: '2–8 semanas', s: [2, 8], lv: 2, ob: ['Fuerza de tronco y cadera', 'Confianza en el movimiento'], ca: '3×8–12, 3 días por semana, más aeróbico', x: ['cr2', 'cr8', 'fu4', 'fu1', 'hl11', 'hl13', 'aer3'], cr: [D3, ['Oswestry ≤ 20 %', 'odi', '<=', 20], 'Se agacha y levanta 5 kg sin temor'], ev: ['Prohibir flexionar la espalda sin motivo'] },
    { n: 'Carga y prevención', t: '8 semanas o más', s: [8, 14], lv: 3, ob: ['Trabajo, deporte y autogestión'], ca: '3–4×6–10, 2–3 días por semana de por vida', x: ['hl7', 'hl6', 'hl4', 'hl5', 'cr7', 'hl15', 'de3'], cr: [D2, ['Oswestry ≤ 10 %', 'odi', '<=', 10], 'Tiene plan propio para una crisis'], ev: [] }] });
PT('radic', 'col', 'dol', 'Lumbociática (radiculopatía lumbar)', {
  def: 'Dolor en la pierna en un territorio radicular, con o sin déficit sensitivo, motor o reflejo; la causa más frecuente es la hernia discal L4-L5 o L5-S1.',
  ex: ['Miotomas, dermatomas y reflejos en cada sesión; SLR, SLR cruzado y Slump.', 'Busca centralización con movimientos repetidos.', 'En mayores: diferencia de estenosis (alivio al sentarse o flexionar).'],
  bat: ['cauda', 'neuro', 'dolor', 'odi', 'startb', 'psfs'],
  dosis: ['Educación: la mayoría de las hernias mejora sin cirugía en 6–12 semanas.', 'Ejercicio con preferencia direccional si centraliza; luego control de tronco y aeróbico.', 'Movilización neural como complemento.', 'Déficit motor estable: controla semanalmente.'],
  prec: ['Anota la fuerza (M0–M5) del miotoma en cada sesión.', 'Hernia lumbar con indicación quirúrgica: verifica la garantía GES vigente.'], red: ['Retención urinaria, anestesia en silla de montar o ciática bilateral: cauda equina, urgencia inmediata.', 'Debilidad nueva o progresiva (por ejemplo, pie caído): evaluación médica urgente.', RG.onc, RG.inf], pron: 'Buen pronóstico en la mayoría; dolor intenso persistente > 6–8 semanas: evaluación por especialista.', src: ['lbp', 'mic', 'dov'],
  f: [
    { n: 'Aliviar y centralizar', t: '0–4 semanas', s: [0, 4], lv: 0, ob: ['Centralizar y bajar el dolor de la pierna'], ca: 'Movimientos repetidos sin periferizar', x: ['lu2', 'lu1', 'lu3', 'aer3', 'ed2', 'ed4'], cr: [['Dolor de pierna ≤ 4/10', 'dolor', '<=', 4], 'Dolor centralizado o en retroceso', 'Fuerza estable o mejor'], ev: ['Ejercicio que baja el dolor por la pierna', 'Flexión sostenida si periferiza'] },
    { n: 'Control y movilidad neural', t: '4–8 semanas', s: [4, 8], lv: 1, ob: ['Recuperar movilidad y fuerza'], ca: '2–3×10', x: ['lu5', 'cr2', 'fu4', 'cr8', 'lu4', 'aer3', 'fu6'], cr: [D3, ['Oswestry ≤ 25 %', 'odi', '<=', 25], 'Camina 30 min'], ev: ['Elongación neural sostenida dolorosa'] },
    { n: 'Fuerza y retorno', t: '8 semanas o más', s: [8, 16], lv: 3, ob: ['Volver a cargar, trabajar y hacer deporte'], ca: '3×8–12', x: ['fu1', 'hl7', 'hl4', 'cr7', 'hl13', 'hl15', 'de3'], cr: [D2, ['Oswestry ≤ 15 %', 'odi', '<=', 15], 'Examen neurológico normal o estable'], ev: [] }] });
PT('cerv', 'col', 'dol', 'Cervicalgia mecánica', {
  def: 'Dolor cervical con déficit de movilidad, de control motor, con cefalea cervicogénica o con dolor irradiado. La guía propone tratar según el subgrupo.',
  ex: ['Rotación activa, flexión-rotación (C1-C2) si hay cefalea, resistencia de flexores profundos.', 'Grupo de Wainner si hay dolor en el brazo.', 'Tamizaje de mielopatía: Hoffmann, hiperreflexia, torpeza de manos, marcha.'],
  bat: ['dolor', 'ndi', 'cerrot', 'flexcer', 'wainner', 'neuro', 'psfs'],
  dosis: ['Movilidad limitada: movilización o manipulación torácica y cervical más ejercicio.', 'Control motor y latigazo: educación, actividad precoz y ejercicio progresivo.', 'Irradiado: ejercicio, movilización y tracción intermitente combinadas.', 'Crónico: fuerza de cuello y cintura escapular, y aeróbico.'],
  prec: ['Trauma: aplica la regla canadiense de columna cervical antes de mover.', 'Antes de manipular: tamiza riesgo vascular cervical e inestabilidad ligamentaria.'], red: ['Mareo, diplopía, disartria, disfagia, caída súbita o cefalea "la peor de mi vida": posible disección o ACV, 131.', 'Torpeza de manos, marcha inestable o Hoffmann: mielopatía, derivar.', RG.onc, RG.car], pron: 'Peor evolución con dolor inicial alto, NDI alto y angustia postraumática.', src: ['neck', 'xie'],
  f: [
    { n: 'Aliviar y mover', t: '0–2 semanas', s: [0, 2], lv: 0, ob: ['Bajar el dolor', 'Recuperar la rotación'], ca: 'Series cortas y frecuentes', x: ['ce2', 'ce1', 'ho9', 'ce4', 'ed4'], cr: [['Dolor ≤ 4/10', 'dolor', '<=', 4], 'Rotación suficiente para conducir'], ev: ['Collar blando prolongado'] },
    { n: 'Control y resistencia', t: '2–6 semanas', s: [2, 6], lv: 1, ob: ['Flexores profundos y cintura escapular'], ca: '10×10 s y 3×12–15', x: ['ce1', 'ce3', 'fu11', 'ho13', 'ce6', 'ce5'], cr: [D3, ['Flexores profundos ≥ 25 s', 'flexcer', '>=', 25], ['NDI ≤ 14', 'ndi', '<=', 14]], ev: ['Movilización neural si está muy irritable'] },
    { n: 'Fuerza y autogestión', t: '6–12 semanas', s: [6, 12], lv: 3, ob: ['Fuerza y prevención de recurrencias'], ca: '3×8–12, 2–3 días por semana', x: ['ce3', 'hl11', 'ho16', 'ho11', 'hl12', 'aer3', 'ed4'], cr: [D2, ['NDI ≤ 8', 'ndi', '<=', 8], 'Trabaja su jornada sin aumento del dolor'], ev: [] }] });

/* ================= CADERA ================= */
PT('gtps', 'cad', 'ten', 'Tendinopatía glútea (dolor trocantérico)', {
  def: 'Dolor lateral de cadera sobre el trocánter mayor, más frecuente en mujeres de 40 a 60 años. Se agrava con la compresión: cadera en aducción, dormir de lado, cruzar las piernas.',
  ex: ['Dolor a la palpación trocantérica más dolor en apoyo unipodal de 30 s, FADER o abducción resistida.', 'Diferencia de artrosis de cadera (rotación interna limitada, dolor inguinal) y dolor lumbar referido.'],
  bat: ['dolor', 'visag', 'calsi', 'cadri', 'psfs', 'unipodal'],
  dosis: ['Ensayo LEAP (204 personas): educación más ejercicio logró mejor mejoría global a 8 semanas que la infiltración de corticoide y que esperar.', 'Educación en carga: evitar la aducción sostenida y ajustar el volumen.', 'Fuerza de abductores con carga progresiva, sin compresión inicial.'],
  prec: ['Evita elongar glúteos y banda iliotibial en aducción: comprime el tendón.'], red: ['Dolor inguinal con la carga en corredoras o con osteoporosis: fractura por estrés de cuello femoral, no cargar y derivar.', RG.onc, RG.inf], pron: 'Buen resultado sostenido al año con educación y ejercicio.', src: ['leap', 'kje'],
  f: [
    { n: 'Descomprimir y activar', t: '0–2 semanas', s: [0, 2], lv: 0, ob: ['Dormir mejor', 'Bajar la compresión'], ca: 'Isométricos en abducción leve, dolor ≤ 3/10', x: ['ca3', 'fu4', 'bd3', 'ed4', 'ed2'], cr: [['Dolor ≤ 4/10', 'dolor', '<=', 4], 'Duerme sin despertar por la cadera'], ev: ['Cruzar las piernas', 'Dormir sobre el lado doloroso sin cojín', 'Pararse descargado en una cadera'] },
    { n: 'Fuerza', t: '2–8 semanas', s: [2, 8], lv: 2, ob: ['Fuerza de abductores y control pélvico'], ca: '3×8–12 lento', x: ['ca2', 'fu5', 'fu4', 'fu1', 'fu9', 'eb10'], cr: [D3, ['Abductores ≥ 80 %', 'calsi', '>=', 80], 'Apoyo unipodal 30 s sin dolor'], ev: ['Elongación en aducción'] },
    { n: 'Carga funcional', t: '8 semanas o más', s: [8, 14], lv: 3, ob: ['Cerros, escaleras y trote'], ca: '3×6–10', x: ['ca4', 'ro7', 'hl9', 'hl8', 'hl5', 'hl15'], cr: [D2, ['Abductores ≥ 90 %', 'calsi', '>=', 90], ['VISA-G ≥ 80', 'visag', '>=', 80]], ev: [] }] });
PT('oa', 'cad', 'deg', 'Artrosis de cadera o rodilla', {
  def: 'Dolor mecánico, rigidez matinal menor de 30 min y pérdida de función. El dolor se relaciona poco con el grado radiológico.',
  ex: ['Rodilla: crépito, dolor en interlínea, derrame. Cadera: rotación interna < 15–24°, dolor inguinal.', 'Fuerza de cuádriceps y abductores, velocidad y tolerancia a la marcha.'],
  bat: ['dolor', 'koos', 'psfs', '5sts', '6mwt', 'tug', 'rflex', 'cadri'],
  dosis: ['Tratamiento central: educación, ejercicio estructurado en tierra y, si corresponde en rodilla, manejo del peso.', 'Fuerza 2–3 días por semana y aeróbico 3–5 días por semana; 12 sesiones supervisadas o más si es posible.', 'Terapia manual como complemento, en especial en cadera.', 'Bastón en la mano contraria si hay dolor con la marcha.'],
  prec: ['Dolor hasta 4–5/10 es aceptable si vuelve a lo basal en 24 h.', 'Revisa la garantía GES vigente para tratamiento médico de artrosis leve o moderada desde los 55 años y para endoprótesis de cadera.', 'Riesgo de caídas: suma equilibrio.'], red: ['Articulación roja, caliente y muy hinchada, con fiebre: artritis séptica, urgencia.', RG.onc, 'Incapacidad súbita de cargar: fractura por insuficiencia u osteonecrosis.'], pron: 'El ejercicio mejora dolor y función, con efecto que depende de la adherencia.', src: ['oarsi', 'hipoa', 'aaos', 'law'],
  f: [
    { n: 'Iniciar movimiento', t: '0–2 semanas', s: [0, 2], lv: 1, ob: ['Entender la artrosis', 'Mover sin temor'], ca: 'Dolor ≤ 5/10, 2×10', x: ['ro1', 'fu8', 'fu4', 'tr3', 'aer1', 'ed2'], cr: ['Reconoce su semáforo de dolor', 'Hace el programa ≥ 3 días por semana'], ev: ['Reposo prolongado'] },
    { n: 'Fuerza y resistencia', t: '2–8 semanas', s: [2, 8], lv: 2, ob: ['Fuerza de cuádriceps y cadera', 'Caminar más'], ca: '2–3×10–12, 60–70 % del máximo', x: ['tr3', 'fu1', 'fu9', 'fu5', 'fu6', 'eq4', 'aer3'], cr: [['Dolor ≤ 4/10', 'dolor', '<=', 4], ['5×STS ≤ 15 s', '5sts', '<=', 15], 'Camina 20 min'], ev: ['Subir la carga con derrame'] },
    { n: 'Mantener de por vida', t: '8 semanas o más', s: [8, 16], lv: 3, ob: ['Autonomía y actividad física'], ca: '3×8–12, 2–3 días por semana', x: ['hl6', 'hl10', 'fu2', 'hl7', 'ro7', 'eb1', 'hl2'], cr: [D3, ['5×STS ≤ 12 s', '5sts', '<=', 12], '150 min semanales de actividad'], ev: [] }] });

/* ================= RODILLA ================= */
PT('lca', 'rod', 'post', 'Reconstrucción de ligamento cruzado anterior', {
  ev: 'Fecha de la cirugía', def: 'Rehabilitación tras la plastia de LCA. El avance es por criterios más tiempo biológico: el ejercicio es el pilar y el alta deportiva no se da solo por meses.',
  ex: ['Registra injerto (isquiotibiales, rotuliano, cuádriceps) y lesiones asociadas: una sutura meniscal o una lesión condral cambian la carga y el rango.', 'Extensión completa, derrame, lag de cuádriceps, movilidad de rótula.', 'Lachman solo si hay sospecha de falla del injerto.'],
  bat: ['wells', 'dolor', 'derrame', 'rext', 'rflex', 'qlsi', 'hlsi', 'hop', 'hop3', 'sls', 'ikdc', 'aclrsi'],
  dosis: ['El ejercicio es la base; frío y NMES ayudan en la etapa inicial (guía Aspetar 2023, certeza baja en la mayoría de los componentes).', 'Cadena abierta: suele iniciarse cerca de la semana 4 en 90–45° y se amplía el rango de forma gradual.', 'Trote: mediana de 12 semanas en la literatura, pero por criterios. Una revisión de 2018 usa simetría > 70 %; la guía Aspetar 2023 es más exigente: > 80 % de cuádriceps, extensión completa, 95 % de flexión, sin derrame y saltos repetidos sin dolor.', 'Deporte de pivote: no antes de 9 meses. En la cohorte Delaware-Oslo cada mes de espera hasta el noveno redujo la tasa de relesión en 51 %.'],
  prec: ['Sutura meniscal: limita la flexión en carga según el cirujano (habitual 0–90° por 4–6 semanas).', 'Injerto de isquiotibiales: difiere la flexión resistida (habitual 6–8 semanas o más).', 'Menores de 20 años: mayor riesgo de segunda rotura.'], red: [RG.tvp, RG.inf, 'Falta de extensión que no progresa a las 4–6 semanas: posible cíclope o artrofibrosis, avisar al cirujano.', 'Chasquido con inestabilidad nueva: posible falla del injerto.'], pron: 'La fuerza simétrica de cuádriceps antes del retorno se asocia a menos relesiones.', src: ['asp', 'gri', 'ram', 'fon'],
  f: [
    { n: 'Proteger y activar', t: '0–2 semanas', s: [0, 2], lv: 0, ob: ['Extensión completa', 'Activar el cuádriceps', 'Bajar el derrame'], ca: 'Carga según tolerancia, salvo restricción', x: ['ro1', 'ro2', 'ro3', 'bd2', 'bd1', 'ed3'], cr: [['Extensión completa (déficit 0°)', 'rext', '<=', 0], 'Eleva la pierna recta sin lag', ['Derrame ≤ 1+', 'derrame', '<=', 1]], ev: ['Almohada bajo la rodilla', 'Caminar cojeando sin bastones'] },
    { n: 'Marcha y control', t: '2–6 semanas', s: [2, 6], lv: 1, ob: ['Marcha normal', 'Flexión ≥ 120°'], ca: 'Cadena cerrada 0–60°, 3×10–15', x: ['ro3', 'fu1', 'fu4', 'aer1', 'eq4', 'fu6', 'ro5'], cr: [D2, ['Flexión ≥ 120°', 'rflex', '>=', 120], ['Derrame trazas o menos', 'derrame', '<=', 0.5], 'Marcha sin cojera'], ev: ['Pivotar', 'Extensión abierta con carga en 45–0° antes de lo indicado'] },
    { n: 'Fuerza base', t: '6–12 semanas', s: [6, 12], lv: 2, ob: ['Cuádriceps ≥ 70 %', 'Buen control unipodal'], ca: '3–4×8–12, 2–3 días por semana', x: ['ro5', 'fu10', 'fu9', 'ro8', 'ca4', 'hl9', 'eb3'], cr: [['Cuádriceps ≥ 70 %', 'qlsi', '>=', 70], ['Isquiotibiales ≥ 70 %', 'hlsi', '>=', 70], ['Sentadilla unipodal con ≤ 1 error', 'sls', '<=', 1], ['Derrame trazas o menos', 'derrame', '<=', 0.5]], ev: ['Trote o saltos'] },
    { n: 'Trote y fuerza avanzada', t: '3–5 meses', s: [12, 20], lv: 3, ob: ['Volver a trotar', 'Cuádriceps ≥ 80 %'], ca: '4×6–8 y pliometría de baja intensidad', x: ['de1', 'ro6', 'ro5', 'ro9', 'pl1', 'hl8', 'pl4'], cr: [['Cuádriceps ≥ 80 %', 'qlsi', '>=', 80], ['Isquiotibiales ≥ 80 %', 'hlsi', '>=', 80], 'Trota 20–30 min sin derrame', 'Aterriza en dos pies con buen control'], ev: ['Cambios de dirección no planificados'] },
    { n: 'Potencia y agilidad', t: '5–9 meses', s: [20, 39], lv: 4, ob: ['Salto unipodal y cambios de dirección'], ca: 'Fuerza 3–5×3–6 más pliometría', x: ['pl2', 'pl3', 'de2', 'ro6', 'ro9', 'pl1'], cr: [['Salto unipodal ≥ 90 %', 'hop', '>=', 90], ['Salto triple ≥ 90 %', 'hop3', '>=', 90], ['Cuádriceps ≥ 90 %', 'qlsi', '>=', 90]], ev: ['Competir'] },
    { n: 'Retorno al deporte', t: '9 meses o más', s: [39, 52], lv: 4, ob: ['Volver a entrenar y competir', 'Prevenir una segunda lesión'], ca: 'Exposición gradual: entrenar sin contacto, con contacto, competir', x: ['de2', 'de3', 'pl2', 'ro9', 'ro6'], cr: ['≥ 9 meses desde la cirugía', ['Cuádriceps ≥ 90 %', 'qlsi', '>=', 90], ['Isquiotibiales ≥ 90 %', 'hlsi', '>=', 90], ['Salto unipodal ≥ 90 %', 'hop', '>=', 90], ['ACL-RSI ≥ 65', 'aclrsi', '>=', 65], 'Mantiene prevención 2 veces por semana'], ev: ['Dar el alta solo por tiempo'] }] });
PT('atr', 'rod', 'post', 'Artroplastia total de rodilla', {
  ev: 'Fecha de la cirugía', def: 'Rehabilitación tras prótesis total de rodilla. La movilización precoz y la fuerza de alta intensidad son lo central.',
  ex: ['Herida, edema, pulsos y sensibilidad.', 'Rango activo y pasivo, lag de extensión, marcha y escaleras.'],
  bat: ['wells', 'dolor', 'rext', 'rflex', 'tug', '5sts', 'koos', '6mwt', 'qlsi'],
  dosis: ['Fuerza de alta intensidad y entrenamiento funcional desde la etapa subaguda temprana (primeros 7 días si se tolera).', 'NMES de cuádriceps al menos una vez al día desde los primeros días, a la mayor intensidad tolerable, y crioterapia al comienzo (guía APTA 2026).', 'La movilización pasiva continua no se recomienda de rutina en casos no complicados.', 'Entrena equilibrio, marcha y simetría.'],
  prec: ['Consulta la carga permitida si hubo revisión o fractura.', 'Arrodillarse no daña la prótesis, pero suele molestar: gradúalo.'], red: [RG.tvp, RG.inf, 'Dolor que aumenta en vez de bajar desde la semana 2.', 'Flexión < 90° a las 6 semanas: avisar al cirujano.'], pron: 'La mayor ganancia es en los primeros 3 meses; el déficit de cuádriceps persiste si no se entrena.', src: ['atr26', 'atr'],
  f: [
    { n: 'Movilización precoz', t: '0–2 semanas', s: [0, 2], lv: 0, ob: ['Extensión y activación', 'Caminar seguro con ayuda técnica'], ca: 'Sesiones cortas, 3–4 veces al día', x: ['bd1', 'ro1', 'ro2', 'ro3', 'bd2', 'tr3', 'ed3'], cr: [['Déficit de extensión ≤ 5°', 'rext', '<=', 5], ['Flexión ≥ 80°', 'rflex', '>=', 80], 'Se transfiere y camina con ayuda técnica'], ev: ['Almohada bajo la rodilla', 'Reposo en cama'] },
    { n: 'Rango y fuerza inicial', t: '2–6 semanas', s: [2, 6], lv: 1, ob: ['Flexión ≥ 110°', 'Dejar el bastón'], ca: '2–3×10, carga progresiva', x: ['ro3', 'aer1', 'fu8', 'tr3', 'fu1', 'fu6', 'mar11'], cr: [['Flexión ≥ 110°', 'rflex', '>=', 110], ['TUG < 12 s', 'tug', '<', 12], D3], ev: ['Forzar con dolor alto'] },
    { n: 'Fuerza de alta intensidad', t: '6–12 semanas', s: [6, 12], lv: 2, ob: ['Cuádriceps, escaleras y equilibrio'], ca: '3×8–10, 70 % o más del máximo', x: ['fu10', 'ro5', 'fu9', 'fu2', 'fu5', 'eq4', 'aer3'], cr: [['5×STS ≤ 13 s', '5sts', '<=', 13], ['Cuádriceps ≥ 75 %', 'qlsi', '>=', 75], 'Escaleras alternando los pies'], ev: [] },
    { n: 'Vida activa', t: '12 semanas o más', s: [12, 26], lv: 3, ob: ['Caminar, bicicleta, baile o golf'], ca: '2–3 días por semana', x: ['hl10', 'hl6', 'ro7', 'eb1', 'hl2', 'hl15'], cr: [['Cuádriceps ≥ 85 %', 'qlsi', '>=', 85], ['5×STS ≤ 12 s', '5sts', '<=', 12], '150 min semanales de actividad'], ev: ['Deportes de alto impacto sin acuerdo con el cirujano'] }] });
PT('pfp', 'rod', 'dol', 'Dolor femoropatelar', {
  def: 'Dolor alrededor o detrás de la rótula al agacharse, subir escaleras, correr o estar sentado mucho rato.',
  ex: ['Dolor con la sentadilla: el hallazgo más sensible.', 'Valgo dinámico en step-down, fuerza de cadera y cuádriceps, errores de carga.', 'Descarta tendinopatía rotuliana (dolor puntual en el polo inferior) y, en adolescentes, epifisiólisis de cadera.'],
  bat: ['dolor', 'akps', 'sls', 'qlsi', 'calsi', 'psfs'],
  dosis: ['Ejercicio combinado de cadera y rodilla; al inicio conviene priorizar la cadera si la rodilla está irritable.', 'Tape rotuliano a corto plazo (hasta 4 semanas) junto con ejercicio.', 'Plantillas prefabricadas solo a corto plazo (hasta 6 semanas) si hay pronación marcada.', 'No uses agentes físicos ni terapia manual aislados.', 'Corredores: aumentar la cadencia y evitar el choque de talón.'],
  prec: ['Ajusta primero el volumen (escaleras, carrera, saltos).'], red: ['Adolescente con cojera y rotación interna de cadera limitada: epifisiólisis, no cargar y derivar.', 'Derrame grande tras trauma: lesión ligamentosa, luxación rotuliana o fractura.', RG.onc], pron: 'La cronicidad es frecuente si dura > 2 meses al consultar: empieza pronto.', src: ['pfp', 'neal'],
  f: [
    { n: 'Ajustar la carga y activar la cadera', t: '0–2 semanas', s: [0, 2], lv: 1, ob: ['Bajar el dolor en escaleras'], ca: 'Dolor ≤ 3/10', x: ['ca1', 'ca2', 'fu4', 'ro1', 'mo1', 'ed2'], cr: [['Dolor en escaleras ≤ 4/10', 'dolor', '<=', 4]], ev: ['Sentadilla profunda dolorosa', 'Estar sentado > 45 min sin pausa'] },
    { n: 'Fuerza de cadera y rodilla', t: '2–8 semanas', s: [2, 8], lv: 2, ob: ['Fuerza y control del valgo'], ca: '3×8–12, 3 días por semana', x: ['fu1', 'fu9', 'eb10', 'ro7', 'ca4', 'ro5'], cr: [D3, ['Sentadilla unipodal con ≤ 1 error', 'sls', '<=', 1], ['Cuádriceps ≥ 80 %', 'qlsi', '>=', 80]], ev: [] },
    { n: 'Retorno al impacto', t: '8–12 semanas', s: [8, 14], lv: 4, ob: ['Correr y saltar'], ca: '3×6–10 más impacto graduado', x: ['hl9', 'ro6', 'pl1', 'pl4', 'de1', 'hl8'], cr: [D2, ['AKPS ≥ 85', 'akps', '>=', 85], 'Corre su distancia sin dolor al día siguiente'], ev: [] }] });
PT('tpat', 'rod', 'ten', 'Tendinopatía rotuliana', {
  def: 'Dolor localizado en el polo inferior de la rótula, proporcional a la carga del tendón; típica de deportes de salto.',
  ex: ['Dolor puntual en el polo inferior que aumenta con sentadilla unipodal declinada.', 'El dolor cede al suspender la carga y mejora al calentar.'],
  bat: ['dolor', 'visap', 'qlsi', 'hop', 'wblt', 'psfs'],
  dosis: ['Carga progresiva en 4 etapas (isométrica, isotónica, energía, deporte). Ensayo de Breda (76 pacientes): mejor VISA-P que el excéntrico a 24 semanas (28 vs. 18 puntos).', 'Dolor ≤ 3/10 en la sentadilla unipodal como criterio para avanzar.', 'Mantén la fuerza 2 días por semana cuando vuelva a saltar.'],
  prec: ['No hagas días seguidos de saltos: 48–72 h entre cargas de energía.', 'La infiltración de corticoide en el tendón aumenta el riesgo de deterioro.'], red: ['Chasquido con incapacidad de extender: rotura del tendón, urgencia.', RG.inf], pron: 'Proceso de 3 a 6 meses o más.', src: ['bre', 'lop'],
  f: [
    { n: 'Isométrica', t: '0–2 semanas', s: [0, 2], lv: 1, ob: ['Bajar el dolor', 'Mantener la fuerza'], ca: '5×45 s al 70 %, diario', x: ['ro4', 'ro5', 'st4', 'fu4', 'ed2'], cr: [['Dolor en sentadilla unipodal ≤ 3/10', 'dolor', '<=', 3]], ev: ['Saltos y sprint'] },
    { n: 'Isotónica lenta', t: '2–8 semanas', s: [2, 8], lv: 3, ob: ['Fuerza de cuádriceps'], ca: '4×15 a 4×6, 3-0-3, día por medio', x: ['ro6', 'ro5', 'hl9', 'ro10', 'to6', 'ca4'], cr: [D3, ['Cuádriceps ≥ 85 %', 'qlsi', '>=', 85]], ev: ['Dolor > 3/10 o que dura más de 24 h'] },
    { n: 'Almacenar energía', t: '8–14 semanas', s: [8, 14], lv: 4, ob: ['Tolerar saltos'], ca: 'Cada 3 días, más fuerza 2 veces por semana', x: ['pl1', 'pl4', 'pl2', 'de1', 'ro6'], cr: [D3, ['Salto unipodal ≥ 90 %', 'hop', '>=', 90]], ev: ['Saltos en días seguidos'] },
    { n: 'Deporte', t: '14 semanas o más', s: [14, 26], lv: 4, ob: ['Volver a competir'], ca: 'Exposición gradual cada 2–3 días', x: ['de2', 'de3', 'pl3', 'ro6'], cr: [['VISA-P ≥ 80', 'visap', '>=', 80], 'Entrena completo con dolor ≤ 3/10'], ev: [] }] });

/* ================= TOBILLO Y PIE ================= */
PT('esg', 'tob', 'tra', 'Esguince lateral de tobillo', {
  ev: 'Fecha de la lesión', def: 'Lesión del ligamento talofibular anterior, con o sin calcaneofibular, por inversión. Una parte desarrolla inestabilidad crónica.',
  ex: ['Reglas de Ottawa primero.', 'Cajón anterior y tilt talar (más fiables a los 4–6 días), compresión y rotación externa para sindesmosis.', 'Dorsiflexión en carga y equilibrio.'],
  bat: ['ottt', 'dolor', 'wblt', 'faam', 'cait', 'unipodal', 'ybal', 'heel', 'hop'],
  dosis: ['Carga progresiva precoz con soporte (tobillera o vendaje), más tiempo en lesiones graves.', 'Ejercicio terapéutico activo y movilización articular para la dorsiflexión.', 'Propiocepción y tobillera al volver al deporte reducen recidivas.', 'Ultrasonido: no usar.', 'Marco PAASS para el retorno: dolor, tobillo, percepción, control sensoriomotor y deporte.'],
  prec: ['Lesión de sindesmosis: más protección y plazos más largos.'], red: ['Ottawa positivo: radiografía.', 'Dolor que no permite cargar tras 5–7 días: reevaluar (fractura oculta, lesión osteocondral, sindesmosis).', RG.tvp], pron: 'Déficit de dorsiflexión y equilibrio a las 8 semanas se asocian a inestabilidad.', src: ['esg', 'paass', 'wag'],
  f: [
    { n: 'Proteger y cargar', t: '0–1 semana', s: [0, 1], lv: 0, ob: ['Controlar el edema', 'Caminar con soporte'], ca: 'Carga según tolerancia', x: ['ed3', 'to1', 'to9', 'sd5', 'fu7'], cr: [['Dolor al caminar ≤ 4/10', 'dolor', '<=', 4], 'Camina sin bastones'], ev: ['Inmovilizar sin necesidad'] },
    { n: 'Movilidad, fuerza y equilibrio', t: '1–4 semanas', s: [1, 4], lv: 2, ob: ['Dorsiflexión simétrica', 'Equilibrio unipodal'], ca: '3×10–15, equilibrio diario', x: ['to3', 'to2', 'fu6', 'eq4', 'eq7', 'eb1'], cr: [D3, 'Dorsiflexión a ≤ 1,5 cm del lado sano', ['Apoyo unipodal ≥ 30 s', 'unipodal', '>=', 30]], ev: ['Giros y saltos'] },
    { n: 'Potencia y trote', t: '4–8 semanas', s: [4, 8], lv: 3, ob: ['Trotar y saltar'], ca: '3×8–12 más impacto bajo', x: ['to4', 'pl4', 'de1', 'pl1', 'eb2', 'hl8'], cr: [['Talón unipodal ≥ 90 %', 'heel', '>=', 90], 'Trota sin dolor ni cojera'], ev: [] },
    { n: 'Retorno al deporte', t: 'Según criterios PAASS', s: [6, 12], lv: 4, ob: ['Agilidad y confianza'], ca: 'Entrenamiento completo antes de competir', x: ['pl2', 'pl3', 'de2', 'de3', 'eb2'], cr: [['Salto unipodal ≥ 90 %', 'hop', '>=', 90], ['CAIT > 25', 'cait', '>', 25], 'Completa un entrenamiento con confianza'], ev: ['Dejar la tobillera de inmediato'] }] });
PT('aq', 'tob', 'ten', 'Tendinopatía de Aquiles', {
  def: 'Dolor, rigidez matinal y pérdida de potencia; de porción media (2–6 cm sobre la inserción) o insercional.',
  ex: ['Dolor a la palpación en porción media o inserción, engrosamiento, signo del arco.', 'Elevación de talón unipodal y saltos.', 'Thompson si hubo chasquido.', 'Pregunta por fluoroquinolonas, estatinas y enfermedad metabólica.'],
  bat: ['dolor', 'visaa', 'heel', 'wblt', 'hop', 'psfs'],
  dosis: ['La carga del tendón es la primera línea: tan alta como se tolere.', 'Excéntrico o carga lenta y pesada (HSR): resultados similares a 12 y 52 semanas; con HSR hubo mejor adherencia (Beyer, 58 pacientes).', 'Seguir activo es posible si el dolor es ≤ 5/10 y se recupera en 24 h.', 'Insercional: comienza reduciendo la compresión (sin dorsiflexión bajo neutro).'],
  prec: ['Insercional: evita elongación y excéntrico bajo el nivel del suelo; un realce de talón puede ayudar.'], red: ['Chasquido, vacío palpable o Thompson positivo: rotura, derivar hoy.', RG.tvp, 'Dolor bilateral con rigidez matinal prolongada: evaluar espondiloartritis.'], pron: 'La mayoría mejora en 12 semanas o más; algunos mantienen síntomas leves.', src: ['aq', 'bey', 'pri', 'vli'],
  f: [
    { n: 'Calmar y activar', t: '0–2 semanas', s: [0, 2], lv: 1, ob: ['Bajar la rigidez matinal'], ca: 'Dolor ≤ 5/10, diario', x: ['sd5', 'fu6', 'fu4', 'eq4', 'aer1', 'ed2'], cr: [['Dolor ≤ 4/10', 'dolor', '<=', 4], 'Rigidez matinal < 10 min'], ev: ['Saltos', 'Cerros'] },
    { n: 'Carga lenta', t: '2–12 semanas', s: [2, 12], lv: 2, ob: ['Fuerza de tríceps sural'], ca: 'HSR 3 veces por semana o excéntrico diario', x: ['to6', 'to5', 'to4', 'ca4', 'hl9'], cr: [D3, ['Talón unipodal ≥ 80 %', 'heel', '>=', 80], ['VISA-A ≥ 70', 'visaa', '>=', 70]], ev: ['Combinar HSR y excéntrico completos a la vez'] },
    { n: 'Energía y carrera', t: '12 semanas o más', s: [12, 24], lv: 4, ob: ['Correr y saltar'], ca: 'Impacto cada 2–3 días más fuerza 2 veces por semana', x: ['pl4', 'de1', 'pl1', 'pl2', 'to6'], cr: [D2, ['Talón unipodal ≥ 90 %', 'heel', '>=', 90], ['VISA-A ≥ 85', 'visaa', '>=', 85]], ev: ['Dejar la fuerza al volver a correr'] }] });
PT('fasc', 'tob', 'ten', 'Fasciopatía plantar', {
  def: 'Dolor plantar medial del talón, peor en los primeros pasos de la mañana y tras estar sentado.',
  ex: ['Dolor en la inserción proximal y test de windlass.', 'Dorsiflexión limitada, IMC alto y mucho tiempo de pie como factores.', 'Tinel en el túnel del tarso y prueba de compresión del calcáneo.'],
  bat: ['dolor', 'faam', 'wblt', 'heel', 'psfs'],
  dosis: ['Elongación específica de fascia y pantorrilla, y terapia manual.', 'Tape a corto plazo; plantillas como complemento, no como único tratamiento.', 'Fuerza de alta carga día por medio (3×12 a 5×8).', 'Férula nocturna por 1–3 meses si el dolor matinal es intenso.'],
  prec: ['Infiltraciones repetidas: riesgo de rotura de la fascia y atrofia de la almohadilla.'], red: ['Dolor al comprimir el calcáneo: fractura por estrés.', 'Dolor bilateral con rigidez matinal en jóvenes: espondiloartritis.', RG.onc], pron: 'La mayoría mejora en 6 a 12 meses.', src: ['fas', 'mor'],
  f: [
    { n: 'Aliviar', t: '0–2 semanas', s: [0, 2], lv: 0, ob: ['Mejorar los primeros pasos'], ca: 'Elongación 3 veces al día', x: ['to8', 'mo1', 'to9', 'sd5', 'ed2'], cr: [['Dolor del primer paso ≤ 5/10', 'dolor', '<=', 5]], ev: ['Caminar descalzo en piso duro'] },
    { n: 'Carga alta', t: '2–12 semanas', s: [2, 12], lv: 2, ob: ['Fuerza de pie y pantorrilla'], ca: '3×12 a 5×8, día por medio', x: ['to7', 'to8', 'to3', 'to9', 'eq4', 'aer1'], cr: [D3, ['Talón unipodal ≥ 80 %', 'heel', '>=', 80]], ev: ['Aumento brusco de pasos o carrera'] },
    { n: 'Retorno', t: '12 semanas o más', s: [12, 20], lv: 4, ob: ['Caminar, correr y trabajar de pie'], ca: '2 días de fuerza por semana', x: ['to6', 'to7', 'pl4', 'de1', 'hl15'], cr: [D2, ['FAAM ≥ 90 %', 'faam', '>=', 90]], ev: [] }] });

/* ================= v0.2 · CONDICIONES NUEVAS ================= */
/* --- hombro --- */
PT('fxh', 'hom', 'tra', 'Fractura de húmero proximal', {
  ev: 'Fecha de la fractura o cirugía', def: 'Fractura frecuente en personas mayores tras una caída. En la mayoría de las desplazadas, la cirugía no dio mejor función que el manejo ortopédico (Cochrane 2022).',
  ex: ['Sensibilidad y fuerza del nervio axilar, pulso radial y temperatura de la mano.', 'Confirma con traumatología la estabilidad y la fecha para mover.', 'Investiga la caída: equilibrio, fármacos, visión y osteoporosis.'],
  bat: ['dolor', 'hflex', 'hre', 'dash', 'tug', 'relsi', 'psfs'],
  dosis: ['Cabestrillo por poco tiempo y movilidad pasiva temprana cuando la fractura es estable y el tratante lo autoriza.', 'Suma prevención de caídas desde el inicio.', 'La pauta exacta varía entre estudios: manda la consolidación.'],
  prec: ['Sin fuerza resistida hasta la consolidación clínica y radiológica (habitual desde las 8–12 semanas).', 'Rigidez y dolor nocturno son frecuentes: evita forzar.'], red: ['Mano fría, pálida o sin pulso: urgencia.', RG.sdrc, RG.inf, 'Dolor o deformidad que aumentan: posible desplazamiento.'], pron: 'La mayor recuperación ocurre en los primeros 6–12 meses; suele quedar algo de pérdida de elevación.', src: ['hum'],
  f: [
    { n: 'Protección', t: '0–3 semanas', s: [0, 3], lv: 0, ob: ['Controlar el dolor', 'Mantener mano, codo y marcha'], ca: 'Sin carga en el hombro', x: ['cm7', 'cm5', 'cm4', 'ho1', 'ed5', 'aer3'], cr: [['Dolor ≤ 4/10', 'dolor', '<=', 4], 'Autorización para movilidad asistida'], ev: ['Apoyarse en el brazo', 'Levantar objetos'] },
    { n: 'Movilidad asistida', t: '3–6 semanas', s: [3, 6], lv: 1, ob: ['Recuperar rango sin forzar'], ca: '3–4 veces al día, dolor ≤ 4/10', x: ['ho2', 'ho3', 'ho4', 'ho9', 'eq4'], cr: [D3, 'Consolidación clínica o radiológica', 'Flexión asistida ≥ 90°'], ev: ['Fuerza resistida'] },
    { n: 'Activo y fuerza inicial', t: '6–12 semanas', s: [6, 12], lv: 2, ob: ['Elevación activa', 'Función diaria'], ca: '2–3×10–15 liviano', x: ['ho5', 'ho3', 'ho11', 'fu15', 'fu11', 'tr3'], cr: [D3, ['Flexión activa ≥ 120°', 'hflex', '>=', 120]], ev: ['Cargas bruscas'] },
    { n: 'Carga y prevención de caídas', t: '12 semanas o más', s: [12, 24], lv: 3, ob: ['Fuerza, alcance y equilibrio'], ca: '3×8–12, 2–3 días por semana', x: ['ho16', 'hl12', 'hl11', 'fu2', 'eb1', 'de3'], cr: [['Fuerza de rotadores externos ≥ 80 %', 'relsi', '>=', 80], ['TUG < 12 s', 'tug', '<', 12], 'Retoma sus tareas'], ev: [] }] });
PT('oah', 'hom', 'deg', 'Artrosis glenohumeral y artroplastia de hombro', {
  ev: 'Fecha de la cirugía o inicio', def: 'Dolor profundo, crépito y pérdida global de rango. Si hay prótesis, distingue anatómica (protege el subescapular) de inversa (depende del deltoides).',
  ex: ['Rotación externa pasiva limitada con radiografía alterada.', 'Con prótesis: tipo, abordaje y si se reparó el subescapular.'],
  bat: ['dolor', 'hflex', 'hre', 'dash', 'ablsi', 'psfs'],
  dosis: ['Sin cirugía: ejercicio y movilidad según tolerancia, con terapia manual como complemento.', 'Con prótesis: movilidad temprana protegida y fuerza progresiva; la guía 2023 apoya la kinesiología posoperatoria, con certeza limitada sobre la mejor pauta.', 'Si no hay cirugía, parte en la fase 2.'],
  prec: ['Prótesis anatómica: evita rotación interna resistida y rotación externa forzada por unas 6 semanas o lo indicado.', 'Prótesis inversa: evita extensión con aducción y rotación interna (mano atrás) por unas 6–12 semanas: riesgo de luxación.', 'Prótesis inversa con dolor nuevo en acromion o espina: posible fractura por estrés.'], red: [RG.inf, 'Dolor súbito con deformidad: luxación, urgencia.', RG.tvp], pron: 'La prótesis suele aliviar bien el dolor; el rango final depende del previo.', src: ['mic2'],
  f: [
    { n: 'Protección (posoperatorio)', t: '0–4 semanas', s: [0, 4], lv: 0, ob: ['Proteger tejidos', 'Movilidad pasiva permitida'], ca: 'Pasivo sin dolor', x: ['ho1', 'ho2', 'cm5', 'cm4', 'ed5', 'ed3'], cr: ['Herida sana', ['Dolor ≤ 4/10', 'dolor', '<=', 4], 'Autorización para movimiento activo'], ev: ['Mano a la espalda', 'Apoyarse en el brazo'] },
    { n: 'Movilidad activa', t: '4–10 semanas', s: [4, 10], lv: 1, ob: ['Elevación funcional'], ca: '2–3×10', x: ['ho2', 'ho3', 'ho4', 'ho5', 'ho8', 'ho9'], cr: [D3, ['Flexión activa ≥ 100°', 'hflex', '>=', 100]], ev: ['Forzar la rotación externa'] },
    { n: 'Fuerza', t: '10–16 semanas', s: [10, 16], lv: 2, ob: ['Deltoides, periescapulares y manguito'], ca: '3×10–15', x: ['ho11', 'fu15', 'ho10', 'fu11', 'fu12', 'ho5'], cr: [D2, ['Fuerza de abducción ≥ 75 %', 'ablsi', '>=', 75]], ev: ['Cargas pesadas sobre la cabeza'] },
    { n: 'Función', t: '16 semanas o más', s: [16, 26], lv: 3, ob: ['Tareas y deporte de bajo impacto'], ca: '3×8–12', x: ['hl11', 'hl12', 'ho12', 'ho13', 'de3'], cr: [D2, ['Fuerza de abducción ≥ 85 %', 'ablsi', '>=', 85], 'Conoce sus límites de carga'], ev: [] }] });
/* --- codo, muñeca y mano --- */
PT('stc', 'cod', 'dol', 'Síndrome del túnel carpiano', {
  def: 'Compresión del nervio mediano en la muñeca: hormigueo nocturno en pulgar, índice, medio y mitad del anular, torpeza y, en casos avanzados, atrofia tenar.',
  ex: ['Aplica el CTS-6: combina síntomas y examen; ninguna prueba aislada basta.', 'Sensibilidad (monofilamento o dos puntos) y fuerza del abductor corto del pulgar.', 'Descarta origen cervical y pronador redondo.', 'Pregunta por embarazo, diabetes, hipotiroidismo y artritis.'],
  bat: ['cts6', 'bsss', 'bfss', 'dolor', 'dash', 'pinza'],
  dosis: ['Primera línea en leve a moderado: férula con la muñeca cerca de neutro, de noche (guía 2026, grado B). Cochrane 2023: el beneficio nocturno es posible, con certeza baja.', 'Prueba de 6–8 semanas y reevalúa; si no cede, conversa infiltración o cirugía con el médico.', 'Movilidad, deslizamientos y terapia manual son complementos.'],
  prec: ['No uses la fuerza de prensión como único marcador de cambio.', 'Infiltración reciente: evita carga alta los primeros días según indicación.'], red: ['Atrofia tenar, debilidad o adormecimiento permanente: derivar para evaluar cirugía.', RG.inf, 'Síntomas agudos tras trauma o yeso: urgencia.'], pron: 'Mejor pronóstico con síntomas leves e intermitentes; en el embarazo suele ceder después del parto.', src: ['stc', 'spl'],
  f: [
    { n: 'Descomprimir', t: '0–6 semanas', s: [0, 6], lv: 0, ob: ['Dormir sin despertar por hormigueo'], ca: 'Férula nocturna en neutro; ejercicios suaves', x: ['ed5', 'cm8', 'cm7', 'cm5', 'ed4'], cr: ['Despierta ≤ 1 noche por semana', ['Síntomas (Boston) ≤ 2,2', 'bsss', '<=', 2.2]], ev: ['Muñeca flexionada al dormir', 'Vibración y agarre fuerte prolongado'] },
    { n: 'Recuperar función', t: '6–12 semanas', s: [6, 12], lv: 2, ob: ['Pinza y resistencia', 'Ajustar el trabajo'], ca: '2–3×12–15', x: ['cm8', 'cm9', 'cm4', 'cm2', 'ce5', 'fu11'], cr: [['Función (Boston) ≤ 1,7', 'bfss', '<=', 1.7], 'Trabaja su jornada sin hormigueo'], ev: [] }] });
PT('dqv', 'cod', 'ten', 'Tenosinovitis de De Quervain', {
  def: 'Dolor en la estiloides radial al mover el pulgar o desviar la muñeca, por afección de abductor largo y extensor corto del pulgar. Frecuente en el posparto y en tareas repetidas.',
  ex: ['Eichhoff o Finkelstein: compara con el lado sano, ya que puede molestar en personas sanas.', 'Diferencia de rizartrosis (grind test) y fractura de escafoides.'],
  bat: ['dolor', 'dash', 'pinza', 'psfs'],
  dosis: ['Primera línea según metaanálisis en red 2023: infiltración con corticoide más férula de pulgar por 3–4 semanas. Coordínala con el médico.', 'Luego carga progresiva y cambios en la forma de tomar al bebé o las herramientas.', 'Ondas de choque: segunda opción, con menos evidencia.'],
  prec: ['Férula sin carga prolongada debilita: planifica el retiro.', 'Diabetes: avisa que la infiltración puede subir la glicemia.'], red: ['Dolor en la tabaquera anatómica tras una caída: descartar fractura de escafoides.', RG.inf], pron: 'La mayoría mejora sin cirugía.', src: ['chq'],
  f: [
    { n: 'Calmar', t: '0–4 semanas', s: [0, 4], lv: 0, ob: ['Bajar el dolor', 'Modificar agarres'], ca: 'Férula de pulgar en las tareas; movilidad sin dolor', x: ['ed5', 'cm5', 'cm9', 'ed4'], cr: [['Dolor con el pulgar ≤ 3/10', 'dolor', '<=', 3]], ev: ['Pinza con la muñeca desviada', 'Levantar al bebé con los pulgares abiertos'] },
    { n: 'Carga progresiva', t: '4–10 semanas', s: [4, 10], lv: 2, ob: ['Fuerza de pulgar y muñeca'], ca: '3×10–15 lento', x: ['cm10', 'cm9', 'cm2', 'cm3', 'cm4'], cr: [D2, ['Pinza ≥ 85 %', 'pinza', '>=', 85], 'Eichhoff sin dolor relevante'], ev: ['Volver de golpe a tareas repetidas'] }] });
PT('riz', 'cod', 'deg', 'Rizartrosis (artrosis de la base del pulgar)', {
  def: 'Artrosis trapeciometacarpiana: dolor con la pinza, al abrir frascos o girar llaves, y deformidad en la base del pulgar.',
  ex: ['Dolor con compresión axial y rotación (grind test) y a la palpación de la base.', 'Observa el colapso en hiperextensión de la metacarpofalángica.'],
  bat: ['dolor', 'dash', 'pinza', 'grip', 'psfs'],
  dosis: ['Férula: la larga ayuda más al dolor y la corta a la función (metaanálisis 2021).', 'Ejercicio de estabilidad del pulgar y protección articular (mangos gruesos, abridores).', 'Si no basta, conversar infiltración o cirugía con el especialista.'],
  prec: ['Evita la pinza fuerte repetida con el pulgar hundido.'], red: [RG.inf, 'Rigidez matinal > 30–60 min con varias articulaciones hinchadas: evaluar artritis inflamatoria.'], pron: 'El dolor suele fluctuar; la función mejora con férula, ejercicio y adaptación.', src: ['mar', 'oarsi'],
  f: [
    { n: 'Proteger y estabilizar', t: '0–4 semanas', s: [0, 4], lv: 0, ob: ['Bajar el dolor con la pinza'], ca: 'Férula en tareas y estabilidad diaria', x: ['ed5', 'cm9', 'cm5', 'cm7', 'ed4'], cr: [['Dolor con la pinza ≤ 4/10', 'dolor', '<=', 4]], ev: ['Pinza lateral fuerte'] },
    { n: 'Fuerza y adaptación', t: '4–12 semanas', s: [4, 12], lv: 2, ob: ['Prensión y uso sin dolor'], ca: '3×10–12', x: ['cm9', 'cm4', 'cm2', 'cm3'], cr: [D3, 'Usa ayudas y agarres amplios', 'Mantiene el programa 2–3 veces por semana'], ev: [] }] });
/* --- columna --- */
PT('este', 'col', 'deg', 'Estenosis lumbar con claudicación neurogénica', {
  def: 'Dolor, pesadez o hormigueo de piernas al estar de pie o caminar, que alivia al sentarse o inclinarse hacia adelante. Más frecuente desde los 50–60 años.',
  ex: ['Grupo de Cook (5 hallazgos) y examen neurológico.', 'Diferencia de claudicación vascular: pulsos, piel y alivio solo con detenerse; la bicicleta suele tolerarse en la neurogénica.', 'Mide distancia y tiempo de caminata hasta los síntomas.'],
  bat: ['cook5', 'cauda', 'neuro', 'dolor', 'odi', '6mwt', 'tug'],
  dosis: ['Primera línea: programa multimodal con educación, terapia manual y ejercicio supervisado (certeza moderada, revisión 2022).', 'Ejercicio en flexión, bicicleta o caminata inclinada y fuerza de piernas.', 'La guía 2021 no apoya las infiltraciones epidurales ni los gabapentinoides en este cuadro.'],
  prec: ['Osteoporosis: prefiere fuerza y neutro; evita flexión cargada.', 'Riesgo de caídas: suma equilibrio.'], red: ['Retención urinaria, anestesia en silla de montar o debilidad progresiva: urgencia.', 'Pulsos ausentes, pie frío o heridas: evaluación vascular.', RG.onc], pron: 'Curso estable en muchos casos; si la marcha se limita mucho pese al tratamiento, evaluar cirugía.', src: ['amm', 'bus'],
  f: [
    { n: 'Aliviar y dosificar la marcha', t: '0–3 semanas', s: [0, 3], lv: 0, ob: ['Conocer posiciones de alivio', 'Caminar por intervalos'], ca: 'Pausas antes de que los síntomas pasen de moderados', x: ['lu6', 'lu1', 'lu3', 'aer1', 'ed2', 'ed4'], cr: [['Dolor de piernas ≤ 5/10', 'dolor', '<=', 5], 'Usa pausas y posiciones de alivio'], ev: ['Extensión lumbar mantenida'] },
    { n: 'Fuerza y resistencia', t: '3–8 semanas', s: [3, 8], lv: 2, ob: ['Fuerza de cadera y piernas', 'Más distancia'], ca: '2–3×10–12; aeróbico 20–30 min', x: ['aer1', 'tr3', 'fu5', 'fu4', 'cr2', 'fu1', 'lu6'], cr: [['TUG < 13,5 s', 'tug', '<', 13.5], 'Camina 50 % más que al inicio'], ev: [] },
    { n: 'Autonomía', t: '8 semanas o más', s: [8, 16], lv: 3, ob: ['Mantener la capacidad de caminar'], ca: '2–3 días por semana', x: ['aer3', 'hl2', 'fu2', 'hl4', 'eb1', 'hl15'], cr: [['Oswestry ≤ 20 %', 'odi', '<=', 20], 'Camina 30 min con o sin pausas'], ev: [] }] });
PT('fxv', 'col', 'tra', 'Fractura vertebral por osteoporosis', {
  ev: 'Fecha de la fractura', def: 'Dolor dorsal o lumbar brusco tras un esfuerzo o caída menor, con pérdida de altura o cifosis. Aumenta el riesgo de nuevas fracturas.',
  ex: ['Percusión y dolor al ponerse de espalda; examen neurológico siempre.', 'Mide talla, cifosis y riesgo de caídas.', 'Confirma estabilidad y tratamiento de la osteoporosis.'],
  bat: ['fxvb', 'dolor', 'tug', '5sts', 'psfs', 'unipodal'],
  dosis: ['El ejercicio probablemente mejora la movilidad (TUG) y es posible con seguridad; la certeza sobre dolor y nuevas fracturas es baja (Cochrane 2019).', 'Extensores de espalda, bisagra de cadera, piernas y equilibrio.', 'Órtesis solo por poco tiempo y si está indicada.'],
  prec: ['Evita flexión y rotación cargadas de la columna, y levantar desde el suelo.', 'Sin manipulación espinal ni movilización de grado alto.'], red: ['Debilidad, alteración de esfínteres o marcha: compresión medular, urgencia.', RG.onc, 'Dolor nuevo y brusco: posible nueva fractura.'], pron: 'El dolor suele bajar entre las 6 y 12 semanas.', src: ['gib'],
  f: [
    { n: 'Proteger y moverse', t: '0–6 semanas', s: [0, 6], lv: 0, ob: ['Controlar el dolor', 'Evitar el reposo en cama'], ca: 'Sesiones cortas; giro en bloque', x: ['cr1', 'ho9', 'fu8', 'bd1', 'aer3', 'ed4'], cr: [['Dolor ≤ 5/10', 'dolor', '<=', 5], 'Se levanta de la cama en bloque'], ev: ['Flexión de tronco', 'Peso > 2–3 kg'] },
    { n: 'Extensores y piernas', t: '6–12 semanas', s: [6, 12], lv: 1, ob: ['Postura, fuerza y equilibrio'], ca: '2×10–12, 3 días por semana', x: ['cr11', 'ho13', 'tr3', 'fu4', 'fu6', 'eq4', 'eb6'], cr: [['TUG < 13,5 s', 'tug', '<', 13.5], D3], ev: ['Abdominales en flexión'] },
    { n: 'Prevención de por vida', t: '12 semanas o más', s: [12, 24], lv: 2, ob: ['Prevenir caídas y nuevas fracturas'], ca: 'Fuerza 2–3 días por semana y equilibrio diario', x: ['fu2', 'hl11', 'hl7', 'eb1', 'cr8', 'hl4'], cr: [['5×STS ≤ 15 s', '5sts', '<=', 15], ['Apoyo unipodal ≥ 10 s', 'unipodal', '>=', 10], 'Tiene tratamiento médico de su osteoporosis'], ev: ['Giros bruscos con peso'] }] });
PT('lat', 'col', 'tra', 'Latigazo cervical', {
  ev: 'Fecha del accidente', def: 'Dolor y rigidez de cuello tras aceleración-desaceleración, a veces con cefalea, mareo, síntomas en brazos o malestar emocional.',
  ex: ['Regla canadiense de columna cervical antes de mover.', 'Rotación, resistencia de flexores, error de reposicionamiento y examen neurológico.', 'Pregunta por miedo, sueño y recuerdos del accidente.'],
  bat: ['canad', 'dolor', 'ndi', 'cerrot', 'flexcer', 'neuro', 'tsk11'],
  dosis: ['Agudo: explicación tranquilizadora, movimiento temprano y vuelta gradual a la actividad.', 'Crónico: ejercicio cervical específico y guiado, por más de 6 semanas y al menos 2 veces por semana, fue lo más favorable en un metaanálisis de 2024.', 'Collar: evita su uso prolongado.'],
  prec: ['Dolor alto, NDI alto y angustia: controla más seguido y suma apoyo psicológico.', 'Sin manipulación cervical en etapa aguda.'], red: ['Déficit neurológico, marcha inestable o Hoffmann: urgencia.', 'Mareo, visión doble, dificultad para hablar o tragar: posible disección arterial, 131.', 'Cefalea creciente, vómitos o confusión: posible lesión intracraneal, urgencia.'], pron: 'La mayoría mejora en los primeros 3 meses; una parte queda con síntomas persistentes.', src: ['neck', 'dmu'],
  f: [
    { n: 'Mover y tranquilizar', t: '0–3 semanas', s: [0, 3], lv: 0, ob: ['Volver a mover el cuello', 'Retomar rutinas'], ca: 'Movimientos sin dolor, 10 rep varias veces al día', x: ['ce2', 'ce1', 'ho9', 'aer3', 'ed2'], cr: [['Dolor ≤ 5/10', 'dolor', '<=', 5], 'Retoma actividades livianas'], ev: ['Collar prolongado', 'Reposo'] },
    { n: 'Control específico', t: '3–8 semanas', s: [3, 8], lv: 1, ob: ['Flexores profundos, propiocepción y mirada'], ca: 'Guiado, ≥ 2 veces por semana', x: ['ce1', 'ce7', 'ce3', 'ce4', 'fu11', 'aer3'], cr: [D3, ['Flexores profundos ≥ 25 s', 'flexcer', '>=', 25], ['NDI ≤ 14', 'ndi', '<=', 14]], ev: ['Aumentos bruscos de carga'] },
    { n: 'Fuerza y retorno', t: '8–16 semanas', s: [8, 16], lv: 3, ob: ['Trabajo, conducción y deporte'], ca: '3×8–12, 2–3 días por semana', x: ['ce3', 'hl11', 'ho13', 'ho16', 'ce7', 'hl15'], cr: [D2, ['NDI ≤ 8', 'ndi', '<=', 8]], ev: [] }] });
PT('cef', 'col', 'dol', 'Cefalea cervicogénica', {
  def: 'Dolor de cabeza secundario a una alteración cervical, casi siempre de un lado, que parte en el cuello y se provoca con sus movimientos o presión.',
  ex: ['Flexión-rotación < 32° o reproducción de la cefalea: orienta a C1-C2.', 'Fuerza y resistencia de flexores; palpación de C0-C3.', 'Diferencia de migraña (náuseas, fotofobia) y cefalea tensional.'],
  bat: ['dolor', 'frt', 'cerrot', 'flexcer', 'ndi', 'psfs'],
  dosis: ['Terapia manual cervical alta más ejercicio de flexores profundos y escapulares: efecto favorable en intensidad y frecuencia (metaanálisis 2022, certeza variable).', 'Lleva diario de cefalea: días por mes, intensidad y fármacos.', 'Ajusta pausas y posición de trabajo.'],
  prec: ['Antes de movilizar en rango final: tamizaje vascular e inestabilidad.', 'Analgésicos más de 10–15 días al mes: posible cefalea por sobreuso, coordina con el médico.'], red: ['Cefalea explosiva o la peor de su vida, fiebre con rigidez de nuca, déficit neurológico o confusión: 131.', 'Cefalea nueva desde los 50 años o que empeora progresivamente: evaluación médica.', RG.onc], pron: 'Suele responder en 6–12 semanas de manejo combinado.', src: ['bin', 'neck'],
  f: [
    { n: 'Bajar la irritabilidad', t: '0–2 semanas', s: [0, 2], lv: 0, ob: ['Menos dolor', 'Rotación alta'], ca: 'Suave, sin provocar cefalea', x: ['ce8', 'ce2', 'ce1', 'ho9', 'ed4'], cr: [['Dolor ≤ 4/10', 'dolor', '<=', 4]], ev: ['Rangos finales dolorosos'] },
    { n: 'Control y resistencia', t: '2–8 semanas', s: [2, 8], lv: 1, ob: ['Flexores profundos y escápula'], ca: '10×10 s y 3×12–15', x: ['ce1', 'ce3', 'ce4', 'fu11', 'ho13', 'ce7'], cr: [['Flexores profundos ≥ 30 s', 'flexcer', '>=', 30], ['Flexión-rotación ≥ 32°', 'frt', '>=', 32], 'Mitad de los días con cefalea que al inicio'], ev: [] },
    { n: 'Mantención', t: '8–12 semanas', s: [8, 14], lv: 3, ob: ['Prevenir recurrencias'], ca: '2–3 días por semana', x: ['ce3', 'hl11', 'ho11', 'hl12', 'aer3', 'ed4'], cr: [D2, 'Tiene plan para una crisis'], ev: [] }] });
/* --- cadera --- */
PT('atc', 'cad', 'post', 'Artroplastia total de cadera', {
  ev: 'Fecha de la cirugía', def: 'Rehabilitación tras prótesis de cadera. Un metaanálisis de 2023 no apoya las restricciones de movimiento de rutina en abordaje posterior con riesgo habitual; igual manda la indicación del cirujano.',
  ex: ['Registra abordaje, cementada o no y carga permitida.', 'Herida, pulsos, longitud de extremidades, Trendelenburg y marcha.'],
  bat: ['wells', 'dolor', 'tug', '5sts', '6mwt', 'koos', 'calsi'],
  dosis: ['Levantarse y caminar desde el primer día si está autorizado.', 'Ejercicio con fuerza progresiva: mejora función y marcha (metaanálisis 2019).', 'Abductores, extensores y equilibrio; suma escaleras y resistencia.'],
  prec: ['Si el cirujano indicó precauciones: abordaje posterior, evita flexión > 90° con aducción y rotación interna; anterior, extensión con rotación externa.', 'Fractura periprotésica, revisión o reparación de abductores: carga según indicación.'], red: ['Dolor súbito, pierna acortada y rotada: luxación, urgencia.', RG.tvp, RG.inf, 'Dolor inguinal o de muslo nuevo con la carga: aflojamiento o fractura.'], pron: 'La mayoría camina sin ayuda entre las 4 y 12 semanas; la fuerza de abductores tarda más.', src: ['kor', 'wu'],
  f: [
    { n: 'Movilización precoz', t: '0–2 semanas', s: [0, 2], lv: 0, ob: ['Transferencias y marcha seguras'], ca: 'Corto y frecuente, 3–4 veces al día', x: ['bd1', 'ro1', 'bd3', 'fu8', 'tr3', 'fu7', 'ed3'], cr: ['Camina con ayuda técnica y sube escalones', ['Dolor ≤ 4/10', 'dolor', '<=', 4]], ev: ['Movimientos restringidos por el cirujano'] },
    { n: 'Marcha y fuerza inicial', t: '2–6 semanas', s: [2, 6], lv: 1, ob: ['Dejar la ayuda técnica', 'Abductores'], ca: '2–3×10', x: ['fu5', 'st2', 'fu4', 'fu1', 'fu6', 'eb6', 'aer1'], cr: [['TUG < 12 s', 'tug', '<', 12], 'Marcha sin Trendelenburg evidente', D3], ev: ['Sentarse muy bajo si hay restricción'] },
    { n: 'Fuerza progresiva', t: '6–12 semanas', s: [6, 12], lv: 2, ob: ['Fuerza y resistencia'], ca: '3×8–12', x: ['fu9', 'fu2', 'ca2', 'fu10', 'eq4', 'aer3', 'mar11'], cr: [['5×STS ≤ 12 s', '5sts', '<=', 12], ['Abductores ≥ 80 %', 'calsi', '>=', 80]], ev: [] },
    { n: 'Actividad y deporte', t: '12 semanas o más', s: [12, 26], lv: 3, ob: ['Actividad de bajo impacto'], ca: '2–3 días por semana', x: ['hl6', 'ca4', 'hl10', 'hl8', 'hl2', 'eb10'], cr: [['Abductores ≥ 90 %', 'calsi', '>=', 90], 'Cumple 150 min semanales'], ev: ['Alto impacto sin acuerdo del cirujano'] }] });
PT('fxc', 'cad', 'tra', 'Fractura de cadera en persona mayor', {
  ev: 'Fecha de la cirugía', def: 'Rehabilitación tras osteosíntesis o prótesis por fractura de cadera. El foco es caminar, equilibrio, fuerza, prevención de caídas y cuidado integral.',
  ex: ['Función previa, cognición, delirium, nutrición y red de apoyo.', 'Tipo de cirugía y carga: lo habitual es carga según tolerancia.', 'Dolor en reposo y con carga, presión ortostática.'],
  bat: ['wells', 'dolor', 'tug', '5sts', 'vel', '6mwt', 'psfs'],
  dosis: ['Movilización dentro de las primeras 24 h de la cirugía y sesiones diarias en hospital, si está estable (guía 2021).', 'El entrenamiento de marcha, equilibrio y tareas funcionales es lo que más mejora la movilidad (Cochrane 2022).', 'Fuerza progresiva de alta intensidad y programa extendido después del alta.'],
  prec: ['Baja supervisión = riesgo de caída: entrena con ayuda técnica adecuada.', 'Anemia o hipotensión ortostática: controla signos antes de parar.'], red: [RG.tvp, RG.inf, 'Confusión aguda: delirium, avisar.', 'Dolor inguinal nuevo, acortamiento o rotación: falla de la fijación o luxación, urgencia.'], pron: 'Muchos no recuperan del todo la función previa sin programa prolongado: planifica ≥ 3–6 meses.', src: ['mcd', 'fai22'],
  f: [
    { n: 'Levantarse y caminar', t: '0–2 semanas', s: [0, 2], lv: 0, ob: ['Salir de la cama cada día', 'Transferencias'], ca: 'Diario, según tolerancia', x: ['bd1', 'ro1', 'fu8', 'tr3', 'fu7', 'bd3'], cr: ['Se transfiere con supervisión', 'Camina 10 m con ayuda técnica'], ev: ['Reposo en cama'] },
    { n: 'Marcha y equilibrio', t: '2–8 semanas', s: [2, 8], lv: 1, ob: ['Marcha segura en casa', 'Fuerza funcional'], ca: '3 o más días por semana, 2–3×8–12', x: ['tr3', 'fu5', 'fu6', 'fu1', 'eb6', 'eq4', 'aer3'], cr: [['TUG < 20 s', 'tug', '<', 20], D3, 'Camina en casa sin caídas'], ev: ['Prohibir la carga sin indicación'] },
    { n: 'Fuerza y comunidad', t: '8–24 semanas', s: [8, 24], lv: 2, ob: ['Escaleras, calle y confianza'], ca: '2–3×8–10 con carga alta tolerable', x: ['fu2', 'fu9', 'mar11', 'fu5', 'eq7', 'eb1', 'aer3'], cr: [['TUG < 13,5 s', 'tug', '<', 13.5], ['Velocidad de marcha ≥ 0,8 m/s', 'vel', '>=', 0.8], 'Tiene plan de osteoporosis y caídas'], ev: [] }] });
PT('fai', 'cad', 'dol', 'Pinzamiento femoroacetabular (síndrome FAI)', {
  def: 'Dolor inguinal con el movimiento o la posición, signos clínicos y hallazgos de imagen (cam o pincer). La imagen sola no hace el diagnóstico.',
  ex: ['FADIR: sensible, poco específica; negativa ayuda a descartar.', 'Rotación interna en flexión, fuerza de cadera y sentadilla.', 'Descarta fractura por estrés, hernia y dolor lumbar.'],
  bat: ['dolor', 'ihot', 'cadri', 'calsi', 'adlsi', 'sls', 'hop'],
  dosis: ['Primera línea: programa supervisado por 12 semanas con fuerza de cadera, tronco y ajuste de carga; los supervisados y activos rinden más (metaanálisis 2020).', 'La artroscopia mostró una ventaja pequeña en calidad de vida en metaanálisis: opción si no mejora.'],
  prec: ['Evita sostener flexión profunda con rotación interna al inicio.', 'No elongues hacia el pinzamiento.'], red: ['Dolor inguinal con la carga en corredores o en baja disponibilidad energética: fractura por estrés, no cargar.', 'Dolor intenso con uso de corticoides o alcohol: osteonecrosis.', RG.inf], pron: 'Muchos mejoran con ejercicio, aunque pueden quedar síntomas con deporte exigente.', src: ['hoi', 'gat'],
  f: [
    { n: 'Modificar y activar', t: '0–3 semanas', s: [0, 3], lv: 1, ob: ['Bajar la irritación', 'Controlar pelvis y tronco'], ca: 'Rango sin pinzamiento', x: ['fu4', 'ca1', 'ca7', 'cr2', 'aer1', 'ed2'], cr: [['Dolor ≤ 4/10', 'dolor', '<=', 4], 'Se sienta 30 min sin dolor relevante'], ev: ['Sentadilla profunda', 'Asientos muy bajos'] },
    { n: 'Fuerza', t: '3–10 semanas', s: [3, 10], lv: 2, ob: ['Abductores, extensores, aductores y tronco'], ca: '3×8–12, 3 días por semana', x: ['ca2', 'ca4', 'hl7', 'hl9', 'hl13', 'eb10', 'cr7'], cr: [D3, ['Abductores ≥ 85 %', 'calsi', '>=', 85], ['Sentadilla unipodal con ≤ 1 error', 'sls', '<=', 1]], ev: ['Dolor inguinal > 3/10 en flexión'] },
    { n: 'Retorno', t: '10–16 semanas o más', s: [10, 20], lv: 4, ob: ['Correr, girar y competir'], ca: 'Fuerza 2 veces por semana más impacto', x: ['de1', 'hl8', 'ca6', 'pl1', 'pl3', 'de2'], cr: [D2, ['Abductores ≥ 90 %', 'calsi', '>=', 90], ['Salto unipodal ≥ 90 %', 'hop', '>=', 90]], ev: [] }] });
PT('add', 'cad', 'ten', 'Dolor inguinal por aductores', {
  def: 'Dolor en la inserción de los aductores, al apretar y al cambiar de dirección. Frecuente en fútbol. Puede ser lesión aguda o cuadro de larga data.',
  ex: ['Palpación de la inserción y dolor a la aducción resistida: ambos orientan a origen aductor.', 'Apretón de Copenhague de 5 s con semáforo de dolor.', 'Busca componente iliopsoas, inguinal, púbico o articular.'],
  bat: ['sqz', 'dolor', 'hagos', 'adlsi', 'calsi', 'hop', 'ihot'],
  dosis: ['El ejercicio activo es la base: isométrico, luego excéntrico (Copenhague) y vuelta gradual a correr y girar.', 'Ensayo 2024: agregar Copenhague dio más fuerza excéntrica y menos dolor que el programa solo.', 'Relación aducción/abducción cercana a 1 antes de competir (criterio de uso habitual).'],
  prec: ['Avulsión o hematoma grande: imagen y especialista.', 'Durante el deporte acepta dolor ≤ 2/10.'], red: ['Bulto, dolor testicular o fiebre: evaluación médica.', 'Dolor óseo púbico o femoral con la carga: fractura por estrés.', RG.onc], pron: 'Lesión aguda: semanas. Cuadro crónico: 8–12 semanas o más.', src: ['tho', 'als'],
  f: [
    { n: 'Isométrico', t: '0–2 semanas', s: [0, 2], lv: 1, ob: ['Apretar sin dolor'], ca: '5–10×10–30 s, dolor ≤ 2/10', x: ['ca7', 'fu4', 'bd3', 'cr2', 'aer1'], cr: [['Apretón de Copenhague ≤ 2/10', 'sqz', '<=', 2]], ev: ['Elongar fuerte el aductor', 'Patear y girar'] },
    { n: 'Fuerza', t: '2–6 semanas', s: [2, 6], lv: 3, ob: ['Fuerza aductora y de tronco', 'Trote en línea recta'], ca: '3×8–12, 2–3 días por semana', x: ['ca6', 'hl9', 'ca4', 'hl13', 'cr7', 'de1'], cr: [['Aductores ≥ 85 %', 'adlsi', '>=', 85], ['Apretón de Copenhague ≤ 2/10', 'sqz', '<=', 2], 'Trota 20 min sin dolor'], ev: ['Saltar etapas de carrera'] },
    { n: 'Velocidad y retorno', t: '6–12 semanas', s: [6, 12], lv: 4, ob: ['Sprint, giros y pateo'], ca: 'Exposición gradual; mantener Copenhague 1–2 veces por semana', x: ['de2', 'pl3', 'ca6', 'pl2', 'de3'], cr: [['Aductores ≥ 90 %', 'adlsi', '>=', 90], ['Salto unipodal ≥ 90 %', 'hop', '>=', 90], 'Entrena completo sin dolor'], ev: [] }] });
PT('isq', 'cad', 'tra', 'Lesión muscular de isquiotibiales', {
  ev: 'Fecha de la lesión', def: 'Dolor brusco en la parte posterior del muslo al correr rápido o al elongar. El tendón intramuscular o proximal comprometido alarga los plazos.',
  ex: ['Palpación (largo y distancia al isquion), extensión activa de rodilla y fuerza en 15° y 90°.', 'Slump para distinguir componente neural.', 'Hematoma grande, vacío o pérdida de fuerza marcada: descarta avulsión.'],
  bat: ['dolor', 'ake', 'hlsi', 'hop', 'psfs', 'tsk11'],
  dosis: ['Ejercicio progresivo con excéntrico en elongación: menos recidivas y retorno más rápido que programas convencionales (metaanálisis 2025).', 'Correr de forma progresiva desde temprano y exponer a sprint antes del alta.', 'Mantener nórdico para prevenir.'],
  prec: ['Compromiso de tendón intramuscular o proximal: progresa más lento.', 'No elongues con dolor en los primeros días.'], red: ['Avulsión proximal: derivar a cirugía pronto (idealmente en las primeras semanas).', RG.tvp, 'Dolor glúteo o de muslo con debilidad o pérdida sensitiva: evaluar raíz.'], pron: 'Recidiva alta, sobre todo en los primeros 2 meses; mayor si vuelve sin sprint previo.', src: ['abd', 'pat', 'son'],
  f: [
    { n: 'Carga temprana', t: '0–1 semana', s: [0, 1], lv: 1, ob: ['Caminar normal', 'Activar sin dolor'], ca: 'Dolor ≤ 3–4/10', x: ['fu4', 'ro11', 'aer1', 'cr2', 'ed3'], cr: [D3, 'Camina sin cojera', 'Trote suave tolerado'], ev: ['Elongación pasiva dolorosa', 'Antiinflamatorio para poder entrenar'] },
    { n: 'Elongación con carga', t: '1–4 semanas', s: [1, 4], lv: 3, ob: ['Fuerza en rango largo', 'Carrera progresiva'], ca: '3×6–10, 2–3 días por semana', x: ['ro11', 'hl7', 'ro8', 'hl8', 'ca4', 'de1'], cr: [['Isquiotibiales ≥ 80 %', 'hlsi', '>=', 80], 'Extensión activa simétrica y sin dolor', 'Corre al 70 % sin dolor'], ev: ['Sprint máximo'] },
    { n: 'Sprint y retorno', t: '3–8 semanas', s: [3, 8], lv: 4, ob: ['Velocidad máxima y gesto deportivo'], ca: 'Nórdico 2 veces por semana más sprint', x: ['ro9', 'hl8', 'de1', 'de2', 'pl2', 'de3'], cr: [['Isquiotibiales ≥ 90 %', 'hlsi', '>=', 90], 'Varios sprints a > 90 % sin dolor', 'Sin aprensión en el test de elongación rápida (Askling H)'], ev: ['Volver a competir sin exposición a sprint'] }] });
/* --- rodilla --- */
PT('menc', 'rod', 'tra', 'Lesión meniscal sin sutura (conservador o meniscectomía)', {
  ev: 'Fecha de la lesión o cirugía', def: 'Rotura traumática o lesión degenerativa del menisco. En la degenerativa, el ejercicio dio resultados similares a la meniscectomía a 5 años y con menos progresión de artrosis (metaanálisis 2023–2024).',
  ex: ['Interlínea, McMurray y Thessaly: úsalas en conjunto; su precisión es limitada.', 'Derrame, rango y fuerza de cuádriceps.', 'Bloqueo real (no extiende): derivar.'],
  bat: ['ottr', 'dolor', 'derrame', 'rflex', 'rext', 'qlsi', 'hop', 'ikdc'],
  dosis: ['Primera línea en la degenerativa y opción válida en muchas traumáticas: 12 semanas de ejercicio neuromuscular y de fuerza, más educación.', 'Tras meniscectomía: carga y rango completos según tolerancia; retorno al deporte entre 4 y 12 semanas por criterios (consenso 2024).', 'Cadena abierta y cerrada, y NMES si el cuádriceps no activa.'],
  prec: ['Meniscectomía lateral: más riesgo de derrame y condrólisis, progresa lento.', 'Asa de balde, raíz o radial completa en jóvenes: consulta quirúrgica temprana.'], red: ['Rodilla bloqueada: derivar pronto.', RG.inf, RG.tvp], pron: 'Buena evolución en 3 meses en la mayoría.', src: ['men2', 'men1', 'fer'],
  f: [
    { n: 'Bajar derrame y activar', t: '0–2 semanas', s: [0, 2], lv: 0, ob: ['Rango y activación'], ca: 'Carga según tolerancia', x: ['ro1', 'ro2', 'ro3', 'bd2', 'fu8', 'ed3'], cr: [['Extensión completa', 'rext', '<=', 0], ['Derrame ≤ 1+', 'derrame', '<=', 1], 'Marcha sin cojera'], ev: ['Pivotar', 'Cuclillas profundas'] },
    { n: 'Fuerza y control', t: '2–8 semanas', s: [2, 8], lv: 2, ob: ['Cuádriceps, cadera y equilibrio'], ca: '3×8–12, 2–3 días por semana', x: ['fu1', 'ro5', 'fu10', 'fu9', 'ca4', 'eb1', 'aer1'], cr: [D2, ['Cuádriceps ≥ 80 %', 'qlsi', '>=', 80], ['Derrame trazas o menos', 'derrame', '<=', 0.5]], ev: ['Impacto con derrame'] },
    { n: 'Impacto y retorno', t: '6–12 semanas', s: [6, 14], lv: 4, ob: ['Correr, girar y saltar'], ca: 'Fuerza más impacto progresivo', x: ['de1', 'pl1', 'pl2', 'de2', 'ro6', 'hl8'], cr: [['Cuádriceps ≥ 90 %', 'qlsi', '>=', 90], ['Salto unipodal ≥ 90 %', 'hop', '>=', 90]], ev: [] }] });
PT('msut', 'rod', 'post', 'Sutura meniscal', {
  ev: 'Fecha de la cirugía', def: 'Rehabilitación tras reparación del menisco. El tipo de rotura define la carga y el rango (consenso EU-US 2024).',
  ex: ['Pide el tipo: vertical estable, compleja, radial, raíz u horizontal, y procedimientos asociados.', 'Derrame, extensión y activación del cuádriceps.'],
  bat: ['wells', 'dolor', 'derrame', 'rext', 'rflex', 'qlsi', 'hlsi', 'hop', 'ikdc'],
  dosis: ['Vertical estable: carga completa. Compleja: carga completa con bastones y rango limitado.', 'Radial completa u oblicua: sin carga 4–6 semanas y 0–90°.', 'Raíz: sin carga 6 semanas y 0–90° por 4–6 semanas.', 'Rehabilitación mínima de 4 meses en vertical y de 6–9 meses en compleja, radial, raíz y horizontal.'],
  prec: ['Sin cuclillas profundas, saltos ni giros por al menos 4 meses.', 'Vertical: minisentadilla hasta 30° en semanas 4–8, 45° en 8–12 y 60–90° en 13–16.', 'Difiere la flexión resistida de isquiotibiales según indicación.'], red: [RG.tvp, RG.inf, 'Bloqueo o chasquido doloroso con derrame: posible nueva rotura.'], pron: 'Retorno al deporte habitual entre 6 y 9 meses.', src: ['men1', 'men2'],
  f: [
    { n: 'Protectora', t: '0–6 semanas', s: [0, 6], lv: 0, ob: ['Extensión completa', 'Cuádriceps activo', 'Sin derrame'], ca: 'Carga y rango según tipo de rotura', x: ['ro1', 'ro2', 'ro3', 'bd2', 'bd1', 'ed5', 'ed3'], cr: [['Extensión completa', 'rext', '<=', 0], ['Derrame trazas o menos', 'derrame', '<=', 0.5], 'Pierna recta sin lag'], ev: ['Flexión con carga > 60–90°', 'Pivotar'] },
    { n: 'Restauradora', t: '6–16 semanas', s: [6, 16], lv: 2, ob: ['Rango completo y fuerza'], ca: '3×8–12, profundidad progresiva', x: ['fu1', 'fu10', 'ro5', 'fu4', 'fu6', 'eb1', 'aer1'], cr: [['Flexión ≥ 130°', 'rflex', '>=', 130], ['Cuádriceps ≥ 80 %', 'qlsi', '>=', 80], 'Buen control unipodal'], ev: ['Cuclillas profundas', 'Saltos'] },
    { n: 'Trote y potencia', t: '4–6 meses', s: [16, 26], lv: 3, ob: ['Trotar y aterrizar bien'], ca: 'Fuerza 2–3 días más impacto bajo', x: ['de1', 'ro6', 'ro8', 'pl1', 'hl8', 'pl4'], cr: [['Cuádriceps ≥ 85 %', 'qlsi', '>=', 85], ['Isquiotibiales ≥ 85 %', 'hlsi', '>=', 85], 'Trota 20–30 min sin derrame'], ev: ['Giros con carga profunda'] },
    { n: 'Retorno al deporte', t: '6–9 meses', s: [26, 39], lv: 4, ob: ['Agilidad y competencia'], ca: 'Exposición gradual', x: ['pl2', 'pl3', 'de2', 'ro9', 'de3'], cr: [['Cuádriceps ≥ 90 %', 'qlsi', '>=', 90], ['Salto unipodal ≥ 90 %', 'hop', '>=', 90], 'Acuerdo con el cirujano'], ev: [] }] });
/* --- tobillo y pie --- */
PT('itc', 'tob', 'tra', 'Inestabilidad crónica de tobillo', {
  def: 'Sensación de que el tobillo "se va" o esguinces repetidos por más de 12 meses desde el primero, con o sin laxitud.',
  ex: ['CAIT, cajón anterior e inclinación del astrágalo.', 'Dorsiflexión, equilibrio, fuerza de eversores y de cadera.', 'Dolor profundo persistente: piensa en lesión osteocondral o peroneos.'],
  bat: ['cait', 'wblt', 'unipodal', 'ybal', 'heel', 'hop', 'faam'],
  dosis: ['Primera línea: ejercicio neuromuscular y de equilibrio combinado con fuerza (metaanálisis 2025–2026).', 'Al menos 6 semanas, 3 veces por semana.', 'Tobillera o tape en deporte.'],
  prec: ['Agrega dificultad solo si mantiene buena alineación.'], red: ['Bloqueo, derrame repetido o dolor profundo: imagen.', RG.fx], pron: 'Buena respuesta al ejercicio; si persiste tras 3–6 meses, evaluar cirugía.', src: ['esg', 'wag'],
  f: [
    { n: 'Base', t: '0–3 semanas', s: [0, 3], lv: 2, ob: ['Dorsiflexión y equilibrio'], ca: 'Diario 10–15 min', x: ['to3', 'to2', 'eq4', 'eq7', 'fu6', 'to9'], cr: [['Apoyo unipodal ≥ 30 s', 'unipodal', '>=', 30], 'Dorsiflexión a ≤ 1,5 cm del otro lado'], ev: ['Terreno irregular sin tobillera'] },
    { n: 'Fuerza y perturbación', t: '3–8 semanas', s: [3, 8], lv: 3, ob: ['Respuesta rápida y fuerza'], ca: '3 veces por semana', x: ['eb1', 'eb2', 'to4', 'hl8', 'pl4', 'eb10'], cr: [['Talón unipodal ≥ 90 %', 'heel', '>=', 90], 'Aterriza estable en un pie'], ev: [] },
    { n: 'Deporte', t: '8–12 semanas', s: [8, 14], lv: 4, ob: ['Agilidad y confianza'], ca: 'Mantener equilibrio 2 veces por semana', x: ['pl2', 'pl3', 'de2', 'eb2', 'de3'], cr: [['Salto unipodal ≥ 90 %', 'hop', '>=', 90], ['CAIT > 25', 'cait', '>', 25]], ev: ['Dejar el programa preventivo'] }] });
PT('faq', 'tob', 'tra', 'Rotura del tendón de Aquiles', {
  ev: 'Fecha de la rotura o cirugía', def: 'Rotura aguda tratada con cirugía o con rehabilitación funcional. La cirugía baja las rerroturas, pero suma complicaciones; la carga y movilidad tempranas en bota son igual de seguras que el manejo tradicional en los metaanálisis.',
  ex: ['Thompson, Matles y vacío palpable.', 'Pregunta fecha exacta: el manejo no quirúrgico requiere inicio temprano.', 'Vigila TVP: riesgo alto con inmovilización.'],
  bat: ['wells', 'dolor', 'atrs', 'heel', 'heelh', 'wblt', 'hop'],
  dosis: ['Bota con cuñas y carga según tolerancia desde las primeras 2 semanas si el equipo tratante lo indica.', 'Retiro gradual de cuñas entre las semanas 4 y 8.', 'Prioriza la altura del talón, no la elongación: el tendón largo pierde fuerza para siempre.'],
  prec: ['No elongues la pantorrilla ni pases de neutro antes de las 12 semanas o lo indicado.', 'Mayor riesgo de rerrotura entre las semanas 6 y 12, al dejar la bota.'], red: [RG.tvp, RG.inf, 'Chasquido o pérdida súbita de fuerza: rerrotura, avisar de inmediato.'], pron: 'La fuerza y altura del talón pueden seguir mejorando más de un año.', src: ['dai', 'xu'],
  f: [
    { n: 'Bota y carga protegida', t: '0–6 semanas', s: [0, 6], lv: 0, ob: ['Cargar seguro en bota', 'Prevenir TVP'], ca: 'Flexión plantar protegida, sin pasar de neutro', x: ['ed5', 'to10', 'fu8', 'bd2', 'bd3', 'to9'], cr: ['Carga completa en bota sin dolor', 'Autorización para bajar cuñas'], ev: ['Dorsiflexión pasiva', 'Caminar sin bota'] },
    { n: 'Salir de la bota', t: '6–12 semanas', s: [6, 12], lv: 1, ob: ['Marcha normal', 'Talones en dos pies'], ca: 'Realce de talón en el zapato', x: ['sd5', 'to10', 'fu6', 'eb6', 'eq4', 'aer1'], cr: ['Marcha simétrica', '20 elevaciones en dos pies', D2], ev: ['Elongar', 'Bajar el talón bajo el escalón', 'Movimientos explosivos'] },
    { n: 'Fuerza unipodal', t: '3–6 meses', s: [12, 24], lv: 3, ob: ['Elevar el talón en un pie'], ca: '3–4×6–12, 3 días por semana', x: ['to6', 'to4', 'hl8', 'hl9', 'eb1', 'aer4'], cr: [['Repeticiones de talón ≥ 80 %', 'heel', '>=', 80], ['Altura de talón ≥ 80 %', 'heelh', '>=', 80]], ev: ['Trote sin poder elevar el talón en un pie'] },
    { n: 'Impacto y deporte', t: '6–12 meses', s: [24, 52], lv: 4, ob: ['Correr, saltar y competir'], ca: 'Fuerza pesada 2 veces por semana más impacto', x: ['de1', 'pl4', 'pl1', 'pl2', 'de2', 'to6'], cr: [['Repeticiones de talón ≥ 90 %', 'heel', '>=', 90], ['Salto unipodal ≥ 90 %', 'hop', '>=', 90], ['ATRS ≥ 80', 'atrs', '>=', 80]], ev: [] }] });
PT('fxt', 'tob', 'tra', 'Fractura de tobillo', {
  ev: 'Fecha de la fractura o cirugía', def: 'Rehabilitación tras fractura maleolar, operada o no. Cargar antes y usar soporte removible puede mejorar algo la función en los primeros 6 meses, sin aumentar claramente las reoperaciones (Cochrane 2024).',
  ex: ['Tipo de fractura, sindesmosis y carga autorizada.', 'Edema, heridas, sensibilidad, dorsiflexión y marcha.'],
  bat: ['wells', 'dolor', 'wblt', 'heel', 'unipodal', 'faam', 'budap'],
  dosis: ['Con fijación estable y autorización: carga temprana, a menudo desde las 2 semanas.', 'Bota removible para mover el tobillo a diario.', 'Fuerza, equilibrio y marcha progresivos.'],
  prec: ['Tornillo de sindesmosis, diabetes con neuropatía u osteoporosis: carga más lenta y con acuerdo del cirujano.', 'Con neuropatía el dolor no avisa: revisa la piel.'], red: [RG.tvp, RG.inf, RG.sdrc, 'Dolor que aumenta con la carga: falla de fijación o falta de consolidación.'], pron: 'Buena recuperación en 6–12 meses; la rigidez y la hinchazón pueden durar.', src: ['fxt'],
  f: [
    { n: 'Proteger y mover', t: '0–6 semanas', s: [0, 6], lv: 0, ob: ['Controlar edema', 'Mover sin carga o con la permitida'], ca: 'Según indicación', x: ['to1', 'to9', 'fu8', 'bd2', 'ed5', 'ed3'], cr: ['Consolidación o autorización de carga', ['Dolor ≤ 3/10', 'dolor', '<=', 3]], ev: ['Cargar más de lo autorizado'] },
    { n: 'Marcha y rango', t: '6–10 semanas', s: [6, 10], lv: 1, ob: ['Dejar bota y bastones', 'Dorsiflexión'], ca: '2–3×10–15', x: ['to3', 'fu6', 'sd5', 'to2', 'eq4', 'aer1'], cr: ['Marcha sin cojera', ['Apoyo unipodal ≥ 20 s', 'unipodal', '>=', 20], D3], ev: ['Impacto'] },
    { n: 'Fuerza y equilibrio', t: '10–16 semanas', s: [10, 16], lv: 2, ob: ['Escaleras, terreno irregular'], ca: '3×8–12', x: ['to4', 'fu9', 'eb1', 'eq7', 'hl9', 'mar11'], cr: [['Talón unipodal ≥ 80 %', 'heel', '>=', 80], 'Dorsiflexión a ≤ 2 cm del otro lado'], ev: [] },
    { n: 'Retorno', t: '4 meses o más', s: [16, 30], lv: 4, ob: ['Trabajo físico y deporte'], ca: 'Impacto progresivo', x: ['pl4', 'de1', 'pl1', 'pl2', 'de2', 'de3'], cr: [['Talón unipodal ≥ 90 %', 'heel', '>=', 90], ['FAAM ≥ 90 %', 'faam', '>=', 90]], ev: [] }] });

PT('otra', '', 'dol', 'Otra condición musculoesquelética', { def: 'Plantilla general por irritabilidad y tolerancia a la carga.', bat: ['dolor', 'psfs', 'irrit'], dosis: ['Dosifica según irritabilidad y respuesta a las 24 h.'], red: [RG.onc, RG.inf, RG.fx, RG.tvp], src: [],
  f: [{ n: 'Control de síntomas', t: 'Irritabilidad alta', s: null, lv: 0, ob: ['Bajar el dolor'], ca: 'Dolor ≤ 3/10', x: ['ed2', 'aer3'], cr: [['Dolor ≤ 4/10', 'dolor', '<=', 4]], ev: [] }, { n: 'Carga progresiva', t: 'Irritabilidad moderada', s: null, lv: 2, ob: ['Fuerza y rango'], ca: '3×8–12', x: ['aer3'], cr: [D3], ev: [] }, { n: 'Retorno a la actividad', t: 'Irritabilidad baja', s: null, lv: 3, ob: ['Tarea meta'], ca: '3×6–10', x: ['de3', 'hl15'], cr: [D2], ev: [] }] });
const PAT = Object.fromEntries(PATS.map(x => [x.id, x]));

/* ---------- Rutinas para la casa y sesiones en el centro: se generan desde las fases ---------- */
const CASA_RUT = [], CEN_RUT = [], OBJS = ['Fase 1', 'Fase 2', 'Fase 3', 'Fase 4', 'Fase 5', 'Fase 6'];
const fxId = e => Array.isArray(e) ? e[0] : e;
PATS.filter(p => p.id !== 'otra').forEach(p => p.f.forEach((f, i) => {
  const home = f.x.map(fxId).filter(id => typeof CASA !== 'undefined' && CASA[id]);
  const cr = f.cr.map(c => Array.isArray(c) ? c[0] : c).join('; ');
  if (home.length) CASA_RUT.push({ id: p.id + '-f' + (i + 1), pat: p.id, obj: 'Fase ' + (i + 1), n: `Fase ${i + 1}: ${f.n}`, lv: [f.lv, f.lv], x: home.map(id => ({ id, d: '', o: '' })), fr: CASA_FREC[f.lv <= 1 ? 0 : 2], du: CASA_DUR[f.lv <= 1 ? 0 : 1], in: CASA_INT[f.lv <= 1 ? 3 : 2], es: ['d', 'r'], ez: { d: [0, 3] }, sg: true, rs: f.lv >= 2, no: '', pc: 'Avanza cuando: ' + cr + '.', up: p.f[i + 1] ? p.id + '-f' + (i + 2) : '', dn: i ? p.id + '-f' + i : '', nota: f.ca + (f.ev && f.ev.length ? '. Evita: ' + f.ev.join('; ').toLowerCase() : '') + '.' });
  const by = {}; f.x.forEach(e => { const id = fxId(e), x = typeof EX !== 'undefined' && EX.find(z => z.id === id); if (x) (by[x.dom] = by[x.dom] || []).push({ ex: id }); });
  CEN_RUT.push({ id: 'c-' + p.id + '-f' + (i + 1), pat: p.id, obj: 'Fase ' + (i + 1), n: `Fase ${i + 1}: ${f.n}`, lv: [f.lv, f.lv], dur: 45, b: Object.entries(by).map(([d, x]) => ({ t: typeof DOMS !== 'undefined' ? DOMS[d] : d, x })), nota: f.ca + '. Avanza cuando: ' + cr + '.' });
}));
