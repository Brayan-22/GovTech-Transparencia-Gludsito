// Núcleo del prototipo: datos sintéticos, cruce de registros, reglas de duplicidad,
// agregados públicos y validador. Sin DOM: se puede probar con Node.
(function (root) {
  'use strict';

  // ---------- utilidades ----------
  function rng(seed) { // mulberry32
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/\bma\.?\s/g, 'maria ').replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const digits = s => String(s || '').replace(/\D/g, '');

  function damerau(a, b) {
    const n = a.length, m = b.length;
    if (Math.abs(n - m) > 2) return 3;
    const d = [];
    for (let i = 0; i <= n; i++) { d[i] = [i]; }
    for (let j = 0; j <= m; j++) d[0][j] = j;
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= m; j++) {
        const c = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[n][m];
  }

  function jaroWinkler(s1, s2) {
    if (s1 === s2) return 1;
    const l1 = s1.length, l2 = s2.length;
    if (!l1 || !l2) return 0;
    const win = Math.max(0, Math.floor(Math.max(l1, l2) / 2) - 1);
    const m1 = new Array(l1).fill(false), m2 = new Array(l2).fill(false);
    let matches = 0;
    for (let i = 0; i < l1; i++) {
      for (let j = Math.max(0, i - win); j < Math.min(l2, i + win + 1); j++) {
        if (!m2[j] && s1[i] === s2[j]) { m1[i] = m2[j] = true; matches++; break; }
      }
    }
    if (!matches) return 0;
    let t = 0, k = 0;
    for (let i = 0; i < l1; i++) if (m1[i]) { while (!m2[k]) k++; if (s1[i] !== s2[k]) t++; k++; }
    const jaro = (matches / l1 + matches / l2 + (matches - t / 2) / matches) / 3;
    let p = 0; while (p < 4 && s1[p] === s2[p]) p++;
    return jaro + p * 0.1 * (1 - jaro);
  }

  // Similitud de nombres por tokens: tolera tildes, segundo nombre omitido y orden distinto.
  function nameSim(a, b) {
    const ta = norm(a).split(' ').filter(Boolean), tb = norm(b).split(' ').filter(Boolean);
    if (!ta.length || !tb.length) return 0;
    const [s, l] = ta.length <= tb.length ? [ta, tb] : [tb, ta];
    let sum = 0;
    for (const x of s) { let best = 0; for (const y of l) best = Math.max(best, jaroWinkler(x, y)); sum += best; }
    const firstOk = jaroWinkler(ta[0], tb[0]) >= 0.85 ? 1 : 0.85;
    return (sum / s.length) * firstOk;
  }

  // ---------- catálogos ----------
  const CITIES = ['Manizales', 'Pereira', 'Cali'];
  const ZONES = {
    Manizales: ['Centro', 'La Galería', 'Chipre', 'La Enea', 'San José', 'Cable'],
    Pereira: ['Centro', 'La 41', 'Cuba', 'Boston', 'Villa Santana', 'Olímpica'],
    Cali: ['Centro', 'Siloé', 'Santa Elena', 'Distrito de Aguablanca', 'Alameda', 'San Nicolás']
  };
  const ACTIVITIES = ['Frutas y verduras', 'Comidas rápidas', 'Arepas', 'Ropa y calzado', 'Accesorios de celular',
    'Dulces y confitería', 'Jugos', 'Artesanías', 'Flores', 'Reparación de calzado'];
  const DAMAGE = ['Perdí la mercancía', 'Perdí el puesto o local', 'Perdí mercancía y puesto', 'Perdí herramientas de trabajo'];
  const SUPPORTS = ['Kit de mercancía', 'Capital semilla', 'Espacio de venta temporal', 'Herramientas de trabajo'];
  const SOURCES = {
    'Censo Alcaldía de Manizales': { kind: 'censo', city: 'Manizales' },
    'Censo Alcaldía de Pereira': { kind: 'censo', city: 'Pereira' },
    'Censo Alcaldía de Cali': { kind: 'censo', city: 'Cali' },
    'Listado Fundación Reactiva': { kind: 'privado', city: null },
    'Inscripción por WhatsApp': { kind: 'canal', city: null },
    'Inscripción por SMS': { kind: 'canal', city: null },
    'Inscripción en punto de entrega': { kind: 'canal', city: null }
  };
  const GIVERS = ['Alcaldía de Manizales', 'Alcaldía de Pereira', 'Alcaldía de Cali', 'MinTIC', 'Fundación Reactiva', 'Cámara de Comercio'];
  const FIRST = ['María', 'Rosa', 'Luz Mery', 'Ana Lucía', 'Carmen', 'Gloria', 'Jhon Jairo', 'Luis Fernando', 'Carlos Andrés',
    'José', 'Diana', 'Yaneth', 'Wilson', 'Fabio', 'Marleny', 'Esperanza', 'Óscar', 'Héctor', 'Sandra', 'Liliana', 'Edwin',
    'Nelson', 'Blanca', 'Amparo', 'Duván', 'Yuliana', 'Brayan', 'Leidy', 'Arley', 'Martha Cecilia', 'Jorge Iván', 'Dora'];
  const LAST = ['Gómez', 'Rodríguez', 'Martínez', 'López', 'García', 'Hernández', 'Restrepo', 'Ospina', 'Valencia', 'Cardona',
    'Giraldo', 'Arango', 'Muñoz', 'Rojas', 'Salazar', 'Marín', 'Castaño', 'Quintero', 'Rendón', 'Mosquera', 'Caicedo',
    'Angulo', 'Zapata', 'Henao', 'Patiño', 'Vélez', 'Torres', 'Agudelo', 'Bedoya', 'Londoño'];

  // ---------- generador sintético ----------
  // Todas las cédulas empiezan por 9 y tienen 10 dígitos: son ficticias.
  function fakeId(r) { let s = '9'; for (let i = 0; i < 9; i++) s += Math.floor(r() * 10); return s; }
  function typoId(r, id) {
    const a = id.split('');
    const i = 1 + Math.floor(r() * (a.length - 2));
    const k = r();
    if (k < 0.45) { [a[i], a[i + 1]] = [a[i + 1], a[i]]; if (a.join('') === id) a[i] = String((+a[i] + 1) % 10); }
    else if (k < 0.8) a[i] = String((+a[i] + 1 + Math.floor(r() * 8)) % 10);
    else a.splice(i, 1); // dígito omitido
    return a.join('');
  }
  function variantName(r, n) {
    const t = n.split(' ');
    const roll = r();
    if (roll < 0.3) return norm(n).toUpperCase(); // sin tildes, en mayúsculas
    if (roll < 0.55 && t.length >= 4) return [t[0], t[2], t[3]].join(' '); // omite segundo nombre
    if (roll < 0.75 && t[0] === 'María') return ['Ma.', ...t.slice(1)].join(' ');
    if (roll < 0.9) return [t[0], t[t.length - 2]].join(' '); // solo primer apellido
    return [t[t.length - 2], t[t.length - 1], t[0]].join(' '); // apellidos primero
  }

  function generate(seed, n = 260) {
    const r = rng(seed);
    const people = [];
    const used = new Set();
    for (let i = 0; i < n; i++) {
      let id; do { id = fakeId(r); } while (used.has(id)); used.add(id);
      const city = pick(r, CITIES);
      const name = `${pick(r, FIRST)} ${pick(r, LAST)} ${pick(r, LAST)}`;
      people.push({ pid: 'P' + i, id, name, city, zone: pick(r, ZONES[city]), activity: pick(r, ACTIVITIES), damage: pick(r, DAMAGE) });
    }
    // "Falsos amigos": hermanos con mismos apellidos y cédula a un dígito. No deben fusionarse.
    for (let i = 0; i < Math.round(n * 0.04); i++) {
      const p = people[Math.floor(r() * people.length)];
      let id; do { id = typoId(r, p.id); } while (used.has(id)); used.add(id);
      const ln = p.name.split(' ').slice(-2).join(' ');
      let fn; do { fn = pick(r, FIRST); } while (p.name.startsWith(fn) || fn[0] === p.name[0]);
      people.push({ pid: 'P' + people.length, id, name: `${fn} ${ln}`, city: p.city, zone: p.zone, activity: pick(r, ACTIVITIES), damage: pick(r, DAMAGE) });
    }
    // Homónimos: mismo nombre completo y otra cédula. Tampoco deben fusionarse.
    for (let i = 0; i < Math.round(n * 0.03); i++) {
      const p = people[Math.floor(r() * people.length)];
      let id; do { id = fakeId(r); } while (used.has(id)); used.add(id);
      const city = pick(r, CITIES);
      people.push({ pid: 'P' + people.length, id, name: p.name, city, zone: pick(r, ZONES[city]), activity: pick(r, ACTIVITIES), damage: pick(r, DAMAGE) });
    }
    const records = [];
    let rid = 0;
    const add = (p, source, noisy) => {
      let id = p.id, name = p.name;
      if (noisy) { const k = r(); if (k < 0.35) id = typoId(r, id); else if (k < 0.75) name = variantName(r, name); else if (k < 0.9) { id = typoId(r, id); name = variantName(r, name); } }
      records.push({ rid: 'R' + (rid++), source, id, name, city: p.city, zone: p.zone, activity: p.activity, damage: p.damage, _pid: p.pid });
    };
    for (const p of people) {
      const inCenso = r() < 0.68;
      const inOng = r() < 0.3;
      if (inCenso) add(p, `Censo Alcaldía de ${p.city}`, false);
      if (inOng) add(p, 'Listado Fundación Reactiva', inCenso);
      if (inCenso && r() < 0.04) add(p, `Censo Alcaldía de ${p.city}`, true); // inscrito dos veces en la misma lista
    }
    return { people, records };
  }

  // ---------- cruce ----------
  // Devuelve personas únicas (clústeres), pares fusionados y pares para revisión humana.
  function crossMatch(records, links = []) {
    const parent = records.map((_, i) => i);
    const find = i => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    const union = (a, b) => { parent[find(a)] = find(b); };
    const merged = [], review = [];
    const ids = records.map(x => digits(x.id));
    const names = records.map(x => norm(x.name));
    for (let i = 0; i < records.length; i++) {
      for (let j = i + 1; j < records.length; j++) {
        const a = ids[i], b = ids[j];
        if (Math.abs(a.length - b.length) > 1) continue;
        const sameId = a === b;
        let d = sameId ? 0 : (a.slice(0, 2) === b.slice(0, 2) || a.slice(-2) === b.slice(-2) ? damerau(a, b) : 3);
        if (d > 1) continue;
        const ns = nameSim(names[i], names[j]);
        if (sameId && ns >= 0.75) { union(i, j); merged.push({ a: records[i].rid, b: records[j].rid, why: 'Misma cédula', score: ns }); }
        else if (!sameId && ns >= 0.9) { union(i, j); merged.push({ a: records[i].rid, b: records[j].rid, why: 'Cédula con un error de digitación y mismo nombre', score: ns }); }
        else if (sameId) review.push({ a: records[i].rid, b: records[j].rid, why: 'Misma cédula, nombre distinto', score: ns });
        else if (ns >= 0.8) review.push({ a: records[i].rid, b: records[j].rid, why: 'Cédula y nombre parecidos', score: ns });
      }
    }
    const pos = Object.fromEntries(records.map((x, i) => [x.rid, i]));
    for (const [a, b] of links) if (pos[a] != null && pos[b] != null) union(pos[a], pos[b]);
    const groups = new Map();
    records.forEach((x, i) => { const g = find(i); if (!groups.has(g)) groups.set(g, []); groups.get(g).push(x); });
    const persons = [...groups.values()].map((rs, k) => {
      const main = rs.find(x => SOURCES[x.source]?.kind === 'censo') || rs[0];
      return { uid: 'U' + String(k + 1).padStart(4, '0'), id: main.id, name: main.name, city: main.city, zone: main.zone, activity: main.activity, damage: main.damage, records: rs.map(x => x.rid), sources: [...new Set(rs.map(x => x.source))], ids: [...new Set(rs.map(x => digits(x.id)))] };
    });
    return { persons, merged, review };
  }

  // Búsqueda en el punto de entrega: exacta o con un error de digitación.
  function lookup(persons, ced) {
    const c = digits(ced);
    if (!c) return { kind: 'empty' };
    const exact = persons.find(p => p.ids.includes(c));
    if (exact) return { kind: 'found', person: exact };
    const near = persons.filter(p => p.ids.some(x => damerau(x, c) <= 1));
    if (near.length) return { kind: 'near', candidates: near };
    return { kind: 'none' };
  }

  // Regla de duplicidad configurable (pendiente de definir con la entidad).
  function checkDelivery(deliveries, uid, support, rule) {
    const prev = deliveries.filter(d => d.uid === uid && d.status !== 'anulada');
    const same = prev.filter(d => d.support === support);
    if (rule === 'any' && prev.length) return { level: 'block', prev };
    if (same.length) return { level: 'block', prev: same };
    if (prev.length) return { level: 'warn', prev };
    return { level: 'ok', prev };
  }

  // ---------- programas ----------
  // Llegó no es solo para el sismo: cada emergencia o programa social se configura con su
  // territorio, su población, sus tipos de apoyo, su regla de duplicidad y su fecha de corte.
  const PROGRAMS = [
    { id: 'sismo-2026', nombre: 'Reactivación tras el sismo del 10 de agosto de 2026', tipo: 'Emergencia', poblacion: 'Comerciantes informales', territorios: ['Manizales', 'Pereira', 'Cali'], apoyos: ['Kit de mercancía', 'Capital semilla', 'Espacio de venta temporal', 'Herramientas de trabajo'], regla: 'same', corte: '2026-08-10', estado: 'Activo' },
    { id: 'invierno-2026', nombre: 'Ola invernal 2026 (ejemplo)', tipo: 'Emergencia', poblacion: 'Hogares damnificados', territorios: ['Montería', 'Sincelejo', 'Magangué'], apoyos: ['Kit de alimentos', 'Kit de aseo', 'Subsidio de arriendo'], regla: 'same', corte: '2026-04-15', estado: 'Plantilla' },
    { id: 'mayores-2027', nombre: 'Mercados para personas mayores (ejemplo)', tipo: 'Programa social', poblacion: 'Personas mayores sin pensión', territorios: ['Bogotá', 'Soacha'], apoyos: ['Mercado mensual'], regla: 'any', corte: '2027-01-01', estado: 'Plantilla' }
  ];

  // ---------- agregados públicos ----------
  const MIN_CELL = 10;
  const cell = n => (n === 0 ? 0 : n < MIN_CELL ? '<' + MIN_CELL : n);
  function publicAggregates(persons, deliveries, reports) {
    const live = deliveries.filter(d => d.status !== 'anulada' && d.confirm !== 'disputa');
    const byCity = CITIES.map(c => {
      const ps = persons.filter(p => p.city === c);
      const withSupport = new Set(live.filter(d => d.city === c).map(d => d.uid));
      const covered = ps.filter(p => withSupport.has(p.uid)).length;
      return { ciudad: c, comercios_registrados: ps.length, con_apoyo: covered, sin_apoyo: ps.length - covered, cobertura_pct: ps.length ? Math.round(covered / ps.length * 100) : 0 };
    });
    const bySupport = [];
    for (const c of CITIES) for (const s of SUPPORTS) {
      const n = live.filter(d => d.city === c && d.support === s).length;
      if (n) bySupport.push({ ciudad: c, tipo_apoyo: s, entregas: cell(n) });
    }
    const byGiver = [];
    // Todas las fuentes que aparecen en las entregas (no solo las seis fijas), las conocidas primero.
    const fuentes = [...new Set(deliveries.filter(d => d.status !== 'anulada').map(d => d.giver))];
    fuentes.sort((a, b) => (GIVERS.indexOf(a) + 1 || 99) - (GIVERS.indexOf(b) + 1 || 99));
    for (const g of fuentes) {
      const ds = live.filter(d => d.giver === g);
      if (ds.length) byGiver.push({ entidad: g, entregas: cell(ds.length), confirmadas_con_codigo: cell(ds.filter(d => d.confirm === 'si').length), en_disputa: cell(deliveries.filter(d => d.giver === g && d.confirm === 'disputa' && d.status !== 'anulada').length) });
    }
    const confirmed = live.filter(d => d.confirm === 'si').length;
    return {
      fuente: 'Prototipo con datos ficticios. Solo agregados; celdas menores a ' + MIN_CELL + ' se muestran como <' + MIN_CELL + '.',
      totales: {
        comercios_registrados: persons.length,
        con_al_menos_un_apoyo: new Set(live.map(d => d.uid)).size,
        sin_ningun_apoyo: persons.length - new Set(live.map(d => d.uid)).size,
        entregas: live.length,
        confirmadas_con_codigo: confirmed,
        reportes_abiertos: reports.filter(x => x.status !== 'Resuelto').length
      },
      por_ciudad: byCity, por_tipo: bySupport, por_entidad: byGiver
    };
  }

  // ---------- validador ----------
  function evaluate(gen) {
    const res = crossMatch(gen.records);
    const pidOf = Object.fromEntries(gen.records.map(x => [x.rid, x._pid]));
    // Pares verdaderos dentro de cada persona.
    const truth = new Set();
    const byPid = {};
    gen.records.forEach(x => (byPid[x._pid] = byPid[x._pid] || []).push(x.rid));
    Object.values(byPid).forEach(rs => { for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) truth.add([rs[i], rs[j]].sort().join('|')); });
    const predicted = new Set();
    res.persons.forEach(p => { const rs = p.records; for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) predicted.add([rs[i], rs[j]].sort().join('|')); });
    let tp = 0; predicted.forEach(k => truth.has(k) && tp++);
    const precision = predicted.size ? tp / predicted.size : 1;
    const recall = truth.size ? tp / truth.size : 1;
    const truePeople = Object.keys(byPid).length;
    const reviewTrue = res.review.filter(x => pidOf[x.a] === pidOf[x.b]).length;
    return { records: gen.records.length, truePeople, foundPeople: res.persons.length, truthPairs: truth.size, predictedPairs: predicted.size, tp, precision, recall, review: res.review.length, reviewTrue };
  }

  // Busca datos personales en lo que se publica: cédulas, nombres completos y celdas pequeñas.
  function privacyScan(publicJson, records) {
    const text = JSON.stringify(publicJson);
    const cedulas = (text.match(/\d{7,}/g) || []).length;
    const low = norm(text);
    const names = records.filter(x => { const t = norm(x.name).split(' '); return t.length >= 2 && low.includes(t.slice(0, 2).join(' ')); }).length;
    let small = 0;
    const walk = o => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (['entregas', 'confirmadas_con_codigo', 'en_disputa'].includes(k) && typeof v === 'number' && v > 0 && v < MIN_CELL) small++; walk(v); } };
    walk(publicJson.por_tipo); walk(publicJson.por_entidad);
    return { cedulas, names, small };
  }

  const api = { rng, norm, digits, damerau, nameSim, CITIES, ZONES, ACTIVITIES, DAMAGE, SUPPORTS, SOURCES, GIVERS, MIN_CELL, generate, crossMatch, lookup, checkDelivery, publicAggregates, evaluate, privacyScan, typoId, PROGRAMS };
  root.Core = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
