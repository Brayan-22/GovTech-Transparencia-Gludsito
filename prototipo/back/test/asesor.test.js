// Pruebas de la guía financiera con IA. Nada sale a la red: stub de fetch.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const A = require('../src/asesor.js');
const F = require('../src/finanzas.js');

const respuesta = (texto, extra = {}) => ({ ok: true, status: 200, json: async () => ({ model: 'claude-opus-5-5', stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: texto }], ...extra }) });
function nuevo(env = {}, responder = () => respuesta('Empieza por surtir lo que más se vende.')) {
  const llamadas = [];
  const fetchImpl = async (url, opts) => { llamadas.push({ url, opts, body: JSON.parse(opts.body) }); return responder(llamadas.length); };
  return { asesor: A.createAsesor({ env: { CLAUDE_API_KEY: 'llave-prueba', ...env }, fetchImpl }), llamadas };
}
const CTX = { monto: 800000, prioridad: 'surtir', gotaAGota: true, tieneDeudas: true };

test('la petición a Claude lleva la llave, la versión, el modelo y las reglas fijas como base', async () => {
  const { asesor, llamadas } = nuevo();
  const r = await asesor.responder('c1', { mensaje: '¿Por qué tanto a deudas?', contexto: CTX });
  assert.equal(r.motor, 'claude');
  assert.equal(r.respuesta, 'Empieza por surtir lo que más se vende.');
  assert.equal(r.aviso, F.AVISO_CORTO);
  const { url, opts, body } = llamadas[0];
  assert.equal(url, 'https://api.anthropic.com/v1/messages');
  assert.equal(opts.headers['x-api-key'], 'llave-prueba');
  assert.equal(opts.headers['anthropic-version'], '2026-10-21');
  assert.equal(opts.headers['anthropic-beta'], 'server-side-fallback-2026-07-01');
  assert.equal(body.model, 'claude-opus-5-5');
  assert.equal(body.fallbacks, 'default');
  assert.deepEqual(body.output_config, { effort: 'low' });
  assert.ok(!('thinking' in body) && !('temperature' in body), 'sin parámetros que este modelo rechaza');
  assert.deepEqual(body.messages, [{ role: 'user', content: '¿Por qué tanto a deudas?' }]);
  // El reparto del sistema es el de las reglas fijas, con las mismas cifras.
  for (const x of F.plan(CTX).partes) assert.ok(body.system.includes(`${x.nombre}: ${F.pesos(x.valor)} (${x.pct} %)`), x.nombre);
  assert.match(body.system, /no asesoría/);
  assert.match(body.system, /No nombres bancos/);
});

test('sin llave responde con las reglas fijas y no llama a la red', async () => {
  const { asesor, llamadas } = nuevo({ CLAUDE_API_KEY: '' });
  assert.equal(asesor.activo(), false);
  const r = await asesor.responder('c1', { mensaje: 'tengo un gota a gota', contexto: CTX });
  assert.equal(r.motor, 'reglas');
  assert.match(r.respuesta, /Gota a gota/);
  assert.equal(llamadas.length, 0);
});

test('si la IA falla, rechaza, responde vacío o nombra una marca, responden las reglas fijas', async () => {
  const casos = {
    error_ia: () => ({ ok: false, status: 401, json: async () => ({}) }),
    rechazo: () => respuesta('', { stop_reason: 'refusal', content: [] }),
    vacio: () => respuesta('', { content: [{ type: 'thinking', thinking: '' }] }),
    filtro: () => respuesta('Abre una cuenta en Nequi, es la mejor.'),
  };
  for (const [motivo, fn] of Object.entries(casos)) {
    const { asesor } = nuevo({}, fn);
    const r = await asesor.responder('c1', { mensaje: '¿dónde guardo la plata?', contexto: CTX });
    assert.equal(r.motor, 'reglas', motivo);
    assert.equal(r.motivo, motivo);
    assert.match(r.respuesta, /Dónde guardar la plata/);
  }
});

test('una advertencia que repite la cifra de una estafa no se descarta', async () => {
  const { asesor } = nuevo({}, () => respuesta('Nadie serio paga el 10 % mensual: una ganancia garantizada así es señal de estafa.'));
  const r = await asesor.responder('c1', { mensaje: 'una app da el 10% mensual', contexto: CTX });
  assert.equal(r.motor, 'claude');
  assert.match(F.responderReglas('una app da el 10% mensual'), /Cuidado con las estafas|estafa/i);
});

test('reintenta una vez ante saturación y no reintenta ante un 4xx', async () => {
  const sat = nuevo({}, n => (n === 1 ? { ok: false, status: 529, json: async () => ({}) } : respuesta('Listo.')));
  assert.equal((await sat.asesor.responder('c1', { mensaje: 'hola', contexto: CTX })).motor, 'claude');
  assert.equal(sat.llamadas.length, 2);
  const mal = nuevo({}, () => ({ ok: false, status: 400, json: async () => ({}) }));
  assert.equal((await mal.asesor.responder('c1', { mensaje: 'hola', contexto: CTX })).motor, 'reglas');
  assert.equal(mal.llamadas.length, 1);
});

test('no salen cédulas ni teléfonos hacia la IA, y el historial se limpia y alterna', async () => {
  const { asesor, llamadas } = nuevo();
  await asesor.responder('c1', {
    mensaje: 'mi cédula es 1.023.456.789, mi cel 3001234567 y recibí 800000',
    contexto: CTX,
    historial: [{ de: 'bot', texto: 'huérfano' }, { de: 'yo', texto: 'primera' }, { de: 'yo', texto: 'repetida' }, { de: 'bot', texto: 'respuesta' }, { de: 'yo', texto: 'sin responder' }],
  });
  const m = llamadas[0].body.messages;
  assert.equal(m[m.length - 1].content, 'mi cédula es [número], mi cel [número] y recibí 800000');
  assert.deepEqual(m.slice(0, -1), [{ role: 'user', content: 'primera' }, { role: 'assistant', content: 'respuesta' }]);
  assert.equal(A.limpiar('x'.repeat(900)).length, 500);
});

test('topes de gasto: por visitante y por día; pasado el tope responden las reglas', async () => {
  const a = nuevo({ FINANZAS_IA_MAX_HORA: '2', FINANZAS_IA_MAX_DIA: '3' });
  const pedir = c => a.asesor.responder(c, { mensaje: 'hola', contexto: CTX });
  assert.equal((await pedir('c1')).motor, 'claude');
  assert.equal((await pedir('c1')).motor, 'claude');
  assert.equal((await pedir('c1')).motivo, 'tope_cliente');
  assert.equal((await pedir('c2')).motor, 'claude');
  assert.equal((await pedir('c3')).motivo, 'tope_diario');
  assert.equal(a.llamadas.length, 3);
});

test('mensaje vacío da 400; un modelo sin respaldo no manda el parámetro; la respuesta sale sin formato y acotada', async () => {
  const { asesor } = nuevo();
  assert.equal((await asesor.responder('c1', { mensaje: '   ' })).status, 400);
  const h = nuevo({ CLAUDE_MODEL: 'claude-haiku-5-5' }, () => respuesta('**Hola** ' + 'a'.repeat(2000)));
  const r = await h.asesor.responder('c1', { mensaje: 'hola' });
  assert.equal(h.llamadas[0].body.model, 'claude-haiku-5-5');
  assert.ok(!('fallbacks' in h.llamadas[0].body) && !('anthropic-beta' in h.llamadas[0].opts.headers));
  assert.ok(r.respuesta.startsWith('Hola ') && r.respuesta.length === 900);
});
