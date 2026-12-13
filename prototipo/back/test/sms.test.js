// Pruebas del canal SMS. Nada sale a la red telefónica: proveedor simulado o stub de fetch.
'use strict';
process.env.SMS_SECRET = 'secreto-prueba-sms';
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const C = require('../src/core.js');
const S = require('../src/store.js');
const SMS = require('../src/sms.js');

const TEL = i => '30000000' + String(i).padStart(2, '0');
const tmpBudget = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'llego-sms-')), 'b.json');
const nuevoSms = (env = {}) => SMS.createSms({ store: S.createStore(), env: { SMS_SECRET: 's', SMS_BUDGET_FILE: tmpBudget(), ...env } });
const corta = r => { assert.ok(r.respuesta.length > 0 && r.respuesta.length <= 160, `respuesta de ${r.respuesta.length}: ${r.respuesta}`); };

test('mensaje combinado de bienvenida: GSM-7 intacto y en un solo SMS', () => {
  const t = SMS.mensajes.consent;
  assert.equal(SMS.gsm7(t), t);
  assert.ok(SMS.gsm7(t).length <= 160, `largo ${t.length}`);
  assert.match(t, /Ley 1581/); assert.match(t, /1 Manizales 2 Pereira 3 Cali/);
});

test('«2» o NO tras HOLA: sin autorización, sin inscripción y sin sesión', async () => {
  for (const no of ['2', 'NO']) {
    const st = S.createStore();
    const sms = SMS.createSms({ store: st, env: { SMS_SECRET: 's', SMS_BUDGET_FILE: tmpBudget() } });
    const n0 = st.records.length;
    const tel = TEL(no === '2' ? 40 : 41);
    await sms.procesar({ de: tel, texto: 'HOLA' });
    const r = await sms.procesar({ de: tel, texto: no });
    assert.match(r.respuesta, /Sin su autorizacion/); corta(r);
    assert.equal(st.records.length, n0);
    assert.match((await sms.procesar({ de: tel, texto: 'ESTADO' })).respuesta, /Ley 1581/); // sesión borrada
  }
});

test('gsm7: quita tildes y recorta a 160', () => {
  assert.equal(SMS.gsm7('áéíóú ñ Ñ'), 'aeiou n N');
  assert.equal(SMS.gsm7('Hola € 😀'), 'Hola ? ?');
  assert.equal(SMS.gsm7('x'.repeat(200)).length, 160);
});

test('firma: acepta hex, base64 y sha256=; rechaza lo demás', () => {
  const raw = Buffer.from('{"from":"3001112233","message":"HOLA"}');
  const hex = crypto.createHmac('sha256', 's3cr3to').update(raw).digest('hex');
  const b64 = Buffer.from(hex, 'hex').toString('base64');
  assert.equal(SMS.verificarFirma(raw, hex, 's3cr3to'), true);
  assert.equal(SMS.verificarFirma(raw, b64, 's3cr3to'), true);
  assert.equal(SMS.verificarFirma(raw, 'sha256=' + hex, 's3cr3to'), true);
  assert.equal(SMS.verificarFirma(raw, '0'.repeat(64), 's3cr3to'), false);
  assert.equal(SMS.verificarFirma(raw, hex, 'otro'), false);
  assert.equal(SMS.verificarFirma(raw, '', 's3cr3to'), false);
  assert.equal(SMS.verificarFirma(raw, hex, ''), false);
});

test('extractor: plano y anidado', () => {
  assert.deepEqual(SMS.extraer({ from: '3001', message: 'HOLA', id: 'a' }), { de: '3001', texto: 'HOLA', id: 'a' });
  assert.deepEqual(SMS.extraer({ data: { msisdn: '+573002', text: 'ESTADO', messageId: 'b' } }), { de: '+573002', texto: 'ESTADO', id: 'b' });
  assert.deepEqual(SMS.extraer({ message: { sender: '3003', body: 'X' } }), { de: '3003', texto: 'X', id: '' });
  assert.deepEqual(SMS.extraer(null), { de: '', texto: '', id: '' });
});

test('inscripción corta en 3 respuestas y queda en el registro', async () => {
  const st = S.createStore();
  const sms = SMS.createSms({ store: st, env: { SMS_SECRET: 's', SMS_BUDGET_FILE: tmpBudget() } });
  const n0 = st.records.length, b0 = st.bit.eventos.length;
  const r1 = await sms.procesar({ de: TEL(1), texto: 'HOLA' });
  assert.match(r1.respuesta, /prueba/); assert.match(r1.respuesta, /Ley 1581/); assert.match(r1.respuesta, /cedula, nombre, ciudad/); corta(r1);
  const r3 = await sms.procesar({ de: TEL(1), texto: '3101234567, Rosa Perez, 3' });
  assert.match(r3.respuesta, /Que vende/); corta(r3);
  const r4 = await sms.procesar({ de: TEL(1), texto: 'arepas, 3' });
  assert.match(r4.respuesta, /Listo\. Seguimiento LG-/); corta(r4);
  assert.equal(st.records.length, n0 + 1);
  const rec = st.records[st.records.length - 1];
  assert.equal(rec.source, 'Inscripción por SMS');
  assert.equal(rec.city, 'Cali');
  assert.equal(rec.damage, 'Perdí mercancía y puesto');
  assert.equal(r4.respuesta.match(/LG-[0-9A-Za-z-]+/)[0], 'LG-' + st.ridToUid[rec.rid].slice(1));
  assert.equal(st.bit.eventos.slice(b0).map(e => e.tipo).join(','), 'inscripcion');
  assert.equal(r4.enviado, false); // simulado: no envía ni gasta
});

test('cédula ajena (existente o parecida): sin seguimiento, ESTADO ni NO sobre esa persona', async () => {
  const st = S.createStore();
  const sms = SMS.createSms({ store: st, env: { SMS_SECRET: 's', SMS_BUDGET_FILE: tmpBudget() } });
  const n0 = st.records.length, disp0 = st.deliveries.filter(d => d.confirm === 'disputa').length;
  const ced = st.records[0].id;
  const flujo = (t, tel) => sms.procesar({ de: tel, texto: t });
  for (const [tel, c] of [[TEL(2), ced], [TEL(3), C.typoId(C.rng(7), ced)]]) {
    await flujo('HOLA', tel);
    const r = await flujo(`${c}, Otro Nombre, 1`, tel);
    assert.match(r.respuesta, /ya esta inscrita/); corta(r);
    assert.doesNotMatch(r.respuesta, /LG-/);
    assert.equal(st.records.length, n0);
    // La sesión se borró: ESTADO o NO vuelven a pedir consentimiento, no tocan a la persona.
    assert.match((await flujo('ESTADO', tel)).respuesta, /Ley 1581/);
    assert.match((await flujo('NO', tel)).respuesta, /Ley 1581|autorizacion/);
  }
  assert.equal(st.deliveries.filter(d => d.confirm === 'disputa').length, disp0);
});

test('cédula propia: quien inscribió vuelve a ver su seguimiento; otro número no', async () => {
  const st = S.createStore();
  const sms = SMS.createSms({ store: st, env: { SMS_SECRET: 's', SMS_BUDGET_FILE: tmpBudget() } });
  // Simulador: sin deduplicación, así se puede repetir «1».
  const flujo = async (t, tel = 'SIM-dueno') => (await sms.procesar({ de: tel, texto: t, simular: true })).respuesta;
  await flujo('HOLA'); await flujo('3109990001, Luis Gomez, 2');
  await flujo('jugos, 2');
  await flujo('BAJA'); await flujo('INICIO');
  const r = await flujo('3109990001, Luis Gomez, 2');
  assert.match(r, /Ya esta registrado\. Seguimiento LG-/); corta({ respuesta: r });
  await flujo('HOLA', 'SIM-otro');
  assert.match(await flujo('3109990001, Luis Gomez, 2', 'SIM-otro'), /ya esta inscrita/);
});

test('ESTADO, REPORTAR, AYUDA y BAJA (con reingreso por HOLA)', async () => {
  const sms = nuevoSms();
  const flujo = async t => (await sms.procesar({ de: TEL(4), texto: t })).respuesta;
  await flujo('HOLA');
  await flujo('3101234568, Luis Gomez, 2'); await flujo('jugos, 2');
  assert.match(await flujo('ESTADO'), /Aun no tiene apoyos\. Su seguimiento es LG-/);
  assert.match(await flujo('REPORTAR me cobraron por el kit'), /reporte RP-/);
  assert.match(await flujo('AYUDA'), /Responda: 1 Ver mi apoyo/);
  assert.match(await flujo('BAJA'), /No le enviaremos mas mensajes/);
  assert.equal(await flujo('ESTADO'), ''); // de baja: no responde
  assert.match(await flujo('INICIO'), /Ley 1581/); // INICIO reabre (HOLA idéntico caería en idempotencia)
});

test('código de 4 dígitos confirma y NO abre disputa', async () => {
  const st = S.createStore();
  const sms = SMS.createSms({ store: st, env: { SMS_SECRET: 's', SMS_BUDGET_FILE: tmpBudget() } });
  const flujo = async t => (await sms.procesar({ de: TEL(5), texto: t })).respuesta;
  await flujo('HOLA');
  await flujo('3101234569, Ana Ruiz, 1'); await flujo('flores, 1');
  const e = await S.entregar(st, { cedula: '3101234569', tipo: 'Kit de mercancía', fuente: 'Alcaldía de Manizales' }, true);
  assert.ok(e.id, JSON.stringify(e));
  assert.match(await flujo('0000'), /no coincide/);
  assert.match(await flujo(e.codigo_demo), new RegExp(`Entrega confirmada \\(${e.constancia}\\)`));
  const e2 = await S.entregar(st, { cedula: '3101234569', tipo: 'Capital semilla', fuente: 'Alcaldía de Manizales' }, true);
  assert.match(await flujo('NO'), /quedo en revision/);
  assert.equal(st.deliveries.find(d => d.id === e2.id).confirm, 'disputa');
});

test('idempotencia: el mismo id no se procesa dos veces', async () => {
  const sms = nuevoSms();
  const r1 = await sms.procesar({ de: TEL(6), texto: 'HOLA', id: 'm-1' });
  const r2 = await sms.procesar({ de: TEL(6), texto: 'HOLA', id: 'm-1' });
  assert.match(r1.respuesta, /Ley 1581/);
  assert.equal(r2.respuesta, '');
  assert.equal(r2.duplicado, true);
});

test('simulador: sesiones separadas por id completo y de los números reales', async () => {
  const sms = nuevoSms();
  const sim = (de, texto) => sms.procesar({ de, texto, simular: true });
  assert.match((await sim('SIM-Wabcdefg', 'HOLA')).respuesta, /Ley 1581/);
  assert.match((await sim('SIM-', 'HOLA')).respuesta, /Ley 1581/);
  assert.equal((await sim('', 'HOLA')).respuesta, '');
  // Mismos dígitos, ids distintos: no comparten sesión.
  await sim('SIM-Wa1b2', 'HOLA');
  assert.match((await sim('SIM-Wx1y2z', 'HOLA')).respuesta, /Ley 1581/);
  assert.match((await sim('SIM-Wa1b2', 'AYUDA')).respuesta, /Envie los 3 datos/);
  // Un id simulado numérico no toca la sesión del teléfono real.
  await sms.procesar({ de: '3001234567', texto: 'HOLA' });
  assert.match((await sim('3001234567', 'HOLA')).respuesta, /Ley 1581/);
  assert.match((await sms.procesar({ de: '3001234567', texto: 'AYUDA' })).respuesta, /Envie los 3 datos/);
});

test('simulador: repetir ESTADO responde siempre; real sin id solo ignora dentro de la ventana', async () => {
  const sms = nuevoSms();
  const sim = t => sms.procesar({ de: 'SIM-abc', texto: t, simular: true });
  await sim('HOLA'); await sim('3109990002, Ana Ruiz, 1'); await sim('flores, 1');
  assert.match((await sim('ESTADO')).respuesta, /Aun no tiene apoyos/);
  assert.match((await sim('ESTADO')).respuesta, /Aun no tiene apoyos/);
  const r1 = await sms.procesar({ de: TEL(30), texto: 'HOLA' });
  const r2 = await sms.procesar({ de: TEL(30), texto: 'HOLA' });
  assert.match(r1.respuesta, /Ley 1581/);
  assert.equal(r2.duplicado, true);
  const mockNow = Date.now; Date.now = () => mockNow() + 3 * 60 * 1000;
  try { assert.match((await sms.procesar({ de: TEL(30), texto: 'HOLA' })).respuesta, /Envie los 3 datos|Ley 1581/); } finally { Date.now = mockNow; }
});

test('venta: «arepas» y luego «1» completa la inscripción', async () => {
  const st = S.createStore();
  const sms = SMS.createSms({ store: st, env: { SMS_SECRET: 's', SMS_BUDGET_FILE: tmpBudget() } });
  const flujo = async t => (await sms.procesar({ de: TEL(31), texto: t, simular: true })).respuesta;
  const n0 = st.records.length;
  await flujo('HOLA'); await flujo('3109990003, Rosa Perez, 3');
  assert.match(await flujo('arepas'), /Que le paso/);
  assert.match(await flujo('1'), /Listo\. Seguimiento LG-/);
  assert.equal(st.records.length, n0 + 1);
  const rec = st.records[st.records.length - 1];
  assert.equal(rec.damage, 'Perdí el puesto o local');
});

test('límite de 20 entrantes por hora por número', async () => {
  const sms = nuevoSms();
  let ultimo;
  for (let i = 0; i < 21; i++) ultimo = await sms.procesar({ de: TEL(7), texto: i === 0 ? 'HOLA' : i === 1 ? '3101234570, Ana Ruiz, 1' : i === 2 ? 'flores, 1' : 'ESTADO', id: 'e' + i });
  assert.equal(ultimo.respuesta, '');
  assert.equal(ultimo.motivo, 'limite_entrantes');
});

test('tope por número y global: no envía, persiste el contador y sobrevive al reinicio', async () => {
  const calls = [];
  const fetchOk = async (url, o) => { calls.push({ url, o }); return { ok: true }; };
  const file = tmpBudget();
  const env = { SMS_SECRET: 's', SMS_PROVIDER: 'infinireach', SMS_SEND_URL: 'https://sms.test/enviar', SMS_API_TOKEN: 'TOK', SMS_BUDGET_FILE: file, SMS_BUDGET_MAX: '3', SMS_MAX_PER_NUMBER: '1' };
  const sms = SMS.createSms({ store: S.createStore(), env, fetchImpl: fetchOk });
  const a = await sms.enviar('3001112233', 'uno');
  assert.equal(a.enviado, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://sms.test/enviar');
  assert.equal(calls[0].o.headers.Authorization, 'Bearer TOK');
  assert.deepEqual(JSON.parse(calls[0].o.body), { to: '+573001112233', text: 'uno' });
  const a2 = await sms.enviar('3001112233', 'dos');
  assert.equal(a2.enviado, false); assert.equal(a2.motivo, 'tope_numero');
  await sms.enviar('3002223344', 'x'); await sms.enviar('3003334455', 'y');
  const g = await sms.enviar('3004445566', 'z');
  assert.equal(g.enviado, false); assert.equal(g.motivo, 'presupuesto_global');
  assert.equal(calls.length, 3);
  // El contador quedó en disco y otra instancia lo retoma.
  assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).usados, 3);
  const sms2 = SMS.createSms({ store: S.createStore(), env, fetchImpl: fetchOk });
  assert.deepEqual(sms2.presupuesto(), { usados: 3, maximo: 3, restantes: 0 });
  // Sin presupuesto igual hay respuesta (el webhook responde 200), pero no sale.
  const r = await sms2.procesar({ de: TEL(8), texto: 'HOLA' });
  assert.match(r.respuesta, /Ley 1581/);
  assert.equal(r.enviado, false);
  assert.equal(r.motivo, 'presupuesto_global');
});

test('cuota: se reserva antes del fetch y no se devuelve si el envío falla', async () => {
  const file = tmpBudget();
  const env = { SMS_SECRET: 's', SMS_PROVIDER: 'infinireach', SMS_SEND_URL: 'https://sms.test/e', SMS_API_TOKEN: 'T', SMS_BUDGET_FILE: file };
  const sms = SMS.createSms({ store: S.createStore(), env, fetchImpl: async () => { throw new Error('timeout'); } });
  const e = await sms.enviar('3001112233', 'uno');
  assert.equal(e.enviado, false);
  assert.equal(sms.presupuesto().usados, 1);
  assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).usados, 1);
  const sms5 = SMS.createSms({ store: S.createStore(), env: { ...env, SMS_BUDGET_FILE: tmpBudget() }, fetchImpl: async () => ({ ok: false, status: 503 }) });
  await sms5.enviar('3001112233', 'uno');
  assert.equal(sms5.presupuesto().usados, 1);
});

test('clientIp: cf-connecting-ip solo con CONFIAR_CF_IP=1', () => {
  const L = require('../src/login.js');
  const req = { headers: { 'cf-connecting-ip': '198.51.100.7', 'x-forwarded-for': 'falso, 8.8.8.8' }, socket: { remoteAddress: '10.0.0.1' } };
  const antes = process.env.CONFIAR_CF_IP;
  try {
    delete process.env.CONFIAR_CF_IP;
    assert.equal(L.clientIp(req), '8.8.8.8');
    process.env.CONFIAR_CF_IP = '1';
    assert.equal(L.clientIp(req), '198.51.100.7');
  } finally { if (antes === undefined) delete process.env.CONFIAR_CF_IP; else process.env.CONFIAR_CF_IP = antes; }
});

test('enviarCodigo: un SMS y sesión lista para confirmar', async () => {
  const calls = [];
  const sms = SMS.createSms({ store: S.createStore(), env: { SMS_SECRET: 's', SMS_PROVIDER: 'infinireach', SMS_SEND_URL: 'https://sms.test/e', SMS_API_TOKEN: 'T', SMS_BUDGET_FILE: tmpBudget() }, fetchImpl: async (u, o) => { calls.push(o); return { ok: true }; } });
  const e = await sms.enviarCodigo('3009998877', '4821', { uid: 'U0001', entregaId: 'E1', ciudad: 'Cali' });
  assert.equal(e.enviado, true);
  assert.equal(calls.length, 1);
  assert.match(JSON.parse(calls[0].body).text, /4821/);
  assert.deepEqual(sms.presupuesto(), { usados: 1, maximo: 85, restantes: 84 });
});

test('e164: normaliza celulares colombianos y rechaza lo inválido', () => {
  assert.equal(SMS.e164('3001234567'), '+573001234567');
  assert.equal(SMS.e164('573001234567'), '+573001234567');
  assert.equal(SMS.e164('+57 300 123 4567'), '+573001234567');
  assert.equal(SMS.e164('+573001234567'), '+573001234567');
  assert.equal(SMS.e164('12345'), '');
  assert.equal(SMS.e164(''), '');
  assert.equal(SMS.e164(undefined), '');
});

const PLANTILLA_IR = '{"to":"{to}","from":"+573046737700","channel":"sms","message":"{text}"}';

test('enviarCodigo: el «to» es E.164 y el cuerpo con la plantilla de InfiniReach es JSON válido', async () => {
  const calls = [];
  const sms = SMS.createSms({ store: S.createStore(), env: { SMS_SECRET: 's', SMS_PROVIDER: 'infinireach', SMS_SEND_URL: 'https://sms.test/e', SMS_API_TOKEN: 'T', SMS_SEND_BODY: PLANTILLA_IR, SMS_BUDGET_FILE: tmpBudget() }, fetchImpl: async (u, o) => { calls.push(o); return { ok: true }; } });
  for (const n of ['3001234567', '573001234567', '+573001234567']) await sms.enviarCodigo(n, '4821', { uid: 'U0001', entregaId: 'E1', ciudad: 'Cali' });
  assert.equal(calls.length, 3);
  for (const c of calls) {
    const j = JSON.parse(c.body);
    assert.equal(j.to, '+573001234567'); assert.equal(j.from, '+573046737700'); assert.equal(j.channel, 'sms');
    assert.match(j.message, /4821/);
  }
  const mala = await sms.enviarCodigo('12345', '4821', { uid: 'U0001' });
  assert.deepEqual([mala.enviado, mala.motivo], [false, 'numero_invalido']);
  assert.equal(calls.length, 3);
});

test('flujo cruzado: código enviado a 3001234567 se confirma desde +573001234567', async () => {
  const st = S.createStore();
  const sms = SMS.createSms({ store: st, env: { SMS_SECRET: 's', SMS_BUDGET_FILE: tmpBudget() } });
  const flujo = async (de, t) => (await sms.procesar({ de, texto: t })).respuesta;
  await flujo(TEL(7), 'HOLA');
  await flujo(TEL(7), '3101234570, Ana Ruiz, 1'); await flujo(TEL(7), 'flores, 1');
  const e = await S.entregar(st, { cedula: '3101234570', tipo: 'Kit de mercancía', fuente: 'Alcaldía de Manizales' }, true);
  assert.ok(e.id, JSON.stringify(e));
  const uid = st.ridToUid[st.deliveries.find(d => d.id === e.id).rid];
  await sms.enviarCodigo('3001234567', e.codigo_demo, { uid, entregaId: e.id, ciudad: 'Manizales' });
  assert.match(await flujo('+573001234567', e.codigo_demo), new RegExp(`Entrega confirmada \\(${e.constancia}\\)`));
});

// Rutas HTTP con el servidor real. El proveedor es InfiniReach pero el fetch hacia https://sms.test/ está
// interceptado (nada sale a la red); los demás fetch (a 127.0.0.1) pasan al fetch real.
Object.assign(process.env, { SMS_PROVIDER: 'infinireach', SMS_SEND_URL: 'https://sms.test/enviar', SMS_API_TOKEN: 'T', SMS_BUDGET_FILE: tmpBudget() });
const fetchReal = globalThis.fetch;
const envios = [];
let proveedor = async () => ({ ok: true, status: 200 });
globalThis.fetch = (url, o) => {
  if (String(url).startsWith('https://sms.test/')) { envios.push(JSON.parse(o.body)); return proveedor(url, o); }
  return fetchReal(url, o);
};
const espera = ms => new Promise(r => setTimeout(r, ms));
const { server } = require('../src/server.js');
const SECRETO = 'secreto-prueba-sms';
const firmar = raw => crypto.createHmac('sha256', SECRETO).update(raw).digest('hex');
let base;
test.before(() => new Promise(r => server.listen(0, () => { base = `http://127.0.0.1:${server.address().port}`; r(); })));
test.after(() => new Promise(r => server.close(r)));

test('ruta entrante: 200 con firma válida, 401 sin ella', async () => {
  const body = JSON.stringify({ from: '3001234567', message: 'HOLA', id: 'w-1' });
  const ok = await fetch(base + '/api/sms/entrante', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Webhook-Signature': firmar(body) }, body });
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).ok, true);
  const body2 = JSON.stringify({ from: '3001234567', message: 'HOLA', id: 'w-2' });
  const b64 = await fetch(base + '/api/sms/entrante', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Webhook-Signature': Buffer.from(firmar(body2), 'hex').toString('base64') }, body: body2 });
  assert.equal(b64.status, 200);
  const mala = await fetch(base + '/api/sms/entrante', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Webhook-Signature': '0'.repeat(64) }, body });
  assert.equal(mala.status, 401);
  const sin = await fetch(base + '/api/sms/entrante', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
  assert.equal(sin.status, 401);
});

test('ruta simulado: responde sin gastar; presupuesto exige sesión', async () => {
  const s = await fetch(base + '/api/sms/simulado', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ de: 'navegador1', texto: 'HOLA' }) });
  assert.equal(s.status, 200);
  assert.match((await s.json()).respuesta, /Ley 1581/);
  const p0 = await fetch(base + '/api/sms/presupuesto');
  assert.equal(p0.status, 401);
  const l = await fetch(base + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ usuario: 'jurado', clave: 'Llego2026' }) });
  const tok = (await l.json()).token;
  const p = await fetch(base + '/api/sms/presupuesto', { headers: { Authorization: 'Bearer ' + tok } });
  assert.equal(p.status, 200);
  const pj = await p.json();
  assert.equal(pj.maximo, 85);
  assert.equal(pj.restantes, 85 - pj.usados);
});

test('webhook: responde 200 de inmediato aunque el proveedor tarde o no conteste', async () => {
  envios.length = 0;
  proveedor = () => new Promise(() => {}); // nunca resuelve
  try {
    const body = JSON.stringify({ from: '3001230001', message: 'HOLA', id: 'lento-1' });
    const t0 = Date.now();
    const r = await fetchReal(base + '/api/sms/entrante', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Webhook-Signature': firmar(body) }, body });
    assert.equal(r.status, 200);
    assert.deepEqual(await r.json(), { ok: true, recibido: true });
    assert.ok(Date.now() - t0 < 1000, 'debe responder sin esperar al proveedor');
    await espera(50);
    assert.equal(envios.length, 1); // el envío sí se lanzó en segundo plano
    const vacio = JSON.stringify({ from: '3001230001' });
    const ig = await fetchReal(base + '/api/sms/entrante', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Webhook-Signature': firmar(vacio) }, body: vacio });
    assert.deepEqual(await ig.json(), { ok: true, ignorado: true });
  } finally { proveedor = async () => ({ ok: true, status: 200 }); }
});

test('webhook: el mismo messageId reintentado mientras el primero envía produce un solo envío', async () => {
  envios.length = 0;
  proveedor = async () => { await espera(300); return { ok: true, status: 200 }; };
  try {
    const body = JSON.stringify({ from: '3001230002', message: 'HOLA', id: 'reintento-1' });
    const pedir = () => fetchReal(base + '/api/sms/entrante', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Webhook-Signature': firmar(body) }, body });
    const a = await pedir();
    await espera(50); // el primer envío sigue en curso
    const b = await pedir();
    assert.equal(a.status, 200); assert.equal(b.status, 200);
    await espera(500);
    assert.equal(envios.length, 1);
  } finally { proveedor = async () => ({ ok: true, status: 200 }); }
});

// La guía de la plata entra por el canal «whatsapp» de procesar. En esta rama el texto de salida aún pasa por
// el recorte de SMS (160), así que aquí se comprueba el inicio de cada respuesta; la prueba de más abajo
// comprueba el texto completo cuando está el adaptador de WhatsApp (Kapso).
const asesorFalso = preguntas => ({ responder: async (cliente, { mensaje, contexto }) => { preguntas.push({ cliente, mensaje, contexto }); return { respuesta: 'Respuesta de la IA.', motor: 'claude' }; } });

test('guía de la plata en el motor de mensajes: PLATA, datos, reparto, IA, comandos y salida', async () => {
  const preguntas = [];
  const sms = SMS.createSms({ store: S.createStore(), env: { SMS_SECRET: 's', SMS_BUDGET_FILE: tmpBudget() }, asesor: asesorFalso(preguntas) });
  const di = async t => (await sms.procesar({ de: 'SIM-plata', texto: t, simular: true, canal: 'whatsapp' })).respuesta;
  // Antes de inscribirse, PLATA no abre la guía.
  await di('HOLA');
  assert.doesNotMatch(await di('PLATA'), /Te ayudo a pensar/);
  await di('1'); await di('3109876543'); await di('Rosa Perez'); await di('3'); await di('arepas'); assert.match(await di('3'), /Listo, Rosa/);
  assert.match(await di('ayuda'), /Guía: qué hacer con la plata/);
  assert.match(await di('plata'), /^Te ayudo a pensar qué hacer con la plata del apoyo/);
  assert.match(await di('800 mil'), /^Anotado: \$ 800\.000\./);
  assert.match(await di('1'), /^¿Tienes deudas/);
  assert.match(await di('1'), /^Un ejemplo de cómo repartir \$ 800\.000/);
  assert.deepEqual(preguntas[0].contexto, { monto: 800000, prioridad: 'surtir', gotaAGota: true, tieneDeudas: true, completo: true });
  assert.match(preguntas[0].cliente, /^guia:/);
  assert.match(await di('me conviene un préstamo?'), /^Respuesta de la IA\.\n\nRecuerda: es una guía/);
  assert.equal(preguntas.length, 2);
  // ESTADO saca de la guía y responde el comando; PLATA empieza de nuevo; salir devuelve los comandos.
  assert.doesNotMatch(await di('estado'), /Respuesta de la IA/);
  assert.match(await di('plata'), /^Te ayudo a pensar/);
  assert.match(await di('salir'), /^Listo\. Cuando quieras volver[\s\S]*1\. Ver en qué va mi apoyo/);
  assert.match(await di('hola'), /1\. Ver en qué va mi apoyo/);
  assert.equal(preguntas.length, 2);
});

test('guía de la plata: por SMS no se abre y remite a WhatsApp', async () => {
  const sms = nuevoSms();
  const di = async t => (await sms.procesar({ de: 'SIM-sms', texto: t, simular: true })).respuesta;
  await di('HOLA'); await di('3105554433, Ana Gil, 1'); await di('jugos, 1');
  assert.match(await di('PLATA'), /esta en WhatsApp/);
  assert.match(await di('2'), /esta en WhatsApp/);
  assert.match(await di('ayuda'), /Responda: 1 Ver mi apoyo/);
});

test('guía de la plata por WhatsApp (Kapso): el texto sale completo, con el reparto y la respuesta de la IA', { skip: typeof SMS.extraerKapso !== 'function' && 'requiere el adaptador de WhatsApp (rama feat/whatsapp-kapso)' }, async () => {
  const salientes = [], preguntas = [];
  const fetchImpl = async (url, opts) => { salientes.push(JSON.parse(opts.body).text.body); return { ok: true, status: 200, json: async () => ({ messages: [{ id: 'wamid.x' }] }), text: async () => '' }; };
  const sms = SMS.createSms({ store: S.createStore(), fetchImpl, asesor: asesorFalso(preguntas), env: { SMS_SECRET: 's', SMS_BUDGET_FILE: tmpBudget(), KAPSO_API_KEY: 'k', KAPSO_PHONE_NUMBER_ID: '123' } });
  let n = 0;
  const di = async t => { await sms.procesar({ de: '573001112233', texto: t, id: 'k' + (n++), canal: 'whatsapp' }); return salientes[salientes.length - 1]; };
  await di('HOLA'); await di('3107778899, Luz Mora, 2'); await di('empanadas'); await di('1');
  const inicio = await di('PLATA');
  assert.match(inicio, /no una asesoría/); assert.match(inicio, /¿Cuánta plata recibiste\?/);
  await di('recibí 800 mil y debo un gota a gota');
  const plan = await di('quiero surtir');
  assert.match(plan, /Mercancía y puesto: \$ 400\.000 \(50 %\)/);
  assert.match(plan, /Respuesta de la IA\./);
  assert.match(plan, /Por ejemplo: «¿Cómo salgo del gota a gota\?»/);
  assert.ok(plan.length < 4096, 'cabe en un mensaje de WhatsApp');
});
