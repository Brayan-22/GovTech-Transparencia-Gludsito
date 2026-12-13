// «Ponlo a prueba»: cinco intentos de fraude contra las reglas reales de Llegó.
// Corre sobre un registro aparte, recién creado y sin red (sin Croma real, sin ClickHouse y sin sello):
// usa las mismas funciones que la API (entregar, inscribir, confirmar, bitácora) y no toca los datos de la demo.
'use strict';
const C = require('./core.js');
const S = require('./store.js');
const { createCroma } = require('./croma.js');
const { createClickHouse } = require('./clickhouse.js');
const { createBitacora } = require('./bitacora.js');

const FUENTE = 'Fuente de apoyo del simulacro';
const INTENTOS = [
  { id: 'doble', titulo: 'Recibir dos veces', que: 'Otra fuente intenta entregarle el mismo apoyo a alguien que ya lo recibió.' },
  { id: 'digito', titulo: 'Cambiar un dígito de la cédula', que: 'Alguien ya inscrito se inscribe otra vez con un número de la cédula cambiado.' },
  { id: 'fallecida', titulo: 'Cobrar con la cédula de un fallecido', que: 'Se pide un apoyo con una cédula cancelada por muerte.' },
  { id: 'codigo', titulo: 'Confirmar sin el comerciante', que: 'Quien entrega intenta adivinar el código LLEGÓ para marcar la entrega como recibida.' },
  { id: 'bitacora', titulo: 'Borrar el rastro', que: 'Alguien con acceso cambia un paso ya anotado en la bitácora.' },
];

function registroAparte() {
  return S.createStore({ croma: createCroma({ apiKey: '' }), clickhouse: createClickHouse({ url: '' }), bitacora: createBitacora({ red: false }) });
}
// Una persona con un apoyo ya entregado y vigente.
function conApoyo(st) {
  const d = st.deliveries.find(x => x.status !== 'anulada' && x.confirm === 'si' && st.persons.some(p => p.uid === st.ridToUid[x.rid]));
  return d ? { persona: st.persons.find(p => p.uid === st.ridToUid[d.rid]), entrega: d } : null;
}

const PRUEBAS = {
  async doble(st) {
    const x = conApoyo(st);
    const r = await S.entregar(st, { cedula: x.persona.id, tipo: x.entrega.support, fuente: FUENTE }, true);
    return { frenado: !!r.error && !r.id, valor: S.VALOR_COP[x.entrega.support] || 0, como: 'El registro único ya tenía ese apoyo a nombre de esa persona, aunque lo entregó otra fuente. La entrega no se crea y el intento queda anotado.', respuesta: r.error || 'La entrega se creó.' };
  },
  async digito(st) {
    const x = conApoyo(st);
    const id = String(x.persona.id);
    let cambiada = '';
    for (let i = id.length - 1; i > 0 && !cambiada; i--) {
      const c = id.slice(0, i) + ((Number(id[i]) + 1) % 10) + id.slice(i + 1);
      if (C.lookup(st.persons, c).kind === 'near') cambiada = c;
    }
    const antes = st.persons.length;
    const r = S.inscribir(st, { id: cambiada || id, name: x.persona.name, city: x.persona.city, activity: 'Arepas', damage: C.DAMAGE[0] });
    return { frenado: !!r.duplicado && st.persons.length === antes, valor: S.VALOR_COP[x.entrega.support] || 0, como: 'El cruce compara cédulas a un dígito de distancia y nombres parecidos: lo reconoce como la misma persona y no abre un registro nuevo.', respuesta: r.duplicado ? `Ya estaba en el registro (seguimiento ${r.seguimiento}).` : 'Se creó un registro nuevo.' };
  },
  async fallecida(st) {
    let r = { error: '' }, tipo = '';
    for (const t of C.SUPPORTS) { tipo = t; r = await S.entregar(st, { cedula: '9555000111', tipo: t, fuente: FUENTE }, true); if (r.verificacion) break; }
    return { frenado: !!(r.verificacion && r.verificacion.estado === 'fallecida') && !r.id, valor: S.VALOR_COP[tipo] || 0, como: 'Antes de entregar se consulta la cédula en la Registraduría (aquí, simulada). Si está cancelada por muerte no se entrega y pasa a revisión de un funcionario.', respuesta: r.error || 'La entrega se creó.' };
  },
  async codigo(st) {
    const tipo = C.SUPPORTS[0];
    const libre = st.persons.find(p => C.checkDelivery(st.deliveries.filter(d => d.status !== 'anulada').map(d => ({ ...d, uid: st.ridToUid[d.rid] })), p.uid, tipo, 'same').level !== 'block' && !['9555000111', '9555000222'].includes(String(p.id)));
    const e = await S.entregar(st, { cedula: libre.id, tipo, fuente: FUENTE }, true);
    if (!e.id) return { frenado: false, valor: 0, como: '', respuesta: e.error || 'No se pudo preparar la entrega.' };
    let ultimo = {};
    for (let i = 0; i < 7; i++) ultimo = S.confirmar(st, e.id, String(1000 + i).replace(/^1/, '0'));
    const del = st.deliveries.find(d => d.id === e.id);
    return { frenado: del.confirm !== 'si' && ultimo.status === 429, valor: S.VALOR_COP[tipo] || 0, como: 'El código es de un solo uso y solo lo tiene el comerciante. Al quinto intento fallido la entrega se cierra sin confirmar y un funcionario la ve.', respuesta: ultimo.error || 'La entrega quedó confirmada.' };
  },
  async bitacora(st) {
    const antes = st.bit.verificar();
    st.bit.simularAlteracion();
    const v = st.bit.verificar();
    return { frenado: antes.ok === true && v.ok === false, valor: 0, como: 'Cada paso lleva la huella del anterior. Al cambiar uno, la cadena deja de coincidir desde ahí y cualquiera lo comprueba en su celular.', respuesta: v.ok === false ? `La cadena se rompe en el paso ${v.roto_en}.` : 'La cadena siguió igual.' };
  },
};

// Corre todos los intentos, o solo uno. Cada corrida usa un registro nuevo.
async function correr(solo) {
  const lista = INTENTOS.filter(x => !solo || x.id === solo);
  if (!lista.length) return { error: 'Ese intento no existe.', status: 404 };
  const st = registroAparte();
  const resultados = [];
  for (const x of lista) {
    let r;
    try { r = await PRUEBAS[x.id](st); } catch (e) { r = { frenado: false, valor: 0, como: '', respuesta: 'El simulacro falló: ' + e.message }; }
    resultados.push({ ...x, ...r });
  }
  const frenados = resultados.filter(x => x.frenado);
  return { intentos: resultados.length, frenados: frenados.length, valor_protegido_cop: frenados.reduce((a, x) => a + x.valor, 0), resultados, nota: 'Simulacro sobre un registro aparte con datos ficticios: no cambia la demo.' };
}

module.exports = { INTENTOS, correr };
