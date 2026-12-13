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

const today = () => new Date().toISOString().slice(0, 10);
const mask = id => (id ? id.slice(0, 1) + '•••••' + id.slice(-4) : '');
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
function codeFor(id, pre) {
  const h = crypto.createHash('sha256').update(id).digest();
  return `${pre}-${[0, 1, 2, 3].map(i => LETTERS[h[i] % LETTERS.length]).join('')}-${10 + (h[4] % 90)}`;
}

function createStore(opts = {}) {
  const gen = C.generate(SEED);
  const r = C.rng(SEED + 1);
  const records = gen.records.map(({ _pid, ...x }) => x);
  const st = { records, deliveries: [], reports: [], access: [], reportsByClient: new Map(), seq: 0, programas: C.PROGRAMS.map(p => ({ ...p })), croma: opts.croma || createCroma(), ch: opts.clickhouse || createClickHouse(), bit: opts.bitacora || createBitacora(), eventos: [] };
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

function addDelivery(st, d) {
  const id = 'E' + (++st.seq);
  const del = { id, code: codeFor(id + SEED, 'LG'), status: 'entregada', amount: AMOUNTS[d.support], date: today(), ...d };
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
  const del = addDelivery(st, { rid: r.person.records[0], support: tipo, giver: fuente, city: r.person.city, place: lugar || r.person.zone, confirm: null });
  del.otp = String(crypto.randomInt(1000, 10000));
  del.otpTries = 0;
  evDel(st, del, 'entrega');
  st.bit.agregar('entrega', actoEntrega(del));
  // En producción el código sale por WhatsApp o SMS y nunca en esta respuesta.
  return { id: del.id, constancia: del.code, estado: 'pendiente_codigo', ...(demo ? { codigo_demo: del.otp } : {}) };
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

const ESTADO = d => (d.status === 'anulada' ? 'anulada' : d.confirm === 'si' ? 'confirmada' : d.confirm === 'disputa' ? 'en_disputa' : 'sin_confirmar');
// Verificación pública de una constancia: sin datos personales.
function constancia(st, code) {
  const del = st.deliveries.find(x => x.code === String(code || '').toUpperCase().trim());
  if (!del) return { error: 'No encontramos esa constancia.', status: 404 };
  const acto = st.bit.eventos.find(e => e.tipo === 'entrega' && e.datos.entrega === del.id);
  const sello = acto && st.bit.sellos.find(x => x.hasta >= acto.n);
  return { constancia: del.code, tipo: del.support, fuente: del.giver, ciudad: del.city, fecha: del.date, estado: ESTADO(del),
    bitacora: acto ? { acto: acto.n, huella: acto.hash, sello: sello ? st.bit.publicoSello(sello) : null } : null };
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
  const por_dia = agrupar(e => (e.ts >= desde ? new Date(e.ts).toISOString().slice(0, 10) : ''), (dia, xs) => ({ dia, entregas: cnt(xs, 'entrega'), confirmadas: cnt(xs, 'confirmacion') })).sort((a, b) => a.dia.localeCompare(b.dia));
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

module.exports = { bitacora, analitica, VALOR_COP, anomalias, verificarCedula, verificarNit, crearPrograma, createStore, publico, consulta, inscribir, entregar, confirmar, sinConfirmar, disputar, constancia, reportar, auditoria, disputas, resolver, reportesPorComuna, REPORT_CATS, GIVERS_ALL };
