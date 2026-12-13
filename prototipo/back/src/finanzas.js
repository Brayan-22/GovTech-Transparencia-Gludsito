// Educación financiera de Llegó: orientación general para decidir qué hacer con un apoyo.
// No es asesoría: son ejemplos y reglas sencillas, iguales para todos; la decisión es de la persona.
// Sin dependencias; lo usan el chat del comerciante (navegador) y las pruebas (Node).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Finanzas = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const AVISO = 'Esto es una guía para aprender, no una asesoría. Cómo usas tu plata lo decides tú y es tu responsabilidad. Llegó no vende productos ni te pide dinero.';

  const AVISO_CORTO = 'Recuerda: es una guía, no una asesoría. La decisión es tuya.';

  const PRIORIDADES = { surtir: 'Volver a surtir y vender', deudas: 'Pagar deudas', casa: 'Gastos urgentes de la casa', nose: 'No lo tengo claro' };

  // Reparto de ejemplo en porcentajes: mercancía, colchón (ahorro para imprevistos), deudas y casa.
  const BASE = {
    surtir: { mercancia: 65, colchon: 15, deudas: 10, casa: 10 },
    deudas: { mercancia: 40, colchon: 10, deudas: 40, casa: 10 },
    casa: { mercancia: 45, colchon: 10, deudas: 10, casa: 35 },
    nose: { mercancia: 50, colchon: 20, deudas: 15, casa: 15 },
  };
  const NOMBRE = { mercancia: 'Mercancía y puesto', colchon: 'Colchón para imprevistos', deudas: 'Deudas', casa: 'Gastos de la casa' };
  const PORQUE = {
    mercancia: 'es lo que vuelve a producir plata todos los días',
    colchon: 'para no endeudarte si un día no se vende o alguien se enferma',
    deudas: 'cada peso que abonas deja de cobrarte intereses',
    casa: 'separado del negocio, para que la plata de surtir no se vaya en el diario',
  };

  const pesos = n => '$ ' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const limpiarMonto = t => { const n = Number(String(t == null ? '' : t).replace(/[^\d]/g, '')); return Number.isFinite(n) ? n : 0; };

  // Devuelve el reparto de ejemplo. Los valores se redondean a mil y siempre suman el monto.
  function plan({ monto = 0, prioridad = 'nose', gotaAGota = false, tieneDeudas = true } = {}) {
    const m = Math.max(0, Math.floor(Number(monto) || 0));
    const p = { ...(BASE[prioridad] || BASE.nose) };
    if (gotaAGota) { const mover = Math.min(15, p.mercancia - 30); p.mercancia -= mover; p.deudas += mover; }
    else if (!tieneDeudas) { p.colchon += p.deudas; p.deudas = 0; }
    const orden = ['mercancia', 'deudas', 'colchon', 'casa'].filter(k => p[k] > 0);
    const partes = orden.map(k => ({ id: k, nombre: NOMBRE[k], pct: p[k], valor: Math.round(m * p[k] / 100 / 1000) * 1000, porque: PORQUE[k] }));
    // El redondeo se ajusta en la primera parte para que la suma sea exacta.
    if (partes.length) partes[0].valor += m - partes.reduce((a, x) => a + x.valor, 0);
    return { monto: m, prioridad: BASE[prioridad] ? prioridad : 'nose', gotaAGota: !!gotaAGota, partes };
  }

  function textoPlan(r) {
    if (!r.monto) return 'Si el apoyo fue en mercancía o herramientas, la idea es la misma: de cada venta separa primero lo de volver a surtir, luego un poquito para imprevistos, y lo demás es tu ganancia. No fíes todo el surtido.';
    const lineas = r.partes.map(x => `• ${x.nombre}: ${pesos(x.valor)} (${x.pct} %), ${x.porque}.`);
    return `Un ejemplo de cómo repartir ${pesos(r.monto)}:\n${lineas.join('\n')}${r.gotaAGota ? '\n\nEl gota a gota cobra intereses muy altos: abonarle suele ser lo que más plata te ahorra.' : ''}`;
  }

  // Lecciones cortas. Solo opciones generales y entidades públicas; ninguna marca ni producto.
  const TEMAS = [
    { id: 'gota', titulo: 'Gota a gota', texto: 'El gota a gota es un préstamo ilegal: cobra intereses altísimos y puede traer amenazas. Si ya tienes uno, abona primero a ese. Antes de pedir otro, pregunta por un microcrédito en una entidad vigilada por la Superintendencia Financiera: el interés es mucho menor y queda por escrito.' },
    { id: 'guardar', titulo: 'Dónde guardar la plata', texto: 'Guardarla en la casa o en el puesto es lo más riesgoso. Una cuenta de ahorros o una billetera digital de una entidad vigilada no cobra cuota de manejo en muchos casos y la plata tiene el seguro de depósitos de Fogafín. Antes de abrirla, pregunta cuánto cuesta retirar.' },
    { id: 'credito', titulo: 'Pedir un crédito con cuidado', texto: 'Un crédito sirve si lo que compras con él deja más de lo que cuesta. Antes de firmar pregunta tres cosas: cuánto pagas en total, cuánto es la cuota y qué pasa si te atrasas. Si te piden plata por adelantado para «aprobarlo», es una estafa.' },
    { id: 'separar', titulo: 'Negocio y casa por aparte', texto: 'Ponte un sueldo: una suma fija a la semana para la casa. Lo demás es del negocio y no se toca. Dos bolsillos o dos sobres bastan. Así sabes si el negocio de verdad deja ganancia.' },
    { id: 'cuentas', titulo: 'Llevar las cuentas', texto: 'Anota cada día tres cosas: cuánto vendiste, cuánto gastaste en surtir y cuánto fiaste. Con un cuaderno alcanza. En un mes ya sabes qué producto deja más y cuál no vale la pena.' },
    { id: 'estafas', titulo: 'Cuidarse de estafas', texto: 'Nadie debe cobrarte por recibir un apoyo. No des tu código LLEGÓ, tu clave ni fotos de tu cédula por chat. Desconfía de inversiones que prometen duplicar la plata en poco tiempo: si suena demasiado bueno, no es verdad.' },
    { id: 'vejez', titulo: 'Ahorrar para la vejez', texto: 'Si no cotizas pensión, existen los BEPS de Colpensiones: ahorras lo que puedas, cuando puedas, y el Estado te suma un incentivo sobre lo ahorrado. Pregunta en un punto de Colpensiones; el trámite es gratis.' },
  ];
  const DONDE_APRENDER = 'Para aprender más, gratis: «Pesos Pensados» de Banca de las Oportunidades (pesospensados.gov.co) y los cursos del SENA.';

  const menuTemas = () => 'Elige un tema, responde con el número:\n' + TEMAS.map((t, i) => `${i + 1} · ${t.titulo}`).join('\n') + '\n0 · Volver al menú';
  const tema = n => TEMAS[Number(n) - 1] || null;

  // Busca la lección que mejor responde a un texto libre. Es el respaldo cuando la IA no está disponible.
  const CLAVES = { gota: /gota|paga ?diario|prestamista|usur/, guardar: /guard|ahorr|billetera|cuenta de ahorro|banco|colchon|alcanc/, credito: /credit|prest|microcred|fiad|cuota/, separar: /separ|sueldo|bolsillo|casa y negocio|mezcl/, cuentas: /cuentas|anot|cuaderno|ganancia|contab|registro de venta/, estafas: /estaf|invers|invert|duplic|multiplic|piramid|multinivel|cripto|bitcoin|clave|engan|rentab|mensual|plata facil|ganar plata|una app/, vejez: /vejez|pension|beps|jubil|viej/ };
  const sinTildes = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function temaPorTexto(texto) {
    const t = sinTildes(texto);
    for (const x of TEMAS) if (CLAVES[x.id].test(t)) return x;
    return null;
  }
  // Respuesta con reglas fijas a una pregunta libre: la lección que aplique o el consejo general.
  function responderReglas(texto) {
    const t = temaPorTexto(texto);
    return t ? `${t.titulo}\n\n${t.texto}` : `No tengo una respuesta exacta para eso. Como regla general: primero lo que te deja volver a vender, luego un colchón para imprevistos, y las deudas más caras antes que las demás. ${DONDE_APRENDER}`;
  }

  // ---------------------------------------------------------------------------------------------
  // Guía conversacional: un solo motor para todos los canales (chat web, SMS simulado y WhatsApp).
  // El estado es un objeto plano que guarda quien llama; la redacción con IA se inyecta en
  // «responder(mensaje, contexto, historial)», y si falta o falla responden las reglas fijas.
  // ---------------------------------------------------------------------------------------------
  const INTRO = `Te ayudo a pensar qué hacer con la plata del apoyo.\n\n${AVISO}\n\nParte de las respuestas las redacta una inteligencia artificial, que puede equivocarse. No escribas tu cédula, tu nombre ni tus claves.`;
  const PREGUNTA = {
    monto: '¿Cuánta plata recibiste? Escríbelo como quieras: «800.000», «800 mil», «un millón». Si fue en mercancía o herramientas, escribe «mercancía».',
    uso: '¿Qué es lo más urgente para ti hoy?\n1 · Volver a surtir y vender\n2 · Pagar deudas\n3 · Gastos urgentes de la casa\n4 · No lo tengo claro',
    deuda: '¿Tienes deudas?\n1 · Sí, un gota a gota o pago diario\n2 · Sí, otras deudas\n3 · No debo nada',
  };
  const NO_ENTENDI = {
    monto: 'No alcancé a entender la cifra. Escríbela completa, por ejemplo «800.000» u «800 mil».',
    uso: 'No te entendí. Responde con un número del 1 al 4, o cuéntamelo con tus palabras.',
    deuda: 'No te entendí. Responde 1, 2 o 3, o cuéntamelo con tus palabras.',
  };
  const AYUDA_LIBRE = 'Pregúntame lo que quieras sobre tu plata o tu negocio, con tus palabras. Escribe TEMAS para ver lecciones cortas, OTRO MONTO para repetir el ejemplo, o 0 para salir.';
  const DESPEDIDA = 'Listo. Cuando quieras volver a la guía de la plata, aquí está.';
  const EXPLICA = 'Explícame en pocas palabras por qué este reparto me conviene a mí y cuál es el primer paso que debería dar esta semana.';
  const MONTO_MAX = 50000000;

  // «800 mil», «1,5 millones», «$ 800.000», «un millón». Devuelve null si no hay una cifra clara, 0 si fue en especie.
  function leerMonto(texto) {
    const t = sinTildes(texto);
    let m = t.match(/(\d+(?:[.,]\d+)?)\s*(millones|millon|palos|palo)\b/);
    if (m) return Math.round(parseFloat(m[1].replace(',', '.')) * 1e6);
    if (/\bmedio (millon|palo)\b/.test(t)) return 500000;
    if (/\bun (millon|palo)\b/.test(t)) return 1000000;
    m = t.match(/(\d+(?:[.,]\d+)?)\s*(mil|lucas|luca|k)\b/);
    if (m) return Math.round(parseFloat(m[1].replace(',', '.')) * 1000);
    m = t.match(/\d{1,3}(?:[.,' ]\d{3})+|\d{4,}/);
    if (m) return Number(m[0].replace(/\D/g, ''));
    if (/mercanc|especie|herramient|\bkit\b|no fue plata|no (recibi|me dieron) plata/.test(t)) return 0;
    return null;
  }
  const montoValido = m => m === 0 || (Number.isFinite(m) && m >= 1000 && m <= MONTO_MAX);
  // Fuera de su pregunta solo cuenta si la persona dice qué quiere hacer («quiero surtir», «para pagar deudas»).
  function leerPrioridad(texto, estricto) {
    const t = sinTildes(texto);
    const pre = estricto ? '(quiero|necesito|urgente|urge|primero|toca|para)\\b.{0,25}' : '';
    const es = patron => new RegExp(pre + '(' + patron + ')').test(t);
    if (!estricto && /no se|no lo tengo claro|no tengo claro|ni idea|no estoy segur/.test(t)) return 'nose';
    if (es('surt|vender|venta|mercanc|puesto|negocio|trabaj')) return 'surtir';
    if (es('deud|debo|gota|prestamo|cuota|pagar lo que')) return 'deudas';
    if (es('casa|comida|arriendo|famil|hijos|servicios|mercado')) return 'casa';
    return null;
  }
  // 'gota', 'otras' o 'no'. Fuera de su pregunta solo cuenta una afirmación clara.
  function leerDeuda(texto, enPaso) {
    const t = sinTildes(texto);
    if (/\b(no debo|no tengo deudas?|sin deudas?|no le debo a nadie|ninguna deuda)\b/.test(t)) return 'no';
    if (/gota|paga ?diario|prestamista/.test(t) && !/\bno (tengo|debo|he tenido|uso)\b.{0,20}(gota|paga ?diario)/.test(t)) return 'gota';
    if (enPaso && /^(no|nada|ningun|ninguna)\b/.test(t)) return 'no';
    if (/\b(debo|tengo (una |unas |varias )?deudas?|le debo|estoy debiendo)\b|tarjeta de credito|un credito|un prestamo/.test(t)) return 'otras';
    if (enPaso && /^si\b|banco|tarjeta|fiad|credito|prestamo/.test(t)) return 'otras';
    return null;
  }

  const nuevaGuia = () => ({ paso: 'monto', monto: null, prioridad: null, gota: null, deudas: null, hist: [], vistos: [], preg: [] });
  const contextoGuia = g => ({ monto: g.monto, prioridad: g.prioridad, gotaAGota: g.gota, tieneDeudas: g.deudas, completo: g.paso === 'libre' });
  const menuLecciones = () => 'Lecciones cortas. Responde con el número:\n' + TEMAS.map((t, i) => `${i + 1} · ${t.titulo}`).join('\n') + '\n0 · Salir de la guía';

  // Preguntas sugeridas según lo que la persona contó y lo que ya preguntó.
  function sugerenciasGuia(g, montoSugerido) {
    if (g.paso === 'monto') return [...(montoSugerido ? [[`Recibí ${pesos(montoSugerido)}`, String(montoSugerido)]] : [['Recibí $ 500.000', '500000'], ['Recibí $ 800.000', '800000']]), ['Fue en mercancía', 'Fue en mercancía']];
    if (g.paso === 'uso') return [['Volver a surtir', '1'], ['Pagar deudas', '2'], ['Gastos de la casa', '3'], ['No lo tengo claro', '4']];
    if (g.paso === 'deuda') return [['Sí, gota a gota', '1'], ['Otras deudas', '2'], ['No debo nada', '3']];
    const pool = [
      g.gota && '¿Cómo salgo del gota a gota?',
      g.deudas && !g.gota && '¿Qué deuda pago primero?',
      g.prioridad === 'surtir' && '¿Cómo sé qué mercancía me deja más?',
      g.prioridad === 'casa' && '¿Cómo separo la plata de la casa y la del negocio?',
      '¿Cómo empiezo a ahorrar si vendo poco?',
      '¿Me conviene pedir un préstamo para surtir?',
      '¿Cómo sé si una oferta es una estafa?',
      '¿Qué hago el día que no vendo nada?',
      '¿Dónde guardo la plata sin que me cobren?',
    ].filter(q => q && !(g.preg || []).includes(q));
    return [...pool.slice(0, 3).map(q => [q, q]), ['Ver lecciones', 'temas'], ['Probar con otro monto', 'otro monto'], ['Volver al menú', '0']];
  }

  function inicioGuia(montoSugerido) {
    const g = nuevaGuia();
    return { estado: g, mensajes: [INTRO, PREGUNTA.monto], sugerencias: sugerenciasGuia(g, montoSugerido), salir: false, motor: 'reglas' };
  }

  // Un turno de la conversación. Nunca lanza: si la IA falla, responden las reglas fijas.
  async function turnoGuia(estado, texto, responder) {
    const g = estado && estado.paso ? estado : nuevaGuia();
    for (const k of ['hist', 'vistos', 'preg']) if (!Array.isArray(g[k])) g[k] = [];
    const out = { estado: g, mensajes: [], sugerencias: [], salir: false, motor: 'reglas' };
    const cerrar = () => { out.sugerencias = out.salir ? [] : sugerenciasGuia(g); return out; };
    const t = String(texto == null ? '' : texto).trim().slice(0, 500);
    const l = sinTildes(t).replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!l) { out.mensajes.push(PREGUNTA[g.paso] || AYUDA_LIBRE); return cerrar(); }
    if (/^(0|menu|salir|volver|terminar|chao|adios|fin)$/.test(l)) { out.salir = true; out.mensajes.push(DESPEDIDA); return cerrar(); }

    const ia = async (mensaje, respaldo) => {
      let r = null;
      try { r = responder ? await responder(mensaje, contextoGuia(g), g.hist.slice(-6)) : null; } catch { r = null; }
      const ok = r && typeof r.respuesta === 'string' && r.respuesta.trim();
      const salida = ok ? r.respuesta.trim() : (respaldo || responderReglas(mensaje));
      if (ok && r.motor === 'claude') out.motor = 'claude';
      g.hist = [...g.hist, { de: 'yo', texto: mensaje }, { de: 'bot', texto: salida }].slice(-6);
      return salida;
    };
    const fijarDeuda = d => { g.gota = d === 'gota'; g.deudas = d !== 'no'; };
    const entregarPlan = async () => {
      g.paso = 'libre';
      out.mensajes.push(textoPlan(plan({ monto: g.monto, prioridad: g.prioridad || 'nose', gotaAGota: !!g.gota, tieneDeudas: g.deudas !== false })));
      if (g.monto) out.mensajes.push(await ia(EXPLICA, `Un primer paso para esta semana: separa la plata en sobres, uno por cada parte, antes de gastar nada.${g.gota ? ' Y abona primero al gota a gota: es la deuda que más te cuesta.' : ''} Tú decides.`));
      out.mensajes.push(AVISO, AYUDA_LIBRE);
    };

    if (/^(otro monto|cambiar (el )?monto|empezar de nuevo|reiniciar|de nuevo|otra vez)$/.test(l)) {
      // Solo se vuelve a preguntar el monto: lo que ya contó (urgencia y deudas) se conserva.
      g.monto = null; g.paso = 'monto';
      out.mensajes.push(PREGUNTA.monto); return cerrar();
    }

    if (g.paso !== 'libre') {
      const antes = JSON.stringify([g.monto, g.prioridad, g.gota]);
      const teniaMonto = g.monto != null;
      if (g.paso === 'uso' && /^[1-4]$/.test(l)) g.prioridad = ['surtir', 'deudas', 'casa', 'nose'][Number(l) - 1];
      else if (g.paso === 'deuda' && /^[1-3]$/.test(l)) fijarDeuda(['gota', 'otras', 'no'][Number(l) - 1]);
      else {
        // La persona puede contar varias cosas de una vez: «recibí 800 mil y debo un gota a gota».
        if (g.monto == null) { const m = leerMonto(t); if (m != null && montoValido(m)) g.monto = m; }
        if (g.prioridad == null) { const p = leerPrioridad(t, g.paso !== 'uso'); if (p) g.prioridad = p; }
        if (g.gota == null) { const d = leerDeuda(t, g.paso === 'deuda'); if (d) fijarDeuda(d); }
      }
      if (antes === JSON.stringify([g.monto, g.prioridad, g.gota])) {
        // No respondió lo que se le preguntó: si es una pregunta se la contesta la IA y se retoma el paso.
        const esPregunta = t.includes('?') || l.split(' ').length >= 4;
        out.mensajes.push(esPregunta ? await ia(t) : NO_ENTENDI[g.paso], PREGUNTA[g.paso]);
        return cerrar();
      }
      if (g.monto === 0) { await entregarPlan(); return cerrar(); }
      g.paso = g.monto == null ? 'monto' : g.prioridad == null ? 'uso' : g.gota == null ? 'deuda' : 'libre';
      if (g.paso === 'libre') { await entregarPlan(); return cerrar(); }
      out.mensajes.push((!teniaMonto && g.monto ? `Anotado: ${pesos(g.monto)}.\n\n` : '') + PREGUNTA[g.paso]);
      return cerrar();
    }

    // Conversación libre: lecciones por número, otro monto, o una pregunta para la IA.
    if (/^[1-7]$/.test(l)) {
      const x = TEMAS[Number(l) - 1];
      const primera = !g.vistos.length;
      if (!g.vistos.includes(x.id)) g.vistos.push(x.id);
      out.mensajes.push(`${x.titulo}\n\n${x.texto}${primera ? '\n\n' + DONDE_APRENDER : ''}`);
      return cerrar();
    }
    if (/^(temas?|lecciones?|ayuda|opciones)$/.test(l)) { out.mensajes.push(menuLecciones()); return cerrar(); }
    const m = leerMonto(t);
    const resto = l.replace(/\d+/g, ' ').replace(/\b(mil|millones|millon|lucas|luca|palos|palo|pesos|k)\b/g, ' ').trim();
    if (m && montoValido(m) && !t.includes('?') && (!resto || resto.split(/\s+/).length <= 4)) {
      g.monto = m;
      out.mensajes.push(textoPlan(plan({ monto: g.monto, prioridad: g.prioridad || 'nose', gotaAGota: !!g.gota, tieneDeudas: g.deudas !== false })), AVISO_CORTO);
      return cerrar();
    }
    if (!g.preg.includes(t)) g.preg = [...g.preg, t].slice(-12);
    out.mensajes.push(`${await ia(t)}\n\n${AVISO_CORTO}`);
    return cerrar();
  }

  return { nuevaGuia, inicioGuia, turnoGuia, sugerenciasGuia, contextoGuia, leerMonto, leerPrioridad, leerDeuda, EXPLICA, AVISO, AVISO_CORTO, temaPorTexto, responderReglas, PRIORIDADES, TEMAS, DONDE_APRENDER, plan, textoPlan, menuTemas, tema, pesos, limpiarMonto };
});
