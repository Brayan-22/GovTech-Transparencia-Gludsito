// Capa analítica en ClickHouse Cloud (interfaz HTTP, sin dependencias).
// Cada consulta, entrega, confirmación, disputa o reporte se guarda como un evento sin datos
// personales: tipo, ciudad, fuente, apoyo, valor y un hash irreversible de la persona.
// Sin CLICKHOUSE_URL queda apagado y la analítica se calcula en memoria.
'use strict';
const crypto = require('node:crypto');

const DB = 'llego';
const COLS = ['ts', 'tipo', 'programa', 'ciudad', 'lugar', 'fuente', 'apoyo', 'resultado', 'persona', 'valor_cop'];

function createClickHouse(opts = {}) {
  const env = opts.env || process.env;
  const url = (opts.url ?? env.CLICKHOUSE_URL ?? '').replace(/\/+$/, '');
  const user = opts.user ?? env.CLICKHOUSE_USER ?? 'default';
  const password = opts.password ?? env.CLICKHOUSE_PASSWORD ?? '';
  const fetchImpl = opts.fetchImpl || globalThis.fetch;
  // La sal hace que el hash no se pueda revertir probando cédulas; sin sal fija, cambia en cada arranque.
  const salt = opts.salt ?? env.CLICKHOUSE_SALT ?? crypto.randomBytes(16).toString('hex');
  const activo = Boolean(url && password);
  const auth = 'Basic ' + Buffer.from(`${user}:${password}`).toString('base64');
  const stats = { enviados: 0, fallidos: 0, ultimo_error: null };
  let cola = [];
  let timer = null;

  async function http(query, body) {
    const res = await fetchImpl(`${url}/?${new URLSearchParams({ query, database: DB })}`, {
      method: 'POST', headers: { Authorization: auth, 'Content-Type': 'text/plain' }, body: body ?? '', signal: AbortSignal.timeout(15000)
    });
    const text = await res.text();
    if (!res.ok) throw new Error(`ClickHouse ${res.status}: ${text.slice(0, 200)}`);
    return text;
  }

  const persona = id => (id ? crypto.createHmac('sha256', salt).update(String(id)).digest('hex').slice(0, 16) : '');
  function evento(e) {
    return {
      ts: new Date(e.ts || Date.now()).toISOString().replace('T', ' ').replace('Z', ''),
      tipo: e.tipo, programa: e.programa || 'sismo-2026', ciudad: e.ciudad || '', lugar: e.lugar || '', fuente: e.fuente || '',
      apoyo: e.apoyo || '', resultado: e.resultado || '', persona: persona(e.persona), valor_cop: Math.max(0, Math.round(e.valor_cop || 0))
    };
  }

  async function insertar(tabla, filas) {
    if (!activo || !filas.length) return 0;
    await http(`INSERT INTO ${DB}.${tabla} FORMAT JSONEachRow`, filas.map(f => JSON.stringify(f)).join('\n'));
    return filas.length;
  }

  async function flush() {
    clearTimeout(timer); timer = null;
    if (!cola.length) return 0;
    const lote = cola; cola = [];
    try { await insertar('eventos', lote); stats.enviados += lote.length; return lote.length; }
    catch (e) { stats.fallidos += lote.length; stats.ultimo_error = e.message; return 0; }
  }

  // Encola y envía en lotes: la API nunca espera a ClickHouse para responder.
  function registrar(e) {
    if (!activo) return;
    cola.push(evento(e));
    if (cola.length >= 200) flush();
    else if (!timer) { timer = setTimeout(flush, 2000); timer.unref?.(); }
  }

  // Sentencias sin resultado (esquema). Solo las usa el script de carga.
  async function ejecutar(sql) { await http(sql); }

  async function consultar(sql) {
    const out = JSON.parse(await http(sql + ' FORMAT JSON'));
    return out.data;
  }

  return { activo, modo: activo ? 'clickhouse' : 'apagado', registrar, flush, insertar, consultar, ejecutar, evento, persona, stats: () => ({ modo: activo ? 'clickhouse' : 'apagado', ...stats, en_cola: cola.length }) };
}

// Consultas de la analítica. Fijas: ningún texto del usuario llega al SQL.
const CONSULTAS = {
  por_ciudad: `SELECT ciudad, countIf(tipo = 'entrega') AS entregas, countIf(tipo = 'confirmacion') AS confirmadas,
    countIf(tipo = 'disputa') AS disputas, countIf(tipo = 'duplicado_evitado') AS duplicados_evitados,
    sumIf(valor_cop, tipo = 'entrega') AS valor_entregado, sumIf(valor_cop, tipo = 'confirmacion') AS valor_confirmado
    FROM ${DB}.eventos WHERE ciudad != '' GROUP BY ciudad ORDER BY ciudad`,
  por_fuente: `SELECT fuente, countIf(tipo = 'entrega') AS entregas, countIf(tipo = 'confirmacion') AS confirmadas,
    round(100 * confirmadas / greatest(entregas, 1), 1) AS pct_confirmado
    FROM ${DB}.eventos WHERE fuente != '' GROUP BY fuente HAVING entregas >= 10 ORDER BY entregas DESC LIMIT 20`,
  por_dia: `SELECT toDate(ts) AS dia, countIf(tipo = 'entrega') AS entregas, countIf(tipo = 'confirmacion') AS confirmadas
    FROM ${DB}.eventos WHERE ts >= now() - INTERVAL 60 DAY GROUP BY dia ORDER BY dia`,
  contratado_vs_confirmado: `SELECT c.ciudad AS ciudad, c.contratado AS contratado, ifNull(e.confirmado, 0) AS confirmado
    FROM (SELECT ciudad, sum(valor) AS contratado FROM ${DB}.contratos_secop WHERE para_comerciantes GROUP BY ciudad) AS c
    LEFT JOIN (SELECT ciudad, sumIf(valor_cop, tipo = 'confirmacion') AS confirmado FROM ${DB}.eventos GROUP BY ciudad) AS e
    ON c.ciudad = e.ciudad ORDER BY contratado DESC`
};

module.exports = { createClickHouse, CONSULTAS, DB, COLS };
