// Menú numerado, una pregunta por mensaje (WhatsApp) y límites de longitud de los SMS. Todo simulado: nada sale.
'use strict';
process.env.SMS_SECRET = 'secreto-prueba-sms';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const S = require('../src/store.js');
const SMS = require('../src/sms.js');

const tmpBudget = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'llego-menu-')), 'b.json');
const asesorFalso = { responder: async () => ({ respuesta: 'Respuesta de la IA.', motor: 'claude' }) };
function nuevo(canal, de) {
  const st = S.createStore();
  const sms = SMS.createSms({ store: st, asesor: asesorFalso, env: { SMS_SECRET: 's', SMS_BUDGET_FILE: tmpBudget() } });
  const di = async t => (await sms.procesar({ de, texto: t, simular: true, canal })).respuesta;
  return { st, sms, di };
}
const MENU_RE = /1\. Ver en qué va mi apoyo\n2\. Guía: qué hacer con la plata\n3\. Reportar un cobro o un problema\n4\. No me llegó un apoyo\n0\. No recibir más mensajes/;
async function inscribirWa(di, ced = '3109990011') {
  await di('HOLA'); await di('1'); await di(ced); await di('Rosa Pérez'); await di('2'); await di('arepas');
  return di('1');
}

test('WhatsApp paso a paso: una pregunta por mensaje, con ejemplo, hasta el menú', async () => {
  const { st, di } = nuevo('whatsapp', 'SIM-wa1');
  const n0 = st.records.length;
  const r1 = await di('HOLA');
  assert.match(r1, /Ley 1581 de 2012/); assert.match(r1, /1\. Sí, autorizo\n2\. No/); assert.match(r1, /prototipo/);
  assert.match(await di('1'), /¿Cuál es su número de cédula\?[\s\S]*Ejemplo: 9001234567/);
  assert.match(await di('3109990011'), /nombre completo\?\nEjemplo: Rosa Pérez/);
  assert.match(await di('Rosa Pérez'), /¿En qué ciudad[\s\S]*1\. Manizales\n2\. Pereira\n3\. Cali/);
  assert.match(await di('2'), /¿Qué vende\?[\s\S]*Ejemplo: arepas/);
  assert.match(await di('arepas'), /¿Qué le pasó con el sismo\?[\s\S]*3\. Las dos cosas/);
  const fin = await di('1');
  assert.match(fin, /^✅ Listo, Rosa\. Su negocio quedó inscrito\./);
  assert.match(fin, /\*LG-[0-9A-Za-z-]+\*/);
  assert.match(fin, MENU_RE);
  assert.equal(st.records.length, n0 + 1);
  const rec = st.records[st.records.length - 1];
  assert.equal(rec.source, 'Inscripción por WhatsApp'); assert.equal(rec.activity, 'arepas');
  assert.equal(rec.city, 'Pereira');
});

test('WhatsApp: atajo con comas cuenta como autorización; «No» borra la sesión', async () => {
  const { di, st } = nuevo('whatsapp', 'SIM-wa2');
  const n0 = st.records.length;
  await di('HOLA');
  assert.match(await di('3109990012, Luis Gómez, 3'), /¿Qué vende\?/);
  assert.match(await di('jugos'), /¿Qué le pasó/);
  assert.match(await di('las dos cosas'), /Su negocio quedó inscrito/);
  assert.equal(st.records.length, n0 + 1);
  const b = nuevo('whatsapp', 'SIM-wa3');
  await b.di('HOLA');
  assert.match(await b.di('2'), /Sin su autorización no podemos inscribirle[\s\S]*HOLA/);
  assert.match(await b.di('ESTADO'), /Ley 1581/); // sesión borrada: vuelve a la bienvenida
});

test('WhatsApp: una respuesta no válida repite la misma pregunta con su ejemplo', async () => {
  const { di } = nuevo('whatsapp', 'SIM-wa4');
  await di('HOLA');
  assert.match(await di('quizás'), /¿Autoriza\?/);
  await di('sí, autorizo');
  assert.match(await di('abc'), /no parece una cédula[\s\S]*Ejemplo: 9001234567/);
  assert.match(await di('123'), /no parece una cédula/);
  assert.match(await di('3109990013'), /nombre completo/);
  assert.match(await di('Al'), /nombre completo\?\nEjemplo: Rosa Pérez/);
  await di('Ana Gil');
  assert.match(await di('Bogotá'), /¿En qué ciudad[\s\S]*3\. Cali/);
  assert.match(await di('Cali'), /¿Qué vende\?/);
  assert.match(await di('x'), /¿Qué vende\?[\s\S]*Ejemplo: arepas/);
  await di('flores');
  assert.match(await di('no sé'), /¿Qué le pasó con el sismo\?[\s\S]*1\. Se dañó/);
});

for (const canal of ['sms', 'whatsapp']) {
  test(`menú numerado (${canal}): 1 estado, 2 guía, 3 reporte en dos mensajes, 4 no me llegó, 0 baja`, async () => {
    const { st, di } = nuevo(canal, 'SIM-m-' + canal);
    const wa = canal === 'whatsapp';
    if (wa) await inscribirWa(di, '3109990032');
    else { await di('HOLA'); await di('3109990032, Rosa Perez, 2'); assert.match(await di('arepas, 1'), /Listo\. Seguimiento LG-/); }
    assert.match(await di('1'), wa ? /Todavía no tiene apoyos registrados\. Su seguimiento es LG-/ : /Aun no tiene apoyos\. Su seguimiento es LG-/);
    assert.match(await di('estado'), wa ? /Todavía no tiene apoyos/ : /Aun no tiene apoyos/);
    assert.match(await di('2'), wa ? /Te ayudo a pensar qué hacer con la plata/ : /esta en WhatsApp/);
    if (wa) await di('0'); // sale de la guía
    assert.match(await di('3'), wa ? /Cuéntenos en un solo mensaje qué pasó\.\nEjemplo: me cobraron por el kit/ : /Cuentenos en un solo mensaje que paso\. Ej: me cobraron por el kit/);
    assert.match(await di('me cobraron por el kit'), /Recibimos su reporte RP-[\s\S]*gratis/);
    assert.match(await di('reportar me pidieron plata'), /Recibimos su reporte RP-/);
    assert.match(await di('4'), /No tiene entregas para reportar\. Escriba 1/);
    assert.match(await di('menu'), wa ? MENU_RE : /Responda: 1 Ver mi apoyo 2 Guia de la plata 3 Reportar un cobro 4 No me llego 0 No mas mensajes/);
    assert.match(await di('qué es esto'), wa ? /^No entendí su mensaje\.\n\n¿Qué quiere hacer\?/ : /^No entendi su mensaje\./);
  });

  test(`menú numerado (${canal}): código, «4» con entrega, estado con apoyos y baja con 0`, async () => {
    const { st, di } = nuevo(canal, 'SIM-e-' + canal);
    const wa = canal === 'whatsapp';
    if (wa) await inscribirWa(di, '3109990032');
    else { await di('HOLA'); await di('3109990032, Rosa Perez, 2'); await di('arepas, 1'); }
    const e = await S.entregar(st, { cedula: '3109990032', tipo: 'Kit de mercancía', fuente: 'Alcaldía de Pereira' }, true);
    assert.ok(e.id, JSON.stringify(e));
    assert.match(await di('0000'), /no coincide/);
    assert.match(await di(e.codigo_demo), wa ? /✅ Entrega confirmada \(/ : /Entrega confirmada \(/);
    const e2 = await S.entregar(st, { cedula: '3109990032', tipo: 'Capital semilla', fuente: 'Alcaldía de Pereira' }, true);
    assert.match(await di('4'), /quedó en revisión|quedo en revision/);
    assert.equal(st.deliveries.find(d => d.id === e2.id).confirm, 'disputa');
    assert.match(await di('1'), wa ? /• Confirmados: 1\n• Esperando su código: \d\n• En revisión: 1/ : /Confirmados: 1\. En revision: 1/);
    assert.match(await di('0'), /No le enviaremos|No le enviaremos más/);
    assert.equal(await di('1'), ''); // de baja: no responde
    assert.match(await di('hola'), /Ley 1581/);
  });
}

test('«2» dentro de la guía no la reinicia ni abre el menú; 0 sale al menú', async () => {
  const { di } = nuevo('whatsapp', 'SIM-wa5');
  await inscribirWa(di, '3109990031');
  assert.match(await di('2'), /Te ayudo a pensar/);
  assert.match(await di('800 mil'), /^Anotado: \$ 800\.000/);
  const uso = await di('2');
  assert.doesNotMatch(uso, /Te ayudo a pensar/);
  assert.doesNotMatch(uso, /¿Qué quiere hacer\?/);
  assert.match(uso, /Tienes deudas|Anotado|Un ejemplo/);
  assert.match(await di('0'), /Listo\. Cuando quieras volver[\s\S]*¿Qué quiere hacer\?/);
});

test('WhatsApp: el código de 4 dígitos confirma también dentro de la guía y tras un «3» a medias', async () => {
  const { st, di } = nuevo('whatsapp', 'SIM-wa6');
  await inscribirWa(di, '3109990032');
  const e = await S.entregar(st, { cedula: '3109990032', tipo: 'Kit de mercancía', fuente: 'Alcaldía de Pereira' }, true);
  await di('3');
  assert.match(await di(e.codigo_demo), /✅ Entrega confirmada \(/);
});

test('código por WhatsApp y por SMS: textos nuevos', async () => {
  const calls = [];
  const wa = SMS.createSms({ store: S.createStore(), fetchImpl: async (u, o) => { calls.push(JSON.parse(o.body).text.body); return { ok: true }; }, env: { SMS_SECRET: 's', SMS_BUDGET_FILE: tmpBudget(), KAPSO_API_KEY: 'k', KAPSO_PHONE_NUMBER_ID: '1' } });
  await wa.enviarCodigo('573001112233', '4821', { uid: 'P1', canal: 'whatsapp' });
  assert.equal(calls[0], 'Su código Llegó es *4821*. Entrégueselo a quien le dé el apoyo, solo al recibirlo. No lo comparta con nadie más.');
});

test('todos los SMS miden 160 o menos tras gsm7 y no pierden caracteres', () => {
  const M = SMS.mensajes;
  const peor = 'LG-' + 'ABCD-1234-XYZ9'; // seguimiento más largo de lo real
  const textos = [];
  for (const [k, v] of Object.entries(M)) {
    if (typeof v === 'string') textos.push([k, v]);
    else if (k === 'estado') textos.push([k, v(99, 99, 99, 99)]);
    else textos.push([k, v(k === 'codigo' ? '482193' : k === 'confirmOk' ? 'LG-AGPJ-2897-ABCD' : k === 'reporteOk' ? 'RP-ABCDE-1234' : peor)]);
  }
  assert.ok(textos.length >= 20);
  for (const [k, t] of textos) {
    const g = SMS.gsm7(t);
    assert.equal(g, t, `${k}: gsm7 cambia el texto (tildes o caracteres no GSM)`);
    assert.ok(t.length <= 160, `${k}: ${t.length} caracteres`);
  }
});
