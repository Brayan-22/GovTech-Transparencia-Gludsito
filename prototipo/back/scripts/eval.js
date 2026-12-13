// Evaluación del detector de anomalías con el caso dorado oculto. Uso: npm run eval
// Sin red y sin .env: la Registraduría es la ficticia del conjunto (misma forma que Croma).
// REGLA: este conjunto no se usa para afinar los detectores; solo para medirlos.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const A = require('../src/anomalias.js');
const { generar, armarContexto, SEMILLA } = require('../eval/generador.js');
const { validar } = require('../eval/validador.js');

function correr(opts = {}) {
  const ds = generar(opts);
  const { ctx, mapas } = armarContexto(ds);
  const hallazgos = A.detectar(ctx);
  const res = validar(hallazgos, ds.etiquetas, mapas);
  return { ds, hallazgos, res };
}

function imprimir({ ds, hallazgos, res }) {
  const pad = (s, n) => String(s).padEnd(n), num = (s, n) => String(s ?? '—').padStart(n);
  const p = v => (v == null ? '—' : v + ' %');
  console.log(`\nCaso dorado oculto · semilla ${ds.semilla} · ${ds.personas.length} comerciantes, ${ds.registros.length} registros, ${ds.entregas.length} entregas`);
  console.log(`Anomalías inyectadas: ${ds.etiquetas.casos.length} · hallazgos del detector: ${hallazgos.length}\n`);
  console.log(pad('Tipo', 28) + num('Casos', 6) + num('Halló', 7) + num('Escapó', 8) + num('Alarmas', 9) + num('Falsas', 8) + num('Precisión', 11) + num('Exhaust.', 10));
  console.log('-'.repeat(87));
  for (const [t, v] of Object.entries(res.por_tipo)) console.log(pad(t + (v.cubierto ? '' : ' *'), 28) + num(v.casos, 6) + num(v.encontrados, 7) + num(v.escapados, 8) + num(v.hallazgos, 9) + num(v.falsas_alarmas, 8) + num(p(v.precision_pct), 11) + num(p(v.exhaustividad_pct), 10));
  console.log('-'.repeat(87));
  const fila = (n, v) => console.log(pad(n, 28) + num(v.casos, 6) + num(v.encontrados, 7) + num(v.escapados, 8) + num(v.hallazgos, 9) + num(v.falsas_alarmas, 8) + num(p(v.precision_pct), 11) + num(p(v.exhaustividad_pct), 10));
  fila('Total', res.total);
  if (res.solo_tipos_con_detector.casos !== res.total.casos) { fila('Solo tipos con detector', res.solo_tipos_con_detector); console.log('\n* No existe un detector para este tipo: se mide la brecha, no se ajusta.'); }
  if (res.escapados.length) { console.log('\nSe le escaparon:'); res.escapados.forEach(e => console.log(`  ${e.id} ${e.tipo}${e.cubierto ? '' : ' *'} — ${e.variante}`)); }
  if (res.falsas_alarmas.length) { console.log('\nFalsas alarmas:'); res.falsas_alarmas.forEach(f => console.log(`  [${f.severidad}] ${f.tipo} — ${f.titulo} (origen: ${f.origen})`)); }
  console.log('');
}

if (require.main === module) {
  const i = process.argv.indexOf('--semilla');
  const semilla = i > 0 ? Number(process.argv[i + 1]) : SEMILLA;
  if (!Number.isInteger(semilla)) { console.error('Uso: npm run eval -- --semilla N'); process.exit(1); }
  const out = correr({ semilla });
  console.log('Corrida del ' + new Date().toISOString());
  imprimir(out);
  const dir = path.join(__dirname, '..', 'eval');
  const json = { semilla, conjunto: { comerciantes: out.ds.personas.length, registros: out.ds.registros.length, entregas: out.ds.entregas.length, anomalias_inyectadas: out.ds.etiquetas.casos.length, casos_legitimos_dificiles: out.ds.etiquetas.legitimos.reduce((a, l) => a + l.n, 0) }, hallazgos_detector: out.hallazgos.length, ...out.res };
  // Solo la semilla vigente se guarda: el archivo no lleva fecha para que no cambie si el resultado no cambia.
  if (semilla === SEMILLA) { fs.writeFileSync(path.join(dir, 'resultado.json'), JSON.stringify(json, null, 2) + '\n'); console.log('Resumen escrito en eval/resultado.json'); }
  else console.log('Semilla distinta de la vigente: no se escribe resultado.json.');
}
module.exports = { correr };
