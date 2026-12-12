// Crea el esquema de Llegó en ClickHouse Cloud y carga:
//  1. el historial de eventos del registro de demo (sin datos personales);
//  2. los contratos de urgencia manifiesta de SECOP II en las tres ciudades desde el sismo.
// Escribe en la base: lo ejecuta una persona del equipo, con CLICKHOUSE_URL y CLICKHOUSE_PASSWORD.
// Uso: node --env-file=../.env scripts/cargar-clickhouse.js
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { createClickHouse } = require('../src/clickhouse.js');
const S = require('../src/store.js');
const { createCroma } = require('../src/croma.js');

const SOCRATA = 'https://www.datos.gov.co/resource/jbjy-vk9h.json';

async function contratosUrgencia(paraComerciantes) {
  const params = new URLSearchParams({
    $select: 'id_contrato, nombre_entidad, ciudad, fecha_de_firma, justificacion_modalidad_de, objeto_del_contrato, valor_del_contrato, urlproceso',
    $where: "ciudad in ('Cali','Pereira','Manizales') AND fecha_de_firma >= '2026-08-10' AND justificacion_modalidad_de = 'Urgencia manifiesta'",
    $limit: '5000'
  });
  const res = await fetch(`${SOCRATA}?${params}`, { headers: { 'User-Agent': 'llego-prototipo' }, signal: AbortSignal.timeout(90000) });
  if (!res.ok) throw new Error(`datos.gov.co respondió ${res.status}`);
  const filas = await res.json();
  const map = new Map();
  for (const x of filas) map.set(x.id_contrato, x);
  // Los contratos para comerciantes de datos-reales.json se suman aunque no sean de urgencia.
  for (const c of paraComerciantes) if (!map.has(c.id)) map.set(c.id, { id_contrato: c.id, nombre_entidad: c.entidad, ciudad: c.ciudad, fecha_de_firma: c.fecha, justificacion_modalidad_de: c.modalidad, objeto_del_contrato: c.objeto, valor_del_contrato: c.valor, urlproceso: c.url });
  const ids = new Set(paraComerciantes.map(c => c.id));
  return [...map.values()].map(x => ({
    id: x.id_contrato, entidad: String(x.nombre_entidad || ''), ciudad: x.ciudad, fecha: String(x.fecha_de_firma || '').slice(0, 10),
    modalidad: String(x.justificacion_modalidad_de || ''), objeto: String(x.objeto_del_contrato || '').replace(/\s+/g, ' ').slice(0, 500),
    valor: Math.max(0, Math.round(Number(x.valor_del_contrato || 0))), para_comerciantes: ids.has(x.id_contrato),
    url: typeof x.urlproceso === 'object' && x.urlproceso ? x.urlproceso.url || '' : String(x.urlproceso || '')
  }));
}

async function main() {
  const ch = createClickHouse();
  if (!ch.activo) throw new Error('Faltan CLICKHOUSE_URL y CLICKHOUSE_PASSWORD (ver prototipo/.env.example).');
  if (!process.env.CLICKHOUSE_SALT) console.warn('Aviso: sin CLICKHOUSE_SALT el hash de persona cambia en cada arranque.');

  const sql = fs.readFileSync(path.join(__dirname, '..', 'sql', 'clickhouse.sql'), 'utf8')
    .split('\n').filter(l => !l.trim().startsWith('--')).join('\n')
    .split(';').map(x => x.trim()).filter(Boolean);
  for (const q of sql) await ch.ejecutar(q);
  console.log(`Esquema listo (${sql.length} sentencias).`);

  const st = S.createStore({ croma: createCroma({ apiKey: '' }), clickhouse: ch });
  const eventos = st.eventos.map(ch.evento);
  // Para no duplicar: si ya hay eventos, solo se recarga con --reiniciar (vacía las dos tablas).
  const [{ n }] = await ch.consultar('SELECT count() AS n FROM llego.eventos');
  if (Number(n) > 0) {
    if (!process.argv.includes('--reiniciar')) throw new Error(`llego.eventos ya tiene ${n} filas. Para recargar desde cero: npm run clickhouse:cargar -- --reiniciar`);
    await ch.ejecutar('TRUNCATE TABLE llego.eventos');
    await ch.ejecutar('TRUNCATE TABLE llego.contratos_secop');
  }
  for (let i = 0; i < eventos.length; i += 5000) await ch.insertar('eventos', eventos.slice(i, i + 5000));
  console.log(`Eventos cargados: ${eventos.length}.`);

  const datos = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'datos-reales.json'), 'utf8'));
  const contratos = await contratosUrgencia(datos.secop.para_comerciantes.lista);
  await ch.insertar('contratos_secop', contratos);
  console.log(`Contratos de SECOP II cargados: ${contratos.length} (${contratos.filter(c => c.para_comerciantes).length} para comerciantes).`);
}
if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
module.exports = { contratosUrgencia };
