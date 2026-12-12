// Cliente de Croma (aliado del evento) para verificar identidad y entidades:
// - Registraduría: si una cédula existe y si está vigente o cancelada por muerte.
// - RUES: si el NIT de una fuente privada existe y su matrícula está activa.
// Sin CROMA_API_KEY funciona en modo simulado, con la misma forma de respuesta.
// Solo se guarda el resultado (vigente, fallecida, no encontrada), nunca datos de la persona.
'use strict';
const A = require('./anomalias.js');

const BASE = process.env.CROMA_BASE_URL || 'https://api.croma.run';
const TIMEOUT_MS = 8000;
const TTL_MS = 24 * 3600 * 1000;

function createCroma({ apiKey = process.env.CROMA_API_KEY || '', fetchImpl = globalThis.fetch } = {}) {
  const cache = new Map();
  const stats = { reales: 0, simuladas: 0, cache: 0, errores: 0, cuota_restante: null };
  const modo = apiKey ? 'real' : 'simulado';

  async function post(path, body) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetchImpl(BASE + path, { method: 'POST', signal: ctrl.signal, headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const left = res.headers && res.headers.get && res.headers.get('x-ratelimit-remaining');
      if (left != null) stats.cuota_restante = Number(left);
      if (res.status === 429) throw Object.assign(new Error('Croma: cuota agotada'), { code: 'cuota' });
      if (res.status === 401) throw Object.assign(new Error('Croma: llave no válida'), { code: 'llave' });
      if (!res.ok) throw Object.assign(new Error('Croma respondió ' + res.status), { code: 'servicio' });
      const j = await res.json();
      return j.data || j;
    } finally { clearTimeout(t); }
  }

  async function cached(key, fn) {
    const hit = cache.get(key);
    if (hit && Date.now() - hit.ts < TTL_MS) { stats.cache++; return { ...hit.v, cache: true }; }
    const v = await fn();
    cache.set(key, { ts: Date.now(), v });
    return v;
  }

  // Estado: vigente | fallecida | no_encontrada | por_confirmar (si Croma no responde).
  async function verificarCedula(cedula) {
    const c = String(cedula || '').replace(/\D/g, '');
    if (c.length < 6 || c.length > 10) return { estado: 'invalida', fuente: 'validación local' };
    return cached('ced:' + c, async () => {
      if (modo === 'simulado') { stats.simuladas++; return traducirCedula(A.simularRegistraduria(c), 'Registraduría (simulada)'); }
      try { stats.reales++; return traducirCedula(await post('/co/registraduria/vital-status/v1', { document_number: c }), 'Registraduría vía Croma'); }
      catch (e) { stats.errores++; return { estado: 'por_confirmar', fuente: 'Registraduría vía Croma', motivo: e.code || 'red' }; }
    });
  }

  async function verificarNit(nit) {
    const n = String(nit || '').replace(/\D/g, '');
    if (n.length < 8 || n.length > 10) return { estado: 'invalido', fuente: 'validación local' };
    return cached('nit:' + n, async () => {
      if (modo === 'simulado') { stats.simuladas++; return { estado: n.endsWith('0') ? 'no_encontrado' : 'activa', razon_social: n.endsWith('0') ? null : 'Entidad de prueba ' + n.slice(-3), fuente: 'RUES (simulado)' }; }
      try {
        stats.reales++;
        const d = await post('/co/rues/entity-by-nit/v1', { document_number: n });
        if (!d.found) return { estado: 'no_encontrado', fuente: 'RUES vía Croma' };
        const e = d.entity || {};
        return { estado: String(e.registration_status || '').toUpperCase() === 'ACTIVA' ? 'activa' : 'inactiva', razon_social: e.name || e.business_name || null, ultima_renovacion: e.last_renewed_year || null, fuente: 'RUES vía Croma' };
      } catch (e) { stats.errores++; return { estado: 'por_confirmar', fuente: 'RUES vía Croma', motivo: e.code || 'red' }; }
    });
  }

  return { modo, verificarCedula, verificarNit, stats: () => ({ modo, ...stats, en_cache: cache.size }) };
}

function traducirCedula(d, fuente) {
  if (!d || d.found === false) return { estado: 'no_encontrada', fuente };
  return { estado: d.status === 'DECEASED' ? 'fallecida' : 'vigente', fuente };
}

module.exports = { createCroma };
