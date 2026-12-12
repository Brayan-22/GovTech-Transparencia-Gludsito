// Estado del backend en memoria, sembrado con los mismos datos ficticios que la demo.
// En producción esto sería una base de datos; aquí se reinicia con el contenedor.
'use strict';
const crypto = require('node:crypto');
const C = require('./core.js');
const A = require('./anomalias.js');
const { createCroma } = require('./croma.js');

const SEED = 2026;
const GIVERS_ALL = [...C.GIVERS, 'Frutas del Valle', 'Ferretería El Tornillo', 'Fundación Manos Unidas', 'Cooperativa Solidaria del Eje', 'Una persona donante'];
const AMOUNTS = { 'Kit de mercancía': 'Kit de $ 800.000', 'Capital semilla': '$ 1.500.000', 'Espacio de venta temporal': '3 meses', 'Herramientas de trabajo': 'Kit de herramientas' };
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
  const st = { records, deliveries: [], reports: [], access: [], reportsByClient: new Map(), seq: 0, programas: C.PROGRAMS.map(p => ({ ...p })), croma: opts.croma || createCroma() };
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
  return st;
}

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
  return out;
}

// Registrar una entrega genera un código LLEGÓ de un solo uso que recibe el comerciante.
async function entregar(st, { cedula, tipo, fuente, lugar }, demo) {
  const ced = C.digits(cedula);
  const r = C.lookup(st.persons, ced);
  if (r.kind !== 'found') return { error: 'La cédula no está en el registro.', status: 404 };
  if (!C.SUPPORTS.includes(tipo) || !fuente) return { error: 'Faltan el tipo de apoyo o la fuente.', status: 400 };
  const chk = C.checkDelivery(dels(st), r.person.uid, tipo, 'same');
  if (chk.level === 'block') return { error: 'Ya tiene un apoyo de este tipo. Quedó registrado como duplicado evitado.', status: 409 };
  // Antes de entregar se verifica la cédula: una cédula cancelada por muerte no recibe.
  const v = await st.croma.verificarCedula(ced);
  if (v.estado === 'fallecida') return { error: 'La Registraduría reporta esta cédula como cancelada por muerte. Un funcionario debe revisar el caso.', status: 409, verificacion: v };
  const del = addDelivery(st, { rid: r.person.records[0], support: tipo, giver: fuente, city: r.person.city, place: lugar || r.person.zone, confirm: null });
  del.otp = String(crypto.randomInt(1000, 10000));
  del.otpTries = 0;
  // En producción el código sale por WhatsApp o SMS y nunca en esta respuesta.
  return { id: del.id, constancia: del.code, estado: 'pendiente_codigo', ...(demo ? { codigo_demo: del.otp } : {}) };
}

function confirmar(st, id, codigo) {
  const del = st.deliveries.find(x => x.id === id);
  if (!del || !del.otp) return { error: 'No hay una entrega esperando código con ese identificador.', status: 404 };
  if (del.otpTries >= 5) return { error: 'Demasiados intentos. La entrega queda sin confirmar.', status: 429 };
  if (String(codigo || '').trim() !== del.otp) { del.otpTries++; return { error: 'El código no coincide.', status: 422 }; }
  del.confirm = 'si'; delete del.otp;
  return { id: del.id, constancia: del.code, estado: 'confirmada' };
}
function sinConfirmar(st, id) {
  const del = st.deliveries.find(x => x.id === id);
  if (!del) return { error: 'No existe esa entrega.', status: 404 };
  delete del.otp;
  return { id: del.id, constancia: del.code, estado: 'sin_confirmar' };
}
// El comerciante dice que no le llegó: sale del conteo público hasta que un funcionario resuelva.
function disputar(st, id) {
  const del = st.deliveries.find(x => x.id === id);
  if (!del || del.status === 'anulada') return { error: 'No existe esa entrega.', status: 404 };
  if (del.confirm === 'si') return { error: 'Esa entrega ya se confirmó con código.', status: 409 };
  del.confirm = 'disputa';
  return { id: del.id, estado: 'en_disputa' };
}

const ESTADO = d => (d.status === 'anulada' ? 'anulada' : d.confirm === 'si' ? 'confirmada' : d.confirm === 'disputa' ? 'en_disputa' : 'sin_confirmar');
// Verificación pública de una constancia: sin datos personales.
function constancia(st, code) {
  const del = st.deliveries.find(x => x.code === String(code || '').toUpperCase().trim());
  if (!del) return { error: 'No encontramos esa constancia.', status: 404 };
  return { constancia: del.code, tipo: del.support, fuente: del.giver, ciudad: del.city, fecha: del.date, estado: ESTADO(del) };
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
  return p;
}

module.exports = { anomalias, verificarCedula, verificarNit, crearPrograma, createStore, publico, consulta, entregar, confirmar, sinConfirmar, disputar, constancia, reportar, auditoria, disputas, resolver, reportesPorComuna, REPORT_CATS, GIVERS_ALL };
