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

// ---- Guía conversacional compartida (web, SMS y WhatsApp)
test('lee montos escritos como habla la gente y descarta lo que no es un monto', () => {
  const casos = { '800.000': 800000, '800 mil': 800000, '$ 1.200.000': 1200000, 'un millón': 1000000, '1,5 millones': 1500000, 'recibí 350000 pesos': 350000, 'medio millón': 500000, 'fue en mercancía': 0, '800': null, 'hola': null, '3': null };
  for (const [texto, esperado] of Object.entries(casos)) assert.equal(F.leerMonto(texto), esperado, texto);
  assert.equal(F.leerDeuda('debo un gota a gota'), 'gota');
  assert.equal(F.leerDeuda('no tengo gota a gota pero debo en el banco'), 'otras');
  assert.equal(F.leerDeuda('no', true), 'no');
  assert.equal(F.leerDeuda('hola'), null);
  assert.equal(F.leerPrioridad('quiero surtir el puesto', true), 'surtir');
  assert.equal(F.leerPrioridad('debo un gota a gota', true), null);
});

test('guía: la persona puede contar varias cosas de una vez y el motor solo pregunta lo que falta', async () => {
  let { estado: g, mensajes } = F.inicioGuia();
  assert.match(mensajes[0], /no una asesoría/);
  assert.match(mensajes[0], /inteligencia artificial/);
  const llamadas = [];
  const responder = async (mensaje, contexto, historial) => { llamadas.push({ mensaje, contexto, historial }); return { respuesta: 'Respuesta de la IA.', motor: 'claude' }; };
  let r = await F.turnoGuia(g, 'recibí 800 mil y debo un gota a gota', responder);
  assert.equal(r.estado.monto, 800000); assert.equal(r.estado.gota, true); assert.equal(r.estado.paso, 'uso');
  assert.match(r.mensajes[0], /Anotado: \$ 800\.000/);
  r = await F.turnoGuia(r.estado, '1', responder);
  assert.equal(r.estado.paso, 'libre'); assert.equal(r.motor, 'claude');
  assert.match(r.mensajes[0], /Mercancía y puesto: \$ 400\.000 \(50 %\)/);
  assert.equal(r.mensajes[1], 'Respuesta de la IA.');
  assert.equal(r.mensajes[2], F.AVISO);
  assert.deepEqual(llamadas[0].contexto, { monto: 800000, prioridad: 'surtir', gotaAGota: true, tieneDeudas: true, completo: true });
  assert.equal(r.sugerencias[0][0], '¿Cómo salgo del gota a gota?');
  // Pregunta libre: responde la IA, lleva el aviso y la pregunta ya hecha deja de sugerirse.
  r = await F.turnoGuia(r.estado, '¿Cómo salgo del gota a gota?', responder);
  assert.equal(r.mensajes[0], `Respuesta de la IA.\n\n${F.AVISO_CORTO}`);
  assert.equal(llamadas[1].historial.length, 2);
  assert.ok(!r.sugerencias.some(x => x[0] === '¿Cómo salgo del gota a gota?'));
  // Lección por número, otro monto y salida: sin gastar IA.
  const n = llamadas.length;
  r = await F.turnoGuia(r.estado, '3', responder); assert.match(r.mensajes[0], /^Pedir un crédito con cuidado/);
  r = await F.turnoGuia(r.estado, 'y si fueran 500 mil', responder); assert.match(r.mensajes[0], /repartir \$ 500\.000/);
  r = await F.turnoGuia(r.estado, 'salir', responder); assert.equal(r.salir, true);
  assert.equal(llamadas.length, n);
});

test('guía: una pregunta a mitad de camino se responde y se retoma el paso; sin IA responden las reglas', async () => {
  let r = await F.turnoGuia(F.nuevaGuia(), '¿esto tiene algún costo para mí?', async (m, ctx) => { assert.equal(ctx.completo, false); assert.equal(ctx.monto, null); return { respuesta: 'No cuesta nada.', motor: 'claude' }; });
  assert.equal(r.estado.paso, 'monto');
  assert.equal(r.mensajes[0], 'No cuesta nada.');
  assert.match(r.mensajes[1], /Cuánta plata recibiste/);
  r = await F.turnoGuia(r.estado, '800', null);
  assert.match(r.mensajes[0], /No alcancé a entender la cifra/);
  // Sin IA, con la IA caída o con una respuesta vacía: reglas fijas, nunca un error.
  for (const responder of [null, async () => { throw new Error('caída'); }, async () => ({ respuesta: '  ' })]) {
    let x = await F.turnoGuia(F.nuevaGuia(), '800000', responder);
    x = await F.turnoGuia(x.estado, 'pagar deudas', responder);
    x = await F.turnoGuia(x.estado, 'no debo nada', responder);
    assert.equal(x.estado.paso, 'libre'); assert.equal(x.motor, 'reglas');
    assert.match(x.mensajes[1], /Un primer paso para esta semana/);
    x = await F.turnoGuia(x.estado, '¿dónde guardo la plata?', responder);
    assert.match(x.mensajes[0], /Dónde guardar la plata/);
  }
  // Un estado dañado o vacío no rompe el motor.
  r = await F.turnoGuia({}, 'mercancía', null);
  assert.equal(r.estado.paso, 'libre');
});
