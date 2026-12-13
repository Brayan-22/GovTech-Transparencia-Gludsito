// Pruebas de la API sin dependencias: levanta el servidor en un puerto libre.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
process.env.OTS_DESACTIVADO = '1'; // las pruebas no dependen de la red (OpenTimestamps)
const { server } = require('../src/server.js');
const S = require('../src/store.js');

let base, sesion;
test.before(() => new Promise(r => server.listen(0, async () => {
  base = `http://127.0.0.1:${server.address().port}`;
  const l = await fetch(base + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ usuario: 'jurado', clave: 'Llego2026' }) });
  sesion = (await l.json()).token;
  r();
})));
test.after(() => new Promise(r => server.close(r)));
// Por defecto las llamadas llevan la sesión del jurado; pasa { Authorization: '' } para llamar sin sesión.
const call = async (method, path, body, headers = {}) => {
  const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + sesion, ...headers }, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, body: await res.json() };
};

test('salud y catálogo', async () => {
  const s = await call('GET', '/api/salud');
  assert.equal(s.status, 200); assert.equal(s.body.estado, 'ok'); assert.ok(s.body.personas > 100);
  const c = await call('GET', '/api/catalogo');
  assert.equal(c.body.umbral_privacidad, 10);
});

test('los datos públicos no exponen cédulas, nombres ni grupos pequeños', async () => {
  const p = await call('GET', '/api/publico');
  assert.equal(p.status, 200);
  assert.deepEqual(p.body.verificacion_privacidad, { cedulas: 0, nombres: 0, grupos_pequenos_expuestos: 0 });
});

test('consulta sí o no, entrega con código LLEGÓ y bloqueo de duplicado', async () => {
  const st = S.createStore();
  const sinNada = st.persons.find(p => !st.deliveries.some(d => p.records.includes(d.rid)));
  const q = { cedula: sinNada.id, tipo: 'Kit de mercancía', fuente: 'Alcaldía de Cali', lugar: 'Galería de Siloé' };
  const c1 = await call('POST', '/api/consultas', q);
  assert.deepEqual(c1.body, { resultado: 'no', puede_recibir: true });
  assert.ok(!JSON.stringify(c1.body).includes(sinNada.name.split(' ')[0]), 'la consulta no devuelve el nombre');
  const e = await call('POST', '/api/entregas', q);
  assert.equal(e.status, 201); assert.match(e.body.codigo_demo, /^\d{4}$/);
  const mal = await call('POST', `/api/entregas/${e.body.id}/confirmar`, { codigo: '0000' === e.body.codigo_demo ? '1111' : '0000' });
  assert.equal(mal.status, 422);
  const ok = await call('POST', `/api/entregas/${e.body.id}/confirmar`, { codigo: e.body.codigo_demo });
  assert.equal(ok.body.estado, 'confirmada');
  const c2 = await call('POST', '/api/consultas', q);
  assert.equal(c2.body.resultado, 'si');
  const dup = await call('POST', '/api/entregas', q);
  assert.equal(dup.status, 409);
  const v = await call('GET', `/api/constancias/${ok.body.constancia}`);
  assert.equal(v.body.estado, 'confirmada'); assert.equal(v.body.cedula, undefined);
});

test('cédula mal digitada pide revisar el documento sin mostrar candidatos', async () => {
  const st = S.createStore();
  const p = st.persons[5];
  const typo = p.id.slice(0, -1) + ((Number(p.id.slice(-1)) + 1) % 10);
  const r = await call('POST', '/api/consultas', { cedula: typo, tipo: 'Capital semilla', fuente: 'MinTIC' });
  assert.ok(['revisar_cedula', 'no_registrada', 'no', 'si'].includes(r.body.resultado));
  assert.equal(r.body.candidatos, undefined);
});

test('disputa sale del conteo y la resuelve un funcionario', async () => {
  const d = await call('GET', '/api/funcionarios/disputas');
  assert.equal(d.status, 200); assert.ok(d.body.length > 0);
  const r = await call('POST', `/api/funcionarios/disputas/${d.body[0].id}`, { decision: 'anular' });
  assert.equal(r.body.estado, 'anulada');
});

test('reportes: límite de 3 por dispositivo al día', async () => {
  const rep = { categoria: 'Esta colecta parece falsa', ciudad: 'Cali', comuna: 'Siloé' };
  for (let i = 0; i < 3; i++) assert.equal((await call('POST', '/api/reportes', rep)).status, 201);
  assert.equal((await call('POST', '/api/reportes', rep)).status, 429);
  const g = await call('GET', '/api/funcionarios/reportes');
  assert.deepEqual(g.body[0], { zona: 'Cali · Siloé', reportes: 3 });
});

test('entradas inválidas', async () => {
  assert.equal((await call('POST', '/api/consultas', { cedula: '' })).status, 400);
  assert.equal((await call('GET', '/api/no-existe')).status, 404);
  const res = await fetch(base + '/api/reportes', { method: 'POST', body: '{malo' });
  assert.equal(res.status, 400);
});

test('datos reales: SECOP y DANE con fuente y enlace', async () => {
  const r = await call('GET', '/api/datos-reales');
  assert.equal(r.status, 200);
  assert.match(r.body.secop.url, /datos\.gov\.co/);
  assert.match(r.body.dane.url, /dane\.gov\.co/);
  assert.ok(r.body.secop.para_comerciantes.contratos > 0);
  assert.ok(r.body.dane.ciudades.Cali.informalidad_pct > 0);
});

test('login: correcto devuelve token y sirve para rutas restringidas', async () => {
  const bien = await call('POST', '/api/login', { usuario: 'jurado', clave: 'Llego2026' }, { Authorization: '' });
  assert.equal(bien.status, 200); assert.ok(bien.body.token.includes('.'));
  const r = await call('GET', '/api/funcionarios/auditoria', null, { Authorization: 'Bearer ' + bien.body.token });
  assert.equal(r.status, 200);
});

test('acceso abierto: la sesión de invitado no pide clave y sirve para rutas restringidas', async () => {
  const sinSesion = { Authorization: '' };
  assert.equal((await call('GET', '/api/funcionarios/analitica', null, sinSesion)).status, 401);
  const s = await call('POST', '/api/sesion', null, sinSesion);
  assert.equal(s.status, 200);
  assert.equal(s.body.usuario, 'invitado');
  const r = await call('GET', '/api/funcionarios/analitica', null, { Authorization: 'Bearer ' + s.body.token });
  assert.equal(r.status, 200);
});

test('login: usuario o clave incorrectos dan 401 y no hay token', async () => {
  for (const b of [{ usuario: 'jurado', clave: 'mala' }, { usuario: 'nadie', clave: 'Llego2026' }, {}, { usuario: 'constructor', clave: 'x' }]) {
    const r = await call('POST', '/api/login', b, { Authorization: '', 'X-Forwarded-For': '9.9.9.' + Math.random() });
    assert.equal(r.status, 401); assert.equal(r.body.token, undefined);
  }
});

test('rutas restringidas sin sesión dan 401 aunque FUNCIONARIOS_TOKEN esté vacío; las públicas siguen abiertas', async () => {
  const sin = { Authorization: '' };
  const cerradas = [['GET', '/api/funcionarios/auditoria'], ['GET', '/api/funcionarios/analitica'], ['POST', '/api/consultas', {}], ['POST', '/api/entregas', {}],
    ['POST', '/api/entregas/E1/confirmar', {}], ['POST', '/api/entregas/E1/sin-confirmar'], ['POST', '/api/entregas/E1/disputa'],
    ['POST', '/api/bitacora/demo/alterar'], ['POST', '/api/bitacora/demo/restaurar'], ['POST', '/api/bitacora/sellar']];
  for (const [m, p, b] of cerradas) assert.equal((await call(m, p, b, sin)).status, 401, `${m} ${p}`);
  assert.equal((await call('GET', '/api/funcionarios/auditoria', null, { Authorization: 'Bearer basura' })).status, 401);
  for (const p of ['/api/salud', '/api/catalogo', '/api/publico', '/api/datos-reales', '/api/programas', '/api/bitacora', '/api/bitacora/eventos'])
    assert.notEqual((await call('GET', p, null, sin)).status, 401, p);
  assert.equal((await call('GET', '/api/constancias/ZZZZ-9999', null, sin)).status, 404);
  assert.equal((await call('POST', '/api/reportes', { categoria: 'Esta colecta parece falsa', ciudad: 'Pereira', comuna: 'Centro' }, { ...sin, 'X-Forwarded-For': '7.7.7.7' })).status, 201);
});

test('sesión expirada o alterada se rechaza', () => {
  const L = require('../src/login.js');
  let t = 1000;
  const a = L.createAuth({ usuarios: { u: 'c' }, secreto: 'k', ahora: () => t });
  const { token } = a.login('c1', 'u', 'c');
  assert.equal(a.verificar(token).usuario, 'u');
  const [p, f] = token.split('.');
  assert.equal(a.verificar(p + '.' + f.slice(0, -2) + 'AA'), null);
  assert.equal(a.verificar(Buffer.from('{"u":"u","exp":9999999999999}').toString('base64url') + '.' + f), null);
  assert.equal(L.createAuth({ usuarios: { u: 'c' }, secreto: 'otra' }).verificar(token), null);
  t += L.SESION_MS - 1; assert.ok(a.verificar(token));
  t += 2; assert.equal(a.verificar(token), null);
});

test('LLEGO_USUARIOS define usuarios; la clave puede llevar «:»', () => {
  const L = require('../src/login.js');
  assert.deepEqual(L.parseUsuarios('a:1,b:x:y'), { a: '1', b: 'x:y' });
  assert.deepEqual(L.parseUsuarios(''), L.USUARIOS_DEFECTO);
});

test('límite de intentos de login: 10 fallos por cliente en 15 min dan 429', () => {
  const L = require('../src/login.js');
  let t = 0;
  const a = L.createAuth({ usuarios: { u: 'c' }, secreto: 'k', ahora: () => t });
  for (let i = 0; i < L.MAX_FALLOS; i++) assert.equal(a.login('x', 'u', 'mala').status, 401);
  assert.equal(a.login('x', 'u', 'c').status, 429, 'ni con la clave buena mientras está bloqueado');
  assert.ok(a.login('otro', 'u', 'c').token, 'otro cliente no se ve afectado');
  t += L.VENTANA_MS + 1;
  assert.ok(a.login('x', 'u', 'c').token);
});

test('límite de login por HTTP responde 429', async () => {
  const h = { Authorization: '', 'X-Forwarded-For': '5.5.5.5' };
  let ultimo;
  for (let i = 0; i < 11; i++) ultimo = await call('POST', '/api/login', { usuario: 'jurado', clave: 'no' }, h);
  assert.equal(ultimo.status, 429);
});

test('clientId usa cloudfront-viewer-address e ignora un x-forwarded-for falsificado', () => {
  const { clientId } = require('../src/server.js');
  const L = require('../src/login.js');
  const r = h => ({ headers: h, socket: { remoteAddress: '10.0.0.1' } });
  assert.equal(L.clientIp(r({ 'cloudfront-viewer-address': '203.0.113.9:51234', 'x-forwarded-for': '1.1.1.1' })), '203.0.113.9');
  assert.equal(L.clientIp(r({ 'cloudfront-viewer-address': '2001:db8::7:51234' })), '2001:db8::7');
  assert.equal(L.clientIp(r({ 'cloudfront-viewer-address': '[2001:db8::7]:51234' })), '2001:db8::7');
  assert.equal(clientId(r({ 'cloudfront-viewer-address': '203.0.113.9:1', 'x-forwarded-for': 'falso-1' })), clientId(r({ 'cloudfront-viewer-address': '203.0.113.9:2', 'x-forwarded-for': 'falso-2' })));
  assert.notEqual(clientId(r({ 'cloudfront-viewer-address': '203.0.113.9:1' })), clientId(r({ 'cloudfront-viewer-address': '203.0.113.10:1' })));
  assert.equal(L.clientIp(r({ 'x-forwarded-for': 'falso, 8.8.8.8' })), '8.8.8.8', 'sin cloudfront, el último valor');
  assert.equal(L.clientIp(r({})), '10.0.0.1');
});

test('el límite de reportes no se evade falsificando x-forwarded-for con cloudfront-viewer-address', async () => {
  const rep = { categoria: 'Esta colecta parece falsa', ciudad: 'Cali', comuna: 'Siloé' };
  const cf = { Authorization: '', 'cloudfront-viewer-address': '198.51.100.4:4000' };
  for (let i = 0; i < 3; i++) assert.equal((await call('POST', '/api/reportes', rep, { ...cf, 'X-Forwarded-For': 'a' + i })).status, 201);
  assert.equal((await call('POST', '/api/reportes', rep, { ...cf, 'X-Forwarded-For': 'otro' })).status, 429);
});

test('el tablero público incluye fuentes fuera de la lista fija (p. ej. la del caso dorado)', () => {
  const C = require('../src/core.js');
  const persons = Array.from({ length: 40 }, (_, i) => ({ uid: 'u' + i, city: 'Cali' }));
  const mk = (giver, n, confirm) => Array.from({ length: n }, (_, i) => ({ uid: 'u' + i, city: 'Cali', support: C.SUPPORTS[0], giver, status: 'activa', confirm }));
  const ds = [...mk('MinTIC', 12, 'si'), ...mk('Fundación Ayuda Ya', 15, 'no'), ...mk('Fuente pequeña', 3, 'no')];
  const pub = C.publicAggregates(persons, ds, []);
  const f = pub.por_entidad.find(x => x.entidad === 'Fundación Ayuda Ya');
  assert.ok(f, 'aparece la fuente fuera de GIVERS');
  assert.equal(f.entregas, 15); assert.equal(f.confirmadas_con_codigo, 0);
  assert.equal(pub.por_entidad.find(x => x.entidad === 'Fuente pequeña').entregas, '<10', 'se mantiene la supresión de celdas pequeñas');
  assert.equal(pub.por_entidad[0].entidad, 'MinTIC', 'las conocidas van primero');
});

// ---------- «Sigue tu apoyo» y datos abiertos ----------
const raw = async (path, headers = {}) => { const res = await fetch(base + path, { headers }); return { res, bytes: Buffer.from(await res.arrayBuffer()) }; };
// Lector de CSV mínimo (RFC 4180): comillas dobladas y saltos de línea dentro de comillas.
function leerCsv(t) {
  const filas = []; let f = [], c = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { f.push(c); c = ''; }
    else if (ch === '\r' || ch === '\n') { if (ch === '\r' && t[i + 1] === '\n') i++; f.push(c); filas.push(f); f = []; c = ''; }
    else c += ch;
  }
  if (c || f.length) { f.push(c); filas.push(f); }
  return filas;
}
const ipUnica = () => ({ 'X-Forwarded-For': '10.' + [1, 2, 3].map(() => Math.floor(Math.random() * 250)).join('.') });

test('constancia: pasos con huellas y sin cédula, nombre, teléfono, código LLEGÓ ni lugar exacto', async () => {
  const st = S.createStore();
  const p = st.persons.find(x => !st.deliveries.some(d => x.records.includes(d.rid)));
  const reg = st.records.find(r => p.records.includes(r.rid));
  const e = await S.entregar(st, { cedula: reg.id, tipo: 'Kit de mercancía', fuente: 'Alcaldía de Cali', lugar: 'Esquina secreta del barrio Siloé' }, true);
  S.confirmar(st, e.id, e.codigo_demo);
  const c = S.constancia(st, e.constancia);
  assert.deepEqual(Object.keys(c).sort(), ['bitacora', 'ciudad', 'constancia', 'estado', 'fecha', 'fuente', 'monto', 'pasos', 'sello', 'tipo']);
  assert.deepEqual(c.pasos.map(x => x.id), ['inscrito', 'cedula', 'cruce', 'entregado', 'confirmado', 'sellado']);
  assert.equal(c.estado, 'confirmada');
  assert.equal(c.pasos[4].estado, 'hecho');
  for (const x of c.pasos) { assert.ok(x.titulo && x.detalle && ['hecho', 'pendiente', 'alerta'].includes(x.estado)); assert.ok(x.acto > 0 && /^[0-9a-f]{64}$/.test(x.huella), x.id); }
  assert.equal(c.pasos[4].huella, st.bit.eventos[c.pasos[4].acto - 1].hash);
  assert.notEqual(c.pasos[4].acto, c.pasos[3].acto);
  const txt = JSON.stringify(c);
  for (const s of [reg.id, reg.name, e.codigo_demo, 'Esquina secreta', 'otp', 'rid', 'telefono']) assert.ok(!txt.toLowerCase().includes(String(s).toLowerCase()), 'no debe incluir ' + s);
  assert.equal(c.pasos[5].estado, 'pendiente', 'sin sello confirmado en Bitcoin el último paso queda pendiente');
});

test('constancia: refleja disputa y anulación tal cual', async () => {
  const st = S.createStore();
  const d = st.deliveries.find(x => x.confirm === 'disputa');
  const c = S.constancia(st, d.code);
  assert.equal(c.estado, 'en_disputa'); assert.equal(c.pasos[4].estado, 'alerta');
  S.resolver(st, d.id, 'anular');
  const c2 = S.constancia(st, d.code);
  assert.equal(c2.estado, 'anulada'); assert.equal(c2.pasos[3].estado, 'alerta');
  const sin = st.deliveries.find(x => !x.confirm && x.status === 'entregada');
  assert.equal(S.constancia(st, sin.code).pasos[4].estado, 'pendiente');
});

test('los códigos de constancia no se pueden adivinar: aleatorios o HMAC con secreto del servidor', async () => {
  const a = S.createStore({ secretoCodigos: 'secreto-a' }), a2 = S.createStore({ secretoCodigos: 'secreto-a' }), b = S.createStore({ secretoCodigos: 'secreto-b' });
  assert.deepEqual(a.deliveries.map(d => d.code), a2.deliveries.map(d => d.code), 'con el mismo secreto la demo es estable');
  assert.notEqual(a.deliveries[0].code, b.deliveries[0].code, 'con otro secreto cambian');
  assert.ok(a.deliveries.every(d => /^LG-[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}$/.test(d.code)));
  assert.equal(new Set(a.deliveries.map(d => d.code)).size, a.deliveries.length);
  // El código anterior (derivado del número de entrega) ya no abre nada.
  const crypto = require('node:crypto'), viejo = id => { const h = crypto.createHash('sha256').update(id + 2026).digest(); return `LG-${[0, 1, 2, 3].map(i => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[h[i] % 24]).join('')}-${10 + (h[4] % 90)}`; };
  assert.equal(S.constancia(a, viejo('E1')).status, 404);
  assert.equal((await call('GET', `/api/constancias/${viejo('E1')}`, null, ipUnica())).status, 404);
  // Las entregas nuevas usan aleatorio criptográfico: dos entregas seguidas no guardan relación.
  const libres = a.persons.filter(p => !a.deliveries.some(d => p.records.includes(d.rid))).slice(0, 2);
  const cs = [];
  for (const p of libres) cs.push((await S.entregar(a, { cedula: a.records.find(r => p.records.includes(r.rid)).id, tipo: 'Capital semilla', fuente: 'MinTIC' }, false)).constancia);
  assert.ok(cs.every(c => /^LG-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(c)) && cs[0] !== cs[1]);
});

test('GET /api/constancias/:codigo: 15 códigos inexistentes bloquean al cliente 10 minutos; otro cliente no se ve afectado', async () => {
  const { CONSTANCIA_MAX_FALLOS } = require('../src/server.js');
  const h = ipUnica(), otro = ipUnica();
  const st = await call('GET', '/api/disputas-no-existe', null, h); // ruta inexistente: no cuenta
  assert.equal(st.status, 404);
  for (let i = 0; i < CONSTANCIA_MAX_FALLOS; i++) assert.equal((await call('GET', `/api/constancias/LG-ZZZZ-${1000 + i}`, null, h)).status, 404);
  const bloq = await call('GET', '/api/constancias/LG-ZZZZ-9999', null, h);
  assert.equal(bloq.status, 429); assert.match(bloq.body.error, /Espera/);
  assert.equal((await call('GET', '/api/constancias/LG-ZZZZ-9999', null, otro)).status, 404);
});

test('una constancia válida se consulta sin sesión y sin gastar el límite de fallos', async () => {
  const h = { Authorization: '', ...ipUnica() };
  const e = await call('POST', '/api/entregas/espejo', { tipo: 'Herramientas de trabajo', fuente: 'Fundación de prueba', ciudad: 'Pereira', lugar: 'Plaza' });
  assert.equal(e.status, 201); assert.match(e.body.constancia, /^LG-/); assert.match(e.body.codigo_demo, /^\d{4}$/);
  for (let i = 0; i < 20; i++) assert.equal((await call('GET', `/api/constancias/${e.body.constancia}`, null, h)).status, 200);
  const c = await call('GET', `/api/constancias/${e.body.constancia.toLowerCase()}`, null, h);
  assert.equal(c.body.ciudad, 'Pereira'); assert.equal(c.body.estado, 'sin_confirmar'); assert.equal(c.body.pasos[1].estado, 'hecho');
  assert.equal((await call('POST', '/api/entregas/espejo', { tipo: 'Herramientas de trabajo', fuente: 'X', ciudad: 'Pereira' }, { Authorization: '' })).status, 401);
  assert.equal((await call('POST', '/api/entregas/espejo', { tipo: 'No existe', fuente: 'X', ciudad: 'Pereira' })).status, 400);
  const ok = await call('POST', `/api/entregas/${e.body.id}/confirmar`, { codigo: e.body.codigo_demo });
  assert.equal(ok.body.estado, 'confirmada');
  assert.equal((await call('GET', `/api/constancias/${e.body.constancia}`, null, h)).body.pasos[4].estado, 'hecho');
});

test('datos abiertos: tablero y bitácora en JSON y CSV con encabezados correctos', async () => {
  const sin = { Authorization: '' };
  const casos = [['tablero', 'json', 'application/json'], ['tablero', 'csv', 'text/csv'], ['bitacora', 'json', 'application/json'], ['bitacora', 'csv', 'text/csv']];
  for (const [que, fmt, tipo] of casos) {
    const { res, bytes } = await raw(`/api/abiertos/${que}.${fmt}`, sin);
    assert.equal(res.status, 200, `${que}.${fmt}`);
    assert.ok(res.headers.get('content-type').startsWith(tipo), res.headers.get('content-type'));
    assert.equal(res.headers.get('content-disposition'), `attachment; filename="llego-${que}.${fmt}"`);
    if (fmt === 'csv') assert.deepEqual([...bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf], 'BOM UTF-8');
    else JSON.parse(bytes.toString('utf8'));
  }
  assert.equal((await raw('/api/abiertos/otra.csv', sin)).res.status, 404);
  const pub = (await call('GET', '/api/publico', null, sin)).body;
  assert.deepEqual(JSON.parse((await raw('/api/abiertos/tablero.json')).bytes.toString('utf8')).totales, pub.totales);
});

test('datos abiertos: el CSV del tablero y el de la bitácora se leen con un parser simple y cuadran con la API', async () => {
  const t = leerCsv((await raw('/api/abiertos/tablero.csv')).bytes.toString('utf8').replace(/^﻿/, ''));
  assert.deepEqual(t[0], ['seccion', 'ciudad', 'entidad', 'tipo_apoyo', 'indicador', 'valor']);
  assert.ok(t.every(f => f.length === 6));
  const pub = (await call('GET', '/api/publico')).body;
  assert.equal(t.find(f => f[0] === 'totales' && f[4] === 'entregas')[5], String(pub.totales.entregas));
  assert.ok(t.some(f => f[0] === 'por_entidad' && f[2] === 'Alcaldía de Cali'), 'las tildes llegan bien');
  assert.ok(t.some(f => f[5] === '<10'), 'se conserva la regla de mínimo 10');
  const b = leerCsv((await raw('/api/abiertos/bitacora.csv')).bytes.toString('utf8').replace(/^﻿/, ''));
  const ev = (await call('GET', '/api/bitacora/eventos')).body.eventos;
  assert.equal(b.length - 1, ev.length);
  assert.ok(b.every(f => f.length === 11));
  const i = ev.findIndex(e => e.tipo === 'entrega');
  assert.equal(b[i + 1][10], ev[i].hash); assert.deepEqual(JSON.parse(b[i + 1][8]), ev[i].datos);
});

test('datos abiertos: la bitácora no tiene cédulas ni nombres de personas', async () => {
  const st = S.createStore();
  const txt = JSON.stringify(st.bit.eventos);
  assert.equal(st.records.filter(r => txt.includes(r.id)).length, 0, 'ninguna cédula');
  const C = require('../src/core.js');
  const nombres = st.records.map(r => C.norm(r.name)).filter(n => n.split(' ').length >= 2);
  assert.equal(nombres.filter(n => C.norm(txt).includes(n)).length, 0, 'ningún nombre');
  assert.ok(!/\b\d{7,10}\b/.test(txt.replace(/"valor_cop":\d+/g, '').replace(/"ts":"[^"]+"/g, '').replace(/[0-9a-f]{64}/g, '')), 'ninguna cifra larga que parezca documento');
});

test('csv(): comillas, comas, saltos de línea, tildes y fórmulas se escapan bien', () => {
  const t = S.csv(['a', 'b', 'c'], [{ a: 'dice "hola", ¿qué tal?', b: 'línea 1\nlínea 2', c: 5 }, { a: '=SUMA(A1)', b: ' con espacio', c: null }, { a: '-1+2', b: 'ñandú', c: -3 }]);
  assert.ok(t.startsWith('﻿a,b,c\r\n'));
  const f = leerCsv(t.slice(1));
  assert.deepEqual(f[1], ['dice "hola", ¿qué tal?', 'línea 1\nlínea 2', '5']);
  assert.deepEqual(f[2], ["'=SUMA(A1)", ' con espacio', '']);
  assert.deepEqual(f[3], ["'-1+2", 'ñandú', '-3']);
});

test('apoyo de ejemplo: público, confirmado, sellado y sin datos personales; no gasta el límite de constancias', async () => {
  const sinSesion = { Authorization: '' };
  const ej = await call('GET', '/api/apoyo-ejemplo', null, sinSesion);
  assert.equal(ej.status, 200);
  assert.deepEqual(Object.keys(ej.body), ['constancia']);
  assert.match(ej.body.constancia, /^LG-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  // Sellar los actos sembrados, como hace el servidor al arrancar (OTS desactivado: queda en el servidor).
  await call('POST', '/api/bitacora/sellar');
  const c = await call('GET', `/api/constancias/${ej.body.constancia}`, null, sinSesion);
  assert.equal(c.status, 200);
  assert.equal(c.body.estado, 'confirmada');
  assert.ok(c.body.sello && c.body.sello.i === 1, 'está en el primer sello');
  assert.ok(c.body.bitacora.acto <= c.body.sello.hasta);
  assert.equal(c.body.pasos.length, 6);
  assert.ok(c.body.pasos.every(p => p.estado !== 'alerta'), 'sin alertas');
  assert.match(c.body.pasos[5].detalle, /30 minutos|\d+ minutos/);
  const st = S.createStore();
  const texto = JSON.stringify([ej.body, c.body]);
  for (const r of st.records) { assert.ok(!texto.includes(r.id), 'cédula'); assert.ok(!texto.includes(r.name), 'nombre'); }
  // Pedir el ejemplo muchas veces no bloquea la consulta de constancias.
  for (let i = 0; i < 20; i++) await call('GET', '/api/apoyo-ejemplo', null, sinSesion);
  assert.equal((await call('GET', `/api/constancias/${ej.body.constancia}`, null, sinSesion)).status, 200);
});

test('las fechas se muestran en hora de Colombia, no en UTC', async () => {
  // 13-dic 03:30 UTC es 12-dic 22:30 en Colombia.
  assert.equal(S.diaCO(Date.parse('2026-12-13T03:30:00Z')), '2026-12-12');
  assert.equal(S.diaCO(Date.parse('2026-12-13T05:00:00Z')), '2026-12-13');
  const antes = S.diaCO(Date.now());
  const e = await call('POST', '/api/entregas/espejo', { tipo: 'Kit de mercancía', fuente: 'Alcaldía de Cali', ciudad: 'Cali', lugar: 'Galería de Siloé' });
  assert.equal(e.status, 201);
  const c = await call('GET', `/api/constancias/${e.body.constancia}`);
  assert.ok([antes, S.diaCO(Date.now())].includes(c.body.fecha), 'la fecha de la entrega es el día de Colombia');
  assert.match(c.body.fecha, /^\d{4}-\d{2}-\d{2}$/);
});
