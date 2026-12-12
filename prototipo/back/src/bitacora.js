// Bitácora del proceso: cada acto (entrega, confirmación, disputa, resolución, programa) queda
// encadenado con el anterior por su hash SHA-256. Cada cierto tiempo la huella de la cadena se
// sella en Bitcoin con OpenTimestamps. Si alguien altera o borra un acto, la cadena se rompe.
// Sin datos personales: ni cédulas, ni nombres, ni un código fijo por persona.
// Módulo compartido: el navegador usa canon() y verificarCadena() para comprobarla por su cuenta.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Bitacora = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const GENESIS = '0'.repeat(64);
  // Serialización canónica: mismo texto en Node y en el navegador, sin depender del orden de claves.
  const canon = e => JSON.stringify([e.n, e.ts, e.tipo, Object.keys(e.datos || {}).sort().map(k => [k, e.datos[k]])]);
  const material = (prev, e) => prev + '|' + canon(e);

  // sha: función texto → hex (puede ser asíncrona, como crypto.subtle en el navegador).
  async function verificarCadena(eventos, sha, prevInicial = GENESIS) {
    let prev = prevInicial;
    for (const e of eventos) {
      if (e.prev !== prev) return { ok: false, roto_en: e.n, motivo: 'El enlace con el acto anterior no coincide.' };
      const h = await sha(material(prev, e));
      if (h !== e.hash) return { ok: false, roto_en: e.n, motivo: 'El contenido del acto no coincide con su huella.' };
      prev = h;
    }
    return { ok: true, total: eventos.length, raiz: prev };
  }

  const textoSello = s => `Llegó · sello de la bitácora del proceso\nactos: 1 a ${s.hasta}\nhuella: ${s.raiz}\nfecha: ${s.fecha}\n`;

  // ----- solo en el servidor -----
  function createBitacora(opts = {}) {
    const crypto = require('node:crypto');
    const env = opts.env || process.env;
    const fetchImpl = opts.fetchImpl || globalThis.fetch;
    const calendarios = opts.calendarios || ['https://a.pool.opentimestamps.org', 'https://b.pool.opentimestamps.org', 'https://a.pool.eternitywall.com'];
    const red = opts.red ?? env.OTS_DESACTIVADO !== '1';
    const sha = t => crypto.createHash('sha256').update(t).digest('hex');
    const eventos = [], sellos = [];
    let alterado = null;

    function agregar(tipo, datos, ts = Date.now()) {
      const prev = eventos.length ? eventos[eventos.length - 1].hash : GENESIS;
      const e = { n: eventos.length + 1, ts: new Date(ts).toISOString(), tipo, datos };
      e.prev = prev;
      e.hash = sha(material(prev, e));
      eventos.push(e);
      return e;
    }
    const verificar = () => {
      let prev = GENESIS;
      for (const e of eventos) {
        if (e.prev !== prev) return { ok: false, roto_en: e.n, motivo: 'El enlace con el acto anterior no coincide.' };
        const h = sha(material(prev, e));
        if (h !== e.hash) return { ok: false, roto_en: e.n, motivo: 'El contenido del acto no coincide con su huella.' };
        prev = h;
      }
      return { ok: true, total: eventos.length, raiz: prev };
    };

    // Archivo .ots (formato DetachedTimestampFile de OpenTimestamps) para el texto del sello.
    const MAGIC = Buffer.from('004f70656e54696d657374616d7073000050726f6f6600bf89e2e884e89294', 'hex');
    const armarOts = (digest, respuesta) => Buffer.concat([MAGIC, Buffer.from([0x01, 0x08]), digest, respuesta]);

    async function sellar() {
      if (!eventos.length) return null;
      const ultimo = sellos[sellos.length - 1];
      if (ultimo && ultimo.hasta === eventos.length) return ultimo;
      const v = verificar();
      if (!v.ok) return { error: 'La cadena está rota: no se sella una bitácora alterada.', ...v };
      const s = { i: sellos.length + 1, hasta: eventos.length, raiz: v.raiz, fecha: new Date().toISOString() };
      s.texto = textoSello(s);
      const digest = crypto.createHash('sha256').update(s.texto).digest();
      s.digest = digest.toString('hex');
      s.estado = 'solo_local';
      if (red) {
        for (const cal of calendarios) {
          try {
            const res = await fetchImpl(cal + '/digest', { method: 'POST', headers: { Accept: 'application/vnd.opentimestamps.v1', 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'llego-prototipo' }, body: digest, signal: AbortSignal.timeout(10000) });
            if (!res.ok) continue;
            const resp = Buffer.from(await res.arrayBuffer());
            if (!resp.length) continue;
            s.ots = armarOts(digest, resp);
            s.calendario = cal;
            s.estado = 'pendiente_bitcoin';
            break;
          } catch { /* se prueba el siguiente calendario */ }
        }
      }
      sellos.push(s);
      return s;
    }

    // Solo para la demo: altera un acto viejo sin recalcular su huella, y lo deshace.
    function simularAlteracion() {
      const e = eventos.find(x => x.tipo === 'entrega' && x.n > 5);
      if (!e || alterado) return alterado ? { n: alterado.n } : null;
      alterado = { n: e.n, datos: { ...e.datos } };
      e.datos = { ...e.datos, fuente: e.datos.fuente + ' (alterado)', apoyo: 'Capital semilla' };
      return { n: e.n };
    }
    function restaurar() {
      if (!alterado) return false;
      eventos[alterado.n - 1].datos = alterado.datos;
      alterado = null;
      return true;
    }

    const publicoSello = s => s && ({ i: s.i, hasta: s.hasta, raiz: s.raiz, fecha: s.fecha, digest: s.digest, estado: s.estado, calendario: s.calendario || null });
    return { agregar, verificar, sellar, simularAlteracion, restaurar, eventos, sellos, publicoSello, red, alterado: () => alterado };
  }

  return { GENESIS, canon, material, verificarCadena, textoSello, createBitacora };
});
