// «Ponlo a prueba»: los cinco intentos de fraude se frenan con las reglas reales y no tocan otro registro.
'use strict';
process.env.OTS_DESACTIVADO = '1';
const test = require('node:test');
const assert = require('node:assert');
const SIM = require('../src/simulacro.js');

test('simulacro: los cinco intentos quedan frenados y cada uno explica cómo', async () => {
  const r = await SIM.correr();
  assert.equal(r.intentos, 5);
  assert.equal(r.frenados, 5);
  assert.ok(r.valor_protegido_cop > 0);
  for (const x of r.resultados) { assert.equal(x.frenado, true, x.id); assert.ok(x.como.length > 40 && x.respuesta, x.id); }
  assert.match(r.resultados.find(x => x.id === 'fallecida').respuesta, /cancelada por muerte/);
  assert.match(r.resultados.find(x => x.id === 'bitacora').respuesta, /se rompe en el paso \d+/);
  // Sin datos personales en la respuesta: ni cédulas ni nombres.
  assert.doesNotMatch(JSON.stringify(r), /\b9\d{9}\b/);
});

test('simulacro: se puede correr un solo intento, y uno que no existe da 404', async () => {
  const r = await SIM.correr('doble');
  assert.equal(r.intentos, 1); assert.equal(r.resultados[0].id, 'doble'); assert.equal(r.frenados, 1);
  assert.equal((await SIM.correr('otro')).status, 404);
});
