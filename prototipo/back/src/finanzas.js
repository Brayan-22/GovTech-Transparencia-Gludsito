// Educación financiera de Llegó: orientación general para decidir qué hacer con un apoyo.
// No es asesoría: son ejemplos y reglas sencillas, iguales para todos; la decisión es de la persona.
// Sin dependencias; lo usan el chat del comerciante (navegador) y las pruebas (Node).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Finanzas = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const AVISO = 'Esto es una guía para aprender, no una asesoría. Cómo usas tu plata lo decides tú y es tu responsabilidad. Llegó no vende productos ni te pide dinero.';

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

  return { AVISO, PRIORIDADES, TEMAS, DONDE_APRENDER, plan, textoPlan, menuTemas, tema, pesos, limpiarMonto };
});
