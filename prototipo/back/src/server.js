// API de Llegó. Node sin dependencias externas.
'use strict';
const http = require('node:http');
const crypto = require('node:crypto');
const S = require('./store.js');
const C = require('./core.js');
const L = require('./login.js');
const SMS = require('./sms.js');

const PORT = Number(process.env.PORT) || 3000;
// Modo demo: la respuesta de una entrega incluye el código LLEGÓ para poder probar sin WhatsApp.
const DEMO = process.env.LLEGO_DEMO !== '0';
// Si se define, también sirve como token fijo para scripts («Authorization: Bearer <token>»).
const TOKEN = process.env.FUNCIONARIOS_TOKEN || '';
const MAX_BODY = 16 * 1024;
const fs = require('node:fs');
const path = require('node:path');
// Cifras reales (SECOP II y DANE). Se regeneran con «npm run datos».
const DATOS_FILE = path.join(__dirname, '..', 'data', 'datos-reales.json');
const datosReales = () => { try { return JSON.parse(fs.readFileSync(DATOS_FILE, 'utf8')); } catch { return null; } };

const st = S.createStore();
// La guía financiera con IA la comparten la página (POST /api/finanzas/chat) y el motor de mensajes (PLATA por WhatsApp).
const asesor = require('./asesor.js').createAsesor();
const sms = SMS.createSms({ store: st, asesor });
// Cada cuántos minutos se sella en Bitcoin la huella de la bitácora (si hubo actos nuevos).
const SELLO_MIN = Math.max(1, Number(process.env.SELLO_MINUTOS) || 30);

function send(res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(data);
}
const out = (res, r, ok = 200) => (r && r.error ? send(res, r.status || 400, { error: r.error }) : send(res, ok, r));

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > MAX_BODY) { reject(Object.assign(new Error('Cuerpo demasiado grande'), { status: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); } catch { reject(Object.assign(new Error('JSON no válido'), { status: 400 })); } });
    req.on('error', reject);
  });
}
// Acceso temporal de demostración: sesión firmada (POST /api/login) o el token fijo de scripts.
const auth = L.createAuth({ secreto: TOKEN || undefined });
const authorized = req => {
  const h = String(req.headers.authorization || '');
  if (TOKEN) {
    const a = Buffer.from(h), b = Buffer.from('Bearer ' + TOKEN);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) return true;
  }
  return h.startsWith('Bearer ') && !!auth.verificar(h.slice(7).trim());
};
// Identificador del dispositivo para el límite de reportes y de login: un hash, nunca la IP en claro.
const clientId = req => crypto.createHash('sha256').update(L.clientIp(req)).digest('hex').slice(0, 16);
// Cuerpo crudo (bytes) para verificar la firma del webhook SMS antes de parsear.
function readRaw(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > MAX_BODY) { reject(Object.assign(new Error('Cuerpo demasiado grande'), { status: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

// Límite de la consulta pública de constancias: cada código inexistente cuenta como un fallo y, pasado el
// máximo, el cliente queda bloqueado un rato (ni con un código bueno). Frena el barrido de códigos.
const CONSTANCIA_MAX_FALLOS = 15;
const CONSTANCIA_VENTANA_MS = 10 * 60 * 1000;
const fallosConstancia = new Map(); // cliente -> { n, desde }
const constanciaBloqueada = cli => {
  const f = fallosConstancia.get(cli);
  if (!f) return false;
  if (Date.now() - f.desde > CONSTANCIA_VENTANA_MS) { fallosConstancia.delete(cli); return false; }
  return f.n >= CONSTANCIA_MAX_FALLOS;
};
function consultarConstancia(req, res, codigo) {
  const cli = clientId(req);
  if (constanciaBloqueada(cli)) { res.setHeader('Retry-After', String(Math.ceil(CONSTANCIA_VENTANA_MS / 1000))); return send(res, 429, { error: 'Demasiadas consultas de códigos que no existen. Espera unos minutos.' }); }
  const r = S.constancia(st, codigo, { selloMin: SELLO_MIN });
  if (r.status === 404) {
    const f = fallosConstancia.get(cli);
    if (f && Date.now() - f.desde <= CONSTANCIA_VENTANA_MS) f.n++;
    else { if (fallosConstancia.size > 5000) fallosConstancia.clear(); fallosConstancia.set(cli, { n: 1, desde: Date.now() }); }
  }
  return out(res, r);
}

function sendFile(res, type, name, body) {
  res.writeHead(200, { 'Content-Type': type, 'Content-Disposition': `attachment; filename="${name}"`, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(body);
}

const routes = [
  ['GET', /^\/api\/bitacora$/, (req, res) => send(res, 200, S.bitacora(st))],
  ['GET', /^\/api\/bitacora\/eventos$/, (req, res) => send(res, 200, { genesis: '0'.repeat(64), eventos: st.bit.eventos })],
  ['GET', /^\/api\/bitacora\/sellos\/(\d+)\.(txt|ots)$/, (req, res, m) => {
    const s = st.bit.sellos[Number(m[1]) - 1];
    if (!s || (m[2] === 'ots' && !s.ots)) return send(res, 404, { error: 'Ese sello no existe o no llegó a OpenTimestamps.' });
    return m[2] === 'txt' ? sendFile(res, 'text/plain; charset=utf-8', `llego-sello-${s.i}.txt`, s.texto) : sendFile(res, 'application/octet-stream', `llego-sello-${s.i}.txt.ots`, s.ots);
  }],
  ['POST', /^\/api\/bitacora\/sellar$/, async (req, res) => out(res, st.bit.publicoSello(await st.bit.sellar()) || { error: 'No hay actos para sellar.', status: 409 }), true],
  ['POST', /^\/api\/bitacora\/demo\/(alterar|restaurar)$/, (req, res, m) => {
    if (!DEMO) return send(res, 403, { error: 'Solo en modo demo.' });
    return send(res, 200, m[1] === 'alterar' ? { alterado: st.bit.simularAlteracion(), verificacion: st.bit.verificar() } : { restaurado: st.bit.restaurar(), verificacion: st.bit.verificar() });
  }, true],
  ['GET', /^\/api\/salud$/, (req, res) => send(res, 200, { estado: 'ok', demo: DEMO, personas: st.persons.length, croma: st.croma.modo, analitica: st.ch.modo, whatsapp: sms.whatsapp().activo ? 'kapso' : 'simulado', bitacora: { actos: st.bit.eventos.length, sellos: st.bit.sellos.length } })],
  ['GET', /^\/api\/datos-reales$/, (req, res) => { const d = datosReales(); return d ? send(res, 200, d) : send(res, 404, { error: 'Aún no hay datos reales: corre npm run datos.' }); }],
  ['GET', /^\/api\/funcionarios\/analitica$/, async (req, res) => { const d = datosReales(); return send(res, 200, await S.analitica(st, d ? d.secop.para_comerciantes.lista : [])); }, true],
  ['GET', /^\/api\/programas$/, (req, res) => send(res, 200, st.programas)],
  ['GET', /^\/api\/catalogo$/, (req, res) => send(res, 200, { ciudades: C.CITIES, comunas: C.ZONES, tipos_apoyo: C.SUPPORTS, fuentes: S.GIVERS_ALL, categorias_reporte: S.REPORT_CATS, umbral_privacidad: C.MIN_CELL })],
  ['GET', /^\/api\/publico$/, (req, res) => send(res, 200, S.publico(st))],
  // Código de una entrega sembrada y confirmada para probar «Sigue tu apoyo»; no cuenta como consulta de constancia.
  ['GET', /^\/api\/apoyo-ejemplo$/, (req, res) => out(res, S.apoyoEjemplo(st))],
  ['GET', /^\/api\/constancias\/([A-Za-z0-9-]{4,20})$/, (req, res, m) => consultarConstancia(req, res, m[1])],
  // Datos abiertos: el tablero agregado (el mismo de /api/publico) y la bitácora completa, sin datos personales.
  ['GET', /^\/api\/abiertos\/(tablero|bitacora)\.(csv|json)$/, (req, res, m) => { const a = S.abiertos(st, m[1], m[2]); return sendFile(res, m[2] === 'csv' ? 'text/csv; charset=utf-8' : 'application/json; charset=utf-8', a.nombre, a.cuerpo); }],
  ['POST', /^\/api\/reportes$/, async (req, res) => out(res, S.reportar(st, await readJson(req), clientId(req)), 201)],
  // Fuentes de apoyo
  ['POST', /^\/api\/consultas$/, async (req, res) => out(res, S.consulta(st, await readJson(req))), true],
  ['POST', /^\/api\/entregas$/, async (req, res) => {
    const b = await readJson(req);
    const r = await S.entregar(st, b, DEMO);
    // Teléfono opcional: el código LLEGÓ sale por SMS (1 mensaje) además del respaldo demo.
    if (!r.error && b.telefono && r.estado === 'pendiente_codigo') {
      const del = st.deliveries.find(d => d.id === r.id);
      if (del && del.otp) {
        // No se espera al proveedor (el SMS puede tardar hasta 20 s): el envío sigue en segundo plano.
        const canal = b.canal === 'whatsapp' ? 'whatsapp' : 'sms';
        r[canal] = 'en_cola';
        sms.enviarCodigo(String(b.telefono), del.otp, { uid: st.ridToUid[del.rid], entregaId: del.id, ciudad: del.city, canal })
          .catch(e => console.error(`${canal === 'whatsapp' ? 'WhatsApp' : 'SMS'}: error enviando el código:`, e.message));
      }
    }
    return out(res, r, 201);
  }, true],
  // Canal SMS: webhook real (firma HMAC), simulador web (siempre simulado) y presupuesto.
  ['POST', /^\/api\/sms\/entrante$/, async (req, res) => {
    const raw = await readRaw(req);
    if (!SMS.verificarFirma(raw, req.headers['x-webhook-signature'] || '', process.env.SMS_SECRET || '')) {
      console.log('SMS: firma del webhook no válida.');
      return send(res, 401, { error: 'Firma no válida.' });
    }
    let cuerpo = null;
    try { cuerpo = JSON.parse(raw.toString('utf8')); } catch { return send(res, 400, { error: 'JSON no válido.' }); }
    sms.debugPayload(cuerpo, req.headers);
    const { de, texto, id } = SMS.extraer(cuerpo);
    if (!de || !texto) return send(res, 200, { ok: true, ignorado: true });
    // Responder de inmediato: el proveedor marca «failure» si el webhook tarda y el envío puede demorar >8 s.
    // La deduplicación por id se marca al inicio de procesar(), así que un reintento no duplica la respuesta.
    sms.procesar({ de, texto, id }).catch(e => console.error('SMS: error procesando el webhook:', e.message));
    return send(res, 200, { ok: true, recibido: true });
  }],
  // Canal WhatsApp (Kapso): webhook firmado con X-Webhook-Signature (HMAC-SHA256 hex del cuerpo).
  // Responde 200 de inmediato y procesa después, para que Kapso no reintente por demora.
  ['POST', /^\/api\/whatsapp\/entrante$/, async (req, res) => {
    const raw = await readRaw(req);
    if (!SMS.verificarFirma(raw, req.headers['x-webhook-signature'] || '', process.env.KAPSO_WEBHOOK_SECRET || '')) {
      console.log('WhatsApp: firma del webhook no válida.');
      return send(res, 401, { error: 'Firma no válida.' });
    }
    let cuerpo = null;
    try { cuerpo = JSON.parse(raw.toString('utf8')); } catch { return send(res, 400, { error: 'JSON no válido.' }); }
    const evento = String(req.headers['x-webhook-event'] || '');
    const mensajes = !evento || evento === 'whatsapp.message.received' ? SMS.extraerKapso(cuerpo) : [];
    send(res, 200, { ok: true, mensajes: mensajes.length });
    for (const m of mensajes) {
      try { await sms.procesar({ ...m, canal: 'whatsapp' }); } catch (e) { console.error('WhatsApp: error al procesar:', e.message); }
    }
  }],
  ['POST', /^\/api\/sms\/simulado$/, async (req, res) => {
    const b = await readJson(req);
    const lim = sms.limiteSimulador(clientId(req));
    if (lim.error) return send(res, lim.status, { error: lim.error });
    const canal = b.canal === 'whatsapp' ? 'whatsapp' : 'sms'; // solo cambia el estilo de los textos: nada sale
    const de = (canal === 'whatsapp' ? 'SIM-WA-' : 'SIM-') + String(b.de || 'web').replace(/[^A-Za-z0-9-]/g, '').slice(0, 32);
    const r = await sms.procesar({ de, texto: String(b.texto || ''), simular: true, canal });
    return send(res, 200, { respuesta: r.respuesta });
  }],
  ['GET', /^\/api\/sms\/presupuesto$/, (req, res) => send(res, 200, sms.presupuesto()), true],
  // Solo demo: refleja en la API una entrega que la página simuló en el navegador (ver store.entregarEspejo).
  ['POST', /^\/api\/entregas\/espejo$/, async (req, res) => out(res, S.entregarEspejo(st, await readJson(req), DEMO), 201), true],
  ['POST', /^\/api\/entregas\/(E\d+)\/confirmar$/, async (req, res, m) => out(res, S.confirmar(st, m[1], (await readJson(req)).codigo)), true],
  ['POST', /^\/api\/entregas\/(E\d+)\/sin-confirmar$/, (req, res, m) => out(res, S.sinConfirmar(st, m[1])), true],
  // Comerciante: «Esto no me llegó»
  ['POST', /^\/api\/entregas\/(E\d+)\/disputa$/, (req, res, m) => out(res, S.disputar(st, m[1])), true],
  // Acceso temporal de demostración
  // Guía financiera: Claude redacta la respuesta apoyado en las reglas fijas; sin llave o si falla, responden las reglas.
  // «Ponlo a prueba»: intentos de fraude contra las reglas reales, sobre un registro aparte (no toca la demo).
  ['POST', /^\/api\/simulacro(?:\/([a-z]+))?$/, async (req, res, m) => out(res, await require('./simulacro.js').correr(m[1])), true],
  ['GET', /^\/api\/finanzas\/estado$/, (req, res) => send(res, 200, { motor: asesor.activo() ? 'claude' : 'reglas', modelo: asesor.activo() ? asesor.cfg.modelo : null })],
  ['POST', /^\/api\/finanzas\/chat$/, async (req, res) => out(res, await asesor.responder(clientId(req), await readJson(req))), true],
  // Acceso abierto de la demo: sesión de invitado sin usuario ni clave. Fuera del modo demo no existe.
  ['POST', /^\/api\/sesion$/, (req, res) => (DEMO ? send(res, 200, { token: auth.emitir('invitado'), usuario: 'invitado', expira_en_horas: L.SESION_MS / 3600000 }) : send(res, 403, { error: 'El acceso abierto solo existe en modo demo.' }))],
  ['POST', /^\/api\/login$/, async (req, res) => { const b = await readJson(req); return out(res, auth.login(clientId(req), b.usuario, b.clave)); }],
  // Funcionarios
  ['GET', /^\/api\/funcionarios\/auditoria$/, (req, res) => send(res, 200, S.auditoria(st)), true],
  ['GET', /^\/api\/funcionarios\/disputas$/, (req, res) => send(res, 200, S.disputas(st)), true],
  ['POST', /^\/api\/funcionarios\/disputas\/(E\d+)$/, async (req, res, m) => out(res, S.resolver(st, m[1], (await readJson(req)).decision)), true],
  ['GET', /^\/api\/funcionarios\/reportes$/, (req, res) => send(res, 200, S.reportesPorComuna(st)), true],
  ['GET', /^\/api\/funcionarios\/anomalias$/, (req, res) => send(res, 200, S.anomalias(st)), true],
  ['POST', /^\/api\/funcionarios\/verificar-cedula$/, async (req, res) => out(res, await S.verificarCedula(st, (await readJson(req)).cedula)), true],
  ['POST', /^\/api\/funcionarios\/verificar-nit$/, async (req, res) => out(res, await S.verificarNit(st, (await readJson(req)).nit)), true],
  ['GET', /^\/api\/funcionarios\/croma$/, (req, res) => send(res, 200, st.croma.stats()), true],
  ['GET', /^\/api\/funcionarios\/clickhouse$/, (req, res) => send(res, 200, st.ch.stats()), true],
  ['POST', /^\/api\/funcionarios\/programas$/, async (req, res) => out(res, S.crearPrograma(st, await readJson(req)), 201), true]
];

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    for (const [method, re, fn, restricted] of routes) {
      const m = url.pathname.match(re);
      if (!m) continue;
      if (req.method !== method) continue;
      if (restricted && !authorized(req)) return send(res, 401, { error: 'Inicia sesión para continuar.' });
      return await fn(req, res, m);
    }
    send(res, 404, { error: 'Ruta no encontrada.' });
  } catch (e) {
    send(res, e.status || 500, { error: e.status ? e.message : 'Error interno.' });
    if (!e.status) console.error(e);
  }
});

if (require.main === module) {
  server.listen(PORT, () => console.log(`API de Llegó en el puerto ${PORT}${DEMO ? ' (modo demo)' : ''}`));
  const sellar = () => st.bit.sellar().then(s => s && !s.error && console.log(`Sello ${s.i}: actos 1-${s.hasta}, ${s.estado}${s.calendario ? ' en ' + s.calendario : ''}`)).catch(e => console.error('Sello:', e.message));
  sellar();
  setInterval(sellar, SELLO_MIN * 60000).unref();
  const stop = () => server.close(() => process.exit(0));
  process.on('SIGTERM', stop); process.on('SIGINT', stop);
}
module.exports = { server, clientId, auth, CONSTANCIA_MAX_FALLOS };
