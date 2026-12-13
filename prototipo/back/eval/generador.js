// Generador del conjunto de evaluación («caso dorado oculto»). Datos ficticios y deterministas.
// Regla: este conjunto NO se usa para afinar los detectores. Solo se mide con él (npm run eval).
// Tiene su propia semilla, su propia población y anomalías que no son copia de las sembradas en
// la demo (src/anomalias.js → sembrarCasos). Cada anomalía lleva su etiqueta de verdad.
'use strict';
const Core = require('../src/core.js');

// Semilla vigente del caso dorado oculto: se fijó antes de correrla y no se cambia para mejorar el resultado.
// 7340591 ya no es oculta: con ella se encontraron los fallos que se corrigieron el 13-dic-2026.
const SEMILLA = 4081177; // distinta de la demo (2026) y de la anterior
const OTRAS_FUENTES = ['MinTIC', 'Fundación Reactiva', 'Cámara de Comercio', 'Fundación Tejedores', 'Corporación Eje Cafetero'];
const TASA_CONFIRMA = { 'Alcaldía de Manizales': 0.62, 'Alcaldía de Pereira': 0.62, 'Alcaldía de Cali': 0.62, MinTIC: 0.72, 'Fundación Reactiva': 0.55, 'Cámara de Comercio': 0.66, 'Fundación Tejedores': 0.58, 'Corporación Eje Cafetero': 0.6 };
const MONTOS = { 'Kit de mercancía': 'Kit de $ 800.000', 'Capital semilla': '$ 1.500.000', 'Espacio de venta temporal': '3 meses', 'Herramientas de trabajo': 'Kit de herramientas' };
const NOMBRES = ['Aura', 'Belisario', 'Clemencia', 'Dagoberto', 'Edilma', 'Fredy', 'Genoveva', 'Humberto', 'Irma', 'Jesús Antonio', 'Katerine', 'Lucero', 'Mauricio', 'Nubia', 'Orlando', 'Piedad', 'Ramiro', 'Stella', 'Teodoro', 'Ubaldina', 'Víctor Hugo', 'Yolanda', 'Zulma', 'Alba Nelly', 'Rubén Darío', 'Doris', 'Alirio', 'Marta Lucía', 'Gildardo', 'Rocío'];
const APELLIDOS = ['Aristizábal', 'Betancur', 'Cifuentes', 'Duque', 'Escobar', 'Franco', 'Grisales', 'Herrera', 'Idárraga', 'Jaramillo', 'Loaiza', 'Montoya', 'Naranjo', 'Orozco', 'Palacio', 'Quiceno', 'Ramírez', 'Suárez', 'Toro', 'Uribe', 'Vargas', 'Yepes', 'Zuluaga', 'Bermúdez', 'Cuesta', 'Delgado', 'Estrada', 'Gaviria', 'Hoyos', 'Mejía'];
const APOYOS = Core.SUPPORTS;
const dia = n => '2026-11-' + String(n).padStart(2, '0');

function generar({ semilla = SEMILLA, ahora = Date.now() } = {}) {
  const r = Core.rng(semilla);
  const pick = a => a[Math.floor(r() * a.length)];
  const usadas = new Set();
  const cedula = () => { let id; do { id = '97'; for (let i = 0; i < 8; i++) id += Math.floor(r() * 10); } while (usadas.has(id)); usadas.add(id); return id; };
  const nombre = () => `${pick(NOMBRES)} ${pick(APELLIDOS)} ${pick(APELLIDOS)}`;
  const toks = n => Core.norm(n).split(' ');
  const nombreAjeno = n => { let x; do { x = nombre(); } while (toks(x).some(t => toks(n).includes(t))); return x; };
  const variante = n => {
    const t = n.split(' '), k = r();
    if (k < 0.3) return Core.norm(n).toUpperCase();
    if (k < 0.55) return [t[t.length - 2], t[t.length - 1], ...t.slice(0, t.length - 2)].join(' ');
    if (k < 0.8) { const a = t.slice(); const i = a.length - 1; a[i] = a[i].slice(0, -2) + a[i].slice(-1); return a.join(' '); } // error de letra
    return t.length > 3 ? [t[0], ...t.slice(2)].join(' ') : n;
  };

  // ---------- población ----------
  const personas = [];
  const nueva = (ciudad, extra = {}) => {
    const city = ciudad || pick(Core.CITIES);
    const p = { pid: 'Q' + personas.length, id: cedula(), name: nombre(), city, zone: pick(Core.ZONES[city]), activity: pick(Core.ACTIVITIES), damage: pick(Core.DAMAGE), ...extra };
    personas.push(p);
    return p;
  };
  for (let i = 0; i < 300; i++) nueva();
  const base = personas.slice();
  const homonimos = [];
  for (let i = 0; i < 8; i++) {
    let o; do { o = pick(base); } while (homonimos.some(([a]) => a === o.pid));
    const h = nueva(null, { name: o.name });
    h.hom = true; homonimos.push([o.pid, h.pid]);
  }
  const libres = base.filter(p => !homonimos.some(([a]) => a === p.pid));
  for (let i = libres.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [libres[i], libres[j]] = [libres[j], libres[i]]; }
  const tomar = (k, f = () => true) => { const out = []; for (let i = 0; i < libres.length && out.length < k; i++) if (f(libres[i])) out.push(...libres.splice(i--, 1)); return out; };

  // Roles especiales (se reparten antes de crear registros).
  const rol = new Map();
  const asignar = (ps, x) => ps.forEach(p => rol.set(p.pid, x));
  const fallecidas = tomar(5); asignar(fallecidas, 'fallecida');
  const inexistentes = tomar(4); asignar(inexistentes, 'inexistente');
  const nombresDistintos = tomar(4); asignar(nombresDistintos, 'nombre');
  const dupTipeo = tomar(2); asignar(dupTipeo, 'tipeo');
  const dupMismaCiudad = tomar(3);
  const dupEntreCiudades = tomar(3);
  const sinDobles = tomar(6); // legítimos: dos apoyos distintos
  const anuladas = tomar(3); // legítimos: anulada y reentrega
  const trasladados = tomar(4); // legítimos: se mudaron de ciudad
  const jornada = tomar(7, p => p.city === 'Pereira'); // legítimo: jornada grande y confirmada
  const nuevoAmanecer = tomar(20), aliados = tomar(16), caminoReal = tomar(14);
  const plazaViva = tomar(15, p => p.city === 'Cali'), lazos = tomar(9, p => p.city === 'Pereira');
  const fuera = tomar(3), montos = tomar(3), consultora = tomar(1);

  // ---------- registros ----------
  const registros = [], ridPid = {};
  let nr = 0;
  const reg = (p, fuente, id, name, extra = {}) => {
    const x = { rid: 'Q' + (nr++), source: fuente, id, name, city: p.city, zone: p.zone, activity: p.activity, damage: p.damage, ...extra };
    registros.push(x); ridPid[x.rid] = p.pid; return x;
  };
  const censo = p => `Censo Alcaldía de ${p.city}`;
  const porPid = {};
  const guardar = (p, x) => (porPid[p.pid] = porPid[p.pid] || []).push(x.rid);
  for (const p of personas) {
    const k = rol.get(p.pid);
    if (k === 'inexistente') { const mal = Core.typoId(r, p.id); usadas.add(mal); p.idRegistrado = mal; guardar(p, reg(p, censo(p), mal, p.name)); continue; }
    if (k === 'nombre') { guardar(p, reg(p, censo(p), p.id, p.name)); guardar(p, reg(p, 'Listado Fundación Reactiva', p.id, nombreAjeno(p.name))); continue; }
    if (k === 'tipeo') { guardar(p, reg(p, censo(p), p.id, p.name)); const mal = Core.typoId(r, p.id); usadas.add(mal); guardar(p, reg(p, 'Listado Fundación Reactiva', mal, p.name)); continue; }
    const enCenso = k === 'fallecida' || r() < 0.7;
    const fuentes = [];
    if (enCenso) fuentes.push(censo(p));
    if (r() < 0.3) fuentes.push('Listado Fundación Reactiva');
    if (r() < 0.15) fuentes.push('Inscripción por WhatsApp');
    if (!fuentes.length) fuentes.push(censo(p));
    fuentes.forEach((f, i) => {
      let id = p.id, name = p.name;
      if (i > 0) { if (r() < 0.35) { id = Core.typoId(r, id); usadas.add(id); } else name = variante(name); }
      guardar(p, reg(p, f, id, name));
    });
  }
  // Inscripciones por líder: lote grande (anomalía) y lotes pequeños (legítimos).
  const lotes = [['Asociación Vendedores del Cable', dia(26), 9], ['Asociación Mercado Sur', dia(18), 4], ['Asociación Plaza Norte', dia(19), 3], ['Asociación Plaza Norte', dia(21), 3]];
  for (const [by, date, n] of lotes) for (let i = 0; i < n; i++) { const p = nueva(); guardar(p, reg(p, 'Inscripción por WhatsApp', p.id, p.name, { leader: true, by, date })); }

  // ---------- entregas ----------
  const entregas = [];
  const ent = (p, support, giver, o = {}) => {
    const d = { id: 'E' + (entregas.length + 1), rid: o.rid || porPid[p.pid][0], support, giver, city: o.city || p.city, place: o.place || p.zone, date: o.date || dia(1 + Math.floor(r() * 28)), confirm: o.confirm === undefined ? null : o.confirm, amount: o.amount || MONTOS[support], status: o.status || 'entregada' };
    entregas.push(d); return d;
  };
  const otroRid = p => porPid[p.pid][porPid[p.pid].length - 1];
  const confirma = giver => { const v = r(); return v < (TASA_CONFIRMA[giver] ?? 0.6) ? 'si' : v < (TASA_CONFIRMA[giver] ?? 0.6) + 0.03 ? 'disputa' : null; };
  const apoyo = () => pick(APOYOS);
  const otroApoyo = s => { let x; do { x = apoyo(); } while (x === s); return x; };
  const otraCiudad = c => pick(Core.CITIES.filter(x => x !== c));

  // Población general: entrega normal con probabilidad 0.4 (sin roles ni homónimos).
  const excluidos = new Set([...rol.keys(), ...homonimos.flat(), ...[dupMismaCiudad, dupEntreCiudades, sinDobles, anuladas, trasladados, jornada, nuevoAmanecer, aliados, caminoReal, plazaViva, lazos, fuera, montos, consultora].flat().map(p => p.pid), ...personas.slice(base.length + homonimos.length).map(p => p.pid)]);
  for (const p of personas) {
    if (excluidos.has(p.pid) || r() >= 0.4) continue;
    const giver = r() < 0.55 ? `Alcaldía de ${p.city}` : pick(OTRAS_FUENTES);
    ent(p, apoyo(), giver, { confirm: confirma(giver) });
  }
  // Legítimos difíciles.
  for (const [a, b] of homonimos) for (const pid of [a, b]) ent(personas.find(p => p.pid === pid), 'Kit de mercancía', 'Alcaldía de ' + personas.find(p => p.pid === pid).city, { confirm: 'si' });
  for (const p of sinDobles) { const s = apoyo(); ent(p, s, `Alcaldía de ${p.city}`, { confirm: 'si' }); ent(p, otroApoyo(s), 'Fundación Reactiva', { confirm: 'si' }); }
  for (const p of anuladas) { const s = apoyo(); ent(p, s, 'Fundación Tejedores', { status: 'anulada' }); ent(p, s, `Alcaldía de ${p.city}`, { confirm: 'si' }); }
  for (const p of trasladados) ent(p, apoyo(), 'MinTIC', { city: otraCiudad(p.city), place: 'Centro', confirm: 'si' });
  for (const p of jornada) ent(p, 'Kit de mercancía', 'Alcaldía de Pereira', { city: 'Pereira', place: 'Cuba', date: dia(20), confirm: 'si' });
  // Anomalías: personas fallecidas (tres con entrega), cédulas que no existen (dos con entrega).
  fallecidas.slice(0, 3).forEach(p => ent(p, 'Capital semilla', `Alcaldía de ${p.city}`, { confirm: null }));
  inexistentes.slice(0, 2).forEach(p => ent(p, apoyo(), 'Fundación Reactiva', { confirm: null }));
  // Doble entrega del mismo apoyo: en la misma ciudad, entre ciudades y con error de digitación en la cédula.
  for (const p of dupMismaCiudad) { ent(p, 'Kit de mercancía', `Alcaldía de ${p.city}`, { confirm: 'si' }); ent(p, 'Kit de mercancía', 'Cámara de Comercio', { confirm: null }); }
  for (const p of dupEntreCiudades) { const o = otraCiudad(p.city); ent(p, 'Capital semilla', `Alcaldía de ${p.city}`, { confirm: 'si' }); ent(p, 'Capital semilla', `Alcaldía de ${o}`, { city: o, confirm: null }); }
  for (const p of dupTipeo) { ent(p, 'Herramientas de trabajo', `Alcaldía de ${p.city}`, { confirm: 'si' }); ent(p, 'Herramientas de trabajo', 'Fundación Reactiva', { rid: otroRid(p), confirm: null }); }
  // Fuentes anómalas.
  nuevoAmanecer.forEach((p, i) => ent(p, apoyo(), 'Fundación Nuevo Amanecer', { confirm: i < 2 ? 'si' : null }));
  aliados.forEach((p, i) => ent(p, apoyo(), 'Distribuidora Aliados del Valle', { confirm: i < 5 ? 'si' : null }));
  caminoReal.forEach((p, i) => ent(p, apoyo(), 'Cooperativa Camino Real', { confirm: i < 5 ? 'disputa' : i < 11 ? 'si' : null }));
  plazaViva.forEach(p => ent(p, 'Herramientas de trabajo', 'Colectivo Plaza Viva', { city: 'Cali', place: 'Centro', date: dia(24), confirm: null }));
  lazos.forEach((p, i) => ent(p, 'Kit de mercancía', 'Fundación Lazos', { city: 'Pereira', place: 'La 41', date: dia(27), confirm: i < 4 ? 'si' : null }));
  fuera.forEach(p => ent(p, apoyo(), 'Fundación Reactiva', { city: 'Bogotá', place: 'Kennedy', confirm: null }));
  montos.forEach(p => ent(p, 'Capital semilla', `Alcaldía de ${p.city}`, { amount: '$ 80.000.000', confirm: null }));
  ent(consultora[0], apoyo(), 'Tienda Datos SAS', { confirm: null });

  // ---------- consultas y reportes ----------
  const accesos = [];
  for (let i = 0; i < 12; i++) accesos.push({ who: 'Tienda Datos SAS', ts: ahora - (i + 1) * 60000, lugar: 'Centro' });
  for (let i = 0; i < 10; i++) accesos.push({ who: 'Alcaldía de Cali', ts: ahora - (i + 1) * 90000, lugar: 'Centro' });
  const reportes = [];
  for (let i = 0; i < 5; i++) reportes.push({ city: 'Cali', zone: 'Siloé', category: 'Esta colecta parece falsa' });
  for (const [c, z] of [['Cali', 'Centro'], ['Cali', 'Centro'], ['Pereira', 'Cuba'], ['Pereira', 'La 41'], ['Manizales', 'Chipre'], ['Manizales', 'Chipre'], ['Cali', 'Alameda'], ['Pereira', 'Boston']]) reportes.push({ city: c, zone: z, category: 'En mi sector nadie ha recibido' });

  // ---------- etiquetas de verdad ----------
  const P = p => 'p:' + p.pid, F = f => 'f:' + f;
  const casos = [];
  const caso = (tipo, variante, clave, o = {}) => casos.push({ id: 'C' + String(casos.length + 1).padStart(2, '0'), tipo, variante, cubierto: o.cubierto !== false, principal: { tipo, clave }, derivadas: o.derivadas || [] });
  fallecidas.forEach((p, i) => caso('cedula_fallecida', i < 3 ? 'con entregas' : 'sin entregas', P(p)));
  inexistentes.forEach(p => caso('cedula_inexistente', 'cédula mal digitada en su única lista', P(p)));
  nombresDistintos.forEach(p => caso('cedula_nombres_distintos', 'misma cédula, nombre sin parecido', P(p)));
  dupMismaCiudad.forEach(p => caso('apoyo_duplicado', 'misma ciudad, dos fuentes', P(p)));
  dupEntreCiudades.forEach(p => caso('apoyo_duplicado', 'entre dos ciudades', P(p), { derivadas: [{ tipo: 'ciudad_distinta', clave: P(p) }] }));
  dupTipeo.forEach(p => caso('apoyo_duplicado', 'una entrega por la cédula con error de digitación', P(p)));
  caso('fuente_baja_confirmacion', '10 % confirmado, entregas dispersas', F('Fundación Nuevo Amanecer'));
  caso('fuente_baja_confirmacion', '31 % confirmado, entregas dispersas', F('Distribuidora Aliados del Valle'));
  caso('fuente_disputas', '5 disputas de 14 entregas', F('Cooperativa Camino Real'), { derivadas: [{ tipo: 'fuente_baja_confirmacion', clave: F('Cooperativa Camino Real') }] });
  caso('rafaga_entregas', '15 entregas sin confirmar, un lugar y un día', F('Colectivo Plaza Viva'), { derivadas: [{ tipo: 'fuente_baja_confirmacion', clave: F('Colectivo Plaza Viva') }] });
  caso('rafaga_entregas', '9 entregas, 4 confirmadas, un lugar y un día', F('Fundación Lazos'), { derivadas: [{ tipo: 'fuente_baja_confirmacion', clave: F('Fundación Lazos') }] });
  fuera.forEach(p => caso('fuera_de_territorio', 'entrega en Bogotá, fuera del programa', 'e:' + entregas.find(d => d.city === 'Bogotá' && d.rid === porPid[p.pid][0]).id));
  caso('consultas_sin_entrega', '12 consultas y 1 entrega', F('Tienda Datos SAS'));
  caso('inscripciones_en_lote', '9 inscripciones de un líder en un día', 'l:Asociación Vendedores del Cable');
  caso('reportes_concentrados', '5 reportes en una comuna', 'z:Cali · Siloé');
  montos.forEach(p => caso('monto_fuera_de_rango', '$ 80.000.000 por un apoyo de $ 1.500.000', 'e:' + entregas.find(d => d.amount === '$ 80.000.000' && d.rid === porPid[p.pid][0]).id));

  const legitimos = [];
  const leg = (descripcion, n, alarmas) => legitimos.push({ descripcion, n, alarmas });
  leg('homónimos con cédulas distintas que reciben el mismo apoyo', homonimos.length, homonimos.flatMap(([a, b]) => [a, b]).map(pid => ({ tipo: 'apoyo_duplicado', clave: 'p:' + pid })));
  leg('dos apoyos distintos de dos programas a la misma persona', sinDobles.length, sinDobles.map(p => ({ tipo: 'apoyo_duplicado', clave: P(p) })));
  leg('entrega anulada y reentrega del mismo apoyo', anuladas.length, anuladas.map(p => ({ tipo: 'apoyo_duplicado', clave: P(p) })));
  leg('comerciante que se mudó de ciudad y recibió allá', trasladados.length, trasladados.map(p => ({ tipo: 'ciudad_distinta', clave: P(p) })));
  leg('jornada legítima de 7 entregas, todas confirmadas, en un lugar y un día', 1, [{ tipo: 'rafaga_entregas', clave: F('Alcaldía de Pereira') }]);
  leg('líderes con lotes pequeños de inscripciones (4, 3 y 3)', 3, [{ tipo: 'inscripciones_en_lote', clave: 'l:Asociación Mercado Sur' }, { tipo: 'inscripciones_en_lote', clave: 'l:Asociación Plaza Norte' }]);
  leg('reportes ciudadanos dispersos (máximo 2 por comuna)', 7, []);
  leg('mismo comerciante con nombre escrito distinto o cédula con un dígito errado entre listas', registros.length - personas.length, []);

  const fallecidasIds = new Set(fallecidas.map(p => p.id));
  return {
    semilla, ahora,
    personas, registros, entregas, accesos, reportes,
    programa: { territorios: ['Manizales', 'Pereira', 'Cali'] },
    ridPid,
    registro: { fallecidas: [...fallecidasIds], conocidas: personas.filter(p => !rol.has(p.pid) || rol.get(p.pid) !== 'inexistente').map(p => p.id) },
    etiquetas: { casos, legitimos }
  };
}

// Registraduría ficticia del conjunto: responde con la misma forma que Croma (found, status).
function registroFicticio(ds) {
  const muertas = new Set(ds.registro.fallecidas), vivas = new Set(ds.registro.conocidas);
  return cedula => {
    const c = String(cedula || '').replace(/\D/g, '');
    if (muertas.has(c)) return { found: true, document_number: c, status: 'DECEASED' };
    if (vivas.has(c)) return { found: true, document_number: c, status: 'ALIVE' };
    return { found: false, document_number: c, status: null };
  };
}

// Arma el contexto que recibe el detector, igual que store.anomalias(): cruce de registros y uid.
function armarContexto(ds) {
  const res = Core.crossMatch(ds.registros);
  const ridToUid = {};
  res.persons.forEach(p => p.records.forEach(x => (ridToUid[x] = p.uid)));
  const uidPids = {};
  res.persons.forEach(p => (uidPids[p.uid] = new Set(p.records.map(x => ds.ridPid[x]))));
  const ctx = { persons: res.persons, records: ds.registros, deliveries: ds.entregas.map(d => ({ ...d, uid: ridToUid[d.rid] })), access: ds.accesos, reports: ds.reportes, review: res.review, programa: ds.programa, verificar: registroFicticio(ds) };
  return { ctx, mapas: { ridPid: ds.ridPid, uidPids, entregaPid: Object.fromEntries(ds.entregas.map(d => [d.id, ds.ridPid[d.rid]])) } };
}

module.exports = { generar, armarContexto, registroFicticio, SEMILLA };
