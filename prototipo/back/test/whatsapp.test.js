// Pruebas del canal WhatsApp (Kapso). Nada sale a la red: stub de fetch.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const S = require('../src/store.js');
const SMS = require('../src/sms.js');

const tmpBudget = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'llego-wa-')), 'b.json');
const TEL = '573000000077';
function nuevo(env = {}) {
  const enviados = [];
  const fetchImpl = async (url, opts) => { enviados.push({ url, opts, body: JSON.parse(opts.body) }); return { ok: true, status: 200 }; };
  const st = S.createStore();
  const sms = SMS.createSms({ store: st, fetchImpl, env: { SMS_SECRET: 's', SMS_BUDGET_FILE: tmpBudget(), KAPSO_API_KEY: 'llave-prueba', KAPSO_PHONE_NUMBER_ID: '123', ...env } });
  return { st, sms, enviados };
}
const wa = (sms, texto, id) => sms.procesar({ de: TEL, texto, id, canal: 'whatsapp' });

test('extraerKapso: mensaje suelto, lote y descarta salientes o sin texto', () => {
  const uno = { message: { id: 'wamid.1', type: 'text', from: TEL, text: { body: 'HOLA' }, kapso: { direction: 'inbound' } }, conversation: { phone_number: TEL } };
  assert.deepEqual(SMS.extraerKapso(uno), [{ de: TEL, texto: 'HOLA', id: 'wamid.1' }]);
  const lote = { type: 'whatsapp.message.received', batch: true, data: [uno, { message: { id: 'wamid.2', type: 'text', from: TEL, text: { body: '1' } } }] };
  assert.equal(SMS.extraerKapso(lote).length, 2);
  assert.deepEqual(SMS.extraerKapso({ message: { id: 'x', to: TEL, text: { body: 'hola' }, kapso: { direction: 'outbound' } } }), []);
  assert.deepEqual(SMS.extraerKapso({ message: { id: 'y', type: 'image', from: TEL } }), []);
  assert.deepEqual(SMS.extraerKapso(null), []);
});

test('firma de Kapso: HMAC-SHA256 hex del cuerpo crudo', () => {
  const raw = Buffer.from(JSON.stringify({ message: { id: 'a' } }));
  const firma = crypto.createHmac('sha256', 'secreto-kapso').update(raw).digest('hex');
  assert.equal(SMS.verificarFirma(raw, firma, 'secreto-kapso'), true);
  assert.equal(SMS.verificarFirma(raw, firma, 'otro'), false);
});

test('inscripción por WhatsApp: responde por Kapso y queda con canal WhatsApp', async () => {
  const { st, sms, enviados } = nuevo();
  await wa(sms, 'HOLA', 'w1');
  await wa(sms, '1', 'w2'); await wa(sms, '9555000222', 'w3'); await wa(sms, 'Rosa Prueba', 'w4'); await wa(sms, '3', 'w5'); await wa(sms, 'arepas', 'w6');
  const r = await wa(sms, '1', 'w7');
  assert.match(r.respuesta, /^✅ Listo, Rosa\./);
  assert.match(r.respuesta, /\*LG-/);
  assert.equal(r.enviado, true);
  assert.equal(enviados.length, 7);
  const e = enviados[6];
  assert.equal(e.url, 'https://api.kapso.ai/meta/whatsapp/v24.0/123/messages');
  assert.equal(e.opts.headers['X-API-Key'], 'llave-prueba');
  assert.deepEqual({ ...e.body, text: undefined }, { messaging_product: 'whatsapp', recipient_type: 'individual', to: TEL, type: 'text', text: undefined });
  assert.equal(e.body.text.body, r.respuesta);
  const p = st.persons.find(x => x.id === '9555000222');
  assert.ok(p, 'quedó inscrita');
  assert.equal(sms.presupuesto().usados, 0, 'no gasta cuota de SMS');
});

test('WhatsApp y SMS del mismo número son conversaciones distintas; reintentos con el mismo id no se repiten', async () => {
  const { sms, enviados } = nuevo();
  await wa(sms, 'HOLA', 'a1');
  const r2 = await sms.procesar({ de: TEL, texto: '1', simular: false }); // por SMS: arranca de cero
  assert.match(r2.respuesta, /Ley 1581/);
  const dup = await wa(sms, 'HOLA', 'a1');
  assert.equal(dup.duplicado, true);
  assert.equal(enviados.length, 1);
});

test('sin llave de Kapso queda simulado y no llama a la red; el tope corta los envíos', async () => {
  const sim = nuevo({ KAPSO_API_KEY: '' });
  const r = await wa(sim.sms, 'HOLA', 'b1');
  assert.equal(r.enviado, false);
  assert.equal(r.modo, 'simulado');
  assert.equal(sim.enviados.length, 0);
  assert.equal(sim.sms.whatsapp().activo, false);
  const tope = nuevo({ WHATSAPP_MAX: '1' });
  await wa(tope.sms, 'HOLA', 'c1');
  const r2 = await wa(tope.sms, '1', 'c2');
  assert.equal(r2.motivo, 'tope_whatsapp');
  assert.equal(tope.enviados.length, 1);
});

test('código LLEGÓ por WhatsApp al registrar la entrega', async () => {
  const { sms, enviados } = nuevo();
  const e = await sms.enviarCodigo(TEL, '4821', { uid: 'P1', entregaId: 'E1', ciudad: 'Cali', canal: 'whatsapp' });
  assert.equal(e.enviado, true);
  assert.match(enviados[0].body.text.body, /4821/);
});
