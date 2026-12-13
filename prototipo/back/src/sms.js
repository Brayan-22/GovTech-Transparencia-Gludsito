// Canal SMS de Llegó: máquina de estados corta, presupuesto de salientes y adaptadores.
// Sin dependencias. Por defecto todo es simulado: ningún mensaje sale ni gasta cuota.
'use strict';
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const C = require('./core.js');
const FIN = require('./finanzas.js');
const S = require('./store.js');

const SESION_MS = 30 * 60 * 1000;
const MAX_ENTRANTES_HORA = 20;
const MAX_SIMULADO_HORA = 30;
// Ventana de deduplicación para mensajes reales sin id (reintentos del proveedor).
const DEDUP_MS = 2 * 60 * 1000;
// InfiniReach responde a la API de envío después de que el dispositivo manda el SMS: puede tardar >8 s.
const ENVIO_TIMEOUT_MS = 20000;

// Límites de gasto: el plan de prueba permite 100 mensajes en total.
const num = (v, d) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
function leerConfig(env = process.env) {
  return {
    proveedor: env.SMS_PROVIDER || 'simulado',
    secreto: env.SMS_SECRET || '',
    budgetMax: Math.max(0, num(env.SMS_BUDGET_MAX, 85)),
    budgetUsed: Math.max(0, num(env.SMS_BUDGET_USED, 0)),
    budgetFile: env.SMS_BUDGET_FILE || 'data/sms-budget.json',
    maxPorNumero: Math.max(1, num(env.SMS_MAX_PER_NUMBER, 12)),
    debugPayload: env.SMS_DEBUG_PAYLOAD === '1',
    sendUrl: env.SMS_SEND_URL || '',
    sendAuthHeader: env.SMS_SEND_AUTH_HEADER || 'Authorization',
    sendAuthPrefix: (env.SMS_SEND_AUTH_PREFIX ?? 'Bearer').trim(),
    apiToken: env.SMS_API_TOKEN || '',
    sendBody: env.SMS_SEND_BODY || null, // plantilla JSON con {to} y {text}; null = la del proveedor
    // WhatsApp por Kapso: misma conversación, otro canal. Sin llave o sin número queda simulado.
    kapsoKey: env.KAPSO_API_KEY || '',
    kapsoPhoneId: env.KAPSO_PHONE_NUMBER_ID || '',
    // Proxy de Kapso hacia la Graph API de Meta: la versión va en la ruta (docs.kapso.ai, «Send a message»).
    kapsoUrl: (env.KAPSO_API_URL || 'https://api.kapso.ai/meta/whatsapp/v24.0').replace(/\/+$/, ''),
    waMax: Math.max(0, num(env.WHATSAPP_MAX, 300)),
  };
}

// Solo alfabeto GSM-7 básico (un SMS de 160): sin tildes, ñ ni emojis. Recorta a 160.
const GSM7 = "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà";
function gsm7(texto) {
  const t = String(texto || '').normalize('NFD').replace(/[\u0300-\u036f]/ug, '').replace(/ñ/g, 'n').replace(/Ñ/g, 'N');
  let out = '';
  for (const ch of t) out += GSM7.includes(ch) ? ch : '?';
  return out.slice(0, 160);
}

// Firma del webhook: HMAC-SHA256 sobre los bytes crudos, en hex, base64 o con prefijo sha256=.
function verificarFirma(raw, cabecera, secreto) {
  if (!secreto || !cabecera) return false;
  const espera = crypto.createHmac('sha256', secreto).update(raw).digest();
  let v = String(cabecera).trim();
  if (/^sha256=/i.test(v)) v = v.slice(7);
  let dado;
  if (/^[0-9a-fA-F]{64}$/.test(v)) dado = Buffer.from(v, 'hex');
  else { try { dado = Buffer.from(v, 'base64'); } catch { return false; } }
  return dado.length === espera.length && crypto.timingSafeEqual(dado, espera);
}

// Extractor tolerante: el formato del webhook no está documentado; busca entre candidatas.
const NUM_KEYS = ['from', 'sender', 'number', 'phone', 'msisdn', 'fromNumber', 'senderNumber'];
const TXT_KEYS = ['message', 'text', 'body', 'content'];
const ID_KEYS = ['id', 'uuid', 'guid', 'messageId', 'message_id'];
function extraer(cuerpo) {
  if (!cuerpo || typeof cuerpo !== 'object') return { de: '', texto: '', id: '' };
  const niveles = [cuerpo];
  for (const k of ['data', 'message', 'payload', 'sms']) if (cuerpo[k] && typeof cuerpo[k] === 'object') niveles.push(cuerpo[k]);
  const buscar = keys => { for (const o of niveles) for (const k of keys) if (typeof o[k] === 'string' && o[k].trim()) return o[k].trim(); return ''; };
  return { de: buscar(NUM_KEYS), texto: buscar(TXT_KEYS), id: buscar(ID_KEYS) };
}

const rutaPresupuesto = cfg => (path.isAbsolute(cfg.budgetFile) ? cfg.budgetFile : path.resolve(__dirname, '..', cfg.budgetFile));
function cargarPresupuesto(cfg) {
  try {
    const d = JSON.parse(fs.readFileSync(rutaPresupuesto(cfg), 'utf8'));
    if (d && typeof d.usados === 'number') return { usados: d.usados, porNumero: d.porNumero || {} };
  } catch { /* no existe o inválido: se empieza del valor inicial */ }
  return { usados: cfg.budgetUsed, porNumero: {} };
}
// Escritura atómica: temporal + rename, para no perder el contador a medias.
function guardarPresupuesto(cfg, b) {
  const f = rutaPresupuesto(cfg);
  const tmp = `${f}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify({ usados: b.usados, porNumero: b.porNumero }));
  fs.renameSync(tmp, f);
}

// El número solo se guarda cifrado (AES-256-GCM, clave derivada del secreto) y solo en la sesión.
const claveTel = secreto => crypto.createHash('sha256').update('llego-sms-tel|' + secreto).digest();
function cifrarTel(secreto, numero) {
  if (!secreto) return null;
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', claveTel(secreto), iv);
  const data = Buffer.concat([c.update(String(numero), 'utf8'), c.final()]);
  return { iv: iv.toString('base64'), tag: c.getAuthTag().toString('base64'), data: data.toString('base64') };
}

const DANO_SMS = { 1: 'Perdí el puesto o local', 2: 'Perdí la mercancía', 3: 'Perdí mercancía y puesto' };
const M = {
  // Primer mensaje: aviso de prototipo, autorizacion (Ley 1581) y pedido de datos en un solo SMS de 160.
  consent: 'Llego: prototipo, datos ficticios. Enviar sus datos autoriza su uso (Ley 1581). Envie cedula, nombre, ciudad (1 Manizales 2 Pereira 3 Cali). 2=no autorizo',
  dupAjena: 'Esa cedula (o una muy parecida) ya esta inscrita. Consulte desde el numero con que se inscribio o en un punto de entrega.',
  datosMal: 'Revise: cedula (solo numeros), nombre y ciudad 1, 2 o 3. Ej: 9001234567, Rosa Perez, 3',
  venta: 'Que vende y que le paso? Ej: arepas, 1 (1 puesto 2 mercancia 3 ambos)',
  danoMal: 'Que le paso con el sismo? 1 puesto 2 mercancia 3 ambos',
  ayuda: 'Comandos: ESTADO, REPORTAR texto, PLATA, BAJA. Codigo de 4 digitos confirma su entrega. NO: no me llego.',
  guiaSoloDatos: 'La guia PLATA (que hacer con la plata del apoyo) esta en WhatsApp y en la pagina de Llego. Por SMS no cabe.',
  unknown: 'No entendi. Escriba ESTADO, REPORTAR texto, AYUDA o BAJA.',
  sinAuth: 'Entendido. Sin su autorizacion no podemos inscribirle. Si cambia de opinion escriba HOLA.',
  baja: 'Listo. No le enviaremos mas mensajes. Para volver escriba HOLA.',
  reportarUso: 'Escriba REPORTAR y su mensaje. Ej: REPORTAR me cobraron por el kit',
  reporteLimite: 'Ya envio 3 reportes hoy. Escriba AYUDA para ver comandos.',
  sinPendiente: 'No tiene entregas pendientes de codigo. Escriba ESTADO.',
  sinDisputa: 'No tiene entregas para reportar. Escriba ESTADO.',
  codigoMal: 'Ese codigo no coincide. Revise el mensaje e intente de nuevo.',
  codigoIntentos: 'Demasiados intentos. La entrega queda sin confirmar.',
  dup: s => `Ya esta registrado. Seguimiento ${s}. Escriba ESTADO, REPORTAR texto, AYUDA o BAJA.`,
  listo: s => `Listo. Seguimiento ${s}. Escriba ESTADO, REPORTAR texto, AYUDA o BAJA.`,
  estado: (n, c, d, p) => `Apoyos: ${n}. Confirmados: ${c}. En revision: ${d}. Pendientes de codigo: ${p}.`,
  sinApoyos: s => `Aun no tiene apoyos. Su seguimiento es ${s}. Le avisaremos por aqui.`,
  reporteOk: c => `Reporte ${c} recibido. Los apoyos son gratuitos: nadie puede cobrarle.`,
  confirmOk: c => `Confirmada entrega ${c}. Gracias.`,
  disputaOk: 'Listo. Su entrega quedo en revision. Un funcionario la revisa.',
  codigo: otp => `Su codigo LLEGO es ${otp}. Dictelo en el punto de entrega. No lo comparta.`,
};

// Cuerpo por defecto según proveedor (sin probar contra la plataforma real: ver README).
// Si SMS_SEND_BODY está definido, prevalece sobre estos.
const CUERPO_DEFECTO = {
  infinireach: '{"to":"{to}","text":"{text}"}',
  capcom6: '{"message":"{text}","phoneNumbers":["{to}"]}',
};
// Forma canónica de un teléfono: E.164 colombiano (+57XXXXXXXXXX). Es la única identidad de un número
// (hash de sesión, topes, bajas, dedup, dueños, cifrado y «to» del proveedor). Devuelve '' si no es válido.
// 10 dígitos con 3 al inicio = celular nacional; 12 con 57 al inicio = con indicativo; si venía con «+»
// se acepta cualquier E.164 de 8-15 dígitos (número extranjero). Lo demás (fijos, cortos, ids) se rechaza.
function e164(numero) {
  const raw = String(numero == null ? '' : numero).trim();
  const d = raw.replace(/\D/g, '');
  if (/^3\d{9}$/.test(d)) return '+57' + d;
  if (/^57\d{10}$/.test(d)) return '+' + d;
  if (raw.startsWith('+') && d.length >= 8 && d.length <= 15) return '+' + d;
  return '';
}
const jsonEsc = s => JSON.stringify(String(s)).slice(1, -1);

// Webhook de Kapso (v2): un mensaje suelto o un lote { batch: true, data: [...] }.
// Solo mensajes entrantes de texto; lo demás (estados, salientes) se ignora.
function extraerKapso(cuerpo) {
  if (!cuerpo || typeof cuerpo !== 'object') return [];
  const items = Array.isArray(cuerpo.data) ? cuerpo.data : [cuerpo];
  const out = [];
  for (const it of items) {
    const m = it && it.message;
    if (!m || typeof m !== 'object') continue;
    const k = m.kapso || {};
    if (k.direction && k.direction !== 'inbound') continue;
    const texto = (m.text && typeof m.text.body === 'string' && m.text.body) || (typeof k.content === 'string' && m.type === 'text' ? k.content : '');
    const de = m.from || (it.conversation && it.conversation.phone_number) || '';
    if (!texto.trim() || !String(de).trim()) continue;
    out.push({ de: String(de), texto: texto.trim(), id: m.id ? String(m.id) : '' });
  }
  return out;
}

function createSms({ store: st, env, fetchImpl } = {}) {
  if (!st) throw new Error('createSms necesita el store.');
  const cfg = leerConfig(env);
  const fetchFn = fetchImpl || globalThis.fetch;
  const b = cargarPresupuesto(cfg);
  const sesiones = new Map(); // hmac(secret, numero) -> { estado, expira, uid, ciudad, draft, entrega, numeroCif }
  const bajas = new Set(); // hashes que pidieron BAJA: no se les responde
  const entrantes = new Map(); // hash -> [ts] de la última hora
  const procesados = new Map(); // clave de mensaje real (id, o numero|texto sin id) -> ts de cuando se atendió
  const duenos = new Map(); // uid -> Set de hashes de sesión que inscribieron a esa persona o recibieron su código
  const simulado = new Map(); // clientId -> [ts] de la última hora
  let debugN = 0;
  let waUsados = 0;

  const hmacClave = clave => crypto.createHmac('sha256', cfg.secreto).update(clave).digest('hex');
  const hmacNum = numero => hmacClave(e164(numero));
  const hacerDueno = (uid, h) => { if (!uid) return; if (!duenos.has(uid)) duenos.set(uid, new Set()); duenos.get(uid).add(h); };
  const esDueno = (uid, h) => !!(duenos.get(uid) && duenos.get(uid).has(h));
  const sesionDe = h => { const s = sesiones.get(h); if (s && s.expira <= Date.now()) { sesiones.delete(h); return null; } return s || null; };
  // Guía «qué hacer con la plata del apoyo»: el mismo motor (finanzas.js) y la misma IA (asesor.js) que usa
  // la página. Se entra con PLATA desde una sesión registrada, por WhatsApp (canal «whatsapp» de procesar).
  const asesor = (arguments[0] && arguments[0].asesor) || require('./asesor.js').createAsesor({ env });
  const textoGuia = r => {
    const ejemplos = r.mensajes.length >= 3 ? r.sugerencias.map(x => x[0]).filter(x => x.startsWith('¿')).slice(0, 2) : [];
    return r.mensajes.join('\n\n') + (ejemplos.length ? `\n\nPor ejemplo: ${ejemplos.map(x => `«${x}»`).join(' o ')}` : '');
  };
  // Corre antes del flujo porque la IA es asíncrona: deja la respuesta en la sesión y el flujo la devuelve.
  async function guiaPrevia(h, msg, completa) {
    const s = sesionDe(h);
    if (!s || s.estado !== 'registrado') return;
    const l = String(msg || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    if (!s.fin) {
      if (!/^(plata|mi plata|finanzas|guia)$/.test(l)) return;
      if (!completa) { s.guiaResp = M.guiaSoloDatos; return; }
      const r = FIN.inicioGuia();
      s.fin = r.estado; s.guiaResp = textoGuia(r);
      return;
    }
    // Lo urgente sigue funcionando dentro de la guía: el código de una entrega pendiente y los comandos.
    const esCodigo = /^\d{4}$/.test(l) && st.deliveries.some(d => st.ridToUid[d.rid] === s.uid && d.otp);
    if (esCodigo || l === 'baja' || l === 'estado' || l.startsWith('reportar')) { delete s.fin; return; }
    const r = await FIN.turnoGuia(s.fin, msg, (mensaje, contexto, historial) => asesor.responder('guia:' + h, { mensaje, contexto, historial }));
    if (r.salir) { delete s.fin; s.guiaResp = textoGuia(r) + '\n\n' + M.ayuda; return; }
    s.fin = r.estado; s.guiaResp = textoGuia(r);
  }
  const guardar = () => { try { guardarPresupuesto(cfg, b); } catch (e) { console.error('SMS: no se pudo guardar el presupuesto:', e.message); } };
  const podar = () => { // limpieza perezosa para no crecer sin cota
    if (sesiones.size > 2000) for (const [h, s] of sesiones) if (s.expira <= Date.now()) sesiones.delete(h);
    if (procesados.size > 3000) { // primero lo vencido; si sigue grande, los más antiguos (el Map conserva el orden de inserción)
      const ahora = Date.now();
      for (const [k, t] of procesados) if (k.startsWith('msg|') && ahora - t > DEDUP_MS) procesados.delete(k);
      let n = 0; for (const k of procesados.keys()) { if (procesados.size <= 2000 || ++n > 1000) break; procesados.delete(k); }
    }
  };

  // Un envío HTTP genérico para los dos proveedores reales; solo difiere la plantilla.
  async function enviar(numero, texto, hash) {
    const msg = gsm7(texto);
    if (!msg) return { enviado: false, motivo: 'vacio' };
    const to = e164(numero); // ningún llamador puede mandar otro formato
    if (!to) return { enviado: false, motivo: 'numero_invalido' };
    if (cfg.proveedor === 'simulado') return { enviado: false, modo: 'simulado' };
    const h = hash || hmacNum(to);
    if (b.usados >= cfg.budgetMax) { console.log(`SMS: presupuesto global agotado (${b.usados}/${cfg.budgetMax}). No se envía.`); return { enviado: false, motivo: 'presupuesto_global' }; }
    if ((b.porNumero[h] || 0) >= cfg.maxPorNumero) { console.log('SMS: tope por número agotado. No se envía.'); return { enviado: false, motivo: 'tope_numero' }; }
    if (!cfg.sendUrl || !cfg.apiToken) { console.log('SMS: falta SMS_SEND_URL o SMS_API_TOKEN. No se envía.'); return { enviado: false, motivo: 'sin_config' }; }
    const plantilla = cfg.sendBody || CUERPO_DEFECTO[cfg.proveedor] || CUERPO_DEFECTO.infinireach;
    const body = plantilla.split('{to}').join(jsonEsc(to)).split('{text}').join(jsonEsc(msg));
    // Reserva ANTES del fetch: un timeout o un 5xx pueden haber enviado y cobrado el SMS, y varios
    // envíos simultáneos pasarían el chequeo antes de que alguno sume. No se devuelve si falla: es
    // conservador a propósito, porque el tope de 100 es duro.
    b.usados++;
    b.porNumero[h] = (b.porNumero[h] || 0) + 1;
    guardar();
    const t0 = Date.now();
    const seg = () => ((Date.now() - t0) / 1000).toFixed(1);
    try {
      const auth = cfg.sendAuthPrefix ? cfg.sendAuthPrefix + ' ' + cfg.apiToken : cfg.apiToken;
      const r = await fetchFn(cfg.sendUrl, { method: 'POST', headers: { [cfg.sendAuthHeader]: auth, 'Content-Type': 'application/json' }, body, signal: AbortSignal.timeout(ENVIO_TIMEOUT_MS) });
      if (!r.ok) { console.log(`SMS: el proveedor respondió ${r.status} (${seg()} s). No se reintenta.`); return { enviado: false, motivo: 'error_envio' }; }
      console.log(`SMS: enviado (HTTP ${r.status || 200}, ${seg()} s)`);
      return { enviado: true };
    } catch (e) { console.log(`SMS: fallo de red (${e.name}, ${seg()} s). No se reintenta.`); return { enviado: false, motivo: 'error_red' }; }
  }

  // WhatsApp por Kapso: texto libre (dentro de las 24 h desde el último mensaje de la persona).
  async function enviarWhatsapp(numero, texto) {
    const msg = String(texto || '').slice(0, 1000);
    if (!msg) return { enviado: false, motivo: 'vacio' };
    if (!cfg.kapsoKey || !cfg.kapsoPhoneId) return { enviado: false, modo: 'simulado' };
    if (waUsados >= cfg.waMax) { console.log(`WhatsApp: tope de ${cfg.waMax} mensajes alcanzado. No se envía.`); return { enviado: false, motivo: 'tope_whatsapp' }; }
    waUsados++;
    try {
      const r = await fetchFn(`${cfg.kapsoUrl}/${encodeURIComponent(cfg.kapsoPhoneId)}/messages`, {
        method: 'POST',
        headers: { 'X-API-Key': cfg.kapsoKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ messaging_product: 'whatsapp', recipient_type: 'individual', to: C.digits(numero), type: 'text', text: { preview_url: false, body: msg } }),
        signal: AbortSignal.timeout(8000),
      });
      if (!r.ok) { console.log(`WhatsApp: Kapso respondió ${r.status}. No se reintenta.`); return { enviado: false, motivo: 'error_envio' }; }
      return { enviado: true };
    } catch (e) { console.log(`WhatsApp: fallo de red (${e.name}). No se reintenta.`); return { enviado: false, motivo: 'error_red' }; }
  }

  const lc = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const ciudadDe = tok => {
    const t = lc(tok);
    if (['1', '2', '3'].includes(t)) return C.CITIES[Number(t) - 1];
    return C.CITIES.find(c => lc(c) === t) || '';
  };
  const danoDe = tok => {
    const t = lc(tok);
    if (DANO_SMS[t]) return DANO_SMS[t];
    if (/puesto|local/.test(t) && !/mercanc/.test(t)) return DANO_SMS[1];
    if (/mercanc/.test(t) && !/puesto|local|ambos|todo/.test(t)) return DANO_SMS[2];
    if (/ambos|todo|mercanc/.test(t)) return DANO_SMS[3];
    if (/herramient/.test(t)) return C.DAMAGE[3];
    return '';
  };
  const pendientes = uid => st.deliveries.filter(d => st.ridToUid[d.rid] === uid && d.otp);
  const disputables = uid => st.deliveries.filter(d => st.ridToUid[d.rid] === uid && d.status !== 'anulada' && d.confirm !== 'si');

  function flujo(s, t, h, canal = 'sms') {
    const texto = String(t || '').trim();
    if (!s) return { respuesta: M.consent, nueva: { estado: 'datos', draft: {} } };
    const l = lc(texto);
    if (s.estado === 'datos') {
      // Enviar los datos es la autorizacion; la salida es 2 o NO.
      if (texto === '2' || l === 'no' || l === 'no autorizo') return { respuesta: M.sinAuth, borrar: true };
      const [cedRaw, nombreRaw, ciuRaw] = texto.split(',').map(x => x.trim());
      const ced = C.digits(cedRaw), nombre = nombreRaw || '', ciudad = ciudadDe(ciuRaw);
      if (!ced || ced.length < 6 || ced.length > 10 || nombre.length < 3 || !ciudad) return { respuesta: M.datosMal };
      const r = C.lookup(st.persons, ced);
      if (r.kind === 'found' || r.kind === 'near') {
        const p = r.kind === 'found' ? r.person : r.candidates[0];
        // Sin autenticación, solo quien inscribió a la persona (o recibió su código) sigue su apoyo.
        if (!esDueno(p.uid, h)) return { respuesta: M.dupAjena, borrar: true };
        return { respuesta: M.dup('LG-' + p.uid.slice(1)), nueva: { ...s, estado: 'registrado', uid: p.uid, ciudad: p.city, draft: {} } };
      }
      return { respuesta: M.venta, nueva: { ...s, estado: 'venta', draft: { id: ced, name: nombre, city: ciudad } } };
    }
    if (s.estado === 'venta') {
      const [actRaw, danoRaw] = texto.split(',').map(x => x.trim());
      // Si ya hay actividad guardada y no trae coma, todo el texto es el daño.
      const soloDano = !!(s.draft && s.draft.activity) && !texto.includes(',');
      const actividad = soloDano ? s.draft.activity : (actRaw || (s.draft && s.draft.activity) || '');
      const dano = danoDe(soloDano ? texto : (danoRaw || ''));
      if (!actividad) return { respuesta: M.venta };
      if (!dano) return { respuesta: M.danoMal, nueva: { ...s, draft: { ...s.draft, activity: actividad } } };
      const d = s.draft || {};
      const r = S.inscribir(st, { id: d.id, name: d.name, city: d.city, activity: actividad, damage: dano, channel: canal === 'whatsapp' ? 'Inscripción por WhatsApp' : 'Inscripción por SMS' });
      if (r.error) return { respuesta: M.datosMal, nueva: { ...s, estado: 'datos', draft: {} } };
      if (r.duplicado && !esDueno(r.uid, h)) return { respuesta: M.dupAjena, borrar: true };
      if (!r.duplicado) hacerDueno(r.uid, h);
      return { respuesta: r.duplicado ? M.dup(r.seguimiento) : M.listo(r.seguimiento), nueva: { ...s, estado: 'registrado', uid: r.uid, ciudad: d.city, draft: {} } };
    }
    // La guía de la plata ya respondió este turno (ver guiaPrevia).
    if (s.guiaResp) { const respuesta = s.guiaResp; delete s.guiaResp; return { respuesta }; }
    // registrado: comandos cortos, código de 4 dígitos o NO
    if (/^\d{4}$/.test(texto)) {
      const pend = pendientes(s.uid);
      if (!pend.length) return { respuesta: M.sinPendiente };
      const del = pend[pend.length - 1];
      const r = S.confirmar(st, del.id, texto);
      if (r.error) return { respuesta: r.status === 429 ? M.codigoIntentos : M.codigoMal };
      return { respuesta: M.confirmOk(r.constancia) };
    }
    if (l === 'no' || l === 'no me llego') {
      const ds = disputables(s.uid);
      if (!ds.length) return { respuesta: M.sinDisputa };
      S.disputar(st, ds[ds.length - 1].id);
      return { respuesta: M.disputaOk };
    }
    if (l.startsWith('estado')) {
      const ds = (st.deliveries || []).filter(x => st.ridToUid[x.rid] === s.uid && x.status !== 'anulada');
      if (!ds.length) return { respuesta: M.sinApoyos('LG-' + String(s.uid || '?').slice(1)) };
      const c = ds.filter(x => x.confirm === 'si').length, dp = ds.filter(x => x.confirm === 'disputa').length, p = ds.filter(x => x.otp).length;
      return { respuesta: M.estado(ds.length, c, dp, p) };
    }
    if (l.startsWith('reportar')) {
      const msg = texto.slice('reportar'.length).trim();
      if (!msg) return { respuesta: M.reportarUso };
      const r = S.reportar(st, { categoria: 'Otra cosa', ciudad: s.ciudad || 'Cali', comuna: '', texto: msg }, canal + ':' + h);
      return { respuesta: r.error ? M.reporteLimite : M.reporteOk(r.codigo) };
    }
    if (l === 'baja') return { respuesta: M.baja, baja: true };
    if (l === 'ayuda' || l === 'hola' || l === 'menu') return { respuesta: M.ayuda };
    return { respuesta: M.unknown };
  }

  // Entrada única: procesa un mensaje y (salvo simular) envía la respuesta por el proveedor.
  async function procesar({ de, texto, id, simular, canal = 'sms' } = {}) {
    const wa = canal === 'whatsapp' && !simular;
    podar();
    const msg = String(texto || '').trim();
    // El simulador tiene su propio espacio de sesiones («sim|» + id completo, sin pasar por digits),
    // separado de los números reales.
    const claveSim = simular ? String(de || '').trim() : '';
    const numero = simular ? claveSim : e164(wa ? '+' + C.digits(de) : de); // Kapso lo manda con indicativo y sin «+»
    if (!numero && !simular && msg) return { respuesta: '', enviado: false, motivo: 'numero_invalido' };
    if (!numero || !msg) return { respuesta: '', enviado: false, motivo: 'vacio' };
    // WhatsApp tiene su propio espacio de sesiones: el mismo número por SMS es otra conversación.
    const h = simular ? hmacClave('sim|' + claveSim) : wa ? hmacClave('wa|' + numero) : hmacNum(numero);
    if (!simular) { // el simulador no tiene reintentos del proveedor: no se deduplica
      const ahora = Date.now();
      if (id) {
        if (procesados.has('id|' + id)) return { respuesta: '', enviado: false, duplicado: true };
        procesados.set('id|' + id, ahora);
      } else {
        const k = `msg|${canal}|${numero}|${msg}`;
        const t = procesados.get(k);
        if (t && ahora - t < DEDUP_MS) return { respuesta: '', enviado: false, duplicado: true };
        procesados.delete(k); procesados.set(k, ahora);
      }
    }
    const hora = Date.now() - 3600e3;
    const ts = (entrantes.get(h) || []).filter(x => x > hora);
    if (ts.length >= MAX_ENTRANTES_HORA) return { respuesta: '', enviado: false, motivo: 'limite_entrantes' };
    ts.push(Date.now()); entrantes.set(h, ts);
    // La guía solo se abre por WhatsApp: un SMS se recorta a 160 caracteres y gastaría la cuota.
    if (!bajas.has(h)) await guiaPrevia(h, msg, (arguments[0] || {}).canal === 'whatsapp');
    if (bajas.has(h)) {
      if (/^(hola|inicio|empezar|start)\b/.test(lc(msg))) bajas.delete(h);
      else return { respuesta: '', enviado: false, motivo: 'baja' };
    }
    const s = sesionDe(h);
    const f = flujo(s, msg, h, wa ? 'whatsapp' : 'sms');
    if (f.borrar) sesiones.delete(h);
    else if (f.baja) { sesiones.delete(h); bajas.add(h); }
    else if (f.nueva) sesiones.set(h, { ...f.nueva, expira: Date.now() + SESION_MS, numeroCif: (s && s.numeroCif) || cifrarTel(cfg.secreto, numero) });
    else if (s) { s.expira = Date.now() + SESION_MS; sesiones.set(h, s); }
    if (wa) {
      const e = await enviarWhatsapp(numero, f.respuesta);
      return { respuesta: f.respuesta, enviado: e.enviado, motivo: e.motivo, modo: e.modo };
    }
    const respuesta = gsm7(f.respuesta);
    if (simular || cfg.proveedor === 'simulado') return { respuesta, enviado: false, modo: 'simulado' };
    const e = await enviar(numero, respuesta, h);
    return { respuesta, enviado: e.enviado, motivo: e.motivo };
  }

  // El único saliente que no responde a un mensaje: el código LLEGÓ al registrar una entrega.
  async function enviarCodigo(numero, otp, { uid, entregaId, ciudad, canal = 'sms' } = {}) {
    const wa = canal === 'whatsapp';
    const num = e164(numero);
    if (!num) return { enviado: false, motivo: 'numero_invalido' };
    const h = wa ? hmacClave('wa|' + num) : hmacNum(num);
    hacerDueno(uid, h);
    const s = sesionDe(h) || {};
    sesiones.set(h, { ...s, estado: 'registrado', uid: uid || s.uid, ciudad: ciudad || s.ciudad, entrega: entregaId, expira: Date.now() + SESION_MS, numeroCif: s.numeroCif || cifrarTel(cfg.secreto, num) });
    return wa ? enviarWhatsapp(num, M.codigo(otp)) : enviar(num, M.codigo(otp), h);
  }

  function limiteSimulador(client) {
    const hora = Date.now() - 3600e3;
    const ts = (simulado.get(client) || []).filter(x => x > hora);
    if (ts.length >= MAX_SIMULADO_HORA) return { error: 'Demasiadas pruebas seguidas. Espera unos minutos.', status: 429 };
    ts.push(Date.now()); simulado.set(client, ts);
    return {};
  }

  function debugPayload(cuerpo, cabeceras) {
    if (!cfg.debugPayload || debugN >= 5) return;
    debugN++;
    const cab = { ...(cabeceras || {}) };
    for (const k of Object.keys(cab)) if (/auth|signature|secret|token|cookie/i.test(k)) cab[k] = '‹oculto›';
    console.log(JSON.stringify({ sms_debug: debugN, cabeceras: cab, cuerpo }));
  }

  const presupuesto = () => ({ usados: b.usados, maximo: cfg.budgetMax, restantes: Math.max(0, cfg.budgetMax - b.usados) });
  const whatsapp = () => ({ activo: !!(cfg.kapsoKey && cfg.kapsoPhoneId), usados: waUsados, maximo: cfg.waMax });
  return { cfg, procesar, enviar, enviarWhatsapp, whatsapp, enviarCodigo, presupuesto, limiteSimulador, debugPayload };
}

module.exports = { mensajes: M, createSms, leerConfig, gsm7, verificarFirma, extraer, extraerKapso, e164 };
