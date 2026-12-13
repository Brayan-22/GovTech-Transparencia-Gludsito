// Motor de anomalías de Llegó. Revisa el registro y las entregas con reglas explicables y
// estadística simple, y devuelve una cola ordenada por riesgo para que un funcionario decida.
// Nada se sanciona solo: lo crítico se bloquea y todo lo demás se explica y se prioriza.
// Sin DOM y sin dependencias: lo usan el backend (Node) y la interfaz (navegador).
(function (root) {
  'use strict';

  const SEV = { alta: 3, media: 2, baja: 1 };

  // ---------- Registraduría simulada ----------
  // Con datos ficticios no se puede consultar la Registraduría real: este simulador da una
  // respuesta estable por cédula con la misma forma que Croma (found, status).
  const FALLECIDAS_DEMO = new Set(['9555000111', '9555000222']);
  function hash(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function simularRegistraduria(cedula) {
    const c = String(cedula || '').replace(/\D/g, '');
    if (!c) return { found: false, document_number: c, status: null };
    if (FALLECIDAS_DEMO.has(c) || hash(c) % 89 === 0) return { found: true, document_number: c, status: 'DECEASED' };
    if (hash(c) % 113 === 1) return { found: false, document_number: c, status: null };
    return { found: true, document_number: c, status: 'ALIVE' };
  }

  // ---------- estadística ----------
  const mean = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  const sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };
  const mediana = a => { if (!a.length) return 0; const o = [...a].sort((x, y) => x - y), h = o.length >> 1; return o.length % 2 ? o[h] : (o[h - 1] + o[h]) / 2; };
  const pct = x => Math.round(x * 100);
  const mask = id => (id ? String(id).slice(0, 1) + '•••••' + String(id).slice(-4) : '');

  function item(tipo, severidad, titulo, explicacion, accion, extra) {
    return { id: tipo + ':' + (extra.ref || titulo), tipo, severidad, titulo, explicacion, accion, puntaje: 0, ...extra };
  }

  // ctx: { persons, records, deliveries (con uid), access, reports, review, verificar(cedula), programa }
  function detectar(ctx) {
    const out = [];
    const { persons = [], records = [], deliveries = [], access = [], reports = [], review = [] } = ctx;
    const verificar = ctx.verificar || simularRegistraduria;
    const programa = ctx.programa || {};
    const live = deliveries.filter(d => d.status !== 'anulada');
    const byUid = new Map(persons.map(p => [p.uid, p]));

    // 1. Identidad: cédula cancelada por muerte o inexistente (Registraduría vía Croma).
    for (const p of persons) {
      const v = verificar(p.id);
      const got = live.filter(d => d.uid === p.uid);
      if (v && v.found && v.status === 'DECEASED') {
        out.push(item('cedula_fallecida', 'alta', `Cédula cancelada por muerte: ${mask(p.id)}`,
          `La Registraduría reporta la cédula como cancelada por muerte${got.length ? ` y tiene ${got.length} entrega${got.length > 1 ? 's' : ''} registrada${got.length > 1 ? 's' : ''}` : ''}.`,
          'Bloquear nuevas entregas y revisar quién recibió en su nombre.', { ref: p.uid, persona: p.uid, magnitud: 1 + got.length, bloquea: true }));
      } else if (v && v.found === false) {
        out.push(item('cedula_inexistente', 'media', `Cédula que no aparece en la Registraduría: ${mask(p.id)}`,
          'Puede ser un error de digitación en la lista de origen o una identidad inventada.', 'Pedir la cédula física en la próxima entrega o en una visita.', { ref: p.uid, persona: p.uid, magnitud: 1 }));
      }
    }

    // 2. Misma cédula con nombres muy distintos: posible suplantación.
    for (const r of review.filter(x => x.why === 'Misma cédula, nombre distinto')) {
      out.push(item('cedula_nombres_distintos', 'alta', 'Una cédula, dos nombres distintos',
        `Dos listas registran la misma cédula con nombres que no se parecen (similitud ${pct(r.score)} %). Puede ser suplantación.`,
        'Comparar con la Registraduría y con la cédula física antes de entregar.', { ref: r.a + '|' + r.b, registros: [r.a, r.b], magnitud: 2 }));
    }

    // 3. Ya recibió dos veces el mismo tipo de apoyo (antes del registro único o forzado).
    const seen = new Map();
    for (const d of live) { const k = d.uid + '|' + d.support; seen.set(k, [...(seen.get(k) || []), d]); }
    for (const [k, ds] of seen) if (ds.length > 1) {
      const p = byUid.get(k.split('|')[0]);
      out.push(item('apoyo_duplicado', 'alta', `${ds[0].support} entregado ${ds.length} veces a la misma persona`,
        `Lo entregaron ${[...new Set(ds.map(d => d.giver))].join(' y ')}. ${p && p.sources.length > 1 ? 'La persona estaba en varias listas que antes no se cruzaban.' : ''}`.trim(),
        'Confirmar con las fuentes cuál entrega es válida; la otra se anula.', { ref: k, persona: k.split('|')[0], entregas: ds.map(d => d.id), magnitud: ds.length }));
    }

    // 4. Fuentes con baja confirmación frente al resto (puntaje z).
    const giv = {};
    for (const d of live) { const g = (giv[d.giver] = giv[d.giver] || { n: 0, c: 0, dis: 0 }); g.n++; if (d.confirm === 'si') g.c++; if (d.confirm === 'disputa') g.dis++; }
    // Estadística robusta (mediana y MAD escalada): varias fuentes malas a la vez no esconden a ninguna.
    const rates = Object.values(giv).filter(g => g.n >= 8).map(g => g.c / g.n);
    const med = mediana(rates), s = Math.max(1.4826 * mediana(rates.map(x => Math.abs(x - med))), 0.08);
    for (const [g, x] of Object.entries(giv)) {
      if (x.n < 8) continue;
      const z = (x.c / x.n - med) / s;
      if (z <= -1.5) out.push(item('fuente_baja_confirmacion', z <= -2.2 ? 'alta' : 'media', `${g}: solo ${pct(x.c / x.n)} % de entregas confirmadas`,
        `La mediana de las fuentes es ${pct(med)} %. Está ${Math.abs(z).toFixed(1)} desviaciones robustas por debajo: muchas entregas sin el código de quien recibe.`,
        'Pedirle a la fuente la evidencia de sus entregas sin confirmar y visitar una muestra.', { ref: g, fuente: g, magnitud: Math.abs(z) }));
      if (x.dis >= 3) out.push(item('fuente_disputas', 'alta', `${g}: ${x.dis} entregas en disputa`,
        'Varios comerciantes dicen que no recibieron lo que esta fuente registró.', 'Revisar las disputas juntas y la evidencia de la fuente.', { ref: g + '|dis', fuente: g, magnitud: x.dis }));
    }

    // 5. Ráfagas: demasiadas entregas de una fuente en un lugar el mismo día.
    const burst = {};
    for (const d of live) { const k = d.giver + '|' + d.place + '|' + d.date; burst[k] = (burst[k] || 0) + 1; }
    const counts = Object.values(burst);
    const lim = Math.max(6, Math.ceil(mean(counts) + 3 * sd(counts)));
    for (const [k, n] of Object.entries(burst)) if (n >= lim) {
      const [g, place, date] = k.split('|');
      out.push(item('rafaga_entregas', 'media', `${n} entregas de ${g} en ${place} el ${date}`,
        `Lo normal es ${Math.round(mean(counts))} por fuente, lugar y día; el umbral de alerta es ${lim}.`,
        'Verificar que la jornada existió y llamar a una muestra de quienes recibieron.', { ref: k, fuente: g, magnitud: n / lim }));
    }

    // 6. Entregas fuera del territorio del programa o lejos de donde vive la persona.
    const terr = programa.territorios;
    for (const d of live) {
      const p = byUid.get(d.uid);
      if (terr && !terr.includes(d.city)) out.push(item('fuera_de_territorio', 'media', `Entrega fuera del programa en ${d.city}`, `El programa cubre ${terr.join(', ')}.`, 'Revisar si la entrega corresponde a este programa.', { ref: d.id, entregas: [d.id], magnitud: 1 }));
      else if (p && p.city !== d.city) out.push(item('ciudad_distinta', 'baja', `Entrega en ${d.city} a alguien registrado en ${p.city}`, 'Puede ser legítimo (se trasladó), pero también un registro prestado.', 'Confirmar con la persona por WhatsApp.', { ref: d.id, entregas: [d.id], persona: p.uid, magnitud: 1 }));
    }

    // 7. Una fuente consulta muchas cédulas y entrega poco: posible búsqueda de datos.
    const day = Date.now() - 864e5, cons = {};
    for (const a of access) if (a.ts > day) cons[a.who] = (cons[a.who] || 0) + 1;
    for (const [g, n] of Object.entries(cons)) {
      const dl = live.filter(d => d.giver === g && !d.historic).length;
      if (n >= 6 && dl < n / 3) out.push(item('consultas_sin_entrega', 'media', `${g} consultó ${n} cédulas y entregó ${dl}`, 'Consultar sin entregar puede ser alguien armando una base de datos de personas.', 'Revisar la auditoría y pedir explicación a la fuente.', { ref: g + '|cons', fuente: g, magnitud: n / 6 }));
    }

    // 8. Inscripciones en lote por la misma persona líder en un día.
    const lead = {};
    for (const r of records) if (r.leader && r.by) { const k = r.by + '|' + (r.date || ''); lead[k] = (lead[k] || 0) + 1; }
    for (const [k, n] of Object.entries(lead)) if (n >= 5) out.push(item('inscripciones_en_lote', 'media', `${n} inscripciones de un mismo líder en un día`, 'Las asociaciones inscriben a sus miembros, pero un lote grande debe verificarse.', 'Validar una muestra en terreno antes de aprobarlas.', { ref: k, magnitud: n / 5 }));

    // 9. Reportes ciudadanos concentrados en una comuna.
    const rz = {};
    for (const r of reports) { const k = r.city + (r.zone ? ' · ' + r.zone : ''); rz[k] = (rz[k] || 0) + 1; }
    for (const [k, n] of Object.entries(rz)) if (n >= 3) out.push(item('reportes_concentrados', 'media', `${n} reportes ciudadanos en ${k}`, 'Un reporte solo no sanciona; varios en la misma comuna abren revisión.', 'Cruzar con las entregas de esa comuna y programar visita.', { ref: k, magnitud: n / 3 }));

    // 10. Monto fuera de rango: una entrega vale mucho más o mucho menos que la mediana de su tipo de apoyo.
    // Umbral: más de 3 veces o menos de un tercio de la mediana (con al menos 5 entregas con monto en pesos).
    const pesos = d => { const m = /\$\s*([\d.]+)/.exec(String(d.amount || '')); return m ? Number(m[1].replace(/\./g, '')) : null; };
    const porApoyo = {};
    for (const d of live) { const v = pesos(d); if (v) (porApoyo[d.support] = porApoyo[d.support] || []).push([d, v]); }
    const cop = n => '$ ' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    for (const [apoyo, xs] of Object.entries(porApoyo)) {
      if (xs.length < 5) continue;
      const md = mediana(xs.map(x => x[1]));
      for (const [d, v] of xs) {
        const r = v / md;
        if (r > 3 || r < 1 / 3) out.push(item('monto_fuera_de_rango', r > 10 || r < 0.1 ? 'alta' : 'media', `${apoyo} por ${cop(v)} cuando lo habitual es ${cop(md)}`,
          `El monto es ${r >= 1 ? r.toFixed(1) + ' veces mayor' : (1 / r).toFixed(1) + ' veces menor'} que la mediana de ese tipo de apoyo (${cop(md)}). Puede ser un error de digitación o un desvío.`,
          'Pedir el soporte de la entrega y corregir o anular el monto.', { ref: d.id, entregas: [d.id], persona: d.uid, magnitud: r >= 1 ? r / 3 : 1 / (3 * r) }));
      }
    }

    // Puntaje 0-100: severidad más magnitud, para ordenar la cola.
    for (const x of out) x.puntaje = Math.min(100, Math.round(SEV[x.severidad] * 25 + Math.min(25, (x.magnitud || 1) * 6)));
    return out.sort((a, b) => b.puntaje - a.puntaje);
  }

  // Resumen por tipo para tableros y para el validador.
  function resumen(items) {
    const r = { total: items.length, alta: 0, media: 0, baja: 0, por_tipo: {} };
    for (const x of items) { r[x.severidad]++; r.por_tipo[x.tipo] = (r.por_tipo[x.tipo] || 0) + 1; }
    return r;
  }

  // Casos sembrados a propósito (caso dorado): el detector debe encontrarlos todos.
  // Devuelve registros y entregas extra, más la lista de lo que debe detectarse.
  function sembrarCasos(persons, opts = {}) {
    const day = opts.hoy || new Date().toISOString().slice(0, 10);
    const base = persons.filter(p => p.records.length === 1).slice(0, 3);
    const records = [
      { rid: 'G1', source: 'Inscripción en punto de entrega', id: '9555000111', name: 'Persona Ficticia Uno', city: 'Pereira', zone: 'Cuba', activity: 'Venta de frutas', damage: 'Perdí la mercancía' },
      { rid: 'G2', source: 'Inscripción en punto de entrega', id: base[0] ? base[0].id : '9000000000', name: 'Nombre Totalmente Distinto', city: base[0] ? base[0].city : 'Cali', zone: base[0] ? base[0].zone : 'Siloé', activity: 'Comidas rápidas', damage: 'Perdí el puesto o local' }
    ];
    const deliveries = [{ rid: 'G1', support: 'Capital semilla', giver: 'Fundación Ayuda Ya', city: 'Pereira', place: 'Parque Olaya', date: day, confirm: null }];
    // Ráfaga: una fuente registra muchas entregas sin confirmar en un solo lugar y día.
    persons.slice(40, 52).forEach(p => deliveries.push({ rid: p.records[0], support: 'Herramientas de trabajo', giver: 'Fundación Ayuda Ya', city: p.city, place: 'Parque Olaya', date: day, confirm: null }));
    const esperado = ['cedula_fallecida:G1', 'cedula_nombres_distintos', 'rafaga_entregas:Fundación Ayuda Ya', 'fuente_baja_confirmacion:Fundación Ayuda Ya'];
    return { records, deliveries, esperado };
  }
  // Qué tanto del caso dorado se detectó.
  function evaluarCasos(items, esperado, ridToUid = {}) {
    const hit = esperado.map(e => {
      const [tipo, ref] = e.split(':');
      return items.some(x => x.tipo === tipo && (!ref || (x.ref || '').startsWith(ref) || x.ref === ridToUid[ref] || x.fuente === ref));
    });
    return { esperados: esperado.length, detectados: hit.filter(Boolean).length, faltantes: esperado.filter((_, i) => !hit[i]) };
  }

  const api = { detectar, resumen, simularRegistraduria, sembrarCasos, evaluarCasos, FALLECIDAS_DEMO };
  root.Anomalias = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
