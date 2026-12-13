'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { generar, armarContexto } = require('../eval/generador.js');
const { validar } = require('../eval/validador.js');

test('el conjunto de evaluación es determinista y depende de la semilla', () => {
  const a = JSON.stringify(generar({ ahora: 1 })), b = JSON.stringify(generar({ ahora: 1 }));
  assert.equal(a, b);
  assert.notEqual(a, JSON.stringify(generar({ semilla: 99, ahora: 1 })));
});

test('el conjunto usa cédulas ficticias y etiqueta cada anomalía', () => {
  const ds = generar({ ahora: 1 });
  assert.ok(ds.registros.every(r => /^9\d{8,9}$/.test(r.id)));
  assert.ok(ds.etiquetas.casos.length > 0 && ds.etiquetas.legitimos.length > 0);
  const { ctx } = armarContexto(ds);
  assert.ok(ctx.deliveries.every(d => d.uid), 'toda entrega pertenece a una persona');
});

test('el validador cuenta aciertos, escapes y falsas alarmas con un caso de juguete', () => {
  const mapas = { ridPid: { r1: 'A' }, uidPids: { U1: new Set(['A']), U2: new Set(['B']) } };
  const etiquetas = {
    casos: [
      { id: 'C1', tipo: 'cedula_fallecida', variante: 'x', cubierto: true, principal: { tipo: 'cedula_fallecida', clave: 'p:A' }, derivadas: [] },
      { id: 'C2', tipo: 'apoyo_duplicado', variante: 'y', cubierto: true, principal: { tipo: 'apoyo_duplicado', clave: 'p:C' }, derivadas: [] },
      { id: 'C3', tipo: 'monto_fuera_de_rango', variante: 'z', cubierto: false, principal: { tipo: 'monto_fuera_de_rango', clave: 'e:E9' }, derivadas: [] }
    ],
    legitimos: [{ descripcion: 'caso difícil', n: 1, alarmas: [{ tipo: 'ciudad_distinta', clave: 'p:B' }] }]
  };
  const hallazgos = [
    { tipo: 'cedula_fallecida', severidad: 'alta', titulo: 't1', persona: 'U1' },
    { tipo: 'ciudad_distinta', severidad: 'baja', titulo: 't2', persona: 'U2' },
    { tipo: 'rafaga_entregas', severidad: 'media', titulo: 't3', fuente: 'F' }
  ];
  const r = validar(hallazgos, etiquetas, mapas);
  assert.equal(r.total.casos, 3);
  assert.equal(r.total.encontrados, 1);
  assert.equal(r.total.escapados, 2);
  assert.equal(r.total.hallazgos, 3);
  assert.equal(r.total.falsas_alarmas, 2);
  assert.equal(r.falsas_alarmas.find(f => f.tipo === 'ciudad_distinta').origen, 'caso difícil');
  assert.equal(r.falsas_alarmas.find(f => f.tipo === 'rafaga_entregas').origen, 'población general');
  assert.equal(r.solo_tipos_con_detector.casos, 2);
  assert.equal(r.por_tipo.cedula_fallecida.precision_pct, 100);
});
