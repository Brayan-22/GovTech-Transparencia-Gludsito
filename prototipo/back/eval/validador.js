// Validador del caso dorado oculto: compara los hallazgos del detector con las etiquetas de verdad.
// No conoce el detector: solo recibe sus hallazgos (la salida de Anomalias.detectar).
'use strict';

// Claves con las que un hallazgo se puede atar a una etiqueta (persona, fuente, entrega, zona, líder).
function clavesDe(h, mapas) {
  const k = new Set();
  const uid = h.persona;
  if (uid && mapas.uidPids[uid]) mapas.uidPids[uid].forEach(pid => k.add('p:' + pid));
  (h.registros || []).forEach(rid => mapas.ridPid[rid] && k.add('p:' + mapas.ridPid[rid]));
  (h.entregas || []).forEach(id => k.add('e:' + id));
  if (h.fuente) k.add('f:' + h.fuente);
  if (h.tipo === 'reportes_concentrados') k.add('z:' + h.ref);
  if (h.tipo === 'inscripciones_en_lote') k.add('l:' + String(h.ref).split('|')[0]);
  return k;
}
const coincide = (h, claves, e) => h.tipo === e.tipo && claves.has(e.clave);
const razon = (n, d) => (d ? Math.round((1000 * n) / d) / 10 : null);

function validar(hallazgos, etiquetas, mapas) {
  const claves = hallazgos.map(h => clavesDe(h, mapas));
  const clasif = hallazgos.map(() => ({ rol: 'falsa_alarma', origen: 'población general' }));
  const casos = etiquetas.casos.map(c => {
    const aciertos = [];
    hallazgos.forEach((h, i) => { if (coincide(h, claves[i], c.principal)) { aciertos.push(i); clasif[i] = { rol: 'principal', caso: c.id }; } });
    hallazgos.forEach((h, i) => { if (clasif[i].rol === 'falsa_alarma' && c.derivadas.some(e => coincide(h, claves[i], e))) clasif[i] = { rol: 'derivada', caso: c.id }; });
    return { ...c, encontrado: aciertos.length > 0 };
  });
  // Lo que sobra son falsas alarmas; si cae sobre un caso legítimo difícil, se anota cuál.
  hallazgos.forEach((h, i) => {
    if (clasif[i].rol !== 'falsa_alarma') return;
    const l = etiquetas.legitimos.find(x => x.alarmas.some(e => coincide(h, claves[i], e)));
    if (l) clasif[i].origen = l.descripcion;
  });

  const tipos = new Set([...casos.map(c => c.tipo), ...hallazgos.map(h => h.tipo)]);
  const por_tipo = {};
  for (const t of [...tipos].sort()) {
    const cs = casos.filter(c => c.tipo === t), hs = hallazgos.map((h, i) => ({ h, c: clasif[i] })).filter(x => x.h.tipo === t);
    const explicados = hs.filter(x => x.c.rol !== 'falsa_alarma').length;
    const enc = cs.filter(c => c.encontrado).length;
    por_tipo[t] = { cubierto: cs.length ? cs.every(c => c.cubierto) : true, casos: cs.length, encontrados: enc, escapados: cs.length - enc, hallazgos: hs.length, falsas_alarmas: hs.length - explicados, precision_pct: razon(explicados, hs.length), exhaustividad_pct: razon(enc, cs.length) };
  }
  const suma = (f, g = () => true) => Object.entries(por_tipo).filter(([, v]) => g(v)).reduce((a, [, v]) => a + f(v), 0);
  const resumen = g => {
    const casosN = suma(v => v.casos, g), enc = suma(v => v.encontrados, g), hs = suma(v => v.hallazgos, g), fa = suma(v => v.falsas_alarmas, g);
    return { casos: casosN, encontrados: enc, escapados: casosN - enc, hallazgos: hs, falsas_alarmas: fa, precision_pct: razon(hs - fa, hs), exhaustividad_pct: razon(enc, casosN) };
  };
  return {
    por_tipo,
    total: resumen(),
    solo_tipos_con_detector: resumen(v => v.cubierto),
    escapados: casos.filter(c => !c.encontrado).map(c => ({ id: c.id, tipo: c.tipo, variante: c.variante, cubierto: c.cubierto })),
    falsas_alarmas: hallazgos.map((h, i) => ({ h, c: clasif[i] })).filter(x => x.c.rol === 'falsa_alarma').map(x => ({ tipo: x.h.tipo, severidad: x.h.severidad, titulo: x.h.titulo, origen: x.c.origen })),
    falsas_alarmas_por_severidad: hallazgos.reduce((a, h, i) => { if (clasif[i].rol === 'falsa_alarma') a[h.severidad] = (a[h.severidad] || 0) + 1; return a; }, {})
  };
}

module.exports = { validar, clavesDe };
