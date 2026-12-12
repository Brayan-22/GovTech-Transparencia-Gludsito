'use strict';
const test = require('node:test');
const assert = require('node:assert');
const A = require('../src/anomalias.js');
const S = require('../src/store.js');
const { createCroma } = require('../src/croma.js');

test('el caso dorado se detecta completo', () => {
  const st = S.createStore();
  const r = S.anomalias(st);
  assert.deepEqual(r.caso_dorado.faltantes, []);
  assert.equal(r.caso_dorado.detectados, r.caso_dorado.esperados);
});

test('cada anomalía explica por qué y qué hacer, sin cédulas completas', () => {
  const r = S.anomalias(S.createStore());
  for (const x of r.anomalias) {
    assert.ok(x.explicacion && x.accion, x.tipo);
    assert.ok(!/\d{7,}/.test(x.titulo + x.explicacion), 'no expone cédulas: ' + x.titulo);
    assert.ok(x.puntaje > 0 && x.puntaje <= 100);
  }
  const p = r.anomalias.map(x => x.puntaje);
  assert.deepEqual(p, [...p].sort((a, b) => b - a), 'ordenadas por riesgo');
});

test('datos limpios no generan alertas de fuente', () => {
  const persons = Array.from({ length: 30 }, (_, i) => ({ uid: 'U' + i, id: '91234567' + String(i).padStart(2, '0'), city: 'Cali', sources: ['x'], records: ['R' + i] }));
  const deliveries = persons.map((p, i) => ({ id: 'E' + i, uid: p.uid, support: 'Kit', giver: i % 2 ? 'A' : 'B', city: 'Cali', place: 'P' + (i % 5), date: '2026-11-0' + (1 + (i % 9)), confirm: 'si' }));
  const items = A.detectar({ persons, deliveries, verificar: () => ({ found: true, status: 'ALIVE' }) });
  assert.equal(items.filter(x => x.fuente).length, 0);
});

test('Croma real: traduce las respuestas y degrada a «por confirmar»', async () => {
  const calls = [];
  const fake = async (url, opt) => {
    calls.push({ url, auth: opt.headers.Authorization, body: JSON.parse(opt.body) });
    const n = JSON.parse(opt.body).document_number;
    if (n === '1000000001') return { ok: false, status: 429, headers: new Map(), json: async () => ({}) };
    const data = n === '1000000002' ? { found: true, document_number: n, status: 'DECEASED' } : n === '1000000003' ? { found: false, document_number: n } : { found: true, document_number: n, status: 'ALIVE' };
    return { ok: true, status: 200, headers: new Map([['x-ratelimit-remaining', '97']]), json: async () => ({ data }) };
  };
  const c = createCroma({ apiKey: 'llave-de-prueba', fetchImpl: fake });
  assert.equal(c.modo, 'real');
  assert.equal((await c.verificarCedula('1000000002')).estado, 'fallecida');
  assert.equal((await c.verificarCedula('1000000003')).estado, 'no_encontrada');
  assert.equal((await c.verificarCedula('1.000.000.004')).estado, 'vigente');
  assert.equal((await c.verificarCedula('1000000001')).estado, 'por_confirmar');
  assert.equal(calls[0].url, 'https://api.croma.run/co/registraduria/vital-status/v1');
  assert.equal(calls[0].auth, 'Bearer llave-de-prueba');
  const again = await c.verificarCedula('1000000002');
  assert.equal(again.cache, true);
  assert.equal(c.stats().cuota_restante, 97);
});

test('Croma simulado: sin llave no sale a la red', async () => {
  const c = createCroma({ apiKey: '', fetchImpl: () => { throw new Error('no debía llamar'); } });
  assert.equal(c.modo, 'simulado');
  assert.equal((await c.verificarCedula('9555000111')).estado, 'fallecida');
  assert.equal((await c.verificarNit('9001234561')).estado, 'activa');
});

test('una cédula fallecida no puede recibir', async () => {
  const st = S.createStore();
  const r = await S.entregar(st, { cedula: '9555000111', tipo: 'Kit de mercancía', fuente: 'Alcaldía de Pereira' }, true);
  assert.equal(r.status, 409); assert.match(r.error, /cancelada por muerte/);
});

test('se puede crear otro programa (no solo el sismo)', () => {
  const st = S.createStore();
  const p = S.crearPrograma(st, { nombre: 'Incendios Huila', territorios: ['Neiva'], apoyos: ['Kit de alimentos'], regla: 'any' });
  assert.equal(p.estado, 'Borrador'); assert.equal(st.programas.length, 4);
  assert.equal(S.crearPrograma(st, { nombre: 'Sin territorio' }).status, 400);
});

const { createClickHouse } = require('../src/clickhouse.js');
test('ClickHouse: envía eventos sin datos personales y consulta con SQL fijo', async () => {
  const calls = [];
  const fetchImpl = async (url, o) => { calls.push({ url: String(url), o }); return { ok: true, status: 200, text: async () => JSON.stringify({ data: [{ ciudad: 'Cali', entregas: 3 }] }) }; };
  const ch = createClickHouse({ env: {}, url: 'https://ejemplo.clickhouse.cloud:8443', password: 'x', salt: 's', fetchImpl });
  assert.equal(ch.modo, 'clickhouse');
  const st = S.createStore({ croma: createCroma({ apiKey: '' }), clickhouse: ch });
  const ced = st.records[0].id;
  await S.entregar(st, { cedula: ced, tipo: 'Capital semilla', fuente: 'Alcaldía de Cali', lugar: 'Centro' }, true).catch(() => {});
  S.consulta(st, { cedula: ced, tipo: 'Capital semilla', fuente: 'Alcaldía de Cali' });
  await ch.flush();
  const ins = calls.find(c => (new URL(c.url).searchParams.get('query') || '').startsWith('INSERT INTO llego.eventos'));
  assert.ok(ins, 'debió insertar eventos');
  assert.match(ins.o.headers.Authorization, /^Basic /);
  assert.ok(!ins.o.body.includes(ced), 'la cédula no sale hacia ClickHouse');
  for (const n of st.records.slice(0, 50).map(r => r.name)) assert.ok(!ins.o.body.includes(n));
  const a = await S.analitica(st, []);
  assert.equal(a.motor, 'clickhouse');
  assert.deepEqual(a.por_ciudad, [{ ciudad: 'Cali', entregas: 3 }]);
});

test('ClickHouse apagado: la analítica se calcula en memoria sin red', async () => {
  const fetchImpl = async () => { throw new Error('no debía salir a la red'); };
  const st = S.createStore({ croma: createCroma({ apiKey: '' }), clickhouse: createClickHouse({ env: {}, fetchImpl }) });
  const a = await S.analitica(st, [{ ciudad: 'Cali', valor: 1000 }]);
  assert.equal(a.motor, 'memoria');
  assert.ok(a.por_ciudad.length === 3 && a.por_ciudad.every(x => x.entregas > 0));
  assert.ok(a.por_fuente.every(x => x.entregas >= 10));
  assert.equal(a.contratado_vs_confirmado[0].ciudad, 'Cali');
});
