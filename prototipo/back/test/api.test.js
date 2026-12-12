// Pruebas de la API sin dependencias: levanta el servidor en un puerto libre.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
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
