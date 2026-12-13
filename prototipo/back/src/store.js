// Estado del backend en memoria, sembrado con los mismos datos ficticios que la demo.
// En producción esto sería una base de datos; aquí se reinicia con el contenedor.
'use strict';
const crypto = require('node:crypto');
const C = require('./core.js');
const A = require('./anomalias.js');
const { createCroma } = require('./croma.js');
const { createClickHouse, CONSULTAS } = require('./clickhouse.js');
const { createBitacora } = require('./bitacora.js');

const SEED = 2026;
const GIVERS_ALL = [...C.GIVERS, 'Frutas del Valle', 'Ferretería El Tornillo', 'Fundación Manos Unidas', 'Cooperativa Solidaria del Eje', 'Una persona donante'];
const AMOUNTS = { 'Kit de mercancía': 'Kit de $ 800.000', 'Capital semilla': '$ 1.500.000', 'Espacio de venta temporal': '3 meses', 'Herramientas de trabajo': 'Kit de herramientas' };
// Valor en pesos para la analítica (datos sintéticos). Los apoyos en especie sin precio cuentan 0.
const VALOR_COP = { 'Kit de mercancía': 800000, 'Capital semilla': 1500000, 'Espacio de venta temporal': 0, 'Herramientas de trabajo': 0 };
const REPORT_LIMIT = 3;
const REPORT_CATS = ['En mi sector nadie ha recibido', 'Conozco a alguien que no está registrado', 'Esta colecta parece falsa', 'Me cobraron por un apoyo', 'Dicen que me entregaron y no me llegó', 'Se lo dieron a alguien que no es comerciante afectado', 'Otra cosa'];

// Las fechas que se muestran van en hora de Colombia (UTC-5, sin horario de verano): a las 7 p. m. ya es «mañana» en UTC.
const TZ = 'America/Bogota';
const diaCO = ts => new Date(ts).toLocaleDateString('en-CA', { timeZone: TZ });
const today = () => diaCO(Date.now());
const mask = id => (id ? id.slice(0, 1) + '•••••' + id.slice(-4) : '');
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
function codeFor(id, pre) {
  const h = crypto.createHash('sha256').update(id).digest();
  return `${pre}-${[0, 1, 2, 3].map(i => LETTERS[h[i] % LETTERS.length]).join('')}-${10 + (h[4] % 90)}`;
}

// Código público de una constancia (LG-XXXX-XXXX): es la llave de la página «Sigue tu apoyo», así que no
// se puede deducir del orden de las entregas. 31 símbolos ^ 8 ≈ 8,5·10^11 combinaciones.
const ALFABETO_COD = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const formatoCodigo = ch => `LG-${ch.slice(0, 4)}-${ch.slice(4)}`;
// Entregas sembradas: HMAC del identificador con un secreto del servidor (estables si se fija LLEGO_CODIGOS_SECRETO).
const codigoSembrado = (secreto, id) => { const h = crypto.createHmac('sha256', secreto).update('apoyo|' + id).digest(); return formatoCodigo(Array.from({ length: 8 }, (_, i) => ALFABETO_COD[h[i] % ALFABETO_COD.length]).join('')); };
// Entregas nuevas: aleatorio criptográfico, sin repetir ninguno existente.
function codigoNuevo(st) {
  for (;;) {
    const c = formatoCodigo(Array.from({ length: 8 }, () => ALFABETO_COD[crypto.randomInt(ALFABETO_COD.length)]).join(''));
    if (!st.deliveries.some(d => d.code === c)) return c;
  }
}

function createStore(opts = {}) {
  const gen = C.generate(SEED);
  const r = C.rng(SEED + 1);
  const records = gen.records.map(({ _pid, ...x }) => x);
  const secretoCodigos = opts.secretoCodigos || process.env.LLEGO_CODIGOS_SECRETO || crypto.randomBytes(32);
  const st = { secretoCodigos, records, deliveries: [], reports: [], access: [], reportsByClient: new Map(), seq: 0, programas: C.PROGRAMS.map(p => ({ ...p })), croma: opts.croma || createCroma(), ch: opts.clickhouse || createClickHouse(), bit: opts.bitacora || createBitacora(), eventos: [] };
  // Entregas históricas: parte confirmadas, parte sin confirmar y algunas en disputa.
  const { persons } = C.crossMatch(records);
  for (const p of persons) {
    if (r() >= 0.38) continue;
    const support = C.SUPPORTS[Math.floor(r() * C.SUPPORTS.length)];
    const giver = r() < 0.6 ? `Alcaldía de ${p.city}` : C.GIVERS[3 + Math.floor(r() * 3)];
    const v = r();
    addDelivery(st, { rid: p.records[0], support, giver, city: p.city, place: p.zone, confirm: v < 0.55 ? 'si' : v < 0.62 ? 'disputa' : null, date: '2026-11-' + String(1 + Math.floor(r() * 28)).padStart(2, '0') });
  }
  refresh(st);
  // Caso dorado: anomalías sembradas a propósito que el detector debe encontrar.
  const g = A.sembrarCasos(st.persons, { hoy: today() });
  st.records.push(...g.records);
  g.deliveries.forEach(d => addDelivery(st, d));
  st.esperado = g.esperado;
  refresh(st);
  // Historial de eventos para la analítica: una entrega y, si aplica, su confirmación o disputa.
  for (const d of st.deliveries) {
    const ts = Date.parse(d.date + 'T15:00:00Z');
    const base = { ciudad: d.city, lugar: d.place, fuente: d.giver, apoyo: d.support, persona: st.ridToUid[d.rid], valor_cop: VALOR_COP[d.support] };
    st.eventos.push({ ...base, ts, tipo: 'entrega' });
    if (d.confirm === 'si') st.eventos.push({ ...base, ts: ts + 36e5, tipo: 'confirmacion' });
    if (d.confirm === 'disputa') st.eventos.push({ ...base, ts: ts + 864e5, tipo: 'disputa', valor_cop: 0 });
  }
  // Bitácora del proceso: el historial entra en orden de tiempo, encadenado.
  const actos = [];
  for (const d of st.deliveries) {
    const ts = Date.parse(d.date + 'T15:00:00Z');
    actos.push([ts, 'entrega', actoEntrega(d)]);
    if (d.confirm === 'si') actos.push([ts + 36e5, 'confirmacion', { entrega: d.id, metodo: 'código LLEGÓ' }]);
    if (d.confirm === 'disputa') actos.push([ts + 864e5, 'disputa', { entrega: d.id }]);
  }
  actos.sort((a, b) => a[0] - b[0]).forEach(([ts, tipo, datos]) => st.bit.agregar(tipo, datos, ts));
  // Apoyo de ejemplo para probar «Sigue tu apoyo» sin tener que hacer una entrega: una entrega sembrada,
  // confirmada, con cédula vigente y sin repetir, que ya está en la bitácora y entra en el primer sello.
  const ds = dels(st);
  const ej = ds.find(d => d.confirm === 'si' && d.status !== 'anulada' && !ds.some(x => x.id !== d.id && x.uid === d.uid && x.support === d.support)
    && st.persons.some(p => p.uid === d.uid && (r => r.found && r.status !== 'DECEASED')(A.simularRegistraduria(p.id))));
  st.ejemploId = ej ? ej.id : null;
  return st;
}

// Cada acción queda como evento en memoria y, si está configurado, en ClickHouse.
function emitir(st, e) {
  const ev = { ts: Date.now(), ...e };
  st.eventos.push(ev);
  if (st.eventos.length > 50000) st.eventos.splice(0, st.eventos.length - 50000);
  st.ch.registrar(ev);
}
// Lo que la bitácora guarda de una entrega: el acto, no la persona.
const actoEntrega = d => ({ entrega: d.id, fuente: d.giver, apoyo: d.support, ciudad: d.city, valor_cop: VALOR_COP[d.support] || 0 });
const evDel = (st, d, tipo, extra = {}) => emitir(st, { tipo, ciudad: d.city, lugar: d.place, fuente: d.giver, apoyo: d.support, persona: st.ridToUid[d.rid], valor_cop: VALOR_COP[d.support], ...extra });

function addDelivery(st, d, vivo = false) {
  const id = 'E' + (++st.seq);
  const del = { id, code: vivo ? codigoNuevo(st) : codigoSembrado(st.secretoCodigos, id), status: 'entregada', amount: AMOUNTS[d.support], date: today(), ...d };
  st.deliveries.push(del);
  return del;
}

// Recalcula el registro único (personas y a quién pertenece cada registro).
function refresh(st) {
  const res = C.crossMatch(st.records);
  st.persons = res.persons;
  st.ridToUid = {};
  st.review = res.review;
  res.persons.forEach(p => p.records.forEach(x => (st.ridToUid[x] = p.uid)));
}
const dels = st => st.deliveries.map(d => ({ ...d, uid: st.ridToUid[d.rid] }));

// ---------- operaciones ----------
function publico(st) {
  const base = C.publicAggregates(st.persons, dels(st), st.reports);
  const scan = C.privacyScan(base, st.records);
  return { ...base, verificacion_privacidad: { cedulas: scan.cedulas, nombres: scan.names, grupos_pequenos_expuestos: scan.small } };
}

// La fuente solo sabe si ya tiene un apoyo de ese tipo: sí o no. Nunca de quién.
function consulta(st, { cedula, tipo, fuente, lugar }) {
  const ced = C.digits(cedula);
  if (!ced || !C.SUPPORTS.includes(tipo) || !fuente) return { error: 'Faltan la cédula, el tipo de apoyo o la fuente.', status: 400 };
  const r = C.lookup(st.persons, ced);
  let out;
  if (r.kind === 'found') {
    const chk = C.checkDelivery(dels(st), r.person.uid, tipo, 'same');
    out = { resultado: chk.level === 'block' ? 'si' : 'no', puede_recibir: chk.level !== 'block' };
  } else if (r.kind === 'near') out = { resultado: 'revisar_cedula', mensaje: 'Hay una cédula registrada a un dígito de distancia. Compárala con el documento físico.' };
  else out = { resultado: 'no_registrada', mensaje: 'No está en el registro. Puede pedir su registro con autorización; un funcionario lo valida.' };
  st.access.unshift({ ts: Date.now(), fuente, lugar: lugar || '', cedula: mask(ced), resultado: out.resultado });
  st.access.length = Math.min(st.access.length, 500);
  emitir(st, { tipo: 'consulta', fuente, lugar: lugar || '', apoyo: tipo, resultado: out.resultado, ciudad: r.kind === 'found' ? r.person.city : '', persona: r.kind === 'found' ? r.person.uid : '' });
  return out;
}

// Registrar una entrega genera un código LLEGÓ de un solo uso que recibe el comerciante.
async function entregar(st, { cedula, tipo, fuente, lugar }, demo) {
  const ced = C.digits(cedula);
  const r = C.lookup(st.persons, ced);
  if (r.kind !== 'found') return { error: 'La cédula no está en el registro.', status: 404 };
  if (!C.SUPPORTS.includes(tipo) || !fuente) return { error: 'Faltan el tipo de apoyo o la fuente.', status: 400 };
  const chk = C.checkDelivery(dels(st), r.person.uid, tipo, 'same');
  if (chk.level === 'block') { emitir(st, { tipo: 'duplicado_evitado', ciudad: r.person.city, lugar: lugar || '', fuente, apoyo: tipo, persona: r.person.uid, valor_cop: VALOR_COP[tipo] }); st.bit.agregar('duplicado_evitado', { fuente, apoyo: tipo, ciudad: r.person.city }); return { error: 'Ya tiene un apoyo de este tipo. Quedó registrado como duplicado evitado.', status: 409 }; }
  // Antes de entregar se verifica la cédula: una cédula cancelada por muerte no recibe.
  const v = await st.croma.verificarCedula(ced);
  if (v.estado === 'fallecida') { emitir(st, { tipo: 'cedula_bloqueada', ciudad: r.person.city, lugar: lugar || '', fuente, apoyo: tipo, persona: r.person.uid, resultado: 'fallecida' }); st.bit.agregar('cedula_bloqueada', { fuente, apoyo: tipo, ciudad: r.person.city, motivo: 'Registraduría: cancelada por muerte' }); }
  if (v.estado === 'fallecida') return { error: 'La Registraduría reporta esta cédula como cancelada por muerte. Un funcionario debe revisar el caso.', status: 409, verificacion: v };
  return crearEntrega(st, r.person, { tipo, fuente, lugar }, { modo: st.croma.modo, estado: v.estado, fuente: v.fuente }, demo);
}

// Alta de la entrega con su código LLEGÓ y su acto en la bitácora (compartida por la entrega real y la espejo de la demo).
function crearEntrega(st, person, { tipo, fuente, lugar }, verif, demo) {
  const del = addDelivery(st, { rid: person.records[0], support: tipo, giver: fuente, city: person.city, place: lugar || person.zone, confirm: null }, true);
  del.otp = String(crypto.randomInt(1000, 10000));
  del.otpTries = 0;
  del.verif = verif;
  evDel(st, del, 'entrega');
  st.bit.agregar('entrega', actoEntrega(del));
  // En producción el código sale por WhatsApp o SMS y nunca en esta respuesta.
  return { id: del.id, constancia: del.code, estado: 'pendiente_codigo', ...(demo ? { codigo_demo: del.otp } : {}) };
}

// Solo demo: la página simula sus propias entregas en el navegador; esta ruta las refleja en la API para que
// tengan constancia, bitácora y sello reales. No recibe cédula: usa a una persona del registro de la API en esa
// ciudad que aún pueda recibir ese apoyo (no se manda ningún dato personal desde el navegador).
function entregarEspejo(st, { tipo, fuente, ciudad, lugar }, demo) {
  if (!demo) return { error: 'Solo en modo demo.', status: 403 };
  const f = String(fuente || '').trim().slice(0, 80);
  if (!C.SUPPORTS.includes(tipo) || !f || !C.CITIES.includes(ciudad)) return { error: 'Faltan el tipo de apoyo, la fuente o la ciudad.', status: 400 };
  const ds = dels(st);
  const libres = st.persons.filter(p => p.city === ciudad && C.checkDelivery(ds, p.uid, tipo, 'same').level !== 'block' && A.simularRegistraduria(p.id).status !== 'DECEASED');
  const p = libres.find(x => !ds.some(d => d.uid === x.uid)) || libres[0];
  if (!p) return { error: 'No hay a quién reflejar esta entrega en la API.', status: 409 };
  return crearEntrega(st, p, { tipo, fuente: f, lugar: String(lugar || '').slice(0, 80) }, { modo: 'simulado', estado: 'vigente', fuente: 'Registraduría (simulada)' }, demo);
}

function confirmar(st, id, codigo) {
  const del = st.deliveries.find(x => x.id === id);
  if (!del || !del.otp) return { error: 'No hay una entrega esperando código con ese identificador.', status: 404 };
  if (del.otpTries >= 5) return { error: 'Demasiados intentos. La entrega queda sin confirmar.', status: 429 };
  if (String(codigo || '').trim() !== del.otp) { del.otpTries++; return { error: 'El código no coincide.', status: 422 }; }
  del.confirm = 'si'; delete del.otp;
  evDel(st, del, 'confirmacion');
  st.bit.agregar('confirmacion', { entrega: del.id, metodo: 'código LLEGÓ' });
  return { id: del.id, constancia: del.code, estado: 'confirmada' };
}
function sinConfirmar(st, id) {
  const del = st.deliveries.find(x => x.id === id);
  if (!del) return { error: 'No existe esa entrega.', status: 404 };
  delete del.otp;
  evDel(st, del, 'sin_confirmar', { valor_cop: 0 });
  st.bit.agregar('sin_confirmar', { entrega: del.id });
  return { id: del.id, constancia: del.code, estado: 'sin_confirmar' };
}
// El comerciante dice que no le llegó: sale del conteo público hasta que un funcionario resuelva.
function disputar(st, id) {
  const del = st.deliveries.find(x => x.id === id);
  if (!del || del.status === 'anulada') return { error: 'No existe esa entrega.', status: 404 };
  if (del.confirm === 'si') return { error: 'Esa entrega ya se confirmó con código.', status: 409 };
  del.confirm = 'disputa';
  evDel(st, del, 'disputa', { valor_cop: 0 });
  st.bit.agregar('disputa', { entrega: del.id });
  return { id: del.id, estado: 'en_disputa' };
}

// Inscripción por un canal (SMS): crea el registro, lo cruza con lo que hay y devuelve
// el seguimiento LG-…. Si la cédula ya existe o es muy parecida, no duplica.
function inscribir(st, { id, name, city, zone, activity, damage, channel }) {
  const ced = C.digits(id);
  const nombre = String(name || '').trim().slice(0, 120);
  const ciudad = C.CITIES.includes(city) ? city : '';
  if (!ced || ced.length < 6 || !nombre || !ciudad) return { error: 'Faltan la cédula, el nombre o la ciudad.', status: 400 };
  const r = C.lookup(st.persons, ced);
  if (r.kind === 'found' || r.kind === 'near') {
    const p = r.kind === 'found' ? r.person : r.candidates[0];
    return { duplicado: true, posible: r.kind === 'near', seguimiento: 'LG-' + p.uid.slice(1), uid: p.uid };
  }
  st.seqSms = (st.seqSms || 0) + 1;
  const rec = { rid: `R-sms-${st.seqSms}-${Date.now().toString(36)}`, source: channel || 'Inscripción por SMS', id: ced, name: nombre, city: ciudad, zone: C.ZONES[ciudad].includes(zone) ? zone : C.ZONES[ciudad][0], activity: String(activity || '').trim().slice(0, 80) || 'Comercio', damage: C.DAMAGE.includes(damage) ? damage : C.DAMAGE[0] };
  st.records.push(rec);
  refresh(st);
  const uid = st.ridToUid[rec.rid];
  const p = st.persons.find(x => x.uid === uid);
  emitir(st, { tipo: 'inscripcion', ciudad, lugar: rec.zone, persona: uid });
  st.bit.agregar('inscripcion', { ciudad, canal: rec.source });
  return { seguimiento: 'LG-' + uid.slice(1), uid, nueva_persona: p ? p.records.length === 1 : true };
}

// Código de la entrega de ejemplo (solo el código: ni persona ni punto de entrega).
function apoyoEjemplo(st) {
  const d = st.deliveries.find(x => x.id === st.ejemploId);
  return d ? { constancia: d.code } : { error: 'No hay un apoyo de ejemplo disponible.', status: 404 };
}

const ESTADO = d => (d.status === 'anulada' ? 'anulada' : d.confirm === 'si' ? 'confirmada' : d.confirm === 'disputa' ? 'en_disputa' : 'sin_confirmar');
// Verificación pública de una constancia: sin datos personales. Se arma campo por campo (nunca se copia la
// entrega entera: lleva el código LLEGÓ, el punto exacto de entrega y la referencia al registro de la persona).
function constancia(st, code, { selloMin = 30 } = {}) {
  const del = st.deliveries.find(x => x.code === String(code || '').toUpperCase().trim());
  if (!del) return { error: 'No encontramos esa constancia.', status: 404 };
  const actos = st.bit.eventos.filter(e => e.datos && e.datos.entrega === del.id);
  const entrega = actos.find(e => e.tipo === 'entrega');
  const ultimoDe = tipos => [...actos].reverse().find(e => tipos.includes(e.tipo));
  const estado = ESTADO(del);
  const ref = e => (e ? { acto: e.n, huella: e.hash, fecha: e.ts } : { acto: null, huella: null, fecha: null });
  const sellarPor = n => { const s = n && st.bit.sellos.find(x => x.hasta >= n); return s ? st.bit.publicoSello(s) : null; };
  const sello = sellarPor((actos[actos.length - 1] || {}).n);

  // Paso 2: la cédula pasa por la Registraduría antes de entregar. Las entregas sembradas no pasaron por
  // ese camino: se muestran con la verificación simulada de la demo, dicho tal cual.
  const persona = st.persons.find(p => p.records.includes(del.rid));
  const sembrada = !del.verif;
  let v = del.verif;
  if (!v && persona) { const r = A.simularRegistraduria(persona.id); v = { modo: 'simulado', estado: r.found === false ? 'no_encontrada' : r.status === 'DECEASED' ? 'fallecida' : 'vigente', fuente: 'Registraduría (simulada)' }; }
  v = v || { modo: 'simulado', estado: 'por_confirmar', fuente: 'Registraduría (simulada)' };
  const real = v.modo === 'real';
  const sim = real ? '' : ' Es una verificación simulada con datos ficticios' + (sembrada ? ' (entrega sembrada en la demo).' : '.');
  const pasoCedula = v.estado === 'vigente' ? { estado: 'hecho', detalle: `Cédula vigente en la ${v.fuente}.${sim}` }
    : v.estado === 'fallecida' ? { estado: 'alerta', detalle: `La ${v.fuente} reporta la cédula como cancelada por muerte: un funcionario debe revisar el caso.${sim}` }
    : { estado: 'pendiente', detalle: `La ${v.fuente} no dio una respuesta firme (${String(v.estado).replace(/_/g, ' ')}); la verificación queda por confirmar.${sim}` };

  // Paso 3: ¿hay otra entrega del mismo apoyo a la misma persona? Se calcula con el estado de hoy.
  const uid = st.ridToUid[del.rid];
  const repetidas = dels(st).filter(x => x.id !== del.id && x.uid === uid && x.support === del.support && x.status !== 'anulada').length;

  // Paso 5: lo que dijo el comerciante, tal cual está.
  const decisivo = ultimoDe(['confirmacion', 'sin_confirmar', 'disputa', 'resolucion']);
  const paso5 = estado === 'confirmada' ? { estado: 'hecho', detalle: 'El comerciante confirmó que le llegó con su código LLEGÓ.' }
    : estado === 'en_disputa' ? { estado: 'alerta', detalle: 'El comerciante dijo que no le llegó. Un funcionario lo revisa y mientras tanto no cuenta en el tablero público.' }
    : estado === 'anulada' ? { estado: 'alerta', detalle: 'Un funcionario anuló esta entrega después de revisar una disputa.' }
    : { estado: 'pendiente', detalle: 'Sin confirmar: todavía no consta que el comerciante dictara su código LLEGÓ.' };

  // Paso 6: nunca se marca «confirmado en Bitcoin»; la API no consulta la cadena, solo sabe si el calendario aceptó el sello.
  const paso6 = !sello ? { estado: 'pendiente', detalle: `Todavía no hay un sello que cubra estos actos. La bitácora se sella cada ${selloMin} minutos si hubo actos nuevos: la huella se agrupa en el próximo sello y se envía a OpenTimestamps, que la ancla en Bitcoin.` }
    : sello.estado === 'pendiente_bitcoin' ? { estado: 'pendiente', detalle: `La huella ya se envió a OpenTimestamps en el sello ${sello.i}; Bitcoin la confirma en unas horas. Esta página no consulta la cadena de Bitcoin: hasta entonces el sello sirve para comprobar que nadie lo cambió, pero aún no tiene la prueba de Bitcoin.` }
    : { estado: 'pendiente', detalle: `El sello ${sello.i} quedó guardado solo en el servidor: OpenTimestamps no respondió. Se reintenta en el próximo sello (cada ${selloMin} minutos si hay actos nuevos) y todavía no hay prueba de Bitcoin.` };

  const pasos = [
    { id: 'inscrito', titulo: 'Inscrito en el registro único', estado: 'hecho', detalle: 'El comercio está en el registro único de Manizales, Pereira y Cali. La entrega solo se registra si ya estaba inscrito.', ...ref(entrega) },
    { id: 'cedula', titulo: 'Cédula verificada en la Registraduría', ...pasoCedula, ...ref(entrega) },
    { id: 'cruce', titulo: 'Cruzado sin duplicados', ...(repetidas ? { estado: 'alerta', detalle: 'Hay otra entrega del mismo apoyo a la misma persona; un funcionario lo revisa.' } : { estado: 'hecho', detalle: 'Se cruzó con las listas de las tres ciudades: no tenía otro apoyo igual.' }), ...ref(entrega) },
    { id: 'entregado', titulo: 'Entregado', ...(del.status === 'anulada' ? { estado: 'alerta', detalle: 'Entrega anulada por un funcionario.' } : { estado: 'hecho', detalle: `${del.support}${del.amount ? ' · ' + del.amount : ''} · ${del.giver} · ${del.city}.` }), ...ref(entrega) },
    { id: 'confirmado', titulo: 'Confirmado por el comerciante', ...paso5, ...ref(decisivo) },
    { id: 'sellado', titulo: 'Sellado en Bitcoin', ...paso6, ...ref(actos[actos.length - 1]) }
  ];
  return { constancia: del.code, tipo: del.support, monto: del.amount || null, fuente: del.giver, ciudad: del.city, fecha: del.date, estado, pasos, sello,
    bitacora: entrega ? { acto: entrega.n, huella: entrega.hash, sello: sellarPor(entrega.n) } : null };
}

function reportar(st, { categoria, ciudad, comuna, texto }, client) {
  if (!REPORT_CATS.includes(categoria) || !C.CITIES.includes(ciudad)) return { error: 'Categoría o ciudad no válida.', status: 400 };
  const key = client + '|' + today();
  const n = st.reportsByClient.get(key) || 0;
  if (n >= REPORT_LIMIT) return { error: `Cada dispositivo puede enviar hasta ${REPORT_LIMIT} reportes al día.`, status: 429 };
  st.reportsByClient.set(key, n + 1);
  const id = 'R' + (st.reports.length + 1);
  const rep = { id, code: codeFor(id + Date.now(), 'RP'), category: categoria, city: ciudad, zone: C.ZONES[ciudad].includes(comuna) ? comuna : '', text: String(texto || '').slice(0, 600), status: 'Recibido', date: today() };
  st.reports.push(rep);
  emitir(st, { tipo: 'reporte', ciudad: ciudad, lugar: rep.zone, resultado: categoria });
  return { codigo: rep.code, estado: rep.status };
}

// ---------- vistas de funcionarios (requieren token) ----------
function auditoria(st) {
  const day = Date.now() - 864e5, by = {};
  st.access.filter(a => a.ts > day).forEach(a => { by[a.fuente] = (by[a.fuente] || 0) + 1; });
  const alertas = Object.entries(by).map(([fuente, consultas]) => ({ fuente, consultas, entregas_hoy: st.deliveries.filter(d => d.giver === fuente && d.date === today()).length }))
    .filter(x => x.consultas >= 6 && x.entregas_hoy < x.consultas / 3);
  return { consultas: st.access.slice(0, 100), alertas_consultas_sin_entrega: alertas };
}
function disputas(st) {
  return dels(st).filter(d => d.confirm === 'disputa' && d.status !== 'anulada').map(d => ({ id: d.id, constancia: d.code, tipo: d.support, fuente: d.giver, ciudad: d.city, lugar: d.place, fecha: d.date }));
}
function resolver(st, id, decision) {
  const del = st.deliveries.find(x => x.id === id);
  if (!del || del.confirm !== 'disputa') return { error: 'Esa entrega no está en disputa.', status: 404 };
  if (decision === 'entregada') del.confirm = null;
  else if (decision === 'anular') del.status = 'anulada';
  else return { error: 'La decisión debe ser «entregada» o «anular».', status: 400 };
  st.bit.agregar('resolucion', { entrega: del.id, decision });
  return { id: del.id, estado: ESTADO(del) };
}
function reportesPorComuna(st) {
  const g = {};
  st.reports.forEach(r => { const k = r.city + (r.zone ? ' · ' + r.zone : ''); g[k] = (g[k] || 0) + 1; });
  return Object.entries(g).map(([zona, reportes]) => ({ zona, reportes })).sort((a, b) => b.reportes - a.reportes);
}

// ---------- anomalías, verificaciones y programas ----------
function anomalias(st) {
  const programa = st.programas.find(p => p.estado === 'Activo');
  const items = A.detectar({ persons: st.persons, records: st.records, deliveries: dels(st), access: st.access.map(a => ({ ...a, who: a.fuente })), reports: st.reports, review: st.review, programa });
  return { resumen: A.resumen(items), caso_dorado: A.evaluarCasos(items, st.esperado, st.ridToUid), anomalias: items.slice(0, 100) };
}
async function verificarCedula(st, cedula) { return st.croma.verificarCedula(cedula); }
async function verificarNit(st, nit) { return st.croma.verificarNit(nit); }
function crearPrograma(st, b) {
  const nombre = String(b.nombre || '').trim().slice(0, 120);
  const territorios = (Array.isArray(b.territorios) ? b.territorios : []).map(x => String(x).trim()).filter(Boolean).slice(0, 50);
  const apoyos = (Array.isArray(b.apoyos) ? b.apoyos : []).map(x => String(x).trim()).filter(Boolean).slice(0, 20);
  if (!nombre || !territorios.length || !apoyos.length) return { error: 'El programa necesita nombre, al menos un territorio y un tipo de apoyo.', status: 400 };
  const p = { id: 'p-' + (st.programas.length + 1), nombre, tipo: String(b.tipo || 'Programa social').slice(0, 40), poblacion: String(b.poblacion || '').slice(0, 80), territorios, apoyos, regla: b.regla === 'any' ? 'any' : 'same', corte: /^\d{4}-\d{2}-\d{2}$/.test(b.corte || '') ? b.corte : today(), estado: 'Borrador' };
  st.programas.push(p);
  st.bit.agregar('programa_creado', { programa: p.id, nombre: p.nombre, territorios: p.territorios.join(', ') });
  return p;
}

// Analítica: en ClickHouse si está configurado; si no, la misma respuesta calculada en memoria.
async function analitica(st, contratos = []) {
  let falla = null;
  if (st.ch.activo) {
    try {
      const [por_ciudad, por_fuente, por_dia, contratado_vs_confirmado] = await Promise.all(Object.values(CONSULTAS).map(q => st.ch.consultar(q)));
      return { motor: 'clickhouse', por_ciudad, por_fuente, por_dia, contratado_vs_confirmado, envio: st.ch.stats() };
    } catch (e) { falla = e.message; /* cae a memoria */ }
  }
  const ev = st.eventos, num = x => Number(x || 0);
  const agrupar = (key, f) => { const m = new Map(); for (const e of ev) { const k = key(e); if (!k) continue; if (!m.has(k)) m.set(k, []); m.get(k).push(e); } return [...m].map(([k, xs]) => f(k, xs)); };
  const cnt = (xs, t) => xs.filter(e => e.tipo === t).length;
  const sum = (xs, t) => xs.filter(e => e.tipo === t).reduce((a, e) => a + num(e.valor_cop), 0);
  const por_ciudad = agrupar(e => e.ciudad, (ciudad, xs) => ({ ciudad, entregas: cnt(xs, 'entrega'), confirmadas: cnt(xs, 'confirmacion'), disputas: cnt(xs, 'disputa'), duplicados_evitados: cnt(xs, 'duplicado_evitado'), valor_entregado: sum(xs, 'entrega'), valor_confirmado: sum(xs, 'confirmacion') })).sort((a, b) => a.ciudad.localeCompare(b.ciudad));
  const por_fuente = agrupar(e => e.fuente, (fuente, xs) => { const n = cnt(xs, 'entrega'), c = cnt(xs, 'confirmacion'); return { fuente, entregas: n, confirmadas: c, pct_confirmado: Math.round(1000 * c / Math.max(n, 1)) / 10 }; }).filter(x => x.entregas >= C.MIN_CELL).sort((a, b) => b.entregas - a.entregas).slice(0, 20);
  const desde = Date.now() - 60 * 864e5;
  const por_dia = agrupar(e => (e.ts >= desde ? diaCO(e.ts) : ''), (dia, xs) => ({ dia, entregas: cnt(xs, 'entrega'), confirmadas: cnt(xs, 'confirmacion') })).sort((a, b) => a.dia.localeCompare(b.dia));
  const contr = {}; contratos.forEach(c => (contr[c.ciudad] = (contr[c.ciudad] || 0) + c.valor));
  const contratado_vs_confirmado = Object.entries(contr).map(([ciudad, contratado]) => ({ ciudad, contratado, confirmado: (por_ciudad.find(x => x.ciudad === ciudad) || {}).valor_confirmado || 0 })).sort((a, b) => b.contratado - a.contratado);
  return { motor: 'memoria', ...(falla ? { error_clickhouse: falla } : {}), por_ciudad, por_fuente, por_dia, contratado_vs_confirmado, envio: st.ch.stats() };
}

// ---------- bitácora pública ----------
function bitacora(st) {
  const b = st.bit;
  const ult = b.sellos[b.sellos.length - 1];
  const porTipo = {};
  b.eventos.forEach(e => (porTipo[e.tipo] = (porTipo[e.tipo] || 0) + 1));
  return { total: b.eventos.length, por_tipo: porTipo, verificacion: b.verificar(), ultimo_sello: b.publicoSello(ult), sellos: b.sellos.map(b.publicoSello).reverse().slice(0, 20), sin_sellar: b.eventos.length - (ult ? ult.hasta : 0), ultimos: b.eventos.slice(-12).reverse(), alteracion_demo: b.alterado() ? b.alterado().n : null };
}

// ---------- datos abiertos (CSV y JSON) ----------
// CSV para hojas de cálculo: BOM UTF-8 (Excel muestra las tildes), coma como separador, CRLF y comillas
// dobladas. Un texto que empieza con = + - @ se antecede con una comilla simple para que la hoja no lo ejecute.
function csv(columnas, filas) {
  const celda = v => {
    if (v == null) return '';
    let t = String(v);
    if (typeof v === 'string' && /^[=+\-@\t\r]/.test(t)) t = "'" + t;
    return /[",\r\n]|^\s|\s$/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  };
  return '\uFEFF' + [columnas, ...filas.map(f => columnas.map(c => f[c]))].map(r => r.map(celda).join(',')).join('\r\n') + '\r\n';
}
// El tablero agregado en filas largas: seccion, ciudad, entidad, tipo_apoyo, indicador, valor.
function tableroFilas(pub) {
  const f = [];
  const fila = (seccion, ciudad, entidad, tipo_apoyo, indicador, valor) => f.push({ seccion, ciudad, entidad, tipo_apoyo, indicador, valor });
  for (const [k, v] of Object.entries(pub.totales)) fila('totales', '', '', '', k, v);
  for (const x of pub.por_ciudad) for (const k of ['comercios_registrados', 'con_apoyo', 'sin_apoyo', 'cobertura_pct']) fila('por_ciudad', x.ciudad, '', '', k, x[k]);
  for (const x of pub.por_tipo) fila('por_tipo', x.ciudad, '', x.tipo_apoyo, 'entregas', x.entregas);
  for (const x of pub.por_entidad) for (const k of ['entregas', 'confirmadas_con_codigo', 'en_disputa']) fila('por_entidad', '', x.entidad, '', k, x[k]);
  for (const [k, v] of Object.entries(pub.verificacion_privacidad)) fila('verificacion_privacidad', '', '', '', k, v);
  return f;
}
const TABLERO_COLS = ['seccion', 'ciudad', 'entidad', 'tipo_apoyo', 'indicador', 'valor'];
const BITACORA_COLS = ['n', 'fecha', 'tipo', 'entrega', 'fuente', 'apoyo', 'ciudad', 'valor_cop', 'datos_json', 'huella_anterior', 'huella'];
function bitacoraFilas(st) {
  return st.bit.eventos.map(e => ({ n: e.n, fecha: e.ts, tipo: e.tipo, entrega: e.datos.entrega, fuente: e.datos.fuente, apoyo: e.datos.apoyo, ciudad: e.datos.ciudad, valor_cop: e.datos.valor_cop, datos_json: JSON.stringify(e.datos), huella_anterior: e.prev, huella: e.hash }));
}
// Devuelve { tipo, nombre, cuerpo } para /api/abiertos/<que>.<formato>.
function abiertos(st, que, formato) {
  const json = formato === 'json';
  if (que === 'tablero') { const pub = publico(st); return { nombre: 'llego-tablero.' + formato, cuerpo: json ? JSON.stringify(pub, null, 2) : csv(TABLERO_COLS, tableroFilas(pub)) }; }
  return { nombre: 'llego-bitacora.' + formato, cuerpo: json ? JSON.stringify({ genesis: '0'.repeat(64), eventos: st.bit.eventos }, null, 2) : csv(BITACORA_COLS, bitacoraFilas(st)) };
}

module.exports = { csv, apoyoEjemplo, diaCO, entregarEspejo, abiertos, bitacora, analitica, VALOR_COP, anomalias, verificarCedula, verificarNit, crearPrograma, createStore, publico, consulta, inscribir, entregar, confirmar, sinConfirmar, disputar, constancia, reportar, auditoria, disputas, resolver, reportesPorComuna, REPORT_CATS, GIVERS_ALL };
