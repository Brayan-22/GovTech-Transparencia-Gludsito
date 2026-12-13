// Acceso temporal de demostración: usuarios con clave en el código (o en LLEGO_USUARIOS),
// token de sesión firmado con HMAC-SHA256 y límite de intentos fallidos por cliente.
'use strict';
const crypto = require('node:crypto');

const USUARIOS_DEFECTO = { jurado: 'Llego2026' };
const SESION_MS = 12 * 60 * 60 * 1000;
const MAX_FALLOS = 10;
const VENTANA_MS = 15 * 60 * 1000;

// «usuario:clave,usuario2:clave2». La clave puede contener «:» (se parte en el primero).
function parseUsuarios(txt) {
  const u = {};
  for (const par of String(txt || '').split(',')) {
    const i = par.indexOf(':');
    if (i > 0 && i < par.length - 1) u[par.slice(0, i).trim()] = par.slice(i + 1).trim();
  }
  return Object.keys(u).length ? u : { ...USUARIOS_DEFECTO };
}

const iguales = (a, b) => {
  // Se comparan hashes para no filtrar la longitud de la clave.
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
};

// IP real del visitante: el túnel Cloudflare (con CONFIAR_CF_IP=1) manda «cf-connecting-ip»; CloudFront manda
// «cloudfront-viewer-address» (IP:puerto, IPv6 como [ip]:puerto o ip:puerto con varios «:»).
// x-forwarded-for lo puede falsificar el cliente: se usa el ÚLTIMO valor.
function clientIp(req) {
  const h = req.headers || {};
  // Solo con CONFIAR_CF_IP=1 (stack tras el túnel de Cloudflare, que reescribe la cabecera); en
  // AWS el cliente podría falsificarla.
  const cfc = process.env.CONFIAR_CF_IP === '1' ? String(h['cf-connecting-ip'] || '').trim() : '';
  if (cfc) return cfc.split(',')[0].trim();
  const cf = String(h['cloudfront-viewer-address'] || '').trim();
  if (cf) {
    const br = cf.match(/^\[([^\]]+)\](?::\d+)?$/);
    if (br) return br[1];
    const i = cf.lastIndexOf(':');
    // IPv4:puerto tiene un solo «:»; IPv6 con puerto sin corchetes: se quita el último segmento.
    return i > -1 ? cf.slice(0, i) : cf;
  }
  const xff = String(h['x-forwarded-for'] || '').split(',').map(s => s.trim()).filter(Boolean);
  if (xff.length) return xff[xff.length - 1];
  return (req.socket && req.socket.remoteAddress) || '';
}

function createAuth({ usuarios, secreto, ahora = () => Date.now() } = {}) {
  const users = usuarios || parseUsuarios(process.env.LLEGO_USUARIOS);
  const key = secreto || crypto.randomBytes(32).toString('hex');
  const fallos = new Map(); // cliente -> { n, desde }
  const firma = p => crypto.createHmac('sha256', key).update(p).digest('base64url');

  function emitir(usuario) {
    const p = Buffer.from(JSON.stringify({ u: usuario, exp: ahora() + SESION_MS })).toString('base64url');
    return `${p}.${firma(p)}`;
  }
  function verificar(token) {
    const [p, f, extra] = String(token || '').split('.');
    if (!p || !f || extra !== undefined) return null;
    const esperado = firma(p);
    const a = Buffer.from(f), b = Buffer.from(esperado);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    try {
      const d = JSON.parse(Buffer.from(p, 'base64url').toString('utf8'));
      return d && typeof d.u === 'string' && d.exp > ahora() ? { usuario: d.u, exp: d.exp } : null;
    } catch { return null; }
  }
  function bloqueado(cliente) {
    const f = fallos.get(cliente);
    if (!f) return false;
    if (ahora() - f.desde > VENTANA_MS) { fallos.delete(cliente); return false; }
    return f.n >= MAX_FALLOS;
  }
  function login(cliente, usuario, clave) {
    if (bloqueado(cliente)) return { error: 'Demasiados intentos fallidos. Espera unos minutos.', status: 429 };
    const real = Object.prototype.hasOwnProperty.call(users, String(usuario)) ? users[String(usuario)] : null;
    // Siempre se compara, exista o no el usuario, para no distinguir los dos casos por tiempo.
    const ok = iguales(clave == null ? '' : clave, real == null ? crypto.randomBytes(8).toString('hex') : real) && real != null;
    if (!ok) {
      const f = fallos.get(cliente);
      if (f && ahora() - f.desde <= VENTANA_MS) f.n++; else fallos.set(cliente, { n: 1, desde: ahora() });
      return { error: 'Usuario o clave incorrectos.', status: 401 };
    }
    fallos.delete(cliente);
    return { token: emitir(String(usuario)), usuario: String(usuario), expira_en_horas: SESION_MS / 3600000 };
  }
  return { login, verificar, emitir };
}

module.exports = { createAuth, parseUsuarios, clientIp, USUARIOS_DEFECTO, SESION_MS, MAX_FALLOS, VENTANA_MS };
