// Guía financiera con IA: Claude redacta la respuesta final, apoyado en las reglas fijas de finanzas.js.
// Las cifras del reparto nunca salen del modelo: las calcula finanzas.js y el modelo solo las explica.
// Sin dependencias: API de Mensajes por HTTP. Sin llave, o si algo falla, responde con las reglas fijas.
'use strict';
const F = require('./finanzas.js');

const URL_API = 'https://api.anthropic.com/v1/messages';
const VERSION_API = '2026-10-21';
const MODELO_DEFECTO = 'claude-opus-5-5';
// Modelos que aceptan el respaldo automático ante un rechazo de los clasificadores de seguridad.
const CON_RESPALDO = new Set(['claude-opus-5-5', 'claude-opus-5', 'claude-fable-5-2', 'claude-fable-5-1', 'claude-sonnet-5-5']);
const MAX_MENSAJE = 500;
const MAX_HISTORIAL = 6;
const MAX_RESPUESTA = 900;
// Red de seguridad sobre la respuesta: si nombra una marca o un producto de inversión concreto, se descarta
// y responden las reglas fijas. Las cifras y los porcentajes sí pueden aparecer: hacen falta para advertir de una estafa.
const PROHIBIDO = /nequi|daviplata|bancolombia|davivienda|bbva|banco de bogot[aá]|banco agrario|bancam[ií]a|nubank|\bnu\b|rappipay|movii|dale!|binance|bitcoin|ethereum|forex|trading/i;

const num = (v, d) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : d; };
// Los números largos (cédulas, teléfonos, cuentas) no salen hacia la IA. Los montos, de hasta 7 cifras, sí.
const limpiar = t => String(t == null ? '' : t).replace(/\d[\d .-]{6,}\d/g, m => (m.replace(/\D/g, '').length >= 8 ? '[número]' : m)).replace(/\s+/g, ' ').trim().slice(0, MAX_MENSAJE);

// Si el texto se pasa del máximo o el modelo se quedó sin espacio, se corta en la última frase completa.
function recortar(texto, cortado) {
  if (texto.length <= MAX_RESPUESTA && !cortado) return texto;
  const t = texto.slice(0, MAX_RESPUESTA);
  const fin = Math.max(t.lastIndexOf('. '), t.lastIndexOf('.\n'), t.lastIndexOf('? '), t.lastIndexOf('! '), /[.?!]$/.test(t) ? t.length - 1 : -1);
  return fin > 80 ? t.slice(0, fin + 1) : t;
}

function instrucciones(ctx) {
  const c = ctx || {};
  const plan = F.plan({ monto: c.monto || 0, prioridad: c.prioridad || 'nose', gotaAGota: c.gotaAGota === true, tieneDeudas: c.tieneDeudas !== false });
  const apoyo = c.monto == null ? 'todavía no ha dicho cuánto recibió' : c.monto ? F.pesos(c.monto) : 'fue en mercancía o herramientas, no en plata';
  const deudas = c.gotaAGota === true ? 'tiene un préstamo gota a gota' : c.tieneDeudas === true ? 'tiene deudas, pero no un gota a gota' : c.tieneDeudas === false ? 'dice que no debe nada' : 'todavía no lo ha dicho';
  const reparto = c.monto && c.completo
    ? 'Reparto de ejemplo que ya se le mostró:\n' + plan.partes.map(x => `- ${x.nombre}: ${F.pesos(x.valor)} (${x.pct} %), porque ${x.porque}.`).join('\n')
    : c.monto === 0
      ? 'El apoyo fue en mercancía o herramientas: no hay reparto en pesos.'
      : 'Todavía no se le ha mostrado un reparto en pesos porque faltan datos. No armes uno tú: si lo pide, dile que responda la pregunta que el chat le hace enseguida.';
  return `Eres la guía de educación financiera de Llegó, un servicio público de Colombia que acompaña a comerciantes y vendedores informales que recibieron un apoyo después de un sismo. Hablas con una persona que lee en un celular sencillo, de pie, en su puesto, y que quizá nunca ha tenido una cuenta en un banco. La conversación puede llegar por la página, por SMS o por WhatsApp.

Tu trabajo es explicar y orientar, no decidir por ella. Lo que escribes es educación financiera general, no asesoría: la persona decide qué hacer con su plata.

Datos de esta persona (los calculó el sistema con reglas fijas; son la base de tu respuesta):
- Apoyo recibido: ${apoyo}.
- Lo más urgente para ella: ${c.prioridad && F.PRIORIDADES[c.prioridad] ? F.PRIORIDADES[c.prioridad] : 'todavía no lo ha dicho'}.
- Deudas: ${deudas}.

${reparto}

Lo que Llegó enseña (apóyate en esto y no lo contradigas):
${F.TEMAS.map(t => `- ${t.titulo}: ${t.texto}`).join('\n')}
- ${F.DONDE_APRENDER}

Cómo responder:
- Responde solo lo que preguntó, en máximo 90 palabras, en español de Colombia, tratando de «tú», con palabras de todos los días. Texto plano: sin títulos, sin asteriscos ni otro formato, porque se lee en un chat.
- Si mencionas cifras del reparto, usa exactamente las de arriba. No calcules repartos nuevos ni inventes cifras, tasas de interés, topes ni requisitos: si no tienes el dato, di que lo pregunte en la entidad.
- No nombres bancos, billeteras, aplicaciones, cooperativas ni marcas. Habla de tipos de producto («una cuenta de ahorros de una entidad vigilada por la Superintendencia Financiera») y de entidades públicas (Colpensiones, SENA, Banca de las Oportunidades, Fogafín).
- No recomiendes inversiones concretas ni prometas ganancias. Si pregunta por multiplicar la plata rápido, explícale por qué eso suele ser una estafa.
- No sabes si la persona es hombre o mujer: escribe sin marcar género («sin apoyo» en vez de «sola», «te falte plata» en vez de «quedarte corta»).
- No pidas ni repitas datos personales: nombre, cédula, teléfono, dirección o claves.
- Si pregunta algo que no es sobre su plata o su negocio, dile en una frase que aquí solo puedes ayudarle con eso y ofrécele un tema.
- Si cuenta que la amenazan por una deuda o que la estafaron, dile que eso es un delito, que puede denunciarlo en la Fiscalía o la Policía (línea 123) y que no es su culpa.`;
}

function createAsesor({ env = process.env, fetchImpl, ahora = () => Date.now() } = {}) {
  const cfg = {
    llave: env.CLAUDE_API_KEY || env.ANTHROPIC_API_KEY || '',
    modelo: env.CLAUDE_MODEL || MODELO_DEFECTO,
    maxHora: num(env.FINANZAS_IA_MAX_HORA, 20),
    maxDia: num(env.FINANZAS_IA_MAX_DIA, 500),
  };
  const fetchFn = fetchImpl || globalThis.fetch;
  const porCliente = new Map(); // cliente -> [ts] de la última hora
  let dia = { fecha: '', n: 0 };
  const activo = () => !!cfg.llave;

  function cupo(cliente) {
    const t = ahora(), hoy = new Date(t).toISOString().slice(0, 10);
    if (dia.fecha !== hoy) dia = { fecha: hoy, n: 0 };
    if (dia.n >= cfg.maxDia) return 'tope_diario';
    const ts = (porCliente.get(cliente) || []).filter(x => x > t - 3600e3);
    if (ts.length >= cfg.maxHora) return 'tope_cliente';
    ts.push(t); porCliente.set(cliente, ts); dia.n++;
    if (porCliente.size > 5000) for (const [k, v] of porCliente) if (!v.some(x => x > t - 3600e3)) porCliente.delete(k);
    return '';
  }

  async function llamar(cuerpo) {
    const headers = { 'Content-Type': 'application/json', 'x-api-key': cfg.llave, 'anthropic-version': VERSION_API };
    if (cuerpo.fallbacks) headers['anthropic-beta'] = 'server-side-fallback-2026-07-01';
    // Un solo reintento, y solo ante saturación o fallo del servidor; nunca ante un 4xx.
    for (let intento = 0; intento < 2; intento++) {
      let r;
      try { r = await fetchFn(URL_API, { method: 'POST', headers, body: JSON.stringify(cuerpo), signal: AbortSignal.timeout(20000) }); }
      catch (e) { if (intento) return { error: 'red:' + e.name }; continue; }
      if (r.ok) { try { return { datos: await r.json() }; } catch { return { error: 'json' }; } }
      if (r.status < 500 && r.status !== 429) return { error: 'http_' + r.status };
      if (intento) return { error: 'http_' + r.status };
      await new Promise(ok => setTimeout(ok, 700));
    }
    return { error: 'sin_respuesta' };
  }

  // Devuelve siempre una respuesta: la de Claude («claude») o la de las reglas fijas («reglas»).
  async function responder(cliente, { mensaje, contexto, historial } = {}) {
    const texto = limpiar(mensaje);
    if (!texto) return { error: 'Escribe tu pregunta.', status: 400 };
    const c = contexto && typeof contexto === 'object' ? contexto : {};
    // El contexto llega de fuera (navegador u otro canal): se valida campo por campo. Lo que falta es «no lo ha dicho».
    const monto = c.monto == null || c.monto === '' || !Number.isFinite(Number(c.monto)) ? null : Math.min(Math.max(0, Math.floor(Number(c.monto))), 50000000);
    const ctx = {
      monto,
      prioridad: F.PRIORIDADES[c.prioridad] ? c.prioridad : null,
      gotaAGota: c.gotaAGota === true,
      tieneDeudas: c.gotaAGota === true || c.tieneDeudas === true ? true : c.tieneDeudas === false ? false : null,
      completo: c.completo === undefined ? monto != null : c.completo === true,
    };
    const reglas = motivo => ({ respuesta: F.responderReglas(texto), motor: 'reglas', motivo, aviso: F.AVISO_CORTO });
    if (!activo()) return reglas('sin_llave');
    const sinCupo = cupo(String(cliente || 'anon'));
    if (sinCupo) return reglas(sinCupo);

    // El historial llega del navegador: se limpia, se limita y se fuerza a alternar empezando por la persona.
    const previos = [];
    for (const h of (Array.isArray(historial) ? historial : []).slice(-MAX_HISTORIAL)) {
      const role = h && h.de === 'bot' ? 'assistant' : 'user', content = limpiar(h && h.texto);
      if (!content || (previos.length ? previos[previos.length - 1].role === role : role !== 'user')) continue;
      previos.push({ role, content });
    }
    if (previos.length && previos[previos.length - 1].role === 'user') previos.pop();
    const cuerpo = {
      model: cfg.modelo,
      max_tokens: 4000,
      output_config: { effort: 'low' },
      system: instrucciones(ctx),
      messages: [...previos, { role: 'user', content: texto }],
    };
    if (CON_RESPALDO.has(cfg.modelo)) cuerpo.fallbacks = 'default';

    const r = await llamar(cuerpo);
    if (r.error) { console.log(`Guía financiera: la IA no respondió (${r.error}). Se usan las reglas fijas.`); return reglas('error_ia'); }
    const d = r.datos || {};
    if (d.stop_reason === 'refusal') return reglas('rechazo');
    const salida = (Array.isArray(d.content) ? d.content : []).filter(b => b && b.type === 'text' && typeof b.text === 'string').map(b => b.text).join('\n').replace(/[*_#`]/g, '').trim();
    if (!salida) return reglas('vacio');
    if (PROHIBIDO.test(salida)) { console.log('Guía financiera: la respuesta de la IA nombró algo no permitido. Se usan las reglas fijas.'); return reglas('filtro'); }
    return { respuesta: recortar(salida, d.stop_reason === 'max_tokens'), motor: 'claude', aviso: F.AVISO_CORTO };
  }

  return { cfg: { modelo: cfg.modelo, maxHora: cfg.maxHora, maxDia: cfg.maxDia }, activo, responder };
}

module.exports = { createAsesor, instrucciones, limpiar, MODELO_DEFECTO };
