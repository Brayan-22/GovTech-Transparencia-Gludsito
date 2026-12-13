// Pruebas de la guía de educación financiera: reparto de ejemplo y lecciones.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const F = require('../src/finanzas.js');

test('el reparto siempre suma el monto y el 100 %', () => {
  for (const monto of [0, 1, 999, 350000, 1500000, 2777777])
    for (const prioridad of [...Object.keys(F.PRIORIDADES), 'otra'])
      for (const gotaAGota of [true, false])
        for (const tieneDeudas of [true, false]) {
          const r = F.plan({ monto, prioridad, gotaAGota, tieneDeudas });
          assert.equal(r.partes.reduce((a, x) => a + x.valor, 0), monto);
          assert.equal(r.partes.reduce((a, x) => a + x.pct, 0), 100);
          assert.ok(r.partes.every(x => x.valor >= 0 && x.pct > 0));
        }
});

test('con gota a gota sube el abono a deudas sin dejar el negocio sin surtido', () => {
  const sin = F.plan({ monto: 1500000, prioridad: 'surtir' });
  const con = F.plan({ monto: 1500000, prioridad: 'surtir', gotaAGota: true });
  const pct = (r, id) => (r.partes.find(x => x.id === id) || { pct: 0 }).pct;
  assert.ok(pct(con, 'deudas') > pct(sin, 'deudas'));
  assert.ok(pct(con, 'mercancia') >= 30);
  assert.match(F.textoPlan(con), /gota a gota/);
});

test('sin deudas, esa parte pasa al colchón', () => {
  const r = F.plan({ monto: 1000000, prioridad: 'nose', tieneDeudas: false });
  assert.equal(r.partes.find(x => x.id === 'deudas'), undefined);
  assert.equal(r.partes.find(x => x.id === 'colchon').pct, 35);
});

test('apoyo en especie: no inventa cifras', () => {
  const t = F.textoPlan(F.plan({ monto: 0 }));
  assert.doesNotMatch(t, /\$/);
  assert.match(t, /surtir/);
});

test('montos escritos de cualquier forma', () => {
  assert.equal(F.limpiarMonto('$ 1.500.000'), 1500000);
  assert.equal(F.limpiarMonto('1500000 pesos'), 1500000);
  assert.equal(F.limpiarMonto('nada'), 0);
  assert.equal(F.pesos(1500000), '$ 1.500.000');
});

test('el aviso deja la responsabilidad en la persona y las lecciones no nombran marcas ni prometen ganancias', () => {
  assert.match(F.AVISO, /responsabilidad/);
  assert.match(F.AVISO, /no una asesoría/);
  const todo = F.TEMAS.map(t => t.titulo + ' ' + t.texto).join(' ') + F.DONDE_APRENDER;
  assert.doesNotMatch(todo, /nequi|daviplata|bancolombia|davivienda|bitcoin|cripto|acciones/i);
  assert.doesNotMatch(todo, /garantiza|rentabilidad del|\d+ ?% (mensual|anual)/i);
  assert.equal(F.tema(1).id, 'gota');
  assert.equal(F.tema(99), null);
  assert.equal(F.menuTemas().split('\n').length, F.TEMAS.length + 2);
});
