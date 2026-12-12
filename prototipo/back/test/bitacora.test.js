'use strict';
const test = require('node:test');
const assert = require('node:assert');
const B = require('../src/bitacora.js');
const S = require('../src/store.js');
const { createCroma } = require('../src/croma.js');
const { createClickHouse } = require('../src/clickhouse.js');

const nuevo = (fetchImpl = async () => { throw new Error('sin red'); }) => S.createStore({ croma: createCroma({ apiKey: '' }), clickhouse: createClickHouse({ env: {} }), bitacora: B.createBitacora({ fetchImpl, red: true }) });

test('bitácora: el historial queda encadenado y verifica', () => {
  const st = nuevo();
  assert.ok(st.bit.eventos.length > 50);
  const v = st.bit.verificar();
  assert.equal(v.ok, true);
  assert.equal(v.raiz, st.bit.eventos.at(-1).hash);
});

test('bitácora: no guarda cédulas, nombres ni identificadores de persona', () => {
  const st = nuevo();
  const texto = JSON.stringify(st.bit.eventos);
  for (const r of st.records) { assert.ok(!texto.includes(r.id), 'cédula en la bitácora'); assert.ok(!texto.includes(r.name), 'nombre en la bitácora'); }
  for (const p of st.persons.slice(0, 50)) assert.ok(!texto.includes(`"${p.uid}"`), 'uid de persona en la bitácora');
});

test('bitácora: alterar o borrar un acto rompe la cadena en ese punto', () => {
  const st = nuevo();
  const alt = st.bit.simularAlteracion();
  const v = st.bit.verificar();
  assert.equal(v.ok, false);
  assert.equal(v.roto_en, alt.n);
  assert.ok(st.bit.restaurar());
  assert.equal(st.bit.verificar().ok, true);
  const borrado = st.bit.eventos.splice(10, 1);
  assert.equal(st.bit.verificar().ok, false);
  st.bit.eventos.splice(10, 0, ...borrado);
});

test('bitácora: entrega, confirmación y disputa en vivo quedan como actos', async () => {
  const st = nuevo();
  const n0 = st.bit.eventos.length;
  const p = st.persons.find(x => !st.deliveries.some(d => st.ridToUid[d.rid] === x.uid));
  const ced = st.records.find(r => st.ridToUid[r.rid || r.id] === p.uid || p.records.includes(r.rid))?.id || st.records.find(r => p.records.includes(r.rid))?.id;
  const e = await S.entregar(st, { cedula: ced, tipo: 'Kit de mercancía', fuente: 'Alcaldía de Cali' }, true);
  assert.ok(e.id, JSON.stringify(e));
  S.confirmar(st, e.id, e.codigo_demo);
  const tipos = st.bit.eventos.slice(n0).map(x => x.tipo);
  assert.deepEqual(tipos, ['entrega', 'confirmacion']);
  assert.equal(st.bit.verificar().ok, true);
  const c = S.constancia(st, e.constancia);
  assert.equal(c.bitacora.acto, n0 + 1);
});

test('sello: envía a OpenTimestamps solo la huella y arma un .ots válido', async () => {
  const calls = [];
  const resp = Buffer.from([0xf0, 0x10, ...Array(16).fill(7), 0x08, 0x00]);
  const st = nuevo(async (url, o) => { calls.push({ url, o }); return { ok: true, arrayBuffer: async () => resp }; });
  const s = await st.bit.sellar();
  assert.equal(s.estado, 'pendiente_bitcoin');
  assert.match(calls[0].url, /opentimestamps\.org\/digest$/);
  assert.equal(calls[0].o.body.length, 32, 'solo viajan 32 bytes');
  const crypto = require('node:crypto');
  assert.equal(calls[0].o.body.toString('hex'), crypto.createHash('sha256').update(s.texto).digest('hex'));
  assert.ok(s.texto.includes(st.bit.verificar().raiz));
  assert.equal(s.ots.subarray(0, 31).toString('latin1').includes('OpenTimestamps'), true);
  assert.equal(s.ots.subarray(31, 33).toString('hex'), '0108');
  assert.equal(s.ots.subarray(33, 65).toString('hex'), s.digest);
  assert.deepEqual(s.ots.subarray(65), resp);
  assert.equal(await st.bit.sellar(), s, 'sin actos nuevos no vuelve a sellar');
});

test('sello: sin red queda local y una cadena rota no se sella', async () => {
  const st = nuevo();
  const s = await st.bit.sellar();
  assert.equal(s.estado, 'solo_local');
  st.bit.agregar('entrega', { entrega: 'E999', fuente: 'X', apoyo: 'Kit de mercancía', ciudad: 'Cali', valor_cop: 0 });
  st.bit.simularAlteracion();
  const r = await st.bit.sellar();
  assert.ok(r.error);
});

test('el navegador verifica igual que el servidor (Web Crypto)', async () => {
  const st = nuevo();
  const sha = async t => Buffer.from(await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))).toString('hex');
  const eventos = JSON.parse(JSON.stringify(st.bit.eventos));
  const v = await B.verificarCadena(eventos, sha);
  assert.equal(v.ok, true);
  assert.equal(v.raiz, st.bit.verificar().raiz);
  eventos[20].datos.valor_cop = 1;
  assert.equal((await B.verificarCadena(eventos, sha)).roto_en, 21);
});
