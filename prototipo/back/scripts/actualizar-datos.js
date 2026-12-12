// Trae cifras reales de datos abiertos y las guarda en data/datos-reales.json.
// SECOP II (datos.gov.co, Socrata): contratos de las tres ciudades desde el sismo.
// DANE (GEIH, anexo de informalidad jul-sep 2026): se transcribe con su enlace de origen.
// Uso: node scripts/actualizar-datos.js   (sin llaves: la API de datos.gov.co es pública)
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const SOCRATA = 'https://www.datos.gov.co/resource/jbjy-vk9h.json';
const SISMO = '2026-08-10';
const CIUDADES = ['Cali', 'Pereira', 'Manizales'];
const IN = `ciudad in (${CIUDADES.map(c => `'${c}'`).join(',')})`;

async function q(params) {
  const url = SOCRATA + '?' + new URLSearchParams(Object.fromEntries(Object.entries(params).map(([k, v]) => ['$' + k, v])));
  const res = await fetch(url, { headers: { 'User-Agent': 'llego-prototipo' }, signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error(`datos.gov.co respondió ${res.status}`);
  return res.json();
}
const n = x => Number(x || 0);

async function secop(hasta) {
  const urg = async (a, b) => q({ select: 'ciudad, count(*) as n, sum(valor_del_contrato) as v', where: `${IN} AND justificacion_modalidad_de='Urgencia manifiesta' AND fecha_de_firma between '${a}' and '${b}'`, group: 'ciudad' });
  const prevA = '2025' + SISMO.slice(4), prevB = '2025' + hasta.slice(4);
  const [ahora, antes] = await Promise.all([urg(SISMO, hasta), urg(prevA, prevB)]);
  const fila = rows => Object.fromEntries(CIUDADES.map(c => { const r = rows.find(x => x.ciudad === c) || {}; return [c, { contratos: n(r.n), valor: Math.round(n(r.v)) }]; }));
  const sismo = await q({ select: 'count(*) as n, sum(valor_del_contrato) as v', where: `${IN} AND fecha_de_firma >= '${SISMO}' AND upper(objeto_del_contrato) like '%SISMO%'` });
  // Contratos para comerciantes y unidades productivas afectadas: lo «comprado» frente a lo entregado.
  // No se guarda el contratista: en contratos de prestación de servicios es una persona natural.
  const kw = ['COMERCIANT', 'CAPITAL SEMILLA', 'ACTIVACIÓN PRODUCTIVA', 'ACTIVACION PRODUCTIVA', 'UNIDADES PRODUCTIVAS'];
  const com = await q({
    select: 'id_contrato, nombre_entidad, ciudad, objeto_del_contrato, valor_del_contrato, valor_pagado, fecha_de_firma, justificacion_modalidad_de, urlproceso',
    where: `${IN} AND fecha_de_firma >= '${SISMO}' AND (${kw.map(k => `upper(objeto_del_contrato) like '%${k}%'`).join(' OR ')}) AND (justificacion_modalidad_de='Urgencia manifiesta' OR upper(objeto_del_contrato) like '%SISMO%')`,
    order: 'valor_del_contrato DESC', limit: '50'
  });
  const contratos = com.map(x => ({
    id: x.id_contrato, entidad: x.nombre_entidad, ciudad: x.ciudad, objeto: String(x.objeto_del_contrato || '').replace(/\s+/g, ' ').slice(0, 220),
    valor: Math.round(n(x.valor_del_contrato)), pagado_reportado: Math.round(n(x.valor_pagado)), fecha: String(x.fecha_de_firma || '').slice(0, 10),
    modalidad: x.justificacion_modalidad_de, url: x.urlproceso && x.urlproceso.url ? x.urlproceso.url : x.urlproceso
  }));
  return {
    fuente: 'SECOP II, contratos electrónicos (datos.gov.co, conjunto jbjy-vk9h)', url: 'https://www.datos.gov.co/Gastos-Gubernamentales/SECOP-II-Contratos-Electr-nicos/jbjy-vk9h',
    periodo: { desde: SISMO, hasta }, periodo_comparacion: { desde: prevA, hasta: prevB },
    urgencia_manifiesta: { ahora: fila(ahora), mismo_periodo_2025: fila(antes) },
    objeto_menciona_sismo: { contratos: n(sismo[0].n), valor: Math.round(n(sismo[0].v)) },
    para_comerciantes: { contratos: contratos.length, valor: contratos.reduce((s, x) => s + x.valor, 0), pagado_reportado: contratos.reduce((s, x) => s + x.pagado_reportado, 0), lista: contratos }
  };
}

const DANE = {
  fuente: 'DANE, Gran Encuesta Integrada de Hogares (GEIH), anexo de informalidad, trimestre julio-septiembre 2026',
  url: 'https://www.dane.gov.co/files/operaciones/GEIH/anex-GEIHEISS-jul-sep2026.xlsx',
  periodo: 'jul-sep 2026', unidad: 'miles de personas',
  ciudades: {
    Cali: { area: 'Cali A.M. (incluye Yumbo)', informalidad_pct: 44.5, ocupados_miles: 1129.0, informales_miles: 502.6 },
    Pereira: { area: 'Pereira A.M. (incluye Dosquebradas y La Virginia)', informalidad_pct: 38.4, ocupados_miles: 303.9, informales_miles: 116.7 },
    Manizales: { area: 'Manizales A.M. (incluye Villamaría)', informalidad_pct: 33.9, ocupados_miles: 241.8, informales_miles: 82.1 }
  }
};
const RETO = { fuente: 'Reto «Apoyos que se pueden seguir», MinTIC', url: 'https://hack.usecroma.com/retos/apoyos-que-se-pueden-seguir', unidades_productivas_afectadas_cali: 7263 };

async function main() {
  const hasta = new Date().toISOString().slice(0, 10);
  const out = { generado: new Date().toISOString(), secop: await secop(hasta), dane: DANE, reto: RETO };
  const file = path.join(__dirname, '..', 'data', 'datos-reales.json');
  fs.writeFileSync(file, JSON.stringify(out, null, 2) + '\n');
  const s = out.secop;
  console.log(`Urgencia manifiesta desde el sismo: ${Object.values(s.urgencia_manifiesta.ahora).reduce((a, x) => a + x.contratos, 0)} contratos; mismo periodo 2025: ${Object.values(s.urgencia_manifiesta.mismo_periodo_2025).reduce((a, x) => a + x.contratos, 0)}.`);
  console.log(`Para comerciantes: ${s.para_comerciantes.contratos} contratos por $${(s.para_comerciantes.valor / 1e9).toFixed(2)} mil millones. Guardado en ${file}`);
}
if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
module.exports = { secop, DANE, RETO };
