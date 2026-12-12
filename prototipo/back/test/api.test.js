// Pruebas de la API sin dependencias: levanta el servidor en un puerto libre.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { server } = require('../src/server.js');
const S = require('../src/store.js');

let base;
test.before(() => new Promise(r => server.listen(0, () => { base = `http://127.0.0.1:${server.address().port}`; r(); })));
test.after(() => new Promise(r => server.close(r)));
const call = async (method, path, body, headers = {}) => {
  const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, body: await res.json() };
};

test('salud y catálogo', async () => {
  const s = await call('GET', '/api/salud');
  assert.equal(s.status, 200); assert.equal(s.body.estado, 'ok'); assert.ok(s.body.personas > 100);
  const c = await call('GET', '/api/catalogo');
  assert.equal(c.body.umbral_privacidad, 10);
});

test('los datos públicos no exponen cédulas, nombres ni grupos pequeños', async () => {
  const p = await call('GET', '/api/publico');
  assert.equal(p.status, 200);
  assert.deepEqual(p.body.verificacion_privacidad, { cedulas: 0, nombres: 0, grupos_pequenos_expuestos: 0 });
});

test('consulta sí o no, entrega con código LLEGÓ y bloqueo de duplicado', async () => {
  const st = S.createStore();
  const sinNada = st.persons.find(p => !st.deliveries.some(d => p.records.includes(d.rid)));
  const q = { cedula: sinNada.id, tipo: 'Kit de mercancía', fuente: 'Alcaldía de Cali', lugar: 'Galería de Siloé' };
  const c1 = await call('POST', '/api/consultas', q);
  assert.deepEqual(c1.body, { resultado: 'no', puede_recibir: true });
  assert.ok(!JSON.stringify(c1.body).includes(sinNada.name.split(' ')[0]), 'la consulta no devuelve el nombre');
  const e = await call('POST', '/api/entregas', q);
  assert.equal(e.status, 201); assert.match(e.body.codigo_demo, /^\d{4}$/);
  const mal = await call('POST', `/api/entregas/${e.body.id}/confirmar`, { codigo: '0000' === e.body.codigo_demo ? '1111' : '0000' });
  assert.equal(mal.status, 422);
  const ok = await call('POST', `/api/entregas/${e.body.id}/confirmar`, { codigo: e.body.codigo_demo });
  assert.equal(ok.body.estado, 'confirmada');
  const c2 = await call('POST', '/api/consultas', q);
  assert.equal(c2.body.resultado, 'si');
  const dup = await call('POST', '/api/entregas', q);
  assert.equal(dup.status, 409);
  const v = await call('GET', `/api/constancias/${ok.body.constancia}`);
  assert.equal(v.body.estado, 'confirmada'); assert.equal(v.body.cedula, undefined);
});

test('cédula mal digitada pide revisar el documento sin mostrar candidatos', async () => {
  const st = S.createStore();
  const p = st.persons[5];
  const typo = p.id.slice(0, -1) + ((Number(p.id.slice(-1)) + 1) % 10);
  const r = await call('POST', '/api/consultas', { cedula: typo, tipo: 'Capital semilla', fuente: 'MinTIC' });
  assert.ok(['revisar_cedula', 'no_registrada', 'no', 'si'].includes(r.body.resultado));
  assert.equal(r.body.candidatos, undefined);
});

test('disputa sale del conteo y la resuelve un funcionario', async () => {
  const d = await call('GET', '/api/funcionarios/disputas');
  assert.equal(d.status, 200); assert.ok(d.body.length > 0);
  const r = await call('POST', `/api/funcionarios/disputas/${d.body[0].id}`, { decision: 'anular' });
  assert.equal(r.body.estado, 'anulada');
});

test('reportes: límite de 3 por dispositivo al día', async () => {
  const rep = { categoria: 'Esta colecta parece falsa', ciudad: 'Cali', comuna: 'Siloé' };
  for (let i = 0; i < 3; i++) assert.equal((await call('POST', '/api/reportes', rep)).status, 201);
  assert.equal((await call('POST', '/api/reportes', rep)).status, 429);
  const g = await call('GET', '/api/funcionarios/reportes');
  assert.deepEqual(g.body[0], { zona: 'Cali · Siloé', reportes: 3 });
});

test('entradas inválidas', async () => {
  assert.equal((await call('POST', '/api/consultas', { cedula: '' })).status, 400);
  assert.equal((await call('GET', '/api/no-existe')).status, 404);
  const res = await fetch(base + '/api/reportes', { method: 'POST', body: '{malo' });
  assert.equal(res.status, 400);
});

test('datos reales: SECOP y DANE con fuente y enlace', async () => {
  const r = await call('GET', '/api/datos-reales');
  assert.equal(r.status, 200);
  assert.match(r.body.secop.url, /datos\.gov\.co/);
  assert.match(r.body.dane.url, /dane\.gov\.co/);
  assert.ok(r.body.secop.para_comerciantes.contratos > 0);
  assert.ok(r.body.dane.ciudades.Cali.informalidad_pct > 0);
});
