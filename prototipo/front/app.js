// Llegó: interfaz del prototipo. Una página pública para la ciudadanía y tres perfiles:
// comerciante, fuente de apoyo (alcaldías, Gobierno, privados y donantes) y funcionarios.
// Datos ficticios; el estado de la demo vive solo en este navegador.
{
  'use strict';
  const C = window.Core;
  const A = window.Anomalias;
  const API = { ok: false, croma: 'simulado' };
  const KEY = 'llego-demo-v4';
  const SEED = 2026;
  const DEMO_ID = '9001234567';
  // Número real del canal SMS (se llena al contratarlo; vacío = solo simulador web).
  const SMS_REAL = '+57 304 673 7700';
  const WA_REAL = '+57 311 595 0596';
  const $ = s => document.querySelector(s);
  // ---------- acceso abierto ----------
  // No hay pantalla de entrada: la página pide sola una sesión de invitado (POST /api/sesion, solo en
  // modo demo) y la usa en las llamadas a la API. Si vence, pide otra y reintenta una vez.
  const TOKEN_KEY = 'llego-sesion';
  const getToken = () => { try { return sessionStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; } };
  const setToken = t => { try { if (t) sessionStorage.setItem(TOKEN_KEY, t); else sessionStorage.removeItem(TOKEN_KEY); } catch { /* sin sessionStorage */ } };
  let pidiendo = null;
  function sesion() {
    const t = getToken();
    if (t || !location.protocol.startsWith('http')) return Promise.resolve(t);
    pidiendo = pidiendo || fetch('api/sesion', { method: 'POST' }).then(r => (r.ok ? r.json() : null)).then(j => { const k = (j && j.token) || ''; setToken(k); return k; }).catch(() => '').finally(() => { pidiendo = null; });
    return pidiendo;
  }
  async function apiFetch(url, opts = {}, reintento = false) {
    const t = await sesion();
    const r = await fetch(url, { ...opts, headers: { ...(opts.headers || {}), ...(t ? { Authorization: 'Bearer ' + t } : {}) } });
    if (r.status === 401 && !reintento) { setToken(''); return apiFetch(url, opts, true); }
    return r;
  }
  // Espejo en la API (solo demo): las entregas que la página simula en el navegador se reflejan en el servidor
  // para que tengan constancia, bitácora y sello reales. Las llamadas de una misma entrega van en orden.
  const apiPost = (url, body) => apiFetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
    .then(r => r.json().then(j => ({ ok: r.ok, j }), () => ({ ok: r.ok, j: null }))).catch(() => ({ ok: false, j: null }));
  const PEND = new Map();
  const enCola = (id, fn) => { const p = (PEND.get(id) || Promise.resolve()).then(fn).catch(() => {}); PEND.set(id, p); return p; };
  const mirror = (del, accion, body) => { if (del.apiId) enCola(del.id, () => apiPost(`api/entregas/${del.apiId}/${accion}`, body)); };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  // Las fechas que se muestran van en hora de Colombia, igual que en la API, sin importar la zona del navegador.
  const TZ = 'America/Bogota';
  const today = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ });
  const fdt = ts => (ts ? new Date(ts).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short', timeZone: TZ }) : '');
  const fdate = d => new Date(d + 'T12:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short' }).replace('.', '');
  const when = d => (d === today() ? 'hoy' : fdate(d));
  const hhmm = ts => new Date(ts).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });
  const num = n => (typeof n === 'number' ? n.toLocaleString('es-CO') : esc(n));
  const first = n => String(n || '').split(' ')[0];
  const initials = n => String(n || '').split(' ').filter(Boolean).map((w, i) => (i === 0 ? w : w[0] + '.')).slice(0, 3).join(' ');
  const mask = id => (id ? id.slice(0, 1) + '•••••' + id.slice(-4) : '');
  const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  function codeFor(id, pre = 'LG') {
    let h = 2166136261;
    for (const c of String(id)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    h >>>= 0;
    let s = '';
    for (let i = 0; i < 4; i++) { s += ALPHA[h % ALPHA.length]; h = Math.floor(h / ALPHA.length); }
    return `${pre}-${s}-${pad((h % 90) + 10)}`;
  }

  // ---------- íconos ----------
  const P = {
    chat: 'M21 11.5a8.5 8.5 0 0 1-12.4 7.6L3 20.5l1.4-5.3A8.5 8.5 0 1 1 21 11.5z',
    check: 'M5 12.5l4.5 4.5L19 7.5',
    x: 'M6 6l12 12M18 6L6 18',
    alert: 'M12 3.5l9.5 16.5h-19z M12 10v4.5 M12 17.6v.1',
    shield: 'M12 3l8 3v6c0 4.6-3.4 8-8 9-4.6-1-8-4.4-8-9V6z M8.5 12l2.5 2.5 4.5-5',
    box: 'M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z M3.5 7.5L12 12l8.5-4.5 M12 12v9',
    coin: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M15 8.5h-4a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4H9 M12 6.5v2 M12 16.5v1.5',
    local: 'M4 21V10l8-6 8 6v11 M9.5 21v-6h5v6',
    tool: 'M15 4a4.5 4.5 0 0 0 5 5.5L10.5 19a2.5 2.5 0 0 1-3.5-3.5z',
    mega: 'M3 10v4h3l9 5V5l-9 5z M18.5 8.5a4.5 4.5 0 0 1 0 7',
    lock: 'M5.5 11h13v10h-13z M8.5 11V8a3.5 3.5 0 0 1 7 0v3',
    eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z M12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z',
    search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13z M20 20l-4.8-4.8',
    share: 'M4 13v7h16v-7 M12 15V3 M7 8l5-5 5 5',
    mic: 'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z M5.5 11a6.5 6.5 0 0 0 13 0 M12 17.5V21',
    send: 'M4 12L20 4l-5 16-3.5-6.5z M11.5 13.5L20 4',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4.5 21a7.5 7.5 0 0 1 15 0',
    users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M2.5 20a6.5 6.5 0 0 1 13 0 M16 4.3a3.5 3.5 0 0 1 0 6.4 M18 14.2a6.5 6.5 0 0 1 3.5 5.8',
    building: 'M4 21h16 M6 21V5h9v16 M15 9h3v12 M9 8.5h3 M9 12h3 M9 15.5h3',
    pin: 'M12 21s-7-6.2-7-11.2a7 7 0 0 1 14 0C19 14.8 12 21 12 21z M12 7.5a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6z',
    arrow: 'M5 12h14 M13 6l6 6-6 6',
    copy: 'M9 9h11v11H9z M5 15H4V4h11v1',
    merge: 'M6 3v5a6 6 0 0 0 6 6 6 6 0 0 0 6-6V3 M12 14v7',
    play: 'M8 5l11 7-11 7z',
    globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M3 12h18 M12 3c2.5 2.6 3.5 5.6 3.5 9s-1 6.4-3.5 9c-2.5-2.6-3.5-5.6-3.5-9s1-6.4 3.5-9z',
    plus: 'M12 5v14 M5 12h14',
    image: 'M4 5h16v14H4z M4 16l5-5 4 4 3-3 4 4 M15.5 8.5a1.5 1.5 0 1 0 0 .1',
    heart: 'M12 20s-7.5-4.6-9-9.3C2 7.4 4.2 4.5 7.4 4.5c2 0 3.6 1.1 4.6 2.7 1-1.6 2.6-2.7 4.6-2.7 3.2 0 5.4 2.9 4.4 6.2C19.5 15.4 12 20 12 20z',
    truck: 'M2.5 6.5h11v9h-11z M13.5 9.5h4l3 3v3h-7 M6.5 18.5a1.8 1.8 0 1 0 0-.1 M17 18.5a1.8 1.8 0 1 0 0-.1',
    store: 'M3.5 9l1.5-5h14l1.5 5 M3.5 9a2.8 2.8 0 0 0 5.7 0 2.8 2.8 0 0 0 5.6 0 2.8 2.8 0 0 0 5.7 0 M5 11.5V20h14v-8.5 M10 20v-5h4v5',
    calc: 'M6 3h12v18H6z M9 7h6 M9 11h.01 M12 11h.01 M15 11h.01 M9 14.5h.01 M12 14.5h.01 M15 14.5h.01 M9 18h6',
    sound: 'M4 9.5v5h3.5L12 18V6L7.5 9.5z M15.5 9a4 4 0 0 1 0 6 M18 6.5a7.5 7.5 0 0 1 0 11',
    clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 7v5l3.5 2'
  };
  const ico = (k, s = 22) => `<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[k]}"/></svg>`;
  const SUP_ICON = { 'Kit de mercancía': 'box', 'Capital semilla': 'coin', 'Espacio de venta temporal': 'local', 'Herramientas de trabajo': 'tool' };
  const SUP_SHORT = { 'Kit de mercancía': 'Kit de mercancía', 'Capital semilla': 'Capital semilla', 'Espacio de venta temporal': 'Espacio de venta', 'Herramientas de trabajo': 'Herramientas' };
  const SUP_ART = { 'Kit de mercancía': 'un kit de mercancía', 'Capital semilla': 'capital semilla', 'Espacio de venta temporal': 'un espacio de venta temporal', 'Herramientas de trabajo': 'herramientas de trabajo' };
  const AMOUNTS = { 'Kit de mercancía': '1 kit', 'Capital semilla': '$ 800.000', 'Espacio de venta temporal': '3 meses', 'Herramientas de trabajo': '1 juego' };
  const CATS = ['En mi sector nadie ha recibido', 'Conozco a alguien que no está registrado', 'Esta colecta parece falsa', 'Me cobraron por un apoyo', 'Dicen que me entregaron y no me llegó', 'Se lo dieron a alguien que no es comerciante afectado', 'Otra cosa'];
  const REPORT_LIMIT = 3;
  const RSTATES = ['Recibido', 'En revisión', 'Resuelto'];
  // Aportes de fuentes de apoyo privadas: cada uno se sigue paso a paso hasta que quien lo recibe confirma.
  const STAGES = ['Declarado', 'Recibido en bodega', 'En camino', 'Entregado', 'Confirmado con código LLEGÓ'];
  const STAGE_SHORT = ['Declarado', 'En bodega', 'En camino', 'Entregado', 'Confirmado'];
  const DONORS = ['Frutas del Valle', 'Ferretería El Tornillo', 'Fundación Manos Unidas', 'Cooperativa Solidaria del Eje', 'Una persona donante'];
  const SOURCES_ALL = [...C.GIVERS, ...DONORS, 'Fundación Ayuda Ya'];
  // Evidencias que revisa un funcionario antes de publicar una necesidad en el muro.
  const EVID = { censo: 'Está en el censo de su alcaldía', lista: 'Está en el listado de una fundación', foto: 'Foto del daño revisada', visita: 'Visita en terreno' };
  const EVID_SHORT = { censo: 'censo de la alcaldía', lista: 'listado de fundación', foto: 'foto revisada', visita: 'visita en terreno' };
  const otp = () => String(1000 + Math.floor(Math.random() * 9000));
  const REOPEN = { si: 'Volvió a vender', medias: 'Vende a medias', no: 'Todavía no puede vender' };
  const supportOfDamage = d => (/herramient/i.test(d) ? 'Herramientas de trabajo' : /puesto|local/i.test(d) && !/mercanc/i.test(d) ? 'Espacio de venta temporal' : 'Kit de mercancía');
  function needLabel(activity, support) {
    const a = C.norm(activity);
    if (support === 'Espacio de venta temporal') return 'un espacio de venta por 3 meses';
    if (support === 'Herramientas de trabajo') return /arepa|comida|jugo/.test(a) ? 'una estufa y utensilios de cocina' : /calzado/.test(a) && /repar/.test(a) ? 'herramientas de zapatería' : 'herramientas de trabajo';
    if (/fruta|verdura/.test(a)) return '10 cajas de fruta y verdura';
    if (/jugo/.test(a) && !/arepa/.test(a)) return '8 cajas de fruta';
    if (/arepa|comida/.test(a)) return '6 mercados de insumos de cocina';
    if (/ropa|calzado/.test(a)) return '4 paquetes de ropa y calzado';
    if (/celular|accesorio/.test(a)) return '3 lotes de accesorios';
    if (/dulce|confit/.test(a)) return '5 cajas de dulces';
    if (/artesan/.test(a)) return '4 lotes de materiales';
    if (/flor/.test(a)) return '6 paquetes de flores';
    return '5 kits de mercancía';
  }
  const tradeOf = activity => `Un comercio de ${String(activity || 'barrio').toLowerCase()}`;
  const cell = n => (n > 0 && n < C.MIN_CELL ? `menos de ${C.MIN_CELL}` : num(n));
  const ago = n => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const daysSince = d => Math.round((new Date(today() + 'T12:00:00') - new Date(d + 'T12:00:00')) / 864e5);
  const cop = n => '$ ' + Math.round(n).toLocaleString('es-CO');
  const smooth = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

  // ---------- estado ----------
  let S, cache = null, more = false, rres = null, tourOpen = false, toastT;
  function fresh() {
    const gen = C.generate(SEED);
    const r = C.rng(SEED + 1);
    const records = gen.records.map(({ _pid, ...x }) => x);
    const res = C.crossMatch(records);
    const deliveries = [];
    let n = 0;
    const start = new Date(2026, 7, 20).getTime(), span = new Date(2026, 11, 8).getTime() - start;
    const day = () => { const d = new Date(start + r() * span); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
    const add = (rid, support, giver, city, place, confirm) => { const id = 'E' + (++n); deliveries.push({ id, code: codeFor(id), rid, support, giver, city, date: day(), place, amount: AMOUNTS[support], confirm, historic: true, status: 'entregada' }); };
    for (const p of res.persons) {
      if (r() < 0.38) {
        const support = C.SUPPORTS[Math.floor(r() * C.SUPPORTS.length)];
        const giver = r() < 0.6 ? `Alcaldía de ${p.city}` : C.GIVERS[3 + Math.floor(r() * 3)];
        add(p.records[0], support, giver, p.city, p.zone, r() < 0.55 ? 'si' : r() < 0.15 ? 'disputa' : null);
        // Antes no había cruce: algunos recibieron lo mismo dos veces de entidades distintas.
        if (p.records.length > 1 && r() < 0.35) add(p.records[1], support, giver.startsWith('Alcaldía') ? 'Fundación Reactiva' : `Alcaldía de ${p.city}`, p.city, p.zone, null);
      }
    }
    // Reactivación: quien confirmó responde por WhatsApp si volvió a vender.
    const reopen = {};
    for (const x of deliveries) if (x.confirm === 'si' && !reopen[x.rid] && r() < 0.8) { const v = r(); reopen[x.rid] = v < 0.52 ? 'si' : v < 0.8 ? 'medias' : 'no'; }
    // Necesidades publicadas sin nombre por comercios que siguen esperando, y aportes privados en curso.
    const waiting = res.persons.filter(p => !deliveries.some(x => p.records.includes(x.rid)));
    const needs = [], offers = [];
    let k = 0;
    for (const p of waiting) {
      if (needs.length >= 12 || r() > 0.14) continue;
      const support = supportOfDamage(p.damage);
      const official = p.sources.some(x => C.SOURCES[x]?.kind === 'censo');
      const nd = { id: 'N' + (++k), rid: p.records[0], city: p.city, activity: p.activity, support, label: needLabel(p.activity, support), date: ago(3 + Math.floor(r() * 12)), status: 'abierta', offer: null, evidence: [official ? 'censo' : 'lista', r() < 0.6 ? 'foto' : 'visita'] };
      if (needs.length >= 9) { nd.status = 'verificar'; nd.evidence = [official ? 'censo' : 'lista', 'foto']; }
      needs.push(nd);
      const i = needs.length;
      if (i <= 3 || (i >= 6 && i <= 9)) {
        const oid = 'A' + k;
        const stage = i <= 3 ? 4 : i - 6; // 0..3 → declarado, bodega, en camino
        const st = Math.min(stage, 2);
        const base = i <= 3 ? 9 + i : (i === 9 ? 1 : 4 + i);
        const hist = []; for (let s = 0; s <= (i <= 3 ? 4 : st); s++) hist.push({ s, date: ago(Math.max(0, base - s * 2)) });
        const o = { id: oid, code: codeFor(oid, 'AP'), donor: DONORS[(i + 1) % DONORS.length], need: nd.id, city: p.city, support, label: nd.label, stage: i <= 3 ? 4 : st, hist };
        offers.push(o); nd.offer = oid; nd.status = i <= 3 ? 'cubierta' : 'tomada';
        if (i <= 3) { const id = 'E' + (++n); const dd = hist[3].date; deliveries.push({ id, code: codeFor(id), rid: p.records[0], support, giver: o.donor, city: p.city, date: dd, place: p.zone, amount: nd.label, confirm: 'si', historic: true, status: 'entregada', offer: oid }); o.delivery = id; reopen[p.records[0]] = i === 3 ? 'medias' : 'si'; }
      }
    }
    // Lo que cada fuente declaró que iba a entregar, para publicar el porcentaje entregado.
    const declared = {};
    for (const g of SOURCES_ALL) { const n2 = deliveries.filter(x => x.giver === g).length + offers.filter(o => o.donor === g && o.stage < 3).length; if (n2) declared[g] = Math.ceil(n2 * (1.15 + r() * 0.7)); }
    // Una fuente que consulta muchas cédulas sin entregar: lo debe ver un funcionario.
    const access = Array.from({ length: 9 }, (_, i) => ({ ts: Date.now() - (i + 1) * 3.6e6, who: 'Cooperativa Solidaria del Eje', place: 'Bodega Pereira', ced: '9•••••' + String(1000 + Math.floor(r() * 9000)), res: 'consulta sin entrega' }));
    // Caso dorado: anomalías sembradas que el detector debe encontrar (ver Funcionarios → Anomalías).
    const gold = A.sembrarCasos(res.persons, { hoy: today() });
    records.push(...gold.records);
    gold.deliveries.forEach(x => { const id = 'E' + (++n); deliveries.push({ id, code: codeFor(id), amount: AMOUNTS[x.support], historic: true, status: 'entregada', ...x }); });
    return {
      golden: gold.esperado, dismissed: [], programs: [],
      records, deliveries, reports: [], events: [], links: [], distinct: [], access, needs, offers, reopen, declared, imported: 0, sentToday: 0,
      rule: 'same', avoided: 0, blocked: [], steps: {}, city: 'Todas', unread: false,
      chat: { channel: 'wa', msgs: [], stage: 'new', draft: {}, rid: null, pending: null },
      point: { giver: 'Alcaldía de Cali', support: 'Kit de mercancía', place: 'Galería de Siloé', ced: '', result: null, offer: null },
      calc: { cost: 1500, price: 3000, fixed: 300000, days: 26 }, ncity: 'Todas', ctab: 'anomalias',
      valid: null
    };
  }
  function load() {
    let st = null;
    try { st = JSON.parse(localStorage.getItem(KEY)); } catch { st = null; }
    S = fresh();
    if (st && Array.isArray(st.records)) {
      const base = S;
      S = { ...base, ...st };
      S.point = { ...base.point, ...(st.point || {}) };
      S.chat = { ...base.chat, ...(st.chat || {}) };
      for (const k of ['access', 'blocked', 'links', 'distinct', 'events', 'reports', 'needs', 'offers']) if (!Array.isArray(S[k])) S[k] = [];
      S.reopen = S.reopen || {}; S.declared = S.declared || base.declared; S.calc = { ...base.calc, ...(st.calc || {}) };
      S.steps = S.steps || {};
      for (const k of ['dismissed', 'programs', 'golden']) if (!Array.isArray(S[k])) S[k] = [];
      S.deliveries.forEach(d => { d.code = d.code || codeFor(d.id); d.amount = d.amount || AMOUNTS[d.support]; });
      S.reports.forEach(x => { x.category = x.category || 'Otra cosa'; x.code = x.code || codeFor(x.id, 'RP'); });
      S.chat.msgs.forEach(m => { m.ts = m.ts || Date.now(); });
      if (S.point.result && !['found', 'near', 'none', 'done', 'code', 'deceased'].includes(S.point.result.kind)) S.point.result = null;
      if (S.valid && !S.valid.scan) S.valid = null;
    }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* la demo sigue sin guardar */ } }
  function data() {
    if (cache) return cache;
    const res = C.crossMatch(S.records, S.links);
    const ridToUid = {};
    res.persons.forEach(p => p.records.forEach(x => (ridToUid[x] = p.uid)));
    const byUid = Object.fromEntries(res.persons.map(p => [p.uid, p]));
    const dels = S.deliveries.map(d => ({ ...d, uid: ridToUid[d.rid] }));
    const review = res.review.filter(x => !S.distinct.includes(x.a + '|' + x.b) && ridToUid[x.a] !== ridToUid[x.b]);
    cache = { ...res, review, ridToUid, byUid, dels };
    return cache;
  }
  const touch = () => { cache = null; save(); };
  const personOfRid = rid => { const d = data(); return d.byUid[d.ridToUid[rid]]; };
  const myPerson = () => (S.chat.rid ? personOfRid(S.chat.rid) : null);
  function log(type, extra) { S.events.unshift({ id: 'V' + Date.now() + Math.floor(Math.random() * 99), type, date: today(), ts: Date.now(), ...extra }); }
  const step = k => { S.steps[k] = true; };
  const inCity = c => S.city === 'Todas' || c === S.city;

  // ---------- página pública ----------
  function states(city) {
    const d = data();
    const ps = d.persons.filter(p => city === 'Todas' || p.city === city);
    const got = new Set(), conf = new Set(), recent = new Set();
    d.dels.forEach(x => { if (x.status === 'anulada' || x.confirm === 'disputa') return; got.add(x.uid); if (x.confirm === 'si') conf.add(x.uid); if (!x.historic && x.date === today()) recent.add(x.uid); });
    const order = { c: 0, r: 1, w: 2 };
    const list = ps.map(p => ({ s: conf.has(p.uid) ? 'c' : got.has(p.uid) ? 'r' : 'w', n: recent.has(p.uid) })).sort((a, b) => order[a.s] - order[b.s]);
    const c = list.filter(x => x.s === 'c').length, r = list.filter(x => x.s === 'r').length;
    return { total: list.length, c, r, w: list.length - c - r, list };
  }
  function pub() {
    const st = states(S.city);
    const where = S.city === 'Todas' ? '' : `En ${S.city}, `;
    const title = st.w ? `${where}${num(st.w)} comercios siguen esperando su primer apoyo` : `${where}todos los comercios inscritos ya recibieron apoyo`;
    const evToday = S.events.filter(e => e.date === today() && inCity(e.city));
    const tc = t => evToday.filter(e => e.type === t).length;
    const bits = [[tc('entrega'), 'entrega', 'entregas'], [tc('inscripcion'), 'inscripción nueva', 'inscripciones nuevas'], [tc('duplicado'), 'duplicado evitado', 'duplicados evitados']].filter(x => x[0]).map(x => `${x[0]} ${x[0] === 1 ? x[1] : x[2]}`);
    const cols = st.total > 120 ? 20 : 12;
    return `
    <section class="band deep hero"><div class="wrap hgrid">
      <div>
        <h1>Sigue cada apoyo tras el sismo, hasta que llega</h1>
        <p class="hlead"><b>Llegó</b> es el registro único de Manizales, Pereira y Cali: cruza las listas para que nadie reciba dos veces, y cada comerciante confirma con un código que el apoyo sí le llegó.</p>
        <div class="row"><a class="btn sun" href="https://wa.me/${WA_REAL.replace(/\D/g, '')}?text=HOLA" target="_blank" rel="noopener">${ico('chat')} Escribir por WhatsApp</a><a class="btn line" href="sms:${SMS_REAL.replace(/\s/g, '')}?&body=HOLA">${ico('send', 18)} Enviar un SMS, sin datos</a><a class="btn line" href="#comerciante">Ver la demo del chat</a>${API.ok ? `<button class="btn line nw" data-act="jump" data-to="s-sigue">${ico('shield', 18)} Sigue un apoyo</button>` : ''}</div>
        <p class="lineas">Desde cualquier celular, escribe <b>HOLA</b> al <b>${WA_REAL}</b> (WhatsApp) o al <b>${SMS_REAL}</b> (mensaje de texto). Líneas de prueba: usa datos inventados.</p>
        <p class="hamb">${ico('globe', 20)}<span>Hoy sigue los apoyos del sismo. Está hecho para cualquier emergencia en Colombia: inundaciones, deslizamientos, sequías. <button class="linkbtn kbtn" data-act="programs">Ver cómo</button></span></p>
        <ol class="how" aria-label="Cómo funciona">
          <li><i aria-hidden="true">${ico('chat', 20)}</i><span><b>Se inscribe</b> por WhatsApp o mensaje de texto</span></li>
          <li><i aria-hidden="true">${ico('check', 20)}</i><span><b>Recibe y confirma</b> con su código LLEGÓ</span></li>
          <li><i aria-hidden="true">${ico('eye', 20)}</i><span><b>Cualquiera lo sigue</b>, sin ver nombres ni cédulas</span></li>
        </ol>
        <button class="linkbtn" data-act="report" style="margin-top:6px">${ico('mega', 18)} Reportar algo raro, sin dar mi nombre</button>
      </div>
      <div class="hnow">
        <h2>${title}</h2>
        <p class="prog"><span>Programa activo: ${esc(activeProgram().nombre)}</span><button class="linkbtn kbtn" data-act="programs">sirve para cualquier emergencia</button></p>
        <div class="cities" role="group" aria-label="Elegir ciudad">${['Todas', ...C.CITIES].map(c => `<button data-act="city" data-c="${c}" aria-pressed="${S.city === c}">${c === 'Todas' ? 'Las tres ciudades' : c}</button>`).join('')}</div>
        ${bits.length ? `<p class="today">${ico('clock', 18)} Hoy: ${bits.join(' · ')}</p>` : ''}
        <figure class="waffle">
        <div class="wgrid" style="--cols:${cols}" role="img" aria-label="${st.c} comercios confirmaron, ${st.r} recibieron sin confirmar y ${st.w} siguen esperando, de ${st.total} inscritos">${st.list.map(x => `<i class="${x.s === 'w' ? '' : x.s}${x.n ? ' n' : ''}"></i>`).join('')}</div>
        <figcaption>Cada cuadro es uno de los ${num(st.total)} comercios inscritos${S.city === 'Todas' ? '' : ' en ' + S.city}; los anaranjados siguen esperando. Datos ficticios del prototipo.</figcaption>
      </figure>
        ${st.c + st.r ? `<p class="meta"><b>${Math.round(100 * st.c / (st.c + st.r))} %</b><span>de los comercios que recibieron un apoyo ya confirmaron con su código que les llegó. <strong>Meta: 100 %.</strong></span></p>` : ''}
        <ul class="figs">
          <li><i class="sw c"></i><b>${num(st.c)}</b> confirmaron que les llegó</li>
          <li><i class="sw r"></i><b>${num(st.r)}</b> recibieron y falta que lo confirmen</li>
          <li><i class="sw w"></i><b>${num(st.w)}</b> siguen esperando su primer apoyo</li>
        </ul>
      </div>
    </div></section>
    <div class="awning" aria-hidden="true"></div>
    ${trackSec()}${pruebaSec()}${citiesSec()}${toolsSec()}${chainSec()}
    ${fold('entidades', 'Quién entrega y cuánto le confirmaron', entitiesSec())}${fold('real', 'Cuánta plata se contrató: SECOP II y DANE', realSec())}${fold('reactiva', 'Reactivación: quién volvió a vender', reactivSec())}${fold('donar', 'Muro de necesidades', muroSec())}${fold('ultimo', 'Últimas entregas', feedSec())}${fold('datos', 'Tus datos y descargas', privacySec())}`;
  }
  // Secciones del final de la portada: plegadas por defecto. Qué está abierto sobrevive a los renders.
  const OPEN = new Set();
  const fold = (id, title, html) => (html ? `<details class="fold" id="f-${id}" data-fold="${id}"${OPEN.has(id) ? ' open' : ''}><summary>${title}</summary>${html}</details>` : '');
  document.addEventListener('toggle', e => { const d = e.target; if (d && d.matches && d.matches('details.fold')) d.open ? OPEN.add(d.dataset.fold) : OPEN.delete(d.dataset.fold); }, true);
  function citiesSec() {
    const rows = C.CITIES.map(city => ({ ...states(city), city, dup: S.events.filter(e => e.type === 'duplicado' && e.city === city).length }));
    const worst = rows.slice().sort((a, b) => b.w - a.w)[0];
    const sw = (cls) => `<i class="sw ${cls}" style="display:inline-block;width:14px;height:14px;vertical-align:-2px;margin-right:4px"></i>`;
    return `<section class="band" id="s-ciudades"><div class="wrap">
      <div class="sechead"><h2><i class="hico" aria-hidden="true">${ico('pin', 24)}</i>${esc(worst.city)} es la ciudad con más comercios esperando</h2><p class="muted">Cada barra es el total de comercios inscritos en la ciudad, aunque aparezcan en varias listas.${API.ok ? ` <button class="linkbtn" data-act="jump" data-to="s-datos">${ico('copy', 18)} Descarga los datos</button>` : ''}</p></div>
      <div class="citygrid">${mapSvg(rows)}<div>
      ${rows.map(x => { const pc = x.total ? x.c / x.total * 100 : 0, pr = x.total ? x.r / x.total * 100 : 0; return `<div class="crow">
        <div class="cname">${esc(x.city)}</div>
        <div class="stack3" role="img" aria-label="${esc(x.city)}: ${x.c + x.r} de ${x.total} recibieron"><i class="c" style="width:${pc}%"></i><i class="r" style="width:${pr}%"></i></div>
        <div class="cmeta"><span>${sw('c')}<b>${x.c}</b> confirmaron</span><span>${sw('r2')}<b>${x.r}</b> sin confirmar</span><span class="w">${sw('w')}<b>${x.w}</b> esperan</span><span>de <b>${x.total}</b> inscritos</span>${x.dup ? `<span><b>${x.dup}</b> ${x.dup === 1 ? 'entrega duplicada evitada' : 'entregas duplicadas evitadas'}</span>` : ''}</div>
        ${zonesOf(x.city)}
      </div>`; }).join('')}
    </div></div>${geoBox()}</div></section>`;
  }
  // ---------- geovisor ----------
  // Mapa real (Leaflet + OpenStreetMap) con un círculo por comuna o sector: solo agregados y con el
  // mismo umbral de privacidad de las tablas. La librería se carga solo al abrirlo, para no gastar
  // datos de quien no lo usa. La ubicación de cada sector es aproximada.
  const GEO = {
    Manizales: { c: [5.0600, -75.5050], z: 13, zonas: { 'Centro': [5.0689, -75.5174], 'La Galería': [5.0728, -75.5198], 'Chipre': [5.0762, -75.5290], 'La Enea': [5.0290, -75.4720], 'San José': [5.0752, -75.5160], 'Cable': [5.0560, -75.4860] } },
    Pereira: { c: [4.8050, -75.6980], z: 13, zonas: { 'Centro': [4.8143, -75.6946], 'La 41': [4.8085, -75.7085], 'Cuba': [4.7905, -75.7300], 'Boston': [4.8040, -75.6790], 'Villa Santana': [4.8100, -75.6640], 'Olímpica': [4.7985, -75.7150] } },
    Cali: { c: [3.4372, -76.5225], z: 12, zonas: { 'Centro': [3.4516, -76.5320], 'Siloé': [3.4250, -76.5570], 'Santa Elena': [3.4290, -76.5180], 'Distrito de Aguablanca': [3.4200, -76.4870], 'Alameda': [3.4380, -76.5360], 'San Nicolás': [3.4560, -76.5260] } }
  };
  const GEO_CAPA = { w: ['Siguen esperando', '#e08a4f'], g: ['Ya recibieron', '#1fa97f'], t: ['Inscritos', '#3d7fd9'] };
  const geo = { open: false, auto: false, estado: '', capa: 'w', map: null, el: null, grupo: null, ciudad: null };
  function geoDatos() {
    const d = data(), got = new Set(d.dels.filter(x => x.status !== 'anulada' && x.confirm !== 'disputa').map(x => x.uid));
    const out = [];
    for (const city of C.CITIES) for (const z of C.ZONES[city]) {
      const ps = d.persons.filter(p => p.city === city && p.zone === z), pos = GEO[city].zonas[z];
      if (ps.length && pos) out.push({ city, z, pos, t: ps.length, w: ps.filter(p => !got.has(p.uid)).length });
    }
    return out;
  }
  function geoBox() {
    const capas = Object.entries(GEO_CAPA).map(([k, [n, col]]) => `<button data-act="geocapa" data-k="${k}" aria-pressed="${geo.capa === k}"><i style="background:${col}" aria-hidden="true"></i>${n}</button>`).join('');
    const cuerpo = geo.open ? (geo.estado === 'error' ? '<p class="geomsg" role="alert">No se pudo cargar el mapa: revisa la conexión. La misma información está arriba, en «Ver por comuna».</p>' : geo.estado === 'cargando' ? '<p class="geomsg" role="status">Cargando el mapa…</p>' : '')
      : `<div class="geomsg"><button class="btn" data-act="geoopen">${ico('pin', 18)} Abrir el geovisor</button><span class="small muted">Carga un mapa de OpenStreetMap: usa datos del celular.</span></div>`;
    return `<div class="geo" id="s-geovisor">
      <div class="geohead"><h3>Geovisor: en qué sectores falta que llegue</h3><div class="seg geocapas" role="group" aria-label="Qué mostrar en el mapa">${capas}</div></div>
      <div class="geoslot${geo.open && geo.estado === 'listo' ? ' on' : ''}" id="geoslot">${cuerpo}</div>
      <p class="small muted">Cada círculo es una comuna o sector, en una ubicación aproximada; su tamaño es la cantidad de comercios. Los sectores con menos de ${C.MIN_CELL} inscritos no muestran cifras. Nunca se ubica un negocio ni una persona. Haz clic en el mapa y usa la rueda del ratón para acercarte (o Ctrl + rueda), o los botones de ciudad de arriba.</p>
    </div>`;
  }
  function geoCargar() {
    if (window.L) return Promise.resolve();
    return new Promise((ok, mal) => {
      const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; css.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY='; css.crossOrigin = '';
      const js = document.createElement('script'); js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'; js.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo='; js.crossOrigin = '';
      js.onload = ok; js.onerror = mal; css.onerror = mal;
      document.head.append(css, js);
      setTimeout(mal, 15000);
    });
  }
  function geoAbrir() {
    if (geo.open && geo.estado !== 'error') return;
    geo.open = true; geo.estado = 'cargando'; keepY(() => {});
    geoCargar().then(() => {
      if (!geo.el) {
        geo.el = document.createElement('div'); geo.el.className = 'geomap'; geo.el.setAttribute('role', 'application'); geo.el.setAttribute('aria-label', 'Mapa de comercios por sector. La misma información está en «Ver por comuna».');
        geo.map = window.L.map(geo.el, { scrollWheelZoom: false, wheelPxPerZoomLevel: 90, attributionControl: true }).setView([4.45, -75.95], 8);
        // OpenStreetMap exige saber qué sitio pide las imágenes; la página en general no envía referente.
        window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 17, referrerPolicy: 'strict-origin-when-cross-origin', attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(geo.map);
        geo.grupo = window.L.layerGroup().addTo(geo.map);
        // La rueda acerca el mapa después de un clic sobre él (o siempre con Ctrl/Cmd); así no atrapa el desplazamiento de la página.
        const rueda = geo.map.scrollWheelZoom;
        geo.map.on('click focus', () => rueda.enable());
        geo.map.on('mouseout blur', () => rueda.disable());
        geo.el.addEventListener('wheel', e => { if ((e.ctrlKey || e.metaKey) && !rueda.enabled()) rueda.enable(); }, { capture: true, passive: true });
        // Botón para volver a encuadrar la ciudad elegida (o las tres).
        const ver = window.L.control({ position: 'topleft' });
        ver.onAdd = () => {
          const d = window.L.DomUtil.create('div', 'leaflet-bar');
          d.innerHTML = '<a href="#" role="button" title="Volver a encuadrar" aria-label="Volver a encuadrar el mapa">⌂</a>';
          window.L.DomEvent.disableClickPropagation(d);
          window.L.DomEvent.on(d.firstChild, 'click', e => { window.L.DomEvent.preventDefault(e); geo.ciudad = null; geoMount(); });
          return d;
        };
        ver.addTo(geo.map);
      }
      geo.estado = 'listo'; keepY(() => {});
    }).catch(() => { geo.estado = 'error'; keepY(() => {}); });
  }
  // Tras cada render el mapa (que vive fuera del HTML generado) se vuelve a colgar en su sitio.
  function geoMount() {
    const slot = $('#geoslot');
    if (!slot || !geo.open || geo.estado !== 'listo' || !geo.el) return;
    if (geo.el.parentNode !== slot) slot.appendChild(geo.el);
    const Lf = window.L, [nombre, color] = GEO_CAPA[geo.capa], max = Math.max(1, ...geoDatos().map(x => x.t));
    geo.grupo.clearLayers();
    for (const x of geoDatos()) {
      const oculto = x.t < C.MIN_CELL, v = geo.capa === 'w' ? x.w : geo.capa === 'g' ? x.t - x.w : x.t;
      const m = Lf.circleMarker(x.pos, oculto ? { radius: 7, color: '#6b7a76', weight: 2, fillColor: '#9aa8a4', fillOpacity: 0.5 } : { radius: 8 + 22 * Math.sqrt(v / max), color: '#0b2f2c', weight: 1.5, fillColor: color, fillOpacity: 0.78 });
      m.bindPopup(`<b>${esc(x.z)}</b>, ${esc(x.city)}<br>${oculto ? `Menos de ${C.MIN_CELL} comercios inscritos: no se muestran cifras.` : `${num(x.t)} inscritos · ${num(x.t - x.w)} ya recibieron · <b>${num(x.w)} siguen esperando</b>`}`);
      if (!oculto) m.bindTooltip(`${esc(x.z)}: ${num(v)}`, { direction: 'top' });
      m.addTo(geo.grupo);
    }
    geo.map.invalidateSize();
    if (geo.ciudad !== S.city) {
      geo.ciudad = S.city;
      if (GEO[S.city]) geo.map.setView(GEO[S.city].c, GEO[S.city].z);
      else geo.map.fitBounds(C.CITIES.map(c => GEO[c].c), { padding: [40, 40] });
    }
  }
  function zonesOf(city) {
    const d = data(), got = new Set(d.dels.filter(x => x.status !== 'anulada' && x.confirm !== 'disputa').map(x => x.uid));
    const zs = C.ZONES[city].map(z => { const ps = d.persons.filter(p => p.city === city && p.zone === z); return { z, t: ps.length, w: ps.filter(p => !got.has(p.uid)).length }; }).filter(x => x.t);
    return `<details class="zones"><summary>Ver por comuna</summary><table><thead><tr><th>Comuna o sector</th><th>Inscritos</th><th>Esperan</th></tr></thead><tbody>${zs.map(x => `<tr><td>${esc(x.z)}</td><td>${cell(x.t)}</td><td>${x.t < C.MIN_CELL ? '—' : cell(x.w)}</td></tr>`).join('')}</tbody></table><p class="muted small" style="margin:6px 0 0">Los grupos de menos de ${C.MIN_CELL} personas no se publican con su número exacto.</p></details>`;
  }
  function mapSvg(rows) {
    const POS = { Manizales: [248, 70, 'mid', 1], Pereira: [150, 150, 'end', 0], Cali: [84, 300, 'start', 0] };
    const max = Math.max(1, ...rows.map(x => x.total));
    const R = n => 12 + 30 * Math.sqrt(n / max);
    return `<figure class="map"><svg viewBox="0 0 320 380" role="img" aria-label="Mapa de las tres ciudades: ${rows.map(x => `${x.city}, ${x.w} comercios esperando`).join('; ')}">
      <path class="river" d="M40 380 C 70 330, 70 290, 110 240 S 170 170, 205 120 S 260 40, 290 0"/>
      ${rows.map(x => { const [cx, cy, anchor, below] = POS[x.city]; const r = R(x.total), rg = r * Math.sqrt((x.c + x.r) / Math.max(1, x.total)), rc = r * Math.sqrt(x.c / Math.max(1, x.total));
        const tx = anchor === 'mid' ? cx : anchor === 'end' ? cx - r - 10 : cx + r + 10, ty = below ? cy + r + 20 : cy - 2;
        return `<g><circle cx="${cx}" cy="${cy}" r="${r.toFixed(1)}" fill="var(--wait)"/><circle cx="${cx}" cy="${cy}" r="${rg.toFixed(1)}" fill="var(--sun2)"/><circle cx="${cx}" cy="${cy}" r="${rc.toFixed(1)}" fill="var(--sun)"/>
          <text class="t1" x="${tx}" y="${ty}" text-anchor="${anchor === 'mid' ? 'middle' : anchor}">${esc(x.city)}</text><text class="t2" x="${tx}" y="${ty + 17}" text-anchor="${anchor === 'mid' ? 'middle' : anchor}">${x.w} esperan</text></g>`; }).join('')}
      <text class="t2" x="232" y="300" text-anchor="middle" font-style="italic">río Cauca</text>
    </svg><figcaption>El círculo es el total inscrito: el anaranjado es lo que sigue esperando; el centro verde, quienes confirmaron que les llegó.</figcaption></figure>`;
  }
  const short = n => (n > 0 && n < C.MIN_CELL ? '<' + C.MIN_CELL : num(n));
  function reopenStats(city) {
    const d = data(), out = { si: 0, medias: 0, no: 0 }, seen = new Set();
    for (const [rid, v] of Object.entries(S.reopen)) {
      const uid = d.ridToUid[rid]; if (!uid || seen.has(uid) || !out.hasOwnProperty(v)) continue;
      const p = d.byUid[uid]; if (!p || (city !== 'Todas' && p.city !== city)) continue;
      seen.add(uid); out[v]++;
    }
    out.total = out.si + out.medias + out.no;
    return out;
  }
  function reactivSec() {
    const all = reopenStats(S.city);
    const pct = all.total ? Math.round(all.si / all.total * 100) : 0;
    const where = S.city === 'Todas' ? '' : ` en ${S.city}`;
    return `<section class="band soft" id="s-reactiva"><div class="wrap">
      <div class="sechead"><h2>${all.total ? `${pct} % de los comercios que recibieron apoyo${where} ya volvieron a vender` : 'Aún no hay respuestas sobre reactivación'}</h2><p class="muted">Lo cuenta cada comerciante desde su WhatsApp después de recibir. Respondieron ${num(all.total)}.</p></div>
      <div class="big3"><div class="a"><b>${short(all.si)}</b><span>volvieron a vender</span></div><div class="b"><b>${short(all.medias)}</b><span>venden a medias</span></div><div class="c"><b>${short(all.no)}</b><span>todavía no pueden vender</span></div></div>
      ${C.CITIES.map(city => { const x = reopenStats(city); const w = v => (x.total ? v / x.total * 100 : 0); return `<div class="crow"><div class="cname">${esc(city)}</div>${x.total >= C.MIN_CELL ? `<div class="stack3" role="img" aria-label="${esc(city)}: ${x.si} de ${x.total} volvieron a vender"><i class="c" style="width:${w(x.si)}%"></i><i class="m" style="width:${w(x.medias)}%"></i><i class="n" style="width:${w(x.no)}%"></i></div><div class="cmeta"><span><b>${short(x.si)}</b> volvieron</span><span><b>${short(x.medias)}</b> a medias</span><span><b>${short(x.no)}</b> todavía no</span><span>de <b>${x.total}</b> que respondieron</span></div>` : `<div class="cmeta" style="grid-column:auto">Menos de 10 respuestas: no se publica el detalle.</div>`}</div>`; }).join('')}
    </div></section>`;
  }
  // Cifras reales de SECOP II y del DANE (datos-reales.json, generado por back/scripts/actualizar-datos.js).
  let REAL = null;
  const mil = v => `$${(v / 1e9).toLocaleString('es-CO', { maximumFractionDigits: 1 })} mil millones`;
  function realSec() {
    if (!REAL) return '';
    const s = REAL.secop, d = REAL.dane;
    const sum = o => Object.values(o).reduce((a, x) => ({ n: a.n + x.contratos, v: a.v + x.valor }), { n: 0, v: 0 });
    const ahora = sum(s.urgencia_manifiesta.ahora), antes = sum(s.urgencia_manifiesta.mismo_periodo_2025);
    const com = s.para_comerciantes;
    const top = com.lista.filter(x => x.valor >= 1e8).slice(0, 5);
    return `<section class="band" id="s-real"><div class="wrap">
      <div class="sechead"><h2><i class="hico" aria-hidden="true">${ico('coin', 24)}</i>¿Cuánta plata se contrató tras el sismo?</h2><p class="muted">Se firmaron ${num(ahora.n)} contratos de urgencia en las tres ciudades. SECOP, el sistema donde el Estado publica sus contratos, dice cuánto se contrató, no a quién le llegó. Datos reales y públicos, no del prototipo. En el mismo periodo de 2025 fueron ${num(antes.n)}. <b>Una cifra no es una acusación:</b> SECOP muestra lo contratado y las entidades pueden reportar los pagos después.</p></div>
      <div class="big3"><div class="a"><b>${mil(ahora.v).replace(' mil millones', '<small> mil millones</small>')}</b><span>en contratos de urgencia manifiesta desde el ${esc(s.periodo.desde.split('-').reverse().join('/'))}</span></div><div class="b"><b>${mil(com.valor).replace(' mil millones', '<small> mil millones</small>')}</b><span>en ${com.contratos} contratos para comerciantes y unidades productivas</span></div><div class="c"><b>${num(REAL.reto.unidades_productivas_afectadas_cali)}</b><span>unidades productivas afectadas solo en Cali</span></div></div>
      <div class="two" style="margin-top:20px">
        <div><h3>Contratos para comerciantes, según SECOP II</h3>${top.map(x => `<div class="erow"><div class="ehead"><b>${esc(x.entidad.replace(/ - .*/, '').slice(0, 48))}</b><span class="epct">${mil(x.valor).replace(' mil millones', '')}<small> mil millones</small></span></div><small class="emeta">${esc(x.ciudad)} · ${esc(x.fecha)} · ${esc(x.objeto.slice(0, 120))}… ${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">Ver en SECOP</a>` : ''}</small></div>`).join('')}</div>
        <div><h3>Cuánta gente trabaja en la informalidad</h3>${C.CITIES.map(c => { const x = d.ciudades[c]; return x ? `<div class="erow"><div class="ehead"><b>${esc(c)}</b><span class="epct">${String(x.informalidad_pct).replace('.', ',')} %<small> informal</small></span></div><div class="bar" style="width:${x.informalidad_pct * 2}%"><i class="c" style="width:100%"></i></div><small class="emeta">${num(Math.round(x.informales_miles * 1000))} personas ocupadas en la informalidad · ${esc(x.area)}</small></div>` : ''; }).join('')}
        <p class="muted small">Llegó conecta lo que se contrató con lo que el comerciante confirma que recibió, con el código LLEGÓ.</p></div>
      </div>
      <p class="small muted">Fuentes: <a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.fuente)}</a>, consultado el ${esc(REAL.generado.slice(0, 10))}; <a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.fuente)}</a>; <a href="${esc(REAL.reto.url)}" target="_blank" rel="noopener">${esc(REAL.reto.fuente)}</a>.</p>
    </div></section>`;
  }
  // «Ponlo a prueba»: cinco intentos de fraude que la API corre contra sus reglas reales, en un registro aparte.
  const TRAMPAS = [
    ['doble', 'Recibir dos veces', 'Otra fuente intenta entregarle el mismo apoyo a alguien que ya lo recibió.'],
    ['digito', 'Cambiar un dígito de la cédula', 'Alguien ya inscrito se inscribe otra vez con un número cambiado.'],
    ['fallecida', 'Cobrar con la cédula de un fallecido', 'Se pide un apoyo con una cédula cancelada por muerte.'],
    ['codigo', 'Confirmar sin el comerciante', 'Quien entrega intenta adivinar el código LLEGÓ.'],
    ['bitacora', 'Borrar el rastro', 'Alguien con acceso cambia un paso ya anotado en la bitácora.']
  ];
  let SIM = {}, simBusy = '', simError = '';
  async function correrSim(id) {
    if (simBusy) return;
    simBusy = id || 'todos'; simError = ''; keepY(() => {});
    try {
      const r = await apiFetch('/api/simulacro' + (id ? '/' + id : ''), { method: 'POST' });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'no respondió');
      j.resultados.forEach(x => { SIM[x.id] = x; });
    } catch (e) { simError = e.message; }
    simBusy = ''; keepY(() => {});
  }
  function pruebaSec() {
    if (!API.ok) return '';
    const hechos = TRAMPAS.map(t => SIM[t[0]]).filter(Boolean);
    const fren = hechos.filter(x => x.frenado);
    const plata = fren.reduce((a, x) => a + (x.valor || 0), 0);
    return `<section class="band soft" id="s-prueba"><div class="wrap">
      <div class="sechead"><h2><i class="hico" aria-hidden="true">${ico('shield', 24)}</i>Ponlo a prueba: intenta hacer trampa</h2><p class="muted">Cinco trampas conocidas en la entrega de ayudas. Toca un botón y mira cómo Llegó la frena. Es un simulacro con datos ficticios: no cambia nada de la demo.</p></div>
      <div class="simtop">
        <button class="btn" data-act="sim" ${simBusy ? 'disabled' : ''}>${ico('shield', 18)} ${simBusy === 'todos' ? 'Corriendo…' : 'Correr los cinco intentos'}</button>
        <ul class="simnum" aria-live="polite"><li><b>${hechos.length}</b> intentos</li><li><b>${fren.length}</b> frenados</li><li><b>${cop(plata)}</b> que no salieron</li></ul>
      </div>
      ${simError ? `<p class="muted small" role="alert">No se pudo correr el simulacro: ${esc(simError)}.</p>` : ''}
      <ol class="sims">${TRAMPAS.map(([id, t, q], i) => { const x = SIM[id]; return `<li class="${x ? (x.frenado ? 'ok' : 'bad') : ''}">
        <span class="simn" aria-hidden="true">${x ? ico(x.frenado ? 'check' : 'x', 18) : i + 1}</span>
        <div><h3>${t}</h3><p class="muted">${q}</p>
        ${x ? `<p class="simres"><b>${x.frenado ? 'Frenado.' : 'No se frenó.'}</b> ${esc(x.respuesta)}</p>${x.como ? `<p class="small muted">${esc(x.como)}</p>` : ''}` : ''}</div>
        <button class="btn ghost sm" data-act="sim" data-id="${id}" ${simBusy ? 'disabled' : ''}>${simBusy === id ? 'Probando…' : x ? 'Repetir' : 'Intentar'}</button>
      </li>`; }).join('')}</ol>
    </div></section>`;
  }
  // Bitácora del proceso sellada en Bitcoin (OpenTimestamps). Se verifica en el navegador.
  let BIT = null, bitPending = false, bitLocal = null, bitError = null;
  const ACTO = { entrega: 'Entrega registrada', confirmacion: 'Confirmada con código LLEGÓ', sin_confirmar: 'Quedó sin confirmar', disputa: '«No me llegó»', resolucion: 'Disputa resuelta', duplicado_evitado: 'Duplicado evitado', cedula_bloqueada: 'Cédula bloqueada', programa_creado: 'Programa creado' };
  function loadBit() {
    if (!API.ok || bitPending || bitError) return;
    bitPending = true;
    // Si falla se guarda el error y no se reintenta hasta que el usuario regrese al inicio.
    const fin = (j, err) => { BIT = j; bitError = err; bitPending = false; if (view() === 'inicio') keepY(() => {}); };
    apiFetch('api/bitacora').then(r => (r.ok ? r.json().then(j => fin(j, null)) : fin(null, 'HTTP ' + r.status))).catch(e => fin(null, e && e.message ? e.message : 'sin conexión'));
  }
  const sha256 = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
  async function verifyLocal() {
    bitLocal = { cargando: true }; keepY(() => {});
    try {
      const j = await apiFetch('api/bitacora/eventos').then(r => r.json());
      const t0 = performance.now();
      const v = await window.Bitacora.verificarCadena(j.eventos, sha256, j.genesis);
      const sello = BIT && BIT.ultimo_sello;
      const enSello = sello && v.ok ? (j.eventos[sello.hasta - 1] || {}).hash === sello.raiz : null;
      bitLocal = { ...v, total: j.eventos.length, ms: Math.round(performance.now() - t0), enSello };
    } catch { bitLocal = { error: true }; }
    keepY(() => {});
  }
  // Cadena visual: cada acto es un eslabón unido al anterior. El cambiado va en rojo y lo que sigue
  // queda en duda (punteado); al final, el sello en Bitcoin. Lo técnico vive en «Detalles técnicos».
  const ACTO_ICO = { entrega: 'box', confirmacion: 'check', sin_confirmar: 'clock', disputa: 'alert', resolucion: 'shield', duplicado_evitado: 'copy', cedula_bloqueada: 'lock', programa_creado: 'plus' };
  const ACTO_CORTO = { entrega: 'Entrega', confirmacion: 'Confirmada', sin_confirmar: 'Sin confirmar', disputa: '«No me llegó»', resolucion: 'Revisada', duplicado_evitado: 'Duplicado frenado', cedula_bloqueada: 'Cédula bloqueada', programa_creado: 'Programa nuevo' };
  function eslabones(actos, { roto = 0, sello = null, label }) {
    const li = actos.map(e => {
      if (e.gap) return `<li class="gap" aria-hidden="true">${esc(e.gap)}</li>`;
      const cls = roto && e.n === roto ? 'rot' : roto && e.n > roto ? 'duda' : 'ok';
      const etq = e.etq || ACTO_CORTO[e.tipo] || e.tipo;
      return `<li class="${cls}"><i aria-hidden="true">${ico(cls === 'rot' ? 'alert' : ACTO_ICO[e.tipo] || 'check', 20)}</i><b>Paso ${num(e.n)}</b><span>${esc(etq)}</span>${cls === 'rot' ? '<em>Lo cambiaron</em>' : cls === 'duda' ? '<span class="sr">: en duda porque un paso anterior cambió</span>' : ''}</li>`;
    }).join('');
    const sl = sello ? `<li class="sello ${sello.cls}"><i aria-hidden="true">${ico(sello.cls === 'bad' ? 'alert' : 'lock', 20)}</i><b>Sello</b><span>${esc(sello.txt)}</span></li>` : '';
    return `<ol class="cadena" tabindex="0" aria-label="${esc(label)}">${li}${sl}</ol>`;
  }
  const selloInfo = (s, ok) => !s ? { cls: 'pend', txt: 'Todavía sin sellar' } : !ok ? { cls: 'bad', txt: 'Ya no coincide' }
    : s.estado === 'pendiente_bitcoin' ? { cls: 'pend', txt: 'Enviado a Bitcoin, falta confirmar' } : { cls: 'pend', txt: 'Guardado; se reintenta' };
  const estadoBox = (ok, titulo, texto, grande = true) => `<div class="estado ${ok ? 'ok' : 'bad'}${grande ? '' : ' sm'}" role="${ok ? 'status' : 'alert'}">${ico(ok ? (grande ? 'shield' : 'check') : 'alert', grande ? 34 : 26)}<div><b>${titulo}</b><span>${texto}</span></div></div>`;
  function chainSec() {
    if (!API.ok) return '';
    if (!BIT) { loadBit(); return bitError ? `<section class="band soft" id="s-bitacora"><div class="wrap"><p class="muted small" role="alert">No se pudo cargar la bitácora: ${esc(bitError)}.</p></div></section>` : ''; }
    const v = BIT.verificacion, s = BIT.ultimo_sello, L = bitLocal;
    const roto = !v.ok ? v.roto_en : L && L.ok === false ? L.roto_en : 0;
    let actos = BIT.ultimos.slice(0, 5).reverse();
    if (roto && actos.length && roto < actos[0].n) actos = [{ n: roto, etq: 'Aquí se rompió' }, { gap: '…' }, ...actos];
    const enviado = s && s.estado === 'pendiente_bitcoin';
    const pasoS = (hecho, t, nota) => `<li class="${hecho ? 'hecho' : ''}"><i aria-hidden="true">${ico(hecho ? 'check' : 'clock', 18)}</i><span>${t}${nota ? `<small> · ${nota}</small>` : ''}<span class="sr">${hecho ? ': hecho' : ': pendiente'}</span></span></li>`;
    const local = !L ? '' : L.cargando ? '<p class="muted" role="status">Revisando paso por paso en tu celular…</p>' : L.error ? '<p class="muted" role="alert">No se pudo descargar la cadena. Intenta de nuevo.</p>'
      : L.ok ? estadoBox(true, 'Sí, está completa', `Tu celular revisó los ${num(L.total)} pasos en ${L.ms} ms${L.enSello ? ' y coinciden con el sello' : L.enSello === false ? ', pero no coinciden con el último sello' : ''}. No tuvo que confiar en nosotros.`, false)
      : estadoBox(false, `No: está rota en el paso ${num(L.roto_en)}`, 'Lo que dice ese paso ya no es lo que se anotó al principio. El detalle técnico está más abajo.', false);
    return `<section class="band soft" id="s-bitacora"><div class="wrap">
      <div class="sechead"><h2><i class="hico" aria-hidden="true">${ico('lock', 24)}</i>Nadie puede cambiar lo que pasó sin que se note</h2><p class="muted">Cada entrega, confirmación y reclamo queda anotado como un eslabón unido al anterior. Si alguien cambia uno, la cadena se rompe y cualquiera lo ve. Luego se sella en Bitcoin, un registro público que nadie controla: ni la alcaldía, ni una fundación, ni nosotros. Sin cédulas ni nombres.</p></div>
      ${v.ok ? estadoBox(true, 'Nadie ha cambiado nada', `${num(BIT.total)} pasos anotados y unidos uno a uno${BIT.sin_sellar ? `; ${num(BIT.sin_sellar)} esperan el próximo sello` : ''}.`)
        : estadoBox(false, `Alguien cambió el paso ${num(v.roto_en)}`, `La cadena se rompió ahí: desde ese paso no se puede confiar en lo anotado y no se puede sellar hasta revisarlo.${BIT.alteracion_demo ? ' Es la prueba de la demo: puedes deshacerla abajo.' : ''}`)}
      <p class="small muted chainlbl">Los últimos pasos, del más viejo al más nuevo:</p>
      ${eslabones(actos, { roto, sello: selloInfo(s, v.ok), label: 'Últimos pasos de la cadena y su sello' })}
      <div class="two">
        <div><h3>Cómo queda sellado</h3><ol class="sstep">${pasoS(true, 'Anotado')}${pasoS(true, 'Unido a la cadena')}${pasoS(enviado, 'Enviado a Bitcoin', s && !enviado ? 'se reintenta en el próximo sello' : s ? esc(fdt(s.fecha)) : '')}${pasoS(false, 'Confirmado por Bitcoin', 'tarda unas horas')}</ol></div>
        <div><h3>Compruébalo tú</h3><p class="muted small">Tu celular baja la cadena y revisa cada eslabón, sin confiar en el servidor.</p>
          <div class="btnrow"><button class="btn" data-act="bitverify">${ico('shield', 18)} Comprobar ahora</button></div>${local}
          ${API.demo ? `<p class="small muted">Prueba para la demo: ${BIT.alteracion_demo ? `<button class="linkbtn" data-act="bitrestore">deshacer el cambio del paso ${num(BIT.alteracion_demo)}</button>` : '<button class="linkbtn" data-act="bittamper">simular que alguien cambia una entrega vieja</button>'}.</p>` : ''}</div>
      </div>
      <details class="tech"><summary>Detalles técnicos para auditores</summary>
        <p class="small muted">Cada paso guarda una huella SHA-256 calculada con la del paso anterior; por eso cambiar uno rompe todos los siguientes. ${s ? `El sello ${num(s.i)} cubre los pasos 1 a ${num(s.hasta)} con la huella <span class="hash">${esc(s.raiz)}</span>, anclada en Bitcoin con OpenTimestamps.` : 'Aún no hay sello.'}</p>
        ${s ? `<div class="btnrow"><a class="btn sm" href="api/bitacora/sellos/${s.i}.txt">Descargar sello</a>${enviado ? `<a class="btn sm" href="api/bitacora/sellos/${s.i}.ots">Descargar prueba .ots</a>` : ''}</div>
        <p class="small muted">Para comprobarlo por fuera: sube el sello y la prueba en <a href="https://opentimestamps.org" target="_blank" rel="noopener">opentimestamps.org</a>.</p>` : ''}
        <ul class="acts" tabindex="0" aria-label="Últimos pasos con su huella">${BIT.ultimos.map(e => `<li><b>${num(e.n)}</b><span>${esc(ACTO[e.tipo] || e.tipo)}${e.datos.entrega ? ` · ${esc(e.datos.entrega)}` : ''}${e.datos.fuente ? ` · ${esc(e.datos.fuente)}` : ''}${e.datos.ciudad ? ` · ${esc(e.datos.ciudad)}` : ''}<br><code>${esc(e.hash.slice(0, 24))}…</code></span><small class="muted">${esc(new Date(e.ts).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', timeZone: TZ }))}</small></li>`).join('')}</ul>
      </details>
    </div></section>`;
  }
  // ---------- datos abiertos: descargas ----------
  function descargasSec() {
    if (!API.ok) return '';
    const f = (que, fmt) => `<a class="btn sm ghost" href="api/abiertos/${que}.${fmt}" download>${ico('copy', 18)} ${fmt.toUpperCase()}</a>`;
    return `<div class="downs" id="s-descargas"><h3>Descarga los datos</h3>
      <p class="muted">Son las cifras y la bitácora que publica la API de Llegó (datos ficticios del prototipo), listas para una hoja de cálculo. Los CSV traen tildes bien escritas y abren en Excel o Google Sheets.</p>
      <div class="dl2"><div><b>Tablero agregado</b><span class="btnrow">${f('tablero', 'csv')}${f('tablero', 'json')}</span></div><div><b>Bitácora completa</b><span class="btnrow">${f('bitacora', 'csv')}${f('bitacora', 'json')}</span></div></div>
      <details><summary>Qué trae cada campo y la regla de mínimo 10</summary>
        <p><b>Regla de mínimo ${C.MIN_CELL}:</b> si un grupo tiene menos de ${C.MIN_CELL} personas o entregas, en lugar del número aparece <code>&lt;${C.MIN_CELL}</code>. Así nadie se puede reconocer en un barrio o una fuente pequeña.</p>
        <p><b>Tablero</b> (una fila por cifra): <code>seccion</code> es el grupo (<code>totales</code>, <code>por_ciudad</code>, <code>por_tipo</code>, <code>por_entidad</code> o <code>verificacion_privacidad</code>); <code>ciudad</code>, <code>entidad</code> y <code>tipo_apoyo</code> dicen de qué se habla; <code>indicador</code> es qué se cuenta (por ejemplo <code>entregas</code>, <code>confirmadas_con_codigo</code>, <code>cobertura_pct</code>) y <code>valor</code> es la cifra. El JSON trae lo mismo con su estructura original.</p>
        <p><b>Bitácora</b> (una fila por acto): <code>n</code> es el orden, <code>fecha</code> el momento, <code>tipo</code> el acto (entrega, confirmacion, disputa…), <code>entrega</code>, <code>fuente</code>, <code>apoyo</code>, <code>ciudad</code> y <code>valor_cop</code> lo que se registró; <code>datos_json</code> es el acto completo; <code>huella_anterior</code> y <code>huella</code> encadenan los actos con SHA-256. Con esos tres campos cualquiera recalcula la cadena y la compara con el sello de Bitcoin. No tiene cédulas, nombres ni teléfonos.</p>
        <p class="small muted">Las cifras de estos archivos salen de la API; la portada calcula las suyas con la demo de este navegador, por eso pueden diferir.</p>
      </details></div>`;
  }

  // ---------- «Sigue tu apoyo»: la vida de un apoyo, con prueba ----------
  let TRK = null;
  const cleanCode = t => String(t || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 20);
  const trkCode = () => { try { return cleanCode(decodeURIComponent(location.hash.slice(1).split('/').slice(1).join('/'))); } catch { return ''; } };
  function loadTrk(code) {
    const me = TRK = { code, estado: 'cargando', data: null, ver: null, alt: false };
    const fin = patch => { if (TRK !== me) return; Object.assign(me, patch); if (view() === 'apoyo') keepY(() => {}); };
    // Espera a que termine lo que el navegador le dijo a la API de esta entrega (confirmación, disputa…).
    Promise.all([...PEND.values()]).then(() => apiFetch('api/constancias/' + encodeURIComponent(code))).then(async r => {
      let j = null; try { j = await r.json(); } catch { /* no era JSON: no hay API */ }
      if (r.ok && j && j.pasos) return fin({ estado: 'ok', data: j });
      fin({ estado: 'error', error: j && j.error ? j.error : 'No se pudo consultar. Esta página necesita la API de Llegó.', limite: r.status === 429, noExiste: r.status === 404 && !!j });
    }).catch(() => fin({ estado: 'error', error: 'No hay conexión con la API de Llegó.' }));
    apiFetch('api/bitacora').then(r => (r.ok ? r.json() : null)).then(j => j && fin({ alt: !!j.alteracion_demo })).catch(() => {});
  }
  // Recalcula en el navegador las huellas de los actos de este apoyo y de toda la cadena, y las compara con el sello.
  async function trkVerify() {
    const me = TRK; if (!me || !me.data) return;
    me.ver = { cargando: true }; keepY(() => {});
    try {
      const j = await apiFetch('api/bitacora/eventos').then(r => r.json());
      const B = window.Bitacora, t0 = performance.now();
      const cadena = await B.verificarCadena(j.eventos, sha256, j.genesis);
      const huellas = new Map(me.data.pasos.filter(x => x.acto).map(x => [x.acto, x.huella]));
      const propios = [];
      for (const [n, huella] of huellas) { const e = j.eventos[n - 1]; const calc = e ? await sha256(B.material(e.prev, e)) : null; propios.push({ n, tipo: e ? e.tipo : '', huella, calc, ok: !!e && calc === huella && e.hash === huella }); }
      const s = me.data.sello;
      const limite = s ? s.hasta : Math.max(...huellas.keys());
      const enSello = s ? (j.eventos[s.hasta - 1] || {}).hash === s.raiz : null;
      let veredicto = 'ok', texto = '';
      const malo = propios.find(x => !x.ok);
      if (!cadena.ok && cadena.roto_en <= limite) {
        veredicto = 'roto';
        texto = propios.some(x => x.n === cadena.roto_en) ? `El acto ${num(cadena.roto_en)} de este apoyo ya no coincide con su huella: alguien lo cambió después de sellarse. ${cadena.motivo}`
          : `La cadena se rompe en el acto ${num(cadena.roto_en)}, anterior al sello: alguien cambió algo registrado antes, y desde ahí no se puede confiar en la bitácora, tampoco en este apoyo. ${cadena.motivo}`;
      } else if (malo) { veredicto = 'roto'; texto = `La huella que muestra el servidor para el acto ${num(malo.n)} no coincide con la que recalculó tu navegador.`; }
      else if (enSello === false) { veredicto = 'roto'; texto = `Las huellas encadenadas hasta el acto ${num(s.hasta)} ya no dan la huella del sello ${num(s.i)}: lo registrado cambió después de sellarse.`; }
      else texto = `Tu navegador recalculó los ${num(Math.min(limite, j.eventos.length))} actos desde el primero y las huellas de este apoyo (${[...huellas.keys()].map(num).join(', ')}) son las mismas que ves arriba${enSello ? `, y la cadena da la huella del sello ${num(s.i)}` : '. Todavía no hay un sello que cubra estos actos: se compara cuando lo haya'}.${cadena.ok ? '' : ` Hay un cambio en el acto ${num(cadena.roto_en)}, posterior a este apoyo y a su sello, que no lo afecta.`}`;
      me.ver = { veredicto, texto, propios, ms: Math.round(performance.now() - t0), total: j.eventos.length };
    } catch { me.ver = { error: true }; }
    if (TRK === me) keepY(() => {});
  }
  async function trkDemo(accion) {
    const r = await apiPost('api/bitacora/demo/' + accion);
    if (!r.ok) return toast(r.j && r.j.error ? r.j.error : 'No se pudo hacer la prueba');
    if (TRK) { TRK.alt = accion === 'alterar'; await trkVerify(); }
  }
  const PASO_TXT = { hecho: 'Hecho', pendiente: 'Pendiente', alerta: 'Atención', };
  function apoyoView() {
    const code = trkCode();
    if (code && (!TRK || TRK.code !== code)) loadTrk(code);
    const T = code ? TRK : null, d = T && T.data;
    const titulo = !code ? 'Escribe el código de un apoyo y mira por dónde pasó' : !T || T.estado === 'cargando' ? 'Buscando el apoyo…' : T.estado === 'error' ? (T.limite ? 'Espera unos minutos para volver a buscar' : T.noExiste ? 'No encontramos ese apoyo' : 'No se pudo abrir el apoyo')
      : ({ confirmada: 'Este apoyo llegó y el comerciante lo confirmó', sin_confirmar: 'Este apoyo se entregó, pero el comerciante todavía no lo confirma', en_disputa: 'El comerciante dice que este apoyo no le llegó', anulada: 'Un funcionario anuló esta entrega' }[d.estado] || 'Apoyo registrado');
    const form = `<form class="inline" data-form="track"><label class="sr" for="tcode">Código del apoyo</label><input id="tcode" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="LG-XXXX-XXXX" maxlength="20" value="${esc(code)}"><button class="btn">Seguir</button></form>`;
    let cuerpo = '';
    if (T && T.estado === 'error') cuerpo = `<div class="ticket miss" role="alert"><b>${esc(T.error)}</b>${T.noExiste ? `<span>Revisa que el código esté completo, con sus guiones (por ejemplo LG-ABCD-2345). Para ver cómo funciona, prueba con un apoyo de ejemplo; o entrega uno desde la vista «Fuente de apoyo» y sigue su código.</span>${ejemploBtn('btn sm follow')}` : ''}</div>`;
    else if (T && T.estado === 'cargando') cuerpo = '<p class="muted" role="status">Consultando la bitácora…</p>';
    else if (!code) cuerpo = `<p class="try">${ejemploBtn('')}</p>`;
    else if (d) cuerpo = trkBody(T, d);
    return `<section class="band apoyo"><div class="wrap">
      <a class="linkbtn" href="#inicio">← Volver a la portada</a>
      ${d && d.estado === 'confirmada' ? `<div class="mhead"><img class="mascota mtarj chica" src="mascota-llego.webp" alt="" aria-hidden="true" width="96" height="96" decoding="async"><h1>${esc(titulo)}</h1></div>` : `<h1>${esc(titulo)}</h1>`}
      ${form}${cuerpo}
    </div></section>`;
  }
  function trkBody(T, d) {
    const ico6 = { hecho: 'check', pendiente: 'clock', alerta: 'alert' };
    const s = d.sello;
    const pasos = d.pasos.map(x => `<li class="${esc(x.estado)}"><i class="mk" aria-hidden="true">${ico(ico6[x.estado] || 'clock', 18)}</i><div>
        <h3>${esc(x.titulo)} <span class="stt">${esc(PASO_TXT[x.estado] || x.estado)}</span></h3>
        <p>${esc(x.detalle)}</p>
        ${x.fecha ? `<small class="muted">${esc(fdt(x.fecha))}</small>` : ''}
      </div></li>`).join('');
    // Eslabones de este apoyo: un acto puede cubrir varios pasos; se nombra por el último.
    const porActo = new Map();
    for (const x of d.pasos) if (x.acto && x.id !== 'sellado') porActo.set(x.acto, { n: x.acto, etq: x.titulo, tipo: x.estado === 'alerta' ? 'disputa' : /confirm/.test(x.id) ? 'confirmacion' : 'entrega' });
    const propios = [...porActo.values()].sort((a, b) => a.n - b.n);
    const V = T.ver;
    const malo = V && V.propios ? V.propios.find(x => !x.ok) : null;
    const roto = V && V.veredicto === 'roto' ? (malo ? malo.n : (propios[0] || {}).n || 0) : 0;
    const cadena = propios.length ? eslabones([...(propios[0].n > 1 ? [{ gap: `${num(propios[0].n - 1)} pasos antes` }] : []), ...propios], { roto, sello: selloInfo(s, !roto), label: 'Los eslabones de este apoyo y su sello' }) : '';
    const res = !V ? '' : V.cargando ? '<p class="muted" role="status">Revisando paso por paso en tu celular…</p>' : V.error ? '<p class="muted" role="alert">No se pudo descargar la cadena para comprobar. Intenta de nuevo.</p>'
      : estadoBox(V.veredicto === 'ok', V.veredicto === 'ok' ? 'No. Nadie lo cambió.' : 'Sí. Algo cambió.', `${esc(V.texto)} <small>(${V.ms} ms)</small>`, false);
    const huellas = d.pasos.filter(x => x.huella).map(x => `<li><b>${num(x.acto)}</b><span>${esc(x.titulo)}<br><code>${esc(x.huella)}</code></span><small class="${V && V.propios && V.propios.some(p => p.n === x.acto && !p.ok) ? 'badt' : ''}">${V && V.propios ? (V.propios.some(p => p.n === x.acto && !p.ok) ? 'no coincide' : 'coincide') : ''}</small></li>`).join('');
    return `<div class="ticket"><span class="muted small">Constancia de entrega</span><span class="code">${esc(d.constancia)}</span>
      <dl><dt>Apoyo</dt><dd>${esc(d.tipo)}${d.monto ? ' · ' + esc(d.monto) : ''}</dd><dt>Entregó</dt><dd>${esc(d.fuente)}</dd><dt>Ciudad</dt><dd>${esc(d.ciudad)}</dd><dt>Fecha</dt><dd>${esc(fdate(d.fecha))}</dd></dl></div>
      <ol class="line" aria-label="Los seis pasos de este apoyo">${pasos}</ol>
      <div class="vbox"><h2>¿Alguien cambió este apoyo?</h2>
        <p class="muted">Cada paso de este apoyo es un eslabón de la misma cadena que todos los demás. Tu celular la baja completa y revisa que nada haya cambiado, sin confiar en nosotros.</p>
        ${cadena}
        <div class="btnrow"><button class="btn" data-act="trkverify">${ico('shield', 18)} Comprobar ahora</button></div>${res}
        ${API.demo ? `<p class="small muted">Prueba para la demo: ${T.alt ? '<button class="linkbtn" data-act="trkrestore">deshacer el cambio</button>' : '<button class="linkbtn" data-act="trkalter">simular que alguien cambia una entrega vieja</button>'}.</p>` : ''}
        <details class="tech"><summary>Detalles técnicos para auditores</summary>
          <p class="small muted">Huella SHA-256 de cada acto de este apoyo${V && V.propios ? ', comparada con la que recalculó tu navegador' : ''}.</p>
          ${huellas ? `<ul class="acts hl">${huellas}</ul>` : '<p class="small muted">Todavía no hay actos anotados.</p>'}
          ${s ? `<p class="small muted">Para comprobarlo por fuera: baja el <a href="api/bitacora/sellos/${s.i}.txt">sello ${num(s.i)}</a>${s.estado === 'pendiente_bitcoin' ? ` y su <a href="api/bitacora/sellos/${s.i}.ots">prueba .ots</a>` : ''} y súbelos en <a href="https://opentimestamps.org" target="_blank" rel="noopener">opentimestamps.org</a>.</p>` : ''}
        </details>
      </div>
      <p class="note">${ico('lock', 18)}<span>Esta página no muestra nombres, cédulas, teléfonos ni el punto exacto de entrega: solo la ciudad.</span></p>`;
  }
  // Ejemplo siempre disponible: la API siembra una entrega confirmada y sellada. Si no responde, se dice claro.
  async function abrirEjemplo() {
    try {
      const r = await apiFetch('api/apoyo-ejemplo');
      const j = r.ok ? await r.json() : null;
      if (j && j.constancia) { tourOpen = false; location.hash = 'apoyo/' + encodeURIComponent(j.constancia); return; }
    } catch { /* sin conexión */ }
    toast('No pudimos traer el apoyo de ejemplo: la API no respondió. Intenta de nuevo en un momento.');
  }
  const ejemploBtn = cls => `<button class="${cls}" data-act="tejemplo">${ico('shield', 18)} Probar con un apoyo de ejemplo</button>`;
  function trackSec() {
    if (!API.ok) return '';
    const mine = S.deliveries.filter(x => x.apiId).slice(-1)[0];
    return `<section class="band soft" id="s-sigue"><div class="wrap">
      <div class="sechead"><h2><i class="hico" aria-hidden="true">${ico('search', 24)}</i>¿En qué va un apoyo?</h2><p class="muted">Un apoyo solo cuenta como entregado cuando quien lo recibe dice que le llegó. Escribe el código del comprobante de entrega (la constancia) y mira cada paso, desde la inscripción hasta la confirmación.</p></div>
      <form class="inline" data-form="track"><label class="sr" for="tcode">Código del apoyo</label><input id="tcode" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="LG-XXXX-XXXX" maxlength="20"><button class="btn">Sigue un apoyo</button></form>
      <p class="try">${ejemploBtn('')}${mine ? `<button data-act="ttry" data-code="${esc(mine.code)}">El último apoyo entregado en esta demo</button>` : '<span>Con tu propia entrega: hazla desde la vista «Fuente de apoyo».</span>'}</p>
    </div></section>`;
  }
  function entitiesSec() {
    const d = data();
    const live = d.dels.filter(x => x.status !== 'anulada' && inCity(x.city));
    const ents = SOURCES_ALL.map(g => { const ds = live.filter(x => x.giver === g); return { g, n: ds.length, c: ds.filter(x => x.confirm === 'si').length, dp: ds.filter(x => x.confirm === 'disputa').length, dec: S.city === 'Todas' ? S.declared[g] : 0 }; }).filter(x => x.n).sort((a, b) => b.n - a.n);
    const max = Math.max(1, ...ents.map(x => x.n));
    const types = C.SUPPORTS.map(s => ({ s, n: live.filter(x => x.support === s).length }));
    const city = S.city === 'Todas' ? '' : ` en ${S.city}`;
    return `<section class="band soft" id="s-entidades"><div class="wrap">
      <div class="sechead"><h2><i class="hico" aria-hidden="true">${ico('users', 24)}</i>¿Quién entrega${city} y cuánto le confirmaron?</h2><p class="muted">Cada fuente de apoyo muestra lo que entregó y lo que los comerciantes confirmaron. Alcaldías, Gobierno, fundaciones y donantes privados. Verde: confirmado con el código LLEGÓ. Claro: sin confirmar.</p></div>
      <div class="two">
        <div>${ents.filter(x => x.n >= C.MIN_CELL).map(x => `<div class="erow"><div class="ehead"><b>${esc(x.g)}</b><span class="epct">${Math.round(x.c / x.n * 100)} %<small> confirmado</small></span></div><div class="bar" style="width:${Math.max(4, x.n / max * 100)}%"><i class="c" style="width:${x.c / x.n * 100}%"></i><i class="r" style="width:${(x.n - x.c) / x.n * 100}%"></i></div><small class="emeta">${num(x.n)} entregas${x.dec ? ` · ${Math.min(100, Math.round(x.n / x.dec * 100))} % de lo que declaró` : ''}${x.dp ? ` · ${short(x.dp)} en disputa` : ''}</small></div>`).join('') || '<p class="muted">Aún no hay entregas suficientes para publicar en esta ciudad.</p>'}
        ${(() => { const sm = ents.filter(x => x.n < C.MIN_CELL); return sm.length ? `<p class="muted small" style="margin:12px 0 0">Con menos de ${C.MIN_CELL} entregas, sin detalle: ${sm.map(x => esc(x.g)).join(', ')}.</p>` : ''; })()}</div>
        <div><h3>Qué se entregó${city}</h3><div class="types">${types.map(t => `<div class="type">${ico(SUP_ICON[t.s], 28)}<b>${t.n && t.n < C.MIN_CELL ? `menos de ${C.MIN_CELL}` : num(t.n)}</b><span>${esc(t.s)}</span></div>`).join('')}</div></div>
      </div>
    </div></section>`;
  }
  function needCard(n, act) {
    const o = n.offer ? S.offers.find(x => x.id === n.offer) : null;
    return `<article class="need"><header><span class="dot">${ico(SUP_ICON[n.support] || 'store')}</span><div><b>${esc(tradeOf(n.activity))}</b><small>${esc(n.city)} · publicado ${when(n.date)}</small></div></header>
      <p class="ask">Necesita ${esc(n.label)} para volver a vender</p>
      <p class="evid">${ico('shield', 16)}<span>Verificada: ${(n.evidence || []).map(e => EVID_SHORT[e]).join(' + ')}</span></p>
      <div class="foot2">${o ? `<span class="tag ${o.stage >= 4 ? 'ok' : 'info'}">${ico(o.stage >= 4 ? 'check' : 'truck', 16)} ${esc(o.donor)} · ${o.stage >= 4 ? 'confirmado con código LLEGÓ' : STAGE_SHORT[o.stage].toLowerCase()}</span><button class="linkbtn" data-act="vtry" data-code="${esc(o.code)}" style="padding:4px 0">${esc(o.code)}</button>` : act ? `<span class="tag warm">Sin donante todavía</span><button class="btn sm" data-act="donate" data-n="${esc(n.id)}">${ico('heart', 18)} Quiero donar esto</button>` : '<span class="tag warm">Sin donante todavía</span>'}</div></article>`;
  }
  function muroSec() {
    const ns = S.needs.filter(n => inCity(n.city));
    const open = ns.filter(n => n.status === 'abierta'), taken = ns.filter(n => n.status === 'tomada' || n.status === 'entregada'), done = ns.filter(n => n.status === 'cubierta');
    const show = [...open, ...taken, ...done].slice(0, 6);
    const pend = ns.filter(n => n.status === 'verificar').length;
    return `<section class="band soft" id="s-donar"><div class="wrap">
      <div class="sechead"><h2>A qué se van los recursos: lo que falta para que vuelvan a vender</h2><p class="muted">Solo sale lo que un funcionario verificó con evidencia. Se ve qué se necesita y quién lo dio; nunca quién lo recibe.</p></div>
      <p class="ncount"><span><b>${open.length}</b>verificadas, esperan donante</span><span><b>${taken.length}</b>con donante, en camino</span><span><b>${done.length}</b>confirmadas con código LLEGÓ</span><span><b>${pend}</b>en revisión de evidencia</span></p>
      <div class="needs">${show.map(n => needCard(n, true)).join('') || '<p class="muted">No hay necesidades publicadas en esta ciudad.</p>'}</div>
      <div class="row" style="margin-top:20px"><a class="btn" href="#punto">${ico('heart')} Ver todas y donar como fuente de apoyo</a><span class="muted small">Se dona en especie; Llegó no maneja dinero.</span></div>
    </div></section>`;
  }
  const stTag = cf => (cf === 'si' ? ['ok', 'Confirmada con código LLEGÓ'] : cf === 'disputa' || cf === 'no' || cf === 'incompleto' ? ['bad', 'En disputa: quien recibió dice que no le llegó'] : ['warn', 'Sin confirmar']);
  function feedItems() {
    const out = [];
    for (const e of S.events) {
      if (!inCity(e.city)) continue;
      if (e.type === 'entrega') {
        const del = S.deliveries.find(x => x.id === e.delivery);
        const cf = del ? del.confirm : null;
        out.push({ k: e.id, live: true, icon: SUP_ICON[e.support] || 'box', cls: cf === 'si' ? 'ok' : cf ? 'bad' : '', title: `Se entregó ${SUP_ART[e.support] || 'un apoyo'} en ${e.city}`, meta: `${e.giver} · ${when(e.date)}`, tag: stTag(cf), city: e.city });
      } else if (e.type === 'duplicado') {
        out.push({ k: e.id, live: true, icon: 'shield', cls: 'ok', title: `Se evitó entregar dos veces ${SUP_ART[e.support] || 'un apoyo'} en ${e.city}`, meta: `Registro único · ${when(e.date)}`, tag: ['ok', 'Duplicado evitado'], city: e.city });
      } else if (e.type === 'inscripcion') {
        out.push({ k: e.id, live: true, icon: 'chat', cls: '', title: `Un comerciante de ${e.city} se inscribió ${e.channel === 'punto' ? 'en un punto de entrega' : 'por WhatsApp'}`, meta: `${e.leader ? 'Lo inscribió un líder de su asociación' : 'Inscripción propia'} · ${when(e.date)}`, tag: e.newPerson ? ['info', 'No estaba en ninguna lista'] : ['info', 'Ya estaba en otra lista'], city: e.city });
      } else if (e.type === 'aporte') {
        const o = S.offers.find(x => x.id === e.offer);
        out.push({ k: e.id, live: true, icon: 'heart', cls: o && o.stage >= 4 ? 'ok' : '', title: `${e.donor} donó ${e.label} para un comercio de ${e.city}`, meta: `Aporte ${o ? o.code : ''} · ${when(e.date)}`, tag: o && o.stage >= 4 ? ['ok', 'Confirmado por quien lo recibió'] : ['info', o ? STAGE_SHORT[o.stage] : 'Declarado'], city: e.city });
      } else if (e.type === 'reabrio') {
        out.push({ k: e.id, live: true, icon: 'store', cls: 'ok', title: `Un comercio de ${e.city} volvió a vender después de recibir apoyo`, meta: `Lo contó desde su WhatsApp · ${when(e.date)}`, tag: ['ok', 'Reactivación'], city: e.city });
      } else if (e.type === 'reporte') {
        out.push({ k: e.id, live: true, icon: 'mega', cls: 'bad', title: `Alguien reportó «${String(e.category || 'otra cosa').toLowerCase()}» en ${e.city}`, meta: `Reporte ciudadano · ${when(e.date)}`, tag: ['warn', 'En seguimiento'], city: e.city });
      }
    }
    const hist = S.deliveries.filter(x => x.historic && inCity(x.city)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 18);
    for (const x of hist) out.push({ k: x.id, icon: SUP_ICON[x.support], cls: x.confirm === 'si' ? 'ok' : x.confirm ? 'bad' : '', title: `Se entregó ${SUP_ART[x.support]} en ${x.city}`, meta: `${x.giver} · ${when(x.date)}`, tag: stTag(x.confirm), city: x.city });
    return out;
  }
  function feedSec() {
    const items = feedItems();
    const shown = items.slice(0, more ? 24 : 6);
    return `<section class="band" id="s-ultimo"><div class="wrap two">
      <div>
        <h2>Cada entrega aparece aquí, sin nombres</h2>
        <p class="muted">Lo que se entrega, lo que se evita y lo que se reporta, por ciudad. Compártelo en los grupos de WhatsApp del barrio: así se entera quien todavía no se ha inscrito.</p>
        <div class="note">${ico('eye')}<span>Nunca mostramos a quién se entregó, ni el barrio, ni la hora. Solo la ciudad y el día.</span></div>
      </div>
      <div><ul class="feed">${shown.map((it, i) => {
        const share = encodeURIComponent(`${it.title} (${it.meta}). Así van los apoyos tras el sismo, en Llegó (prototipo con datos ficticios).`);
        return `<li><span class="dot ${it.live && i === 0 ? 'new' : it.cls}">${ico(it.icon)}</span>
          <h3>${esc(it.title)}</h3>
          <span class="meta">${esc(it.meta)}</span>
          <div class="acts"><span class="tag ${it.tag[0]}">${esc(it.tag[1])}</span><a href="https://wa.me/?text=${share}" target="_blank" rel="noopener">${ico('share', 18)} Compartir</a><button class="flag" data-act="report" data-c="${esc(it.city)}">${ico('alert', 18)} Esto no coincide</button></div></li>`;
      }).join('')}</ul>
      ${items.length > 6 ? `<button class="btn ghost sm" data-act="more" style="margin-top:14px">${more ? 'Ver menos' : 'Ver más movimientos'}</button>` : ''}</div>
    </div></section>`;
  }
  function trail(o) {
    return `<ol class="trail" aria-label="Recorrido del aporte">${STAGES.map((st, i) => { const h = o.hist.find(x => x.s === i); return `<li class="${i <= o.stage ? 'done' : ''}"><i>${i <= o.stage ? ico('check', 14) : ''}</i><span>${STAGE_SHORT[i]}</span><small>${h ? fdate(h.date) : ''}</small></li>`; }).join('')}</ol>`;
  }
  const seguir = code => `<a class="btn sm follow" href="#apoyo/${encodeURIComponent(code)}">${ico('shield', 18)} Sigue tu apoyo paso a paso</a>`;
  function ticket(del, own) {
    if (!del) return '';
    const st = del.status === 'anulada' ? 'Anulada por un funcionario' : stTag(del.confirm)[1];
    return `<div class="ticket"><span class="muted small">Constancia de entrega</span><span class="code">${esc(del.code)}</span>
      <dl><dt>Apoyo</dt><dd>${esc(del.support)}${own && del.amount ? ' · ' + esc(del.amount) : ''}</dd><dt>Entregó</dt><dd>${esc(del.giver)}</dd>${del.offer ? `<dt>Aporte</dt><dd>${esc(S.offers.find(o => o.id === del.offer)?.code || '')}</dd>` : ''}<dt>${own ? 'Lugar' : 'Ciudad'}</dt><dd>${esc(own ? `${del.place}, ${del.city}` : del.city)}</dd><dt>Fecha</dt><dd>${fdate(del.date)}</dd><dt>Estado</dt><dd>${esc(st)}</dd></dl>${del.offer && S.offers.find(o => o.id === del.offer) ? trail(S.offers.find(o => o.id === del.offer)) : ''}${del.apiId ? seguir(del.code) : ''}</div>`;
  }
  function toolsSec() {
    const reps = S.reports.filter(x => inCity(x.city));
    const byCat = CATS.map(c => [c, reps.filter(x => x.category === c).length]).filter(x => x[1]);
    return `<section class="band deep" id="s-verificar"><div class="wrap">
      <div class="sechead"><h2><i class="hico" aria-hidden="true">${ico('mega', 24)}</i>¿Te mostraron un comprobante o viste algo raro?</h2><p class="muted">Cualquier persona puede verificar un código de entrega o reportar una irregularidad, sin registrarse y sin dar su nombre.</p></div>
      <div class="tools">
        <div class="panel">
          <h3>Verifica una constancia</h3>
          <p class="muted">Con el código de una constancia ves qué se entregó, quién lo dio y por dónde pasó, pero no a quién. Se hace en «Sigue un apoyo», con prueba que tu navegador recalcula.</p>
          ${API.ok ? `<div class="row"><button class="btn" data-act="jump" data-to="s-sigue">${ico('shield', 18)} Ir a «Sigue un apoyo»</button></div>` : '<p class="muted small">Necesita la API de Llegó, que no está conectada.</p>'}
        </div>
        <div class="panel">
          <h3>Reporta sin dar tu nombre</h3>
          <p class="muted">Si te cobraron, si no te llegó lo que dicen o si viste algo que no cuadra. Recibes un código para seguir tu reporte.</p>
          <div class="counts">${RSTATES.map(s => `<div><b>${reps.filter(x => x.status === s).length}</b><span>${s === 'Recibido' ? 'recibidos' : s === 'En revisión' ? 'en revisión' : 'resueltos'}</span></div>`).join('')}</div>
          ${byCat.length ? `<ul class="cats">${byCat.map(([c, n]) => `<li><span>${esc(c)}</span><b>${n}</b></li>`).join('')}</ul>` : ''}
          <button class="btn" data-act="report">${ico('mega')} Hacer un reporte</button>
          <form class="inline" data-form="rcheck" style="margin-top:18px"><label class="sr" for="rcode">Código de tu reporte</label><input id="rcode" name="code" autocomplete="off" placeholder="RP-XXXX-00" value="${esc(rres ? rres.code : '')}"><button class="btn ghost">Consultar</button></form>
          <details><summary>¿Dónde denuncio de verdad?</summary>${guide()}</details>
          ${rres ? (rres.rep ? `<div class="ticket"><span class="muted small">Tu reporte</span><span class="code">${esc(rres.rep.code)}</span><dl><dt>Estado</dt><dd>${esc(rres.rep.status)}</dd><dt>Tipo</dt><dd>${esc(rres.rep.category)}</dd><dt>Ciudad</dt><dd>${esc(rres.rep.city)}</dd><dt>Fecha</dt><dd>${fdate(rres.rep.date)}</dd></dl></div>` : '<div class="ticket miss"><b>No encontramos ese código de reporte.</b></div>') : ''}
        </div>
      </div>
    </div></section>`;
  }
  function guide() {
    return `<ul class="guide">
      <li><b>Un funcionario te cobró o te pidió algo a cambio</b><span class="muted">Procuraduría General de la Nación, y Fiscalía si hubo un delito.</span></li>
      <li><b>Se perdieron o desviaron recursos públicos</b><span class="muted">Contraloría General de la República.</span></li>
      <li><b>Te negaron un apoyo o necesitas orientación</b><span class="muted">Personería de tu municipio o Defensoría del Pueblo.</span></li>
    </ul><p class="muted small" style="margin:0">Llegó no reemplaza esas denuncias: tu reporte aquí sirve para alertar a los funcionarios y hacerle seguimiento.</p>`;
  }
  function publicJson() {
    const d = data();
    const base = C.publicAggregates(d.persons, d.dels, S.reports);
    const c5 = n => (n > 0 && n < C.MIN_CELL ? '<' + C.MIN_CELL : n);
    base.reactivacion = C.CITIES.map(city => { const x = reopenStats(city); return { ciudad: city, respondieron: c5(x.total), volvieron_a_vender: c5(x.si), a_medias: c5(x.medias), todavia_no: c5(x.no) }; });
    base.aportes_privados = STAGE_SHORT.map((st, i) => ({ estado: st, aportes: c5(S.offers.filter(o => o.stage === i).length) }));
    base.necesidades = { verificadas_y_publicadas: S.needs.filter(n => !['verificar', 'rechazada'].includes(n.status)).length, en_revision_de_evidencia: c5(S.needs.filter(n => n.status === 'verificar').length), sin_donante: c5(S.needs.filter(n => n.status === 'abierta').length) };
    base.declarado_por_fuente = Object.entries(S.declared || {}).map(([fuente, declarado]) => ({ fuente, declarado: c5(declarado) }));
    return base;
  }
  function privacySec() {
    const json = JSON.stringify(publicJson(), null, 2);
    const rows = [
      ['Ciudadanía', 'Cifras por ciudad, comuna, fuente y tipo de apoyo; % entregado y % confirmado de cada fuente; reactivación; necesidades verificadas sin nombre; constancias y aportes sin nombre; estado de los reportes.', 'Sin registrarse'],
      ['El comerciante', 'Solo su inscripción, sus apoyos y su constancia.', 'Desde su WhatsApp, después de autorizar el uso de sus datos'],
      ['Fuente de apoyo', 'Las necesidades verificadas, sin nombre. Al entregar: solo si la persona ya tiene un apoyo de ese tipo, sí o no, sin decir de quién.', 'Cuenta aprobada por un funcionario (NIT verificado para privados); cada consulta queda en la auditoría'],
      ['Funcionarios', 'El registro completo, la evidencia de las necesidades, la lista de quienes siguen sin apoyo, las alertas, las disputas y el texto de los reportes.', 'Solo por web, con usuario institucional; cada consulta queda en la bitácora']
    ];
    return `<section class="band" id="s-datos"><div class="wrap">
      <div class="sechead"><h2>Esta página no muestra nombres ni cédulas, y lo comprobamos cada vez que carga</h2><p class="muted">Se publica lo que sirve para vigilar, nunca a la persona: Ley 1581 de 2012 de protección de datos y Ley 1712 de 2014 de transparencia.</p></div>
      <div class="promise">
        <div><b id="pv-ced">0</b><span>cédulas en esta página</span></div>
        <div><b id="pv-nom">0</b><span>nombres de personas en esta página</span></div>
        <div><b id="pv-small">0</b><span>grupos de menos de 10 personas publicados con su número exacto</span></div>
      </div>
      <h3>Cada quien ve solo lo que necesita</h3>
      <div class="scroll"><table class="stack"><thead><tr><th>Quién</th><th>Qué ve</th><th>Cómo entra</th></tr></thead><tbody>${rows.map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table></div>
      ${descargasSec()}
      <details><summary>Datos abiertos de esta página (JSON)</summary><div class="row" style="margin:6px 0 10px"><button class="btn sm" data-act="copyjson">${ico('copy', 18)} Copiar</button><span class="muted small">En producción se publicarían en datos.gov.co.</span></div><pre id="json">${esc(json)}</pre></details>
    </div></section>`;
  }
  function privacyLive() {
    const raw = $('#view').textContent || '';
    const text = C.norm(raw);
    const ced = (raw.match(/\b9\d{8,9}\b/g) || []).length;
    const seen = new Set();
    for (const r of S.records) { const t = C.norm(r.name).split(' '); if (t.length >= 2) { const k = ' ' + t.slice(0, 2).join(' ') + ' '; if ((' ' + text + ' ').includes(k)) seen.add(k); } }
    const scan = C.privacyScan(publicJson(), S.records);
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set('pv-ced', ced); set('pv-nom', seen.size); set('pv-small', scan.small);
  }

  // ---------- vista del comerciante ----------
  const MENU = '¿Qué necesitas? Responde con el número:\n1 · Inscribirme\n2 · ¿En qué va mi apoyo?\n3 · Mi constancia\n4 · Reportar algo raro\n5 · Inscribir a un compañero\n6 · Esto no me llegó\n7 · Qué hacer con la plata del apoyo\n\nLlegó nunca te envía links ni te pide dinero.';
  function com() {
    const sms = S.chat.channel === 'sms';
    const q = quick();
    const p = myPerson();
    const mine = p ? data().dels.filter(x => x.uid === p.uid) : [];
    return `<section class="band soft"><div class="wrap comgrid">
      <div class="ctop">
        <div class="mhead"><img class="mascota mtarj" src="mascota-ayuda.webp" alt="" aria-hidden="true" width="120" height="120" decoding="async"><h1>Se inscribe y sigue su apoyo desde el chat que ya usa</h1></div>
        <p class="lead">No instala nada ni crea contraseñas. Si no tiene datos en el celular, el mismo menú funciona por mensaje de texto.</p>
        <div class="seg" role="group" aria-label="Canal"><button data-act="channel" data-ch="wa" aria-pressed="${!sms}">WhatsApp</button><button data-act="channel" data-ch="sms" aria-pressed="${sms}">SMS, sin datos</button></div>
        ${sms ? `<p class="muted small" style="margin:8px 0 0">${SMS_REAL ? `Prueba real opcional: escriba HOLA al ${esc(SMS_REAL)}. Los mensajes son limitados.` : 'Prueba real opcional: los mensajes son limitados.'}</p>` : ''}
      </div>
      <div class="phonebox">
        <div class="phone ${sms ? 'sms' : ''}"><div class="screen">
          <div class="ph-top">${sms ? `<b>Llegó</b><small>${typing ? 'escribiendo…' : 'Mensaje de texto · 85432'}</small>` : `<span class="ph-av">${ico('check', 20)}</span><div><b>Llegó · Apoyos</b><small>${typing ? 'escribiendo…' : 'Cuenta de prueba'}</small></div>`}</div>
          <div class="msgs" id="msgs" aria-live="polite">
            <span class="daychip">${S.chat.msgs.length ? 'Hoy' : sms ? 'Escribe HOLA al 85432' : 'Escribe «hola» para empezar'}</span>
            ${(typing ? S.chat.msgs.slice(0, typing.from) : S.chat.msgs).map(bubble).join('')}
            ${typing ? `<div class="b bot typing" aria-label="Llegó está escribiendo"><i></i><i></i><i></i></div>` : ''}
            ${!sms && !typing && q.length ? `<div class="qr">${q.map(x => `<button data-act="say" data-t="${esc(x[1])}">${esc(x[0])}</button>`).join('')}</div>` : ''}
          </div>
          <form class="ph-in" data-form="chat"><label class="sr" for="chatin">Mensaje</label><input id="chatin" name="t" autocomplete="off" placeholder="${sms ? 'Mensaje de texto' : 'Mensaje'}">${sms ? '' : `<button type="button" class="mic" data-act="voice" aria-label="Enviar una nota de voz">${ico('mic')}</button>`}<button aria-label="Enviar">${ico('send')}</button></form>
        </div></div>
        ${sms && q.length ? `<div class="smsq" aria-label="Respuestas de prueba">${q.map(x => `<button data-act="say" data-t="${esc(x[1])}">${esc(x[0])}</button>`).join('')}</div>` : ''}
      </div>
      <div class="crest">
        <ul class="how">
          <li>${ico('user')}<span><b>Se inscribe en dos minutos</b>, escribiendo o con nota de voz. Si ya estaba en una lista, el sistema lo reconoce.</span></li>
          <li>${ico('check')}<span><b>Confirma con su código LLEGÓ</b> al recibir. Si algo no le llegó, responde 6.</span></li>
          <li>${ico('heart')}<span><b>Pide lo que le falta sin mostrarse.</b> Su foto solo la ve el funcionario.</span></li>
        </ul>
        ${myNeeds()}
        <h2>Su constancia</h2>
        ${mine.length ? mine.map(x => ticket(x, true)).join('') : `<p class="muted">Aparece aquí cuando le entreguen un apoyo. Puede mostrarla si alguien le pide dinero: los apoyos son gratuitos.</p>`}
        <details class="calcwrap" ${S.calcOpen ? 'open' : ''}><summary>${ico('calc', 20)} Cuentas claras: ¿cuánto debo vender al día?</summary>${calcCard()}</details>
        <div class="note" style="margin-top:18px">${ico('lock')}<span>El comerciante solo ve sus propios datos. Su nombre y su cédula nunca se publican.</span></div>
        <button class="linkbtn" data-act="resetchat">Empezar la conversación de nuevo</button>
      </div>
    </div></section>`;
  }
  function myNeeds() {
    const ns = S.needs.filter(n => n.mine && S.chat.rid && n.rid === S.chat.rid);
    if (!ns.length) return '';
    return `<h2>Lo que pidió en el muro</h2>${ns.map(n => { const o = n.offer ? S.offers.find(x => x.id === n.offer) : null; return `<div class="mine"><p class="ask" style="margin:0 0 4px;font-weight:700">${esc(n.label)}</p><p class="muted small" style="margin:0">${o ? `Lo dona ${esc(o.donor)} · aporte ${esc(o.code)}` : n.status === 'verificar' ? (n.visitAsked ? 'Un funcionario lo visitará para verificar. Todavía no sale en el muro.' : 'Un funcionario está revisando su evidencia. Todavía no sale en el muro.') : n.status === 'rechazada' ? 'No se pudo verificar. Sigue en la lista de espera.' : 'Verificado y publicado sin su nombre. Esperando donante.'}</p>${o ? trail(o) : ''}</div>`; }).join('')}`;
  }
  function calcResult() {
    const k = S.calc, m = k.price - k.cost;
    if (!(k.price > 0) || !(k.cost >= 0) || !(k.days > 0)) return { bad: true, text: 'Escribe los cuatro valores para hacer la cuenta.' };
    if (m <= 0) return { bad: true, text: `Con ese precio pierdes plata en cada venta: cada unidad te cuesta ${cop(k.cost)} y la vendes en ${cop(k.price)}. Sube el precio o busca un costo menor.` };
    const n = Math.ceil(k.fixed / k.days / m);
    return { n, text: `Para cubrir tus gastos fijos necesitas vender ${n} unidades al día. Lo que vendas por encima es tu ganancia. Aparta ${cop(k.cost)} de cada venta para volver a surtir: así no te quedas sin mercancía cuando se acabe la donación.` };
  }
  function calcCard() {
    const k = S.calc, R = calcResult();
    const f = (id, l, v) => `<label for="${id}">${l}<input id="${id}" data-calc="${id.slice(2)}" inputmode="numeric" value="${v}"></label>`;
    return `<div class="mine" style="margin-top:24px"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${ico('calc')} Cuentas claras</h3>${'speechSynthesis' in window ? `<button class="btn ghost sm" data-act="speak">${ico('sound', 18)} Escuchar</button>` : ''}</div>
      <p class="muted small" style="margin:6px 0 0">¿Cuánto debo vender al día para que el apoyo me sirva? Si prefiere oírlo, toque «Escuchar».</p>
      <div class="calc">${f('k-cost', 'Me cuesta cada unidad', k.cost)}${f('k-price', 'La vendo en', k.price)}${f('k-fixed', 'Gastos fijos del mes', k.fixed)}${f('k-days', 'Días que vendo al mes', k.days)}</div>
      <div class="calcout ${R.bad ? 'bad' : ''}" id="calcout" aria-live="polite">${R.n ? `<b class="n">${R.n} al día</b>` : ''}${esc(R.text)}</div></div>`;
  }
  const stripEmoji = s => String(s).replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/ {2,}/g, ' ');
  function bubble(m) {
    const t = S.chat.channel === 'sms' ? stripEmoji(m.text) : m.text;
    const body = m.photo ? `<span class="phshot">${ico('image', 30)}<span>Foto del puesto</span></span><span class="tr">Solo la ve el funcionario que revisa tu caso.</span>` : m.voice
      ? `<span class="vn">${ico('play', 18)}<span class="wave">${Array.from({ length: 22 }, (_, i) => `<i style="height:${6 + ((i * 7 + m.text.length) % 15)}px"></i>`).join('')}</span>0:0${4 + (m.text.length % 5)}</span><span class="tr">Transcripción: «${esc(t)}»</span>`
      : esc(t).replace(/\n/g, '<br>');
    return `<div class="b ${m.from}">${body}<time>${hhmm(m.ts || Date.now())}</time></div>`;
  }
  function quick() {
    const st = S.chat.stage, d = S.chat.draft || {};
    if (S.chat.channel === 'sms' && API.ok) return [['HOLA', 'HOLA'], ['1 Ver mi apoyo', '1'], ['MENU', 'MENU']];
    if (st === 'new') return [['Hola', 'Hola']];
    if (st === 'consent') return [['Sí, autorizo', '1'], ['No', '2']];
    if (st === 'menu') return [['Inscribirme', '1'], ['¿En qué va mi apoyo?', '2'], ['Mi constancia', '3'], ['Reportar algo raro', '4'], ['Inscribir a un compañero', '5'], ...(pendingMine() ? [['Esto no me llegó', '6']] : []), ['Qué hacer con la plata', '7']];
    if (st === 'reg_id') return d.forOther ? [['Cédula de prueba del compañero', '9007654321']] : [['Mi cédula de prueba', DEMO_ID]];
    if (st === 'reg_near') return [['Sí, soy yo', '1'], ['No', '2']];
    if (st === 'reg_name') return d.forOther ? [['Jhon Fredy Angulo Caicedo', 'Jhon Fredy Angulo Caicedo']] : [['Rosa Elvira Cardona Muñoz', 'Rosa Elvira Cardona Muñoz']];
    if (st === 'reg_city') return C.CITIES.map((c, i) => [c, String(i + 1)]);
    if (st === 'reg_zone') return C.ZONES[d.city].map((z, i) => [z, String(i + 1)]);
    if (st === 'reg_act') return [['Arepas y jugos', 'Arepas y jugos en un carrito']];
    if (st === 'reg_dmg') return C.DAMAGE.map((x, i) => [x, String(i + 1)]);
    if (st === 'confirm') return [['Sí, me llegó completo', '1'], ['No me llegó', '2'], ['Llegó incompleto', '3']];
    if (st === 'reg_wall') return [['Sí, publicar sin mi nombre', '1'], ['No, gracias', '2']];
    if (st === 'reg_photo') return [['Enviar foto del puesto', 'foto'], ['No tengo foto', '2']];
    if (st === 'reopen') return [['Ya volví a vender', '1'], ['Vendo a medias', '2'], ['Todavía no puedo', '3']];
    if (st === 'fin') return (S.chat.draft && S.chat.draft.sug) || [];
    if (st === 'report') return [['Me cobraron por el kit', 'En la entrega me pidieron cinco mil pesos por el kit']];
    return [];
  }
  // Educación financiera: guía general con el módulo Finanzas; el último apoyo en plata sirve de ejemplo.
  const FIN = window.Finanzas;
  const finMonto = () => { const p = myPerson(); const d = p ? data().dels.filter(x => x.uid === p.uid && x.status !== 'anulada' && /\$/.test(x.amount || '')).pop() : null; return d ? FIN.limpiarMonto(d.amount) : 0; };
  // Guía de la plata: la conversación la lleva el motor compartido (finanzas.js), el mismo que responde por
  // SMS y WhatsApp. La redacción con IA (Claude) se pide a la API; si no está o falla, el motor responde
  // con las reglas fijas en el navegador, así que el chat nunca se queda sin respuesta.
  const finResponder = (mensaje, contexto, historial) => (API.ok ? apiPost('api/finanzas/chat', { mensaje, contexto, historial }).then(r => (r.ok ? r.j : null)) : Promise.resolve(null));
  function finTurno(text) {
    const d = S.chat.draft, n0 = S.chat.msgs.length;
    let pendiente = true;
    setTimeout(() => { if (pendiente && !typing && !noMotion() && view() === 'comerciante') { typing = { from: S.chat.msgs.length, timer: setTimeout(() => { typing = null; }, 45000) }; render(); } }, 950);
    FIN.turnoGuia(d.fin, text, finResponder).then(r => {
      pendiente = false;
      if (typing && typing.from >= n0) { clearTimeout(typing.timer); typing = null; }
      // Si la persona volvió al menú o reinició el chat mientras llegaba la respuesta, se descarta.
      if (S.chat.draft !== d || S.chat.stage !== 'fin') { if (view() === 'comerciante') render(); return; }
      r.mensajes.forEach(bot);
      if (r.salir) { S.chat.stage = 'menu'; S.chat.draft = {}; bot(MENU); }
      else { d.fin = r.estado; d.sug = r.sugerencias; }
      touch();
      if (view() === 'comerciante') { const inp = $('#chatin'), val = inp ? inp.value : '', had = inp && document.activeElement === inp; render(); const n = $('#chatin'); if (n) { n.value = val; if (had) n.focus({ preventScroll: true }); } }
    });
  }
  const pendingMine = () => { const p = myPerson(); return p ? data().dels.filter(x => x.uid === p.uid && x.status !== 'anulada' && !x.confirm).pop() : null; };
  const bot = text => S.chat.msgs.push({ from: 'bot', text, ts: Date.now() });
  // «Escribiendo…»: las respuestas del bot salen tras 600-900 ms con tres puntos animados.
  // El texto ya está en S.chat.msgs; solo se oculta hasta que termina la espera.
  let typing = null;
  const noMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function endTyping() {
    if (!typing) return;
    clearTimeout(typing.timer); typing = null;
    if (view() !== 'comerciante') return;
    const inp = $('#chatin'), val = inp ? inp.value : '', had = inp && document.activeElement === inp;
    render();
    const n = $('#chatin'); if (n) { n.value = val; if (had) n.focus({ preventScroll: true }); }
  }
  // Simulador web del canal SMS: cada navegador tiene su sesión en el backend (siempre
  // en modo simulado, sin gastar cuota). Si la API falla, se conserva la simulación local.
  function simId() {
    try {
      let id = sessionStorage.getItem('llego-sim');
      if (!id) { id = 'W' + Math.random().toString(36).slice(2, 10); sessionStorage.setItem('llego-sim', id); }
      return id;
    } catch { return 'W' + Date.now().toString(36); }
  }
  async function saySms(text) {
    try {
      const r = await apiFetch('api/sms/simulado', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ de: simId(), texto: text }) });
      if (!r.ok) return false;
      const j = await r.json();
      if (!j || typeof j.respuesta !== 'string') return false;
      if (j.respuesta) bot(j.respuesta);
      return true;
    } catch { return false; }
  }
  function say(raw, voiced) {
    const text = String(raw || '').trim();
    if (!text) return;
    endTyping();
    S.chat.msgs.push({ from: 'me', text, voice: !!voiced, photo: S.chat.stage === 'reg_photo' && /foto/i.test(text), ts: Date.now() });
    if (S.chat.channel === 'sms' && API.ok && !voiced) {
      const n0 = S.chat.msgs.length;
      touch(); render();
      if (!noMotion()) typing = { from: n0, timer: setTimeout(() => { typing = null; }, 9000) };
      render();
      saySms(text).then(ok => { if (typing) { clearTimeout(typing.timer); typing = null; } if (!ok) respond(text); touch(); render(); });
      const inp = $('#chatin'); if (inp && matchMedia('(min-width: 900px)').matches) inp.focus({ preventScroll: true });
      return;
    }
    const n0 = S.chat.msgs.length;
    respond(text);
    if (S.chat.msgs.length > n0 && !noMotion()) typing = { from: n0, timer: setTimeout(endTyping, 600 + Math.random() * 300) };
    touch(); render();
    const inp = $('#chatin'); if (inp && !voiced && matchMedia('(min-width: 900px)').matches) inp.focus({ preventScroll: true });
  }
  function voice() {
    const t = { reg_name: 'Rosa Elvira Cardona Muñoz', reg_act: 'Vendo arepas y jugos en un carrito en la galería', report: 'En la entrega del sábado nos pidieron cinco mil pesos por el kit', menu: 'Quiero saber en qué va mi apoyo' }[S.chat.stage] || 'Hola, quiero inscribirme';
    say(t, true);
  }
  const track = p => 'LG-' + p.uid.slice(1);
  function respond(text) {
    const c = S.chat;
    const lc = text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s]/g, '').trim();
    const n = text.replace(/\D/g, '');
    const yes = lc === '1' || lc.startsWith('si');
    if (['hola', 'menu', '0', 'inicio'].includes(lc) && !['new', 'consent'].includes(c.stage)) { c.stage = 'menu'; bot(MENU); return; }
    if (/no me llego|no llego/.test(lc) && !['new', 'consent'].includes(c.stage)) return menuChoice('6');
    switch (c.stage) {
      case 'new':
        bot('Hola, soy Llegó, el canal para seguir los apoyos de reactivación después del sismo.\n\nAntes de seguir: usamos tus datos solo para inscribirte y seguir tu apoyo (Ley 1581 de 2012). Nunca publicamos tu nombre ni tu cédula.\n\n¿Autorizas? Responde 1 para sí o 2 para no.');
        c.stage = 'consent'; return;
      case 'consent':
        if (yes) { bot('Gracias.\n\n' + MENU); c.stage = 'menu'; }
        else { bot('Entendido. Sin tu autorización no podemos inscribirte. Si cambias de opinión, escribe «hola».'); c.stage = 'new'; }
        return;
      case 'menu': return menuChoice(lc.includes('en que va') ? '2' : lc[0]);
      case 'reg_id': {
        if (n.length < 6 || n.length > 10) { bot('Escribe solo los números de la cédula, sin puntos.'); return; }
        c.draft.id = n;
        const r = C.lookup(data().persons, n);
        if (r.kind === 'found') {
          const p = r.person;
          if (c.draft.forOther) bot(`Esa persona ya está inscrita: aparece en ${p.sources.length} lista${p.sources.length > 1 ? 's' : ''}. No hay que inscribirla otra vez.`);
          else { c.rid = p.records[0]; step('reg'); step('cruce'); bot(`Ya estás en: ${p.sources.join(', ')}.\nNo tienes que inscribirte otra vez.\nTu número de seguimiento es ${track(p)}.`); }
          c.stage = 'menu'; bot(MENU); return;
        }
        if (r.kind === 'near') {
          c.draft.near = r.candidates[0].records[0];
          bot(`Encontramos una cédula muy parecida a nombre de ${initials(r.candidates[0].name)}. Puede ser un error de digitación en la lista. ¿Eres tú?\n1 · Sí, soy yo\n2 · No`);
          c.stage = 'reg_near'; return;
        }
        bot(c.draft.forOther ? '¿Cuál es el nombre completo de tu compañero?' : '¿Cuál es tu nombre completo?'); c.stage = 'reg_name'; return;
      }
      case 'reg_near':
        if (yes) { c.rid = c.draft.near; const p = personOfRid(c.rid); step('reg'); step('cruce'); bot(`Listo, quedó corregido. Ya estabas en ${p.sources.join(', ')}.\nTu número de seguimiento es ${track(p)}.`); c.stage = 'menu'; bot(MENU); }
        else { bot('Entendido. ¿Cuál es tu nombre completo?'); c.stage = 'reg_name'; }
        return;
      case 'reg_name': c.draft.name = text; bot('¿En qué ciudad trabajas?\n1 · Manizales\n2 · Pereira\n3 · Cali'); c.stage = 'reg_city'; return;
      case 'reg_city': {
        const city = C.CITIES[+lc - 1] || C.CITIES.find(x => C.norm(x) === lc);
        if (!city) { bot('Responde 1, 2 o 3.'); return; }
        c.draft.city = city; bot('¿En qué sector está tu puesto?\n' + C.ZONES[city].map((z, i) => `${i + 1} · ${z}`).join('\n')); c.stage = 'reg_zone'; return;
      }
      case 'reg_zone': { const zs = C.ZONES[c.draft.city]; c.draft.zone = zs[+lc - 1] || text; bot('¿Qué vendes? Puedes escribirlo o mandar una nota de voz.'); c.stage = 'reg_act'; return; }
      case 'reg_act': c.draft.activity = text; bot('¿Qué te pasó con el sismo?\n' + C.DAMAGE.map((x, i) => `${i + 1} · ${x}`).join('\n')); c.stage = 'reg_dmg'; return;
      case 'reg_dmg': {
        const dmg = C.DAMAGE[+lc - 1] || text;
        const rid = 'W' + Date.now();
        const d = c.draft;
        S.records.push({ rid, source: 'Inscripción por WhatsApp', id: d.id, name: d.name, city: d.city, zone: d.zone, activity: d.activity, damage: dmg, leader: !!d.forOther });
        touch();
        const p = personOfRid(rid);
        const isNew = p.sources.length === 1;
        log('inscripcion', { city: d.city, leader: !!d.forOther, newPerson: isNew, channel: 'wa' });
        if (d.forOther) bot(`Listo. Inscribiste a ${first(d.name)} con el número ${track(p)}.\nLe llegará un mensaje para que autorice el uso de sus datos.`);
        else {
          c.rid = rid; step('reg'); step('cruce');
          bot(`Ya quedó tu inscripción.\nNúmero de seguimiento: ${track(p)}\n\n${isNew ? 'Te buscamos en las listas de Manizales, Pereira, Cali y las fundaciones: no aparecías en ninguna. Desde hoy cuentas para el sistema.' : `Te encontramos también en: ${p.sources.filter(s => !s.startsWith('Inscripción')).join(', ')}. Quedó todo en un solo registro.`}\n\nTe avisaremos por aquí cuando te asignen un apoyo.`);
          const sup = supportOfDamage(dmg);
          c.draft = { wall: { support: sup, label: needLabel(d.activity, sup), city: d.city, activity: d.activity } };
          bot(`¿Quieres que tu necesidad salga en el muro de Llegó para que una empresa, fundación o vecino te done?\n\nSaldría así: «${tradeOf(d.activity)} en ${d.city} necesita ${c.draft.wall.label}».\nNunca tu nombre, tu foto, tu cédula ni tu barrio.\n\n1 · Sí, publicar sin mi nombre\n2 · No, gracias`);
          c.stage = 'reg_wall'; return;
        }
        c.draft = {}; c.stage = 'menu'; bot(MENU); return;
      }
      case 'reg_wall': {
        const w = c.draft.wall;
        if (yes && w) {
          const p = personOfRid(c.rid);
          const ev = p && p.sources.some(x => C.SOURCES[x]?.kind === 'censo') ? ['censo'] : p && p.sources.some(x => C.SOURCES[x]?.kind === 'privado') ? ['lista'] : [];
          const nd = { id: 'N' + (S.needs.length + 1) + 'W' + String(Date.now()).slice(-4), rid: c.rid, city: w.city, activity: w.activity, support: w.support, label: w.label, date: today(), status: 'verificar', offer: null, mine: true, live: true, evidence: ev };
          S.needs.unshift(nd);
          bot('Para publicarla necesitamos una prueba de lo que pasó: manda una foto de cómo quedó tu puesto o tu mercancía.\nSolo la ve el funcionario que revisa tu caso. Nunca se publica.\n\nSi no tienes foto, responde 2 y un funcionario te visita.');
          c.draft = { need: nd.id }; c.stage = 'reg_photo'; return;
        } else bot('Entendido, no la publicamos. Igual sigues en la lista de espera de tu ciudad.');
        c.draft = {}; c.stage = 'menu'; bot(MENU); return;
      }
      case 'reg_photo': {
        const nd = S.needs.find(x => x.id === c.draft.need);
        if (nd) { if (/foto/.test(lc)) nd.photo = true; else nd.visitAsked = true; }
        bot(nd && nd.photo ? 'Recibimos tu foto. Un funcionario la revisa junto con tu registro y, si todo está bien, tu necesidad sale en el muro sin tu nombre. Te aviso por aquí.' : 'Listo. Un funcionario te contactará para visitarte en tu puesto. Después de la visita, tu necesidad sale en el muro sin tu nombre.');
        c.draft = {}; c.stage = 'menu'; bot(MENU); return;
      }
      case 'reopen': {
        const v = lc[0] === '1' || lc.startsWith('ya') ? 'si' : lc[0] === '2' ? 'medias' : lc[0] === '3' ? 'no' : null;
        if (!v) { bot('Responde 1, 2 o 3.'); return; }
        const del = S.deliveries.find(x => x.id === c.pending);
        if (del) S.reopen[del.rid] = v;
        if (v === 'si') log('reabrio', { city: del ? del.city : 'Cali' });
        bot(v === 'si' ? '¡Qué alegría! Tu respuesta cuenta en la página pública, sin tu nombre.' : v === 'medias' ? 'Gracias por contarnos. Si te sirve, en «Cuentas claras» de Llegó puedes calcular cuánto vender al día.' : 'Gracias por contarnos. Tu caso queda visible para los funcionarios de tu ciudad, sin tu nombre en la página pública.');
        c.pending = null; c.stage = 'menu'; bot(MENU); return;
      }
      case 'confirm': {
        const del = S.deliveries.find(x => x.id === c.pending);
        const v = lc[0] === '1' || lc.startsWith('si') ? 'si' : lc[0] === '2' ? 'no' : lc[0] === '3' ? 'incompleto' : null;
        if (!v || !del) { bot('Responde 1, 2 o 3.'); return; }
        del.confirm = v === 'si' ? 'si' : 'disputa';
        const off = del.offer ? S.offers.find(o => o.id === del.offer) : null;
        if (off && v === 'si') { off.stage = 4; off.hist.push({ s: 4, date: today() }); const nd = S.needs.find(x => x.id === off.need); if (nd) nd.status = 'cubierta'; }
        if (v === 'si') {
          bot(`Gracias por confirmar. Tu constancia es ${del.code}.\nTu confirmación ya cuenta en la página pública, sin tu nombre.${off ? `\nLe contamos a ${off.donor} que te llegó, sin decirle quién eres.` : ''}`);
          step('consulta');
          bot('Una última pregunta (te la volveremos a hacer en 15 días): ¿ya volviste a vender?\n1 · Sí\n2 · A medias\n3 · Todavía no');
          c.stage = 'reopen'; return;
        }
        else { const r = newReport({ city: del.city, category: v === 'no' ? 'Dicen que me entregaron y no me llegó' : 'Llegó incompleto o en mal estado', source: 'Comerciante, desde WhatsApp', text: v === 'no' ? 'El comerciante responde que no recibió la entrega registrada.' : 'El comerciante responde que la entrega llegó incompleta.', delivery: del.id }); bot(`Lo sentimos. Abrimos el reporte ${r.code} para revisar la entrega ${del.code}. Te contamos por aquí lo que encontremos.`); }
        step('consulta'); c.stage = 'menu'; bot(MENU); return;
      }
      case 'fin': { finTurno(text); return; }
      // Conversaciones guardadas con la versión anterior de la guía vuelven al menú.
      case 'fin_monto': case 'fin_uso': case 'fin_deuda': case 'fin_tema': { c.draft = {}; c.stage = 'menu'; bot(MENU); return; }
      case 'report': {
        const p = myPerson();
        const r = newReport({ city: p ? p.city : 'Cali', category: /cobr|pag|plata|peso/.test(lc) ? 'Me cobraron por un apoyo' : 'Otra cosa', source: 'WhatsApp', text });
        bot(`Recibimos tu reporte ${r.code}. No necesitamos tu nombre.\nRecuerda: los apoyos son gratuitos. Nadie puede cobrarte por ellos.`);
        c.stage = 'menu'; bot(MENU); return;
      }
      default: c.stage = 'menu'; bot(MENU);
    }
  }
  function menuChoice(k) {
    const c = S.chat;
    if (k === '1' || k === '5') { c.draft = { forOther: k === '5' }; bot(k === '5' ? 'Vamos a inscribir a tu compañero. Escribe su número de cédula.' : 'Escribe tu número de cédula, solo números.'); c.stage = 'reg_id'; return; }
    const p = myPerson();
    if ((k === '2' || k === '3') && !p) { bot('Todavía no te tenemos identificado. Escribe 1 para inscribirte o para buscarte en las listas.'); return; }
    if (k === '2') {
      const ds = data().dels.filter(d => d.uid === p.uid);
      const lines = [`Seguimiento ${track(p)}`, '✓ Inscripción recibida', `✓ En el registro único (${p.sources.length} lista${p.sources.length > 1 ? 's' : ''})`];
      if (!ds.length) lines.push(`… Sin apoyos entregados todavía. Estás en la lista de espera de ${p.city}.`);
      ds.forEach(d => lines.push(`${d.confirm === 'si' ? '✓' : '·'} ${d.support}, ${fdate(d.date)}: ${d.status === 'anulada' ? 'anulada por un funcionario' : d.confirm === 'si' ? 'confirmada con tu código' : d.confirm === 'disputa' ? 'en disputa, la revisa un funcionario' : 'sin confirmar. Si no te llegó, responde 6'}`));
      bot(lines.join('\n'));
      if (ds.length) step('consulta');
      bot(MENU); return;
    }
    if (k === '3') {
      const ds = data().dels.filter(d => d.uid === p.uid);
      bot(ds.length ? 'Tu constancia de apoyos:\n' + ds.map(d => `• ${d.support} de ${d.giver}, ${fdate(d.date)}. Código ${d.code}`).join('\n') + '\n\nCualquiera puede verificar el código en la página pública. Los apoyos son gratuitos.' + (ds.some(d => d.apiId) ? '\nPara ver tu apoyo paso a paso, toca «Sigue tu apoyo» en tu constancia, debajo del chat.' : '') : 'Todavía no tienes apoyos registrados. Tu inscripción está vigente.');
      bot(MENU); return;
    }
    if (k === '7') { const r = FIN.inicioGuia(finMonto()); r.mensajes.forEach(bot); c.draft = { fin: r.estado, sug: r.sugerencias }; c.stage = 'fin'; return; }
    if (k === '4') { bot('Cuéntanos qué pasó. Puedes escribir o mandar una nota de voz. No hace falta tu nombre.'); c.stage = 'report'; return; }
    if (k === '6') {
      const del = pendingMine();
      if (!del) { bot('No tienes entregas sin confirmar. Si te piden un código fuera del momento de la entrega, no lo des: repórtalo con la opción 4.'); bot(MENU); return; }
      const real = S.deliveries.find(x => x.id === del.id);
      real.confirm = 'disputa';
      mirror(real, 'disputa');
      const r = newReport({ city: real.city, zone: real.place, category: 'Dicen que me entregaron y no me llegó', source: 'Comerciante, desde WhatsApp', text: `El comerciante dice que no recibió la entrega ${real.code}.`, delivery: real.id });
      bot(`Entendido. La entrega ${real.code} (${real.support}, ${fdate(real.date)}) queda en disputa y sale del conteo público hasta que un funcionario la revise. Reporte ${r.code}.\nOjo: negar una entrega no habilita recibir otra igual.`);
      bot(MENU); return;
    }
    bot(MENU);
  }

  // ---------- vista de quien entrega ----------
  function punto() {
    const P = S.point;
    const tdy = S.deliveries.filter(x => !x.historic && x.date === today() && x.giver === P.giver);
    const dupT = S.events.filter(e => e.type === 'duplicado' && e.date === today()).length;
    return `<section class="band"><div class="field">
      <div>
        <h1>Antes de entregar, consulta la cédula</h1>
        <p class="ctx">Fuente de apoyo · alcaldías, Gobierno, empresas y donantes</p>
        <div class="where"><span>${ico('building')} ${esc(P.giver)} <span class="tag ok" title="${C.GIVERS.includes(P.giver) ? 'Cuenta institucional aprobada por un funcionario' : 'NIT verificado en el RUES y cuenta aprobada por un funcionario'}">${ico('check', 14)} ${C.GIVERS.includes(P.giver) ? 'Cuenta institucional' : 'NIT verificado'}</span></span><span>${ico('pin')} ${esc(P.place)}</span><button class="btn ghost sm" data-act="place">Cambiar</button></div>
        <p class="stepl"><i>1</i>¿Qué vas a entregar?</p>
        <div class="opts" role="group" aria-label="Tipo de apoyo">${C.SUPPORTS.map(s => `<button data-act="support" data-s="${esc(s)}" aria-pressed="${P.support === s}">${ico(SUP_ICON[s], 28)}${esc(SUP_SHORT[s])}</button>`).join('')}</div>
        <p class="stepl"><i>2</i>Cédula de quien recibe</p>
        <form class="ced" data-form="lookup"><label class="sr" for="cedin">Número de cédula</label><input id="cedin" name="ced" inputmode="numeric" autocomplete="off" placeholder="Solo números" value="${esc(P.ced)}"><button class="btn">${ico('search')} Consultar</button></form>
        <p class="try">Para probar: ${samples().map(s => `<button data-act="lookup" data-ced="${esc(s[1])}">${esc(s[0])}</button>`).join('')}</p>
        <div id="result">${resultCard()}</div>
      </div>
      <aside class="aside">
        <div class="stat2"><div><b>${tdy.length}</b><span>entregas hoy de ${esc(P.giver)}</span></div><div><b>${dupT}</b><span>duplicados evitados hoy</span></div></div>
        ${logistics()}
        <div><h3>Entregas de hoy</h3>${tdy.length ? `<ul class="list">${tdy.slice().reverse().map(x => { const p = personOfRid(x.rid); return `<li>${ico(SUP_ICON[x.support])}<div><b class="mono">${esc(mask(p?.id || ''))}</b><small>${esc(x.support)} · ${esc(x.code)}</small></div><span class="tag ${x.confirm === 'si' ? 'ok' : x.confirm ? 'bad' : 'warn'}">${x.confirm === 'si' ? 'Confirmada' : x.confirm ? 'Con problema' : 'Por confirmar'}</span></li>`; }).join('')}</ul>` : '<p class="muted">Aún no has registrado entregas hoy.</p>'}</div>
        <div class="note">${ico('eye')}<span>Tú decides a quién entregas; el sistema solo advierte duplicidades. Cada consulta queda en la auditoría.</span></div>
      </aside>
    </div></section>
    ${needsBoard()}`;
  }
  const myOffers = () => { const g = S.point.giver, city = (g.match(/Alcaldía de (\w+)/) || [])[1]; return S.offers.filter(o => o.stage < 3 && (o.donor === g || (city && o.city === city))).sort((a, b) => (b.live ? 1 : 0) - (a.live ? 1 : 0)); };
  function logistics() {
    const os = myOffers();
    const btn = o => o.stage === 0 ? ['Recibir en bodega', 'box'] : o.stage === 1 ? ['Despachar al punto', 'truck'] : ['Entregar al comercio', 'check'];
    return `<div><h3>Aportes en camino</h3>${os.length ? `<ul class="lg">${os.map(o => { const n = S.needs.find(x => x.id === o.need); const stale = daysSince(o.hist[o.hist.length - 1].date) > 2; return `<li><header><b>${esc(o.label)}</b><span class="tag ${stale ? 'bad' : 'info'}">${stale ? 'Detenido' : STAGE_SHORT[o.stage]}</span></header><small class="muted">${esc(o.donor)} → ${esc(n ? tradeOf(n.activity) : 'un comercio')} en ${esc(o.city)} · ${esc(o.code)}</small>${trail(o)}<button class="btn ${o.stage === 2 ? '' : 'ghost'} sm" data-act="${o.stage === 2 ? 'handoff' : 'stage'}" data-o="${esc(o.id)}" style="margin-top:6px">${ico(btn(o)[1], 18)} ${btn(o)[0]}</button></li>`; }).join('')}</ul><p class="muted small" style="margin:8px 0 0">En producción, cada paso lo marca quien lo hace: la bodega, el transporte y el punto de entrega.</p>` : '<p class="muted">No hay aportes en camino para esta fuente.</p>'}</div>`;
  }
  function needsBoard() {
    const ns = S.needs.filter(n => n.status === 'abierta' && (S.ncity === 'Todas' || n.city === S.ncity));
    return `<section class="band soft" id="p-donar"><div class="wrap">
      <div class="sechead"><h2>Declara un aporte para lo que hace falta</h2><p class="muted">Solo necesidades verificadas. Tu aporte queda con un código que cualquiera puede seguir.</p></div>
      <div class="seg" role="group" aria-label="Ciudad">${['Todas', ...C.CITIES].map(c => `<button data-act="ncity" data-c="${c}" aria-pressed="${S.ncity === c}">${c === 'Todas' ? 'Todas' : c}</button>`).join('')}</div>
      <div class="needs">${ns.map(n => needCard(n, true)).join('') || '<p class="muted">No quedan necesidades sin donante en esta ciudad.</p>'}</div>
    </div></section>`;
  }
  function donateDialog(id) {
    const n = S.needs.find(x => x.id === id);
    if (!n) return;
    const def = DONORS.includes(S.point.giver) ? S.point.giver : DONORS[0];
    modal('Declarar un aporte', `<form data-form="donate" class="db" style="padding:0">
      <div class="mine" style="background:var(--soft);margin:0"><b>${esc(tradeOf(n.activity))} en ${esc(n.city)}</b><p class="muted small" style="margin:2px 0 0">Necesita ${esc(n.label)}</p></div>
      <label for="dwho">¿Quién dona?<select id="dwho" name="donor" autofocus>${SOURCES_ALL.map(g => `<option ${g === def ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></label>
      <fieldset class="choice" style="border:0;padding:0;margin:0"><legend style="font-weight:700;margin-bottom:8px">¿Cómo llega?</legend><label><input type="radio" name="how" value="bodega" checked>Lo llevo a la bodega de ${esc(n.city)}</label><label><input type="radio" name="how" value="recoger">Que lo recojan donde estoy</label></fieldset>
      <p class="note" style="margin:0">${ico('lock', 18)}<span>No sabrás quién lo recibe y esa persona no sabrá quién eres. En la página pública aparece el nombre de la fuente, nunca el de quien recibe.</span></p>
      <input type="hidden" name="need" value="${esc(n.id)}"><button class="btn">${ico('heart')} Declarar aporte</button></form>`);
  }
  function chatNotice(n, text) {
    if (!n || !n.mine || n.rid !== S.chat.rid) return;
    bot(text); S.unread = true;
  }
  function advance(o) {
    if (o.stage >= 2) return;
    o.stage++; o.hist.push({ s: o.stage, date: today() });
    const n = S.needs.find(x => x.id === o.need);
    if (o.stage === 2) chatNotice(n, `Tu aporte ${o.code} va en camino al punto de entrega de ${o.city}. Cuando vayas, lleva tu cédula: allí revisan que no lo hayas recibido antes.`);
    touch(); render();
    toast(`${o.code}: ${STAGE_SHORT[o.stage].toLowerCase()}`);
  }
  function handoff(o) {
    const n = S.needs.find(x => x.id === o.need), p = n ? personOfRid(n.rid) : null;
    if (!p) return;
    S.point.support = o.support; S.point.offer = o.id;
    lookup(p.id);
  }
  function samples() {
    const d = data(), out = [];
    const mine = myPerson();
    if (mine) out.push([`${first(mine.name)}, inscrita por WhatsApp`, mine.id]);
    const got = d.persons.find(p => p.city === 'Cali' && d.dels.some(x => x.uid === p.uid && x.support === S.point.support && x.historic));
    if (got) out.push(['Alguien que ya recibió', got.id]);
    const multi = d.persons.find(p => p.sources.length > 1 && p.ids.length > 1);
    if (multi) out.push(['Cédula mal digitada', C.typoId(C.rng(3), multi.id)]);
    // Alguien que de verdad puede recibir el apoyo elegido (sin ese tipo, ni otros, y con cédula vigente): lleva al caso feliz.
    const libre = d.persons.find(p => C.checkDelivery(d.dels, p.uid, S.point.support, S.rule).level === 'ok' && !(myPerson() && myPerson().uid === p.uid)
      && (r => r.found && r.status !== 'DECEASED')(A.simularRegistraduria(p.id)));
    if (libre) out.push(['Alguien que aún no ha recibido', libre.id]);
    out.push(['No está en ninguna lista', '9008881234']);
    return out;
  }
  const diffId = (a, b) => [...a].map((ch, i) => (ch !== b[i] ? `<mark>${ch}</mark>` : ch)).join('');
  function who(p) { return `<div class="who"><b>${esc(initials(p.name))}</b><span>${esc(p.city)} · ${esc(p.zone)} · ${esc(p.activity)}</span><small>Está en: ${p.sources.map(esc).join(' · ')}</small></div>`; }
  function resultCard() {
    const R = S.point.result;
    if (!R) return `<div class="result idle"><p style="margin:0">Aquí verás solo si la persona ya tiene un apoyo de este tipo: sí o no. Nunca de quién ni sus datos.</p></div>`;
    const d = data();
    const del = R.id ? S.deliveries.find(x => x.id === R.id) : null;
    const reg = c => `<p class="regline">${ico('shield', 18)}<span>Cédula ${esc(mask(c))} · está en el registro único</span></p>`;
    if (R.kind === 'code' && del) {
      return `<div class="result code"><span class="big">${ico('lock', 32)}</span><h2>Pídele el código LLEGÓ</h2>
        <p>Le acaba de llegar por ${R.notified ? 'WhatsApp' : 'SMS o WhatsApp'} un código de un solo uso. Si no tiene celular, está en el vale impreso que le dio el funcionario.</p>
        <form class="ced" data-form="otp"><label class="sr" for="otpin">Código LLEGÓ</label><input id="otpin" name="otp" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="4 dígitos" autofocus><button class="btn">${ico('check')} Confirmar</button></form>
        ${R.err ? `<p class="errline">${ico('x', 18)} Ese código no coincide. Pídeselo otra vez; nunca lo pidas antes ni después de la entrega.</p>` : ''}
        <p class="try">Para probar, el comerciante dicta: <button data-act="otptry" data-c="${esc(del.otp)}">${esc(del.otp)}</button></p>
        <button class="linkbtn" data-act="nocode">No tiene el código: registrar sin confirmar</button>
        <p class="muted small" style="margin:4px 0 0">Sin señal tampoco se puede validar: la entrega queda sin confirmar y se cruza al sincronizar.</p></div>`;
    }
    if (R.kind === 'done' && del) {
      const ok = del.confirm === 'si';
      return `<div class="result ${ok ? 'ok' : 'warn'}"><span class="big">${ico(ok ? 'check' : 'clock', 34)}</span><h2>${ok ? 'Entrega confirmada: LLEGÓ' : 'Entrega registrada sin confirmar'}</h2>${reg(personOfRid(del.rid)?.id || '')}
        <p>${esc(del.support)} · ${esc(del.amount)} · constancia <b>${esc(del.code)}</b>. ${ok ? 'Cuenta como entregada y confirmada en la página pública, sin datos personales.' : 'Cuenta como entregada pero no como confirmada, y baja tu porcentaje de confirmación. Se puede confirmar después.'}</p>
        <div class="btnrow" style="margin:12px 0 0">${del.apiId ? seguir(del.code) : ''}${R.notified ? `<a class="btn" href="#comerciante">${ico('chat')} Ver el chat del comerciante</a>` : ''}</div></div>`;
    }
    if (R.kind === 'deceased') return `<div class="result bad"><span class="big">${ico('x', 34)}</span><h2>No se puede entregar</h2><p style="margin:0">La Registraduría reporta la cédula ${esc(mask(R.ced))} como cancelada por muerte. El caso pasó a los funcionarios; si es un error, lo corrigen ellos.</p></div>`;
    if (R.kind === 'none') return `<div class="result warn"><span class="big">${ico('user', 32)}</span><h2>No está en el registro</h2><p>La cédula ${esc(mask(R.ced))} no aparece en los censos de las alcaldías ni en las listas de fundaciones. Revisa la cédula física.</p><p>Puedes pedir su registro aquí mismo, con su autorización: un funcionario lo valida.</p><button class="btn" data-act="quickreg" data-ced="${esc(R.ced)}">${ico('plus')} Pedir registro</button></div>`;
    if (R.kind === 'near') return `<div class="result warn"><span class="big">${ico('search', 32)}</span><h2>Revisa la cédula física</h2><p style="margin:0">No hay una coincidencia exacta, pero sí una cédula registrada a un dígito de distancia. Suele ser un error al digitar: compara con el documento y vuelve a escribirla.</p></div>`;
    const p = d.byUid[R.uid];
    if (!p) return '';
    const chk = C.checkDelivery(d.dels, p.uid, S.point.support, S.rule);
    const what = S.rule === 'any' ? 'un apoyo' : `${SUP_SHORT[S.point.support].toLowerCase()}`;
    if (chk.level === 'block') return `<div class="result bad"><span class="big">${ico('x', 34)}</span><h2>Sí, ya tiene ${esc(what)}: no entregar</h2>${reg(p.id)}<p style="margin:0"><b>No se puede entregar otra vez.</b> Quedó registrado como duplicado evitado. No te decimos de quién ni cuándo; si crees que es un error, un funcionario lo revisa.</p></div>`;
    const off = S.point.offer ? S.offers.find(o => o.id === S.point.offer) : null;
    const offN = off ? S.needs.find(x => x.id === off.need) : null;
    const hint = off && offN && d.ridToUid[offN.rid] === p.uid ? `<p class="note" style="margin:0 0 14px">${ico('heart', 18)}<span>Entregas el aporte <b>${esc(off.code)}</b> de ${esc(off.donor)}: ${esc(off.label)}.</span></p>` : '';
    return `<div class="result ok"><span class="big">${ico('check', 34)}</span><h2>No tiene ${esc(what)}: puede recibir</h2>${reg(p.id)}${hint}<button class="btn" data-act="deliver" data-u="${p.uid}">${ico('check')} Entregar y pedir el código</button><p class="muted small" style="margin:12px 0 0">Pídele la cédula física. Al tocar el botón, le llega un código de un solo uso para confirmar.</p></div>`;
  }
  function lookup(ced) {
    const P = S.point; P.ced = C.digits(ced);
    if (!P.ced) return;
    const r = C.lookup(data().persons, P.ced);
    let res;
    if (r.kind === 'found' && A.simularRegistraduria(r.person.id).status === 'DECEASED') {
      P.result = { kind: 'deceased', ced: P.ced }; res = 'cédula cancelada por muerte';
    } else if (r.kind === 'found') {
      P.result = { kind: 'found', uid: r.person.uid };
      step('dup');
      const chk = C.checkDelivery(data().dels, r.person.uid, P.support, S.rule);
      res = chk.level === 'block' ? 'ya recibió' : chk.level === 'warn' ? 'tiene otros apoyos' : 'puede recibir';
      const key = r.person.uid + '|' + P.support;
      if (chk.level === 'block' && !S.blocked.includes(key)) { S.blocked.push(key); S.avoided++; log('duplicado', { city: r.person.city, support: P.support }); }
    } else { P.result = { kind: r.kind, ced: P.ced, candidates: r.candidates }; res = r.kind === 'near' ? 'cédula parecida' : 'no está en listas'; }
    S.access.unshift({ ts: Date.now(), who: P.giver, place: P.place, ced: mask(P.ced), res });
    S.access = S.access.slice(0, 60);
    touch(); render();
    const el = $('#result'); if (el && el.getBoundingClientRect().top > innerHeight * 0.55) el.scrollIntoView({ behavior: smooth(), block: 'center' });
  }
  let delivering = false;
  async function deliver(uid) {
    const p = data().byUid[uid], P = S.point;
    if (!p || delivering) return;
    delivering = true;
    try { await deliverNow(p, P, uid); } finally { delivering = false; }
  }
  async function deliverNow(p, P, uid) {
    const id = 'E' + (S.deliveries.length + 1) + 'L' + String(Date.now()).slice(-5);
    const off = P.offer ? S.offers.find(o => o.id === P.offer) : null;
    const offN = off ? S.needs.find(x => x.id === off.need) : null;
    const linked = off && offN && data().ridToUid[offN.rid] === uid;
    // Con la API en modo demo, la entrega se refleja allá para tener constancia, bitácora y sello reales.
    const m = API.ok && API.demo ? await apiPost('api/entregas/espejo', { tipo: P.support, fuente: linked ? off.donor : P.giver, ciudad: p.city, lugar: P.place }) : null;
    const eco = m && m.ok && m.j && m.j.id && m.j.codigo_demo ? m.j : null;
    const code = eco ? eco.constancia : codeFor(id);
    const del = { id, code, apiId: eco ? eco.id : undefined, otp: eco ? eco.codigo_demo : otp(), rid: p.records[0], support: P.support, giver: linked ? off.donor : P.giver, city: p.city, date: today(), place: P.place, amount: linked ? off.label : AMOUNTS[P.support], confirm: null, status: 'entregada', offer: linked ? off.id : undefined };
    S.deliveries.push(del);
    if (linked) { off.stage = 3; off.hist.push({ s: 3, date: today() }); off.delivery = id; offN.status = 'entregada'; }
    P.offer = null;
    log('entrega', { city: p.city, support: P.support, giver: del.giver, delivery: id });
    step('entrega');
    const mine = myPerson();
    const notified = !!(mine && mine.uid === uid);
    if (notified) {
      bot(`Te están entregando ${del.support} (${del.amount}) de ${del.giver} en ${P.place}.\n\nTu código LLEGÓ es ${del.otp}.\nDíselo solo a quien te entrega, en este momento. Es tu confirmación.\n\nLlegó nunca te pide dinero ni te envía links.`);
      S.unread = true;
    }
    P.result = { kind: 'code', id, uid, notified };
    P.ced = '';
    touch(); render();
    toast(notified ? `Le llegó el código LLEGÓ a ${first(p.name)}` : 'Le llegó el código por SMS', notified ? ['Ver chat', 'comerciante'] : null);
  }
  function closeDelivery(ok) {
    const P = S.point, R = P.result, del = R && S.deliveries.find(x => x.id === R.id);
    if (!del) return;
    const off = del.offer ? S.offers.find(o => o.id === del.offer) : null;
    const mineNow = R.notified;
    mirror(del, ok ? 'confirmar' : 'sin-confirmar', ok ? { codigo: del.otp } : undefined);
    if (ok) {
      del.confirm = 'si';
      if (off) { off.stage = 4; off.hist.push({ s: 4, date: today() }); const nd = S.needs.find(x => x.id === off.need); if (nd) nd.status = 'cubierta'; }
      step('consulta');
      if (mineNow) {
        bot(`Quedó confirmada tu entrega. Constancia ${del.code}.${off ? `\nLe contamos a ${off.donor} que te llegó, sin decirle quién eres.` : ''}\n\nUna pregunta (te la volveremos a hacer en 15 días): ¿ya volviste a vender?\n1 · Sí\n2 · A medias\n3 · Todavía no`);
        S.chat.stage = 'reopen'; S.chat.pending = del.id; S.unread = true;
      }
    } else if (mineNow) {
      bot(`Se registró una entrega a tu nombre sin tu código: ${del.support}, ${fdate(del.date)}, constancia ${del.code}.\nSi no te llegó, responde 6 y queda en disputa.`);
      S.unread = true;
    }
    P.result = { kind: 'done', id: del.id, uid: R.uid, notified: mineNow };
    touch(); render();
    toast(ok ? 'Entrega confirmada con código LLEGÓ' : 'Entrega registrada sin confirmar');
  }

  // ---------- vista de coordinación ----------
  const CTABS = [['anomalias', 'Anomalías', 'c-anomalias'], ['verificar', 'Evidencias', 'c-verificar'], ['sinapoyo', 'Sin apoyo', 'c-sinapoyo'], ['alertas', 'Alertas', 'c-reportes'], ['registro', 'Registro único', 'c-listas', 'c-revisar'], ['aportes', 'Aportes', 'c-aportes'], ['calidad', 'Calidad y auditoría', 'c-calidad', 'c-regla'], ['analitica', 'Analítica', 'c-analitica'], ['programas', 'Programas', 'c-programas']];
  function coord() {
    const html = coordAll();
    const show = (CTABS.find(t => t[0] === S.ctab) || CTABS[0]).slice(2);
    return html.replace(/<section class="band( soft)?" id="(c-[a-z]+)">/g, (m, soft, id) => `<section class="band${show.indexOf(id) === 1 ? ' soft' : ''}" id="${id}"${show.includes(id) ? '' : ' hidden'}>`);
  }
  // Analítica de la API: en ClickHouse Cloud si está configurado, o calculada en memoria.
  let ANA = null, anaPending = false, anaError = null;
  function loadAnalytics() {
    if (!API.ok || anaPending || anaError) return;
    anaPending = true;
    // Si falla se guarda el error y no se vuelve a pedir hasta que el usuario regrese a la pestaña.
    const fin = (j, err) => { ANA = j; anaError = err; anaPending = false; if (view() === 'coordinacion' && S.ctab === 'analitica') keepY(() => {}); };
    apiFetch('api/funcionarios/analitica').then(async r => { if (!r.ok) { let m = 'HTTP ' + r.status; try { m = (await r.json()).error || m; } catch { /* sin cuerpo */ } return fin(null, m); } fin(await r.json(), null); }).catch(e => fin(null, e && e.message ? e.message : 'sin conexión'));
  }
  function analyticsSec() {
    if (!API.ok) return `<section class="band" id="c-analitica"><div class="wrap"><div class="sechead"><h2>Analítica</h2><p class="muted">Necesita la API: abre la página desde <code>docker compose up</code>.</p></div></div></section>`;
    if (!ANA && anaError) return `<section class="band" id="c-analitica"><div class="wrap"><p class="muted" role="alert">No se pudo cargar la analítica: ${esc(anaError)}. Sal de esta pestaña y vuelve a entrar para reintentar.</p></div></section>`;
    if (!ANA) { loadAnalytics(); return `<section class="band" id="c-analitica"><div class="wrap"><p class="muted">Cargando analítica…</p></div></section>`; }
    const motor = ANA.motor === 'clickhouse' ? 'Calculado en ClickHouse Cloud sobre todos los eventos' : `Calculado en memoria${ANA.error_clickhouse ? ' (ClickHouse no respondió)' : ' (ClickHouse no está configurado)'}`;
    const pct = (a, b) => (b ? Math.round(a / b * 100) : 0);
    const cop = v => '$' + Math.round(Number(v) / 1e6).toLocaleString('es-CO') + ' M';
    const pc = ANA.por_ciudad || [], pf = ANA.por_fuente || [], cv = ANA.contratado_vs_confirmado || [];
    const maxF = Math.max(1, ...pf.map(x => Number(x.entregas)));
    return `<section class="band" id="c-analitica"><div class="wrap">
      <div class="sechead"><h2>Lo contratado, lo entregado y lo confirmado</h2><p class="muted">${motor}. Sin cédulas ni nombres: cada persona es un código irreversible.</p></div>
      <div class="two">
        <div><h3>Por ciudad</h3>${pc.map(x => `<div class="erow"><div class="ehead"><b>${esc(x.ciudad)}</b><span class="epct">${pct(Number(x.confirmadas), Number(x.entregas))} %<small> confirmado</small></span></div><small class="emeta">${num(Number(x.entregas))} entregas · ${num(Number(x.confirmadas))} confirmadas · ${num(Number(x.disputas))} en disputa · ${num(Number(x.duplicados_evitados))} duplicados evitados · ${cop(x.valor_confirmado)} confirmados de ${cop(x.valor_entregado)}</small></div>`).join('')}
        <h3 style="margin-top:20px">Contratado en SECOP frente a confirmado en Llegó</h3>${cv.map(x => `<div class="erow"><div class="ehead"><b>${esc(x.ciudad)}</b><span class="epct">${cop(x.contratado)}<small> contratado</small></span></div><small class="emeta">${cop(x.confirmado)} confirmados con código LLEGÓ (datos de prueba)</small></div>`).join('') || '<p class="muted">Sin contratos cargados.</p>'}</div>
        <div><h3>Por fuente (10 entregas o más)</h3>${pf.map(x => `<div class="erow"><div class="ehead"><b>${esc(x.fuente)}</b><span class="epct">${String(x.pct_confirmado).replace('.', ',')} %<small> confirmado</small></span></div><div class="bar" style="width:${Math.max(4, Number(x.entregas) / maxF * 100)}%"><i class="c" style="width:${Number(x.pct_confirmado)}%"></i><i class="r" style="width:${100 - Number(x.pct_confirmado)}%"></i></div><small class="emeta">${num(Number(x.entregas))} entregas</small></div>`).join('')}</div>
      </div>
      <p class="small muted">Contratos: SECOP II (datos.gov.co). Entregas y confirmaciones: datos sintéticos del prototipo.${ANA.envio && ANA.envio.modo === 'clickhouse' ? ` Eventos enviados a ClickHouse: ${num(ANA.envio.enviados)}.` : ''} <button class="linkbtn" data-act="anareload">Actualizar</button></p>
    </div></section>`;
  }
  function coordAll() {
    const d = data();
    const bySource = {};
    S.records.forEach(r => (bySource[r.source] = (bySource[r.source] || 0) + 1));
    const maxS = Math.max(...Object.values(bySource));
    const multi = d.persons.filter(p => p.records.length > 1);
    const recs = Object.fromEntries(S.records.map(r => [r.rid, r]));
    const examples = d.merged.filter(m => m.why !== 'Misma cédula').slice(0, 6);
    const channel = S.records.filter(r => C.SOURCES[r.source]?.kind === 'canal').slice().reverse();
    const open = S.reports.filter(r => r.status !== 'Resuelto').length;
    const stale = S.offers.filter(o => o.stage < 3 && daysSince(o.hist[o.hist.length - 1].date) > 2);
    const dups = S.events.filter(e => e.type === 'duplicado');
    const dispN = d.dels.filter(x => x.confirm === 'disputa' && x.status !== 'anulada').length;
    const pendN = S.needs.filter(n => n.status === 'verificar').length;
    const toValidate = channel.filter(r => { const p = personOfRid(r.rid); return p && p.sources.length === 1 && !r.valid; });
    return `<section class="band"><div class="wrap">
      <h1>Un solo registro para las tres ciudades</h1>
      <p class="ctx">Vista de funcionarios públicos · solo por web, con usuario institucional y bitácora</p>
      <p class="lead">Cruza los censos de las alcaldías, las listas de fundaciones y las inscripciones por WhatsApp. La llave es la cédula, con tolerancia a errores de digitación.</p>
      <div class="kpis">
        <div><b>${num(S.records.length)}</b><span>registros en las listas</span></div>
        <div class="hl"><b>${num(d.persons.length)}</b><span>personas únicas</span></div>
        <div><b>${num(multi.length)}</b><span>estaban en más de una lista</span></div>
        <div><b>${num(d.review.length)}</b><span>casos por revisar</span></div>
        <div><b>${num(open + dups.length + stale.length + dispN)}</b><span>alertas abiertas</span></div>
        <div><b>${num(pendN)}</b><span>necesidades por verificar</span></div>
      </div>
    </div></section>
    <nav class="subnav" role="tablist" aria-label="Secciones de funcionarios">${CTABS.map(([k, t, ...ids]) => { const n = { anomalias: anomalyItems().filter(x => !S.dismissed.includes(x.id) && x.severidad === 'alta').length, verificar: pendN, alertas: open + dups.length + stale.length + dispN, registro: d.review.length }[k]; return `<button role="tab" data-act="ctab" data-k="${k}" aria-selected="${S.ctab === k}" aria-pressed="${S.ctab === k}">${t}${n ? ` <span class="cnt">${n}</span>` : ''}</button>`; }).join('')}</nav>
    <section class="band" id="c-listas"><div class="wrap two">
      <div><h2>Listas que se cruzan</h2>${Object.entries(bySource).map(([s, n]) => `<div class="srow"><span>${esc(s)}</span><b>${n}</b><div class="bar"><i style="width:${n / maxS * 100}%"></i></div></div>`).join('')}
        <h3 style="margin-top:28px">Últimas inscripciones por canal</h3>${channel.length ? `<ul class="list">${channel.slice(0, 5).map(r => { const p = personOfRid(r.rid); return `<li>${ico(r.source.includes('WhatsApp') ? 'chat' : 'box')}<div><b>${esc(r.name)}</b><small>${esc(r.city)} · ${esc(r.zone)} · ${esc(r.source)}</small></div>${p && p.sources.length > 1 ? '<span class="tag info">Ya estaba en otra lista</span>' : r.valid ? '<span class="tag ok">Validada</span>' : `${(s => s.status === 'DECEASED' ? '<span class="tag bad">Registraduría: fallecida</span>' : !s.found ? '<span class="tag warn">Registraduría: no existe</span>' : '<span class="tag ok">Registraduría: vigente</span>')(A.simularRegistraduria(r.id))}<button class="btn ghost sm" data-act="validate" data-r="${esc(r.rid)}">Validar</button>`}</li>`; }).join('')}</ul>${toValidate.length ? `<p class="muted small">Quien no aparece en ningún censo se valida con la alcaldía antes de recibir un apoyo público.</p>` : ''}` : '<p class="muted">Aún no hay inscripciones por WhatsApp en esta demo.</p>'}
        <h3 style="margin-top:28px">Cruzar una lista nueva</h3>
        <p class="muted small">Pega la lista de una fundación o de otra entidad (cédula, nombre, ciudad, sector, qué vende). Se cruza con todo el registro en el momento.</p>
        <form data-form="csv" style="display:grid;gap:10px"><label class="sr" for="csvin">Lista en CSV</label><textarea id="csvin" name="csv" rows="5" class="mono" style="font-size:14px">${esc(csvSample())}</textarea><div class="row"><button class="btn sm">${ico('merge', 18)} Cruzar con el registro</button>${S.imported ? `<span class="muted small">Has cruzado ${S.imported} registros en esta demo.</span>` : ''}</div></form>
      </div>
      <div><h2>Errores que el cruce encontró</h2><p class="muted">Los dígitos resaltados son los que cambian entre una lista y otra.</p>
        <div class="scroll"><table class="stack"><thead><tr><th>Lista A</th><th>Lista B</th><th>Por qué es la misma persona</th></tr></thead><tbody>${examples.map(m => { const a = recs[m.a], b = recs[m.b]; return `<tr><td><b>${esc(a.name)}</b><br><small class="mono">${diffId(a.id, b.id)}</small><br><small>${esc(a.source)}</small></td><td><b>${esc(b.name)}</b><br><small class="mono">${diffId(b.id, a.id)}</small><br><small>${esc(b.source)}</small></td><td>${esc(m.why)}</td></tr>`; }).join('')}</tbody></table></div>
      </div>
    </div></section>
    ${anomSec()}${verifySec()}${waitingSec()}${analyticsSec()}${programsSec()}
    <section class="band soft" id="c-revisar"><div class="wrap">
      <div class="sechead"><h2>Lo dudoso no se une solo: lo decide una persona</h2><p class="muted">Cédulas casi iguales con nombres parecidos. El sistema no adivina.</p></div>
      ${d.review.length ? d.review.slice(0, 6).map(x => { const a = recs[x.a], b = recs[x.b]; return `<div class="pair"><div><b>${esc(a.name)}</b><small class="mono">${diffId(a.id, b.id)}</small><small>${esc(a.source)} · ${esc(a.city)}</small></div><div><b>${esc(b.name)}</b><small class="mono">${diffId(b.id, a.id)}</small><small>${esc(b.source)} · ${esc(b.city)}</small></div><p class="muted">${esc(x.why)}</p><div class="row"><button class="btn sm" data-act="decide" data-a="${x.a}" data-b="${x.b}" data-same="1">${ico('merge', 18)} Es la misma persona</button><button class="btn ghost sm" data-act="decide" data-a="${x.a}" data-b="${x.b}" data-same="0">Son personas distintas</button></div></div>`; }).join('') : `<div class="note">${ico('check')}<span>No hay casos pendientes.</span></div>`}
    </div></section>
    <section class="band" id="c-reportes"><div class="wrap">
      <div class="sechead"><h2>Alertas de duplicidad e irregularidades</h2><p class="muted">Las alertas de entregas dobles salen del registro único. Los reportes llegan del WhatsApp, de la página pública o cuando un comerciante responde que no recibió. Solo los funcionarios ven el texto.</p></div>
      ${dups.length ? `<h3>Entregas dobles evitadas</h3><ul class="list" style="margin-bottom:24px">${dups.slice(0, 6).map(e => `<li>${ico('shield')}<div><b>Se intentó entregar ${esc(SUP_ART[e.support] || 'un apoyo')} a alguien que ya lo tenía</b><small>${esc(e.city)} · ${when(e.date)}</small></div><span class="tag ok">Evitada</span></li>`).join('')}</ul>` : ''}
      ${disputeList()}${auditAlerts()}
      <h3>Reportes ciudadanos</h3>${reportsByZone()}
      ${S.reports.length ? S.reports.map(r => `<article class="rep"><header><b>${esc(r.code)}</b><span class="tag ${r.status === 'Resuelto' ? 'ok' : r.status === 'Recibido' ? 'warn' : 'info'}">${esc(r.status)}</span><span class="muted small">${esc(r.category)} · ${esc(r.city)} · ${esc(r.source)} · ${fdate(r.date)}</span></header>${r.text ? `<p style="margin:0">${esc(r.text)}</p>` : ''}${r.status !== 'Resuelto' ? `<div class="row"><button class="btn ghost sm" data-act="advance" data-id="${esc(r.id)}">Pasar a «${RSTATES[RSTATES.indexOf(r.status) + 1]}»</button></div>` : ''}</article>`).join('') : `<p class="muted">Aún no hay reportes. Prueba «Reportar algo raro» en la página pública o la opción 4 del WhatsApp.</p>`}
    </div></section>
    <section class="band soft" id="c-aportes"><div class="wrap">
      <div class="sechead"><h2>Aportes de fuentes privadas</h2><p class="muted">Cada aporte se sigue desde que se declara hasta que quien lo recibe confirma. Si un paso tarda más de 48 horas, sale como alerta.</p></div>
      <div class="kpis">${STAGE_SHORT.map((st, i) => `<div><b>${S.offers.filter(o => o.stage === i).length}</b><span>${st.toLowerCase()}</span></div>`).join('')}</div>
      ${stale.length ? `<h3>Detenidos más de 48 horas</h3><ul class="lg">${stale.map(o => `<li><header><b>${esc(o.label)}</b><span class="tag bad">${daysSince(o.hist[o.hist.length - 1].date)} días en «${STAGE_SHORT[o.stage].toLowerCase()}»</span></header><small class="muted">${esc(o.donor)} · ${esc(o.city)} · ${esc(o.code)}</small></li>`).join('')}</ul>` : `<div class="note">${ico('check')}<span>No hay aportes detenidos.</span></div>`}
    </div></section>
    <section class="band" id="c-calidad"><div class="wrap">${validador()}</div></section>
    <section class="band soft" id="c-regla"><div class="wrap two">
      <div><h2>Regla de duplicidad</h2><p class="muted">La entidad decide qué cuenta como recibir doble. El sistema aplica la misma regla en las tres ciudades.</p>
        <div class="seg" role="group" aria-label="Regla de duplicidad"><button data-act="rule" data-r="same" aria-pressed="${S.rule === 'same'}">El mismo tipo de apoyo</button><button data-act="rule" data-r="any" aria-pressed="${S.rule === 'any'}">Cualquier apoyo</button></div>
        <p>${S.rule === 'same' ? 'Una persona puede recibir un kit de una entidad y capital semilla de otra, pero no dos kits.' : 'Una persona solo puede recibir un apoyo, venga de donde venga.'}</p></div>
      <div><h2>Auditoría de consultas</h2><p class="muted">Cada vez que una fuente consulta una cédula queda registrado quién, dónde y cuándo. Solo un funcionario puede cambiar el celular de un comerciante.</p>
        ${S.access.length ? `<ul class="list">${S.access.slice(0, 8).map(a => `<li>${ico('search')}<div><b class="mono">${esc(a.ced)}</b><small>${esc(a.who)} · ${esc(a.place)} · ${hhmm(a.ts)}</small></div><span class="tag info">${esc(a.res)}</span></li>`).join('')}</ul>` : '<p class="muted">Aún no hay consultas.</p>'}</div>
    </div></section>`;
  }
  // ---------- anomalías y programas ----------
  const allPrograms = () => [...C.PROGRAMS, ...(S.programs || [])];
  const activeProgram = () => allPrograms().find(p => p.estado === 'Activo') || C.PROGRAMS[0];
  function anomalyItems() {
    const d = data();
    return A.detectar({ persons: d.persons, records: S.records, deliveries: d.dels, access: S.access, reports: S.reports, review: d.review, programa: activeProgram() });
  }
  const SEV_TXT = { alta: ['bad', 'Alta'], media: ['warn', 'Media'], baja: ['info', 'Baja'] };
  function anomSec() {
    const all = anomalyItems();
    const items = all.filter(x => !S.dismissed.includes(x.id));
    const R = A.resumen(items), gold = A.evaluarCasos(all, S.golden || [], data().ridToUid);
    const V = S.vres;
    return `<section class="band" id="c-anomalias"><div class="wrap">
      <div class="sechead"><h2>El sistema revisa todo; una persona decide</h2><p class="muted">Cada noche y con cada entrega, Llegó busca patrones que una persona no alcanza a ver en miles de registros. No sanciona a nadie: explica por qué algo es raro y qué revisar. Solo una cédula cancelada por muerte se bloquea sola.</p></div>
      <div class="kpis"><div class="hl"><b>${R.total}</b><span>casos por revisar</span></div><div><b>${R.alta}</b><span>riesgo alto</span></div><div><b>${R.media}</b><span>riesgo medio</span></div><div><b>${R.baja}</b><span>riesgo bajo</span></div><div><b>${gold.detectados}/${gold.esperados}</b><span>del caso dorado detectado</span></div></div>
      <div class="two" style="margin-top:22px">
        <div><h3>Cola por riesgo</h3>${items.length ? `<ul class="lg">${items.slice(0, 12).map(x => `<li class="anom"><header><span class="score s-${x.severidad}">${x.puntaje}</span><b>${esc(x.titulo)}</b><span class="tag ${SEV_TXT[x.severidad][0]}">${SEV_TXT[x.severidad][1]}</span>${x.bloquea ? '<span class="tag bad">Bloqueada</span>' : ''}</header><p>${esc(x.explicacion)}</p><p class="muted small">${ico('check', 16)} ${esc(x.accion)}</p><button class="btn ghost sm" data-act="dismiss" data-id="${esc(x.id)}">Ya lo revisé</button></li>`).join('')}</ul>` : '<p class="muted">No hay casos pendientes.</p>'}
          ${S.dismissed.length ? `<button class="linkbtn" data-act="undismiss">Mostrar ${S.dismissed.length} revisado${S.dismissed.length > 1 ? 's' : ''}</button>` : ''}</div>
        <div><h3>Verificar una cédula en la Registraduría</h3><p class="muted small">Vía Croma, aliado del evento: dice si la cédula existe y si está vigente o cancelada por muerte. Solo se guarda el resultado.</p>
          <form class="ced" data-form="vced"><label class="sr" for="vcedin">Cédula</label><input id="vcedin" name="ced" inputmode="numeric" autocomplete="off" placeholder="Solo números"><button class="btn">${ico('shield')} Verificar</button></form>
          <p class="try">Para probar: <button data-act="vtryced" data-c="9555000111">Una cédula de prueba fallecida</button></p>
          ${V ? `<div class="result ${V.estado === 'vigente' ? 'ok' : V.estado === 'por_confirmar' ? 'warn' : 'bad'}" style="padding:16px"><h3 style="margin:0 0 4px">${esc({ vigente: 'Vigente', fallecida: 'Cancelada por muerte', no_encontrada: 'No existe en la Registraduría', por_confirmar: 'Por confirmar: Croma no respondió', invalida: 'Cédula no válida' }[V.estado] || V.estado)}</h3><p class="muted small" style="margin:0">${esc(V.ced)} · ${esc(V.fuente)}</p></div>` : ''}
          <p class="note" style="margin-top:14px">${ico('lock', 18)}<span>${API.croma === 'real' ? 'Conectado a Croma con la llave del equipo.' : 'Modo simulado: con datos ficticios no se consulta la Registraduría real. Con la llave de Croma en el servidor, la misma pantalla consulta en vivo.'}</span></p>
          <h3 style="margin-top:24px">Qué revisa</h3><ul class="evlist">${['Cédulas canceladas por muerte o inexistentes (Registraduría)', 'Una cédula con dos nombres distintos', 'El mismo apoyo entregado dos veces', 'Fuentes con confirmación muy por debajo del resto', 'Muchas entregas en un lugar el mismo día', 'Entregas fuera del territorio del programa', 'Consultas de cédulas sin entregas', 'Inscripciones en lote y reportes concentrados'].map(t => `<li>${ico('check', 16)} ${t}</li>`).join('')}</ul></div>
      </div>
    </div></section>`;
  }
  function programsSec() {
    return `<section class="band" id="c-programas"><div class="wrap two">
      <div><h2>Un programa, cualquier emergencia</h2><p class="muted">El sismo es el primer programa. El mismo registro, la consulta, el código LLEGÓ, las anomalías y el tablero sirven para una ola invernal, un incendio o un programa social.</p>
        <ul class="lg">${allPrograms().map(p => `<li><header><b>${esc(p.nombre)}</b><span class="tag ${p.estado === 'Activo' ? 'ok' : 'info'}">${esc(p.estado)}</span></header><small class="muted">${esc(p.tipo)} · ${esc(p.poblacion)} · ${esc(p.territorios.join(', '))}</small><small class="muted">Apoyos: ${esc(p.apoyos.join(', '))} · Regla: ${p.regla === 'any' ? 'un solo apoyo por persona' : 'no repetir el mismo tipo'} · Corte: ${fdate(p.corte)}</small></li>`).join('')}</ul></div>
      <div><h3>Configurar un programa nuevo</h3>
        <form data-form="program" class="db" style="padding:0">
          <label for="pgn">Nombre<input id="pgn" name="nombre" required maxlength="120" placeholder="Por ejemplo: Incendios forestales Huila 2027"></label>
          <label for="pgt">Tipo<select id="pgt" name="tipo"><option>Emergencia</option><option>Programa social</option><option>Subsidio</option></select></label>
          <label for="pgp">Población<input id="pgp" name="poblacion" maxlength="80" placeholder="Hogares damnificados"></label>
          <label for="pgr">Territorios, separados por coma<input id="pgr" name="territorios" required placeholder="Neiva, Pitalito"></label>
          <label for="pga">Tipos de apoyo, separados por coma<input id="pga" name="apoyos" required placeholder="Kit de alimentos, Subsidio de arriendo"></label>
          <label for="pgd">Regla de duplicidad<select id="pgd" name="regla"><option value="same">No repetir el mismo tipo de apoyo</option><option value="any">Un solo apoyo por persona</option></select></label>
          <label for="pgc">Fecha de corte<input id="pgc" name="corte" type="date"></label>
          <button class="btn">${ico('plus')} Crear programa</button>
        </form></div>
    </div></section>`;
  }
  function programsDialog() {
    modal('Llegó sirve para cualquier programa', `<p style="margin-top:0">El mismo sistema se configura para otra emergencia o un programa social: territorio, población, tipos de apoyo, regla de duplicidad y fecha de corte.</p><ul class="lg">${allPrograms().map(p => `<li><header><b>${esc(p.nombre)}</b><span class="tag ${p.estado === 'Activo' ? 'ok' : 'info'}">${esc(p.estado)}</span></header><small class="muted">${esc(p.poblacion)} · ${esc(p.territorios.join(', '))}</small></li>`).join('')}</ul><button class="btn" data-act="close">Entendido</button>`);
  }
  async function verifyCed(ced) {
    const c = C.digits(ced);
    let v;
    if (API.ok) { try { const r = await apiFetch('api/funcionarios/verificar-cedula', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cedula: c }) }); v = await r.json(); } catch { v = null; } }
    if (!v || v.error) { const s = A.simularRegistraduria(c); v = { estado: c.length < 6 || c.length > 10 ? 'invalida' : !s.found ? 'no_encontrada' : s.status === 'DECEASED' ? 'fallecida' : 'vigente', fuente: 'Registraduría (simulada)' }; }
    S.vres = { ...v, ced: mask(c) };
    save(); render();
  }
  function verifySec() {
    const pend = S.needs.filter(n => n.status === 'verificar');
    return `<section class="band soft" id="c-verificar"><div class="wrap">
      <div class="sechead"><h2>Necesidades por verificar antes de salir en el muro</h2><p class="muted">Nada sale al público sin evidencia. El funcionario ve la foto y el registro; en el muro solo sale el tipo de negocio, la ciudad, qué necesita y qué evidencia se revisó.</p></div>
      ${pend.length ? `<ul class="lg">${pend.map(n => { const p = personOfRid(n.rid); const ev = (n.evidence || []).map(e => EVID[e]); if (n.photo) ev.push('Foto recibida por WhatsApp (privada)'); if (n.visitAsked) ev.push('Pidió visita: no tiene foto');
        return `<li><header><b>${esc(tradeOf(n.activity))} · ${esc(n.city)}</b><span class="tag warm">Por verificar</span>${n.live ? '<span class="tag info">Nueva</span>' : ''}</header>
          <p style="margin:6px 0">Pide ${esc(n.label)}. ${p ? `Daño declarado: ${esc(p.damage || '')}. Está en: ${p.sources.map(esc).join(' · ')}.` : ''}</p>
          <ul class="evlist">${ev.map(x => `<li>${ico('check', 16)} ${esc(x)}</li>`).join('') || '<li>Sin evidencia todavía</li>'}</ul>
          <div class="row"><button class="btn sm" data-act="vneed" data-n="${esc(n.id)}" data-v="ok">${ico('check', 18)} Verificar y publicar</button><button class="btn ghost sm" data-act="vneed" data-n="${esc(n.id)}" data-v="visita">${ico('pin', 18)} Pedir visita en terreno</button><button class="btn ghost sm" data-act="vneed" data-n="${esc(n.id)}" data-v="no">${ico('x', 18)} Rechazar</button></div></li>`; }).join('')}</ul>` : '<p class="muted">No hay necesidades pendientes de verificar.</p>'}
    </div></section>`;
  }
  function waitingSec() {
    const d = data();
    const conf = new Set(), any = new Set();
    d.dels.forEach(x => { if (x.status === 'anulada' || x.confirm === 'disputa') return; any.add(x.uid); if (x.confirm === 'si') conf.add(x.uid); });
    const LOSS = { 'Perdí mercancía y puesto': 3, 'Perdí el puesto o local': 2, 'Perdí la mercancía': 2, 'Perdí herramientas de trabajo': 1 };
    const wait = p => 20 + (parseInt(p.uid.slice(1), 36) % 90);
    const only = S.waitOnly;
    const list = d.persons.filter(p => inCity(p.city) && !conf.has(p.uid) && (only ? any.has(p.uid) : !any.has(p.uid)))
      .map(p => ({ p, w: wait(p), l: LOSS[p.damage] || 0 })).sort((a, b) => b.w - a.w || b.l - a.l);
    const byZone = {}; list.forEach(x => { const k = x.p.city + ' · ' + x.p.zone; byZone[k] = (byZone[k] || 0) + 1; });
    return `<section class="band" id="c-sinapoyo"><div class="wrap">
      <div class="sechead"><h2>Quiénes siguen sin apoyo</h2><p class="muted">Ordenados por tiempo de espera y por lo que perdieron. El sistema no asigna beneficiarios: esta lista ayuda a que ninguna fuente se olvide de nadie.</p></div>
      <div class="row" style="margin-bottom:14px"><div class="seg" role="group" aria-label="Grupo"><button data-act="waitonly" data-v="" aria-pressed="${!only}">Sin ninguna entrega</button><button data-act="waitonly" data-v="1" aria-pressed="${!!only}">Solo sin confirmar</button></div><span class="muted small">Ciudad: ${esc(S.city)}</span></div>
      <div class="two"><div class="scroll"><table class="stack"><thead><tr><th>Persona</th><th>Ciudad y comuna</th><th>Espera</th><th>Pérdida</th></tr></thead><tbody>${list.slice(0, 10).map(x => `<tr><td><b>${esc(x.p.name)}</b><br><small class="mono">${esc(mask(x.p.id))}</small></td><td>${esc(x.p.city)} · ${esc(x.p.zone)}</td><td>${x.w} días</td><td>${esc(x.p.damage || '—')}</td></tr>`).join('')}</tbody></table></div>
      <div><h3>Por comuna</h3><ul class="list">${Object.entries(byZone).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => `<li>${ico('pin')}<div><b>${esc(k)}</b></div><span class="tag warm">${n}</span></li>`).join('')}</ul><p class="muted small">Total en este grupo: ${num(list.length)}.</p></div></div>
    </div></section>`;
  }
  function disputeList() {
    const ds = data().dels.filter(x => x.confirm === 'disputa' && x.status !== 'anulada' && inCity(x.city));
    return `<h3>Entregas en disputa (${ds.length})</h3>${ds.length ? `<ul class="list" style="margin-bottom:24px">${ds.slice(0, 6).map(x => { const p = personOfRid(x.rid); return `<li>${ico('alert')}<div><b>${esc(x.support)} · ${esc(x.giver)}</b><small>${esc(mask(p?.id || ''))} · ${esc(x.city)} · ${esc(x.place)} · ${fdate(x.date)} · ${esc(x.code)}</small></div><span class="row" style="gap:6px"><button class="btn sm" data-act="dispute" data-d="${esc(x.id)}" data-v="si">Se entregó</button><button class="btn ghost sm" data-act="dispute" data-d="${esc(x.id)}" data-v="anular">No se entregó: anular</button></span></li>`; }).join('')}</ul>` : '<p class="muted">No hay disputas abiertas.</p>'}`;
  }
  function auditAlerts() {
    const by = {};
    S.access.filter(a => Date.now() - a.ts < 864e5).forEach(a => { by[a.who] = (by[a.who] || 0) + 1; });
    const out = Object.entries(by).map(([who, n]) => ({ who, n, dl: S.deliveries.filter(x => x.giver === who && (x.date === today() || !x.historic)).length })).filter(x => x.n >= 6 && x.dl < x.n / 3);
    return out.length ? `<h3>Consultas sin entregas</h3><ul class="list" style="margin-bottom:24px">${out.map(x => `<li>${ico('eye')}<div><b>${esc(x.who)} consultó ${x.n} cédulas en 24 horas y entregó ${x.dl}</b><small>Puede ser alguien buscando datos. Revisa la auditoría.</small></div><span class="tag bad">Revisar</span></li>`).join('')}</ul>` : '';
  }
  function reportsByZone() {
    const g = {}; S.reports.forEach(r => { const k = r.city + (r.zone ? ' · ' + r.zone : ''); g[k] = (g[k] || 0) + 1; });
    const e = Object.entries(g).sort((a, b) => b[1] - a[1]);
    return e.length ? `<p class="muted small" style="margin:0 0 12px">Agrupados por comuna: ${e.slice(0, 6).map(([k, n]) => `<b>${esc(k)}</b> ${n}`).join(' · ')}. Un reporte solo no sanciona a nadie; varios en la misma comuna abren revisión.</p>` : '';
  }
  function csvSample() {
    const d = data(), out = ['cedula,nombre,ciudad,sector,actividad'];
    const ps = d.persons.filter(p => p.sources.length === 1 && C.SOURCES[p.sources[0]]?.kind === 'censo').slice(3, 5);
    if (ps[0]) out.push([ps[0].id, ps[0].name.toUpperCase(), ps[0].city, ps[0].zone, ps[0].activity].join(','));
    if (ps[1]) out.push([C.typoId(C.rng(11), ps[1].id), ps[1].name, ps[1].city, ps[1].zone, ps[1].activity].join(','));
    out.push(['9007770123', 'Luz Marina Ocampo Ríos', 'Pereira', C.ZONES.Pereira[0], 'Frutas y verduras'].join(','));
    return out.join('\n');
  }
  function importCsv(text) {
    const lines = String(text).split(/\r?\n/).map(l => l.trim()).filter(Boolean).filter(l => !/^cedula/i.test(l));
    const before = data().persons.length;
    let n = 0;
    for (const l of lines) {
      const [id, name, city, zone, activity] = l.split(',').map(x => (x || '').trim());
      if (!C.digits(id) || !name) continue;
      const cty = C.CITIES.find(c => C.norm(c) === C.norm(city)) || 'Cali';
      S.records.push({ rid: 'I' + Date.now() + n, source: 'Listado Fundación Reactiva', id: C.digits(id), name, city: cty, zone: zone || 'Sin dato', activity: activity || 'Sin dato', damage: 'Sin dato' });
      n++;
    }
    S.imported += n;
    touch();
    const fresh = data().persons.length - before;
    render();
    toast(`${n} registros cruzados: ${n - fresh} ya estaban en el registro y ${fresh} ${fresh === 1 ? 'es persona nueva' : 'son personas nuevas'}`);
  }
  function runValid(hidden) {
    const seed = hidden ? Math.floor(Math.random() * 1e9) : SEED;
    const t = performance.now();
    const ev = C.evaluate(C.generate(seed));
    const scan = C.privacyScan(publicJson(), S.records);
    const kb = e => (e && (e.encodedBodySize || e.transferSize)) || 0;
    const nav = performance.getEntriesByType('navigation')[0];
    const res = performance.getEntriesByType('resource');
    const isFont = e => /fonts\.(googleapis|gstatic)/.test(e.name);
    const own = (kb(nav) || document.documentElement.outerHTML.length) + res.filter(e => !isFont(e)).reduce((n, e) => n + kb(e), 0);
    const fonts = res.filter(isFont).reduce((n, e) => n + kb(e), 0);
    S.valid = { hidden, seed, ev, scan, own: Math.round(own / 1024), fonts: Math.round(fonts / 1024), ms: Math.round(performance.now() - t), at: Date.now() };
    save();
    if (view() === 'coordinacion') { const el = $('#c-calidad .wrap'); if (el) el.innerHTML = validador(); }
  }
  function validador() {
    const V = S.valid;
    const pct = x => (x * 100).toFixed(1).replace('.', ',') + ' %';
    const rows = V ? [
      ['Uniones correctas (precisión)', pct(V.ev.precision), V.ev.precision >= 0.98, 'Nunca unir a dos personas distintas: mínimo 98 %'],
      ['Duplicados encontrados solos (cobertura)', pct(V.ev.recall), V.ev.recall >= 0.9, 'Mínimo 90 %; el resto pasa a revisión humana'],
      ['Casos enviados a revisión humana', `${V.ev.review}, de ellos ${V.ev.reviewTrue} eran la misma persona`, true, 'Lo dudoso no se une solo'],
      ['Cédulas en los datos públicos', V.scan.cedulas, V.scan.cedulas === 0, 'Debe ser 0'],
      ['Nombres en los datos públicos', V.scan.names, V.scan.names === 0, 'Debe ser 0'],
      ['Grupos de menos de 10 publicados', V.scan.small, V.scan.small === 0, 'Se muestran como «menos de 10»'],
      ['Peso de la página', `${V.own} KB${V.fonts ? ` + ${V.fonts} KB de tipografías` : ''}`, V.own < 300, 'Menos de 300 KB propios, para celulares de gama baja']
    ] : [];
    const ok = rows.every(r => r[2]);
    return `<div class="sechead"><h2>Calidad del cruce, medida con un caso que el sistema nunca vio</h2><div class="row"><button class="btn ghost" data-act="valid" data-h="0">Caso de desarrollo</button><button class="btn" data-act="valid" data-h="1">Correr caso oculto</button></div></div>
      <p class="muted" style="max-width:70ch">Generamos listas ficticias con errores reales de digitación, nombres escritos distinto, homónimos y hermanos con cédulas parecidas. El caso oculto usa una semilla nueva cada vez.</p>
      ${V ? `<div class="verdict ${ok ? 'ok' : 'bad'}"><b>${ok ? 'Todo en verde' : 'Hay pruebas en rojo'}</b><span>${V.hidden ? 'Caso oculto' : 'Caso de desarrollo'} · semilla ${V.seed} · ${V.ev.records} registros de ${V.ev.truePeople} personas · ${V.ms} ms</span></div>
      <div class="scroll"><table class="stack"><thead><tr><th>Prueba</th><th>Resultado</th><th>Estado</th><th>Criterio</th></tr></thead><tbody>${rows.map(r => `<tr><td>${r[0]}</td><td><b>${esc(r[1])}</b></td><td>${r[2] ? `<span class="tag ok">${ico('check', 16)} Pasa</span>` : `<span class="tag bad">${ico('x', 16)} Falla</span>`}</td><td class="muted">${r[3]}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Corriendo la prueba…</p>'}`;
  }

  // ---------- recorrido ----------
  const STEPS = [
    ['reg', 'Un comerciante se inscribe', 'Por WhatsApp, en la vista del comerciante', 'comerciante'],
    ['cruce', 'Queda en un registro único', 'Se cruza con las listas; un funcionario revisa la evidencia', 'coordinacion'],
    ['dona', 'Una fuente de apoyo declara un aporte', 'Toma una necesidad publicada sin nombre', 'punto'],
    ['dup', 'Consulta la cédula antes de entregar', 'La respuesta es solo sí o no', 'punto'],
    ['entrega', 'Se registra la entrega', 'Qué, cuánto, cuándo y dónde', 'punto'],
    ['consulta', 'El comerciante confirma: LLEGÓ', 'Dicta su código de un solo uso', 'punto'],
    ['verifica', 'Cualquiera lo verifica', 'En la página pública, sin datos personales', 'inicio']
  ];
  // El último paso abre «Sigue tu apoyo» con la entrega recién hecha (código de la API) o, si no hay, con la de ejemplo.
  function tourVerifica() {
    const mine = S.deliveries.filter(x => x.apiId).slice(-1)[0];
    return mine ? `<button class="btn ghost sm" data-act="ttry" data-code="${esc(mine.code)}">Ir</button>` : `<button class="btn ghost sm" data-act="tejemplo">Ir</button>`;
  }
  const pasoBtn = (s, cls, txt) => s[0] === 'verifica' && API.ok ? tourVerifica().replace('btn ghost sm', cls).replace('>Ir<', `>${txt}<`) : `<button class="${cls}" data-act="goto" data-v="${s[3]}">${txt}</button>`;
  // Recorrido guiado: dice qué hacer en cada paso con palabras sencillas, lleva a la pantalla y resalta dónde.
  // [pantalla, dónde mirar, qué hacer]. Mismo orden que STEPS.
  const GUIA = [
    ['comerciante', '#msgs', 'Toca «Hola» en el chat y responde como si tuvieras un negocio. Usa una cédula inventada, nunca una real.'],
    ['coordinacion', '#view section', 'Así lo ve un funcionario: cada persona aparece una sola vez, aunque esté en varias listas. Aquí solo hay que mirar.'],
    ['punto', '#p-donar', 'Una empresa o fundación elige una necesidad y declara qué va a aportar. Toca una necesidad para probarlo.'],
    ['punto', 'form[data-form=lookup]', 'Antes de entregar se consulta la cédula. Toca «Alguien que ya recibió», debajo del número: Llegó responde solo sí o no.'],
    ['punto', 'form[data-form=lookup]', 'Ahora toca «Alguien que aún no ha recibido» y después «Entregar y pedir el código».'],
    ['punto', 'form[data-form=otp]', 'El comerciante dicta su código de 4 números. En esta demo aparece debajo: tócalo y confirma.'],
    ['inicio', '#s-sigue', 'Cualquier persona puede seguir el apoyo. Toca «Probar con un apoyo de ejemplo» y mira cada paso, sin nombres ni cédulas.']
  ];
  let guiaVisto = '';
  function guiaIr(n) {
    S.guia = 'on'; S.guiaN = Math.max(0, Math.min(STEPS.length - 1, n)); tourOpen = false; guiaVisto = ''; save();
    const v = GUIA[S.guiaN][0];
    if (view() === v) render(); else go(v);
  }
  // Barra de entrada: la primera vez invita al recorrido; después guía paso a paso.
  function renderGuia(done) {
    const g = $('#guia');
    document.querySelectorAll('.foco').forEach(x => x.classList.remove('foco'));
    const modo = tourOpen || S.guia === 'off' ? '' : !S.guia ? (done ? '' : 'hola') : S.guia;
    g.hidden = !modo; document.body.classList.toggle('conguia', !!modo);
    if (!modo) return;
    if (modo === 'hola') { g.innerHTML = `<img class="mascota mav" src="mascota-saludo.webp" alt="" aria-hidden="true" width="48" height="48" decoding="async"><div class="gtxt"><b>¿Primera vez? Recorrido de 3 minutos</b></div><div class="gbtn"><button class="btn sun sm" data-act="guiaon">Empezar el recorrido</button><button class="linkbtn" data-act="guiaoff">Ahora no</button></div>`; return; }
    if (modo === 'fin') { g.innerHTML = `<img class="mascota mav" src="mascota-saludo.webp" alt="" aria-hidden="true" width="48" height="48" decoding="async"><div class="gtxt"><b>${ico('check', 18)} Eso es Llegó</b><span>Un apoyo se sigue de principio a fin, nadie recibe dos veces y cualquiera puede comprobarlo sin ver datos personales. Hoy es el sismo; sirve igual para la próxima emergencia en Colombia.</span></div><div class="gbtn"><button class="btn sun sm" data-act="jump" data-to="s-prueba">Ahora intenta hacer trampa</button><button class="linkbtn" data-act="guiaoff">Cerrar</button></div>`; return; }
    const n = Math.max(0, Math.min(STEPS.length - 1, S.guiaN || 0)), st = STEPS[n], gu = GUIA[n];
    const hecho = !!S.steps[st[0]], aqui = gu[0] === view() || (n === 6 && view() === 'apoyo');
    g.innerHTML = `<img class="mascota mav" src="mascota-saludo.webp" alt="" aria-hidden="true" width="48" height="48" decoding="async"><ol class="gdots" aria-hidden="true">${STEPS.map((x, i) => `<li class="${i === n ? 'now' : ''} ${S.steps[x[0]] ? 'done' : ''}"></li>`).join('')}</ol>
      <div class="gtxt"><b><small>Paso ${n + 1} de ${STEPS.length}</small> ${st[1]}${hecho ? ` <em>${ico('check', 16)} Hecho</em>` : ''}</b><span>${gu[2]}</span></div>
      <div class="gbtn">${aqui ? '' : `<button class="btn sun sm" data-act="guiair" data-n="${n}">Llévame ahí</button>`}${n ? `<button class="linkbtn" data-act="guiair" data-n="${n - 1}">Atrás</button>` : ''}${n < STEPS.length - 1 ? `<button class="btn ${aqui ? 'sun' : 'line'} sm" data-act="guiair" data-n="${n + 1}">Siguiente</button>` : `<button class="btn ${aqui ? 'sun' : 'line'} sm" data-act="guiafin">Terminar</button>`}<button class="x" data-act="guiaoff" aria-label="Cerrar el recorrido guiado">${ico('x', 18)}</button></div>`;
    // Resalta dónde mirar; solo se desplaza hasta ahí al llegar al paso, no en cada repintado.
    const t = aqui && (document.querySelector(gu[1]) || (n === 5 && document.querySelector('form[data-form=lookup]')));
    if (t) { t.classList.add('foco'); const k = n + view(); if (guiaVisto !== k) { guiaVisto = k; setTimeout(() => t.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }), 60); } }
  }
  function renderTour() {
    const done = STEPS.filter(s => S.steps[s[0]]).length;
    renderGuia(done);
    $('#tourn').textContent = `${done}/${STEPS.length}`;
    $('#tourbtn').setAttribute('aria-expanded', String(tourOpen));
    const t = $('#tour');
    t.hidden = !tourOpen;
    if (!tourOpen) return;
    t.innerHTML = `<header><h2>Recorrido de la demo</h2><button class="x" data-act="tour" aria-label="Cerrar el recorrido">${ico('x')}</button></header>
      <p class="muted small" style="margin:0">Sigue un apoyo de punta a punta: desde que el comerciante pide hasta que confirma. Cada paso se marca solo.</p>
      <ol>${STEPS.map((s, i) => `<li class="${S.steps[s[0]] ? 'done' : ''}"><i>${S.steps[s[0]] ? ico('check', 18) : i + 1}</i><div><b>${s[1]}</b><small>${s[2]}</small></div>${s[0] === 'verifica' && API.ok ? tourVerifica() : `<button class="btn ghost sm" data-act="goto" data-v="${s[3]}">Ir</button>`}</li>`).join('')}</ol>
      <button class="linkbtn" data-act="reset">Reiniciar la demo</button>`;
  }

  // ---------- diálogos y avisos ----------
  function modal(title, body) { $('#mtitle').textContent = title; $('#mbody').innerHTML = body; const m = $('#modal'); if (!m.open) m.showModal(); }
  function closeModal() { const m = $('#modal'); if (m.open) m.close(); }
  function toast(text, action) {
    const el = $('#toast');
    el.innerHTML = `<span>${esc(text)}</span>${action ? `<button data-act="goto" data-v="${action[1]}">${esc(action[0])}</button>` : ''}`;
    el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 4500);
  }
  function enterDialog() {
    const opts = [
      ['inicio', 'globe', 'Ciudadanía', 'Lo que cualquier persona puede ver y reportar, sin registrarse.'],
      ['comerciante', 'chat', 'Soy comerciante', 'Me inscribo por WhatsApp o SMS, pido lo que me falta y sigo mi apoyo.'],
      ['punto', 'heart', 'Soy fuente de apoyo', 'Alcaldía, Gobierno, empresa o donante. Declaro lo que doy y consulto antes de entregar.'],
      ['coordinacion', 'lock', 'Soy funcionario', 'Registro único, alertas de duplicidad, aportes detenidos y reportes. Solo por web.']
    ];
    modal('¿Desde dónde quieres verlo?', `<p class="muted" style="margin:0">Cada persona ve solo lo que necesita. En este prototipo puedes cambiar de vista sin contraseña.</p><div class="roles">${opts.map(o => `<a href="#${o[0]}" data-act="goto" data-v="${o[0]}"><span class="dot${view() === o[0] ? ' new' : ''}">${ico(o[1])}</span><span><b>${o[2]}</b><small>${o[3]}</small></span>${ico('arrow')}</a>`).join('')}</div>`);
  }
  function reportDialog(city) {
    const c = city && C.CITIES.includes(city) ? city : (S.city !== 'Todas' ? S.city : 'Cali');
    modal('Reportar algo raro', `<form data-form="report" class="db" style="padding:0">
      <fieldset class="choice" style="border:0;padding:0;margin:0"><legend style="font-weight:700;margin-bottom:8px">¿Qué pasó?</legend>${CATS.map((x, i) => `<label><input type="radio" name="category" value="${esc(x)}" ${i === 0 ? 'checked autofocus' : ''}>${esc(x)}</label>`).join('')}</fieldset>
      <label for="rcity">Ciudad<select id="rcity" name="city">${C.CITIES.map(x => `<option ${x === c ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label for="rzone">Comuna o sector (opcional)<select id="rzone" name="zone"><option value="">No sé o prefiero no decir</option>${C.CITIES.map(x => `<optgroup label="${x}">${C.ZONES[x].map(z => `<option>${esc(z)}</option>`).join('')}</optgroup>`).join('')}</select></label>
      <label for="rtext">Cuéntanos más (opcional)<textarea id="rtext" name="text" rows="3" maxlength="600" placeholder="Por ejemplo: en la entrega del sábado pidieron cinco mil pesos por el kit."></textarea></label>
      <p class="note" style="margin:0">${ico('lock', 18)}<span>No escribas nombres ni cédulas. Solo los funcionarios leen este texto; en la página pública solo aparecen el tipo de reporte y la ciudad. Un reporte solo nunca sanciona a nadie: se agrupan por comuna.</span></p>
      <button class="btn">Enviar reporte</button>
      <details><summary>¿Dónde denuncio de verdad?</summary>${guide()}</details></form>`);
  }
  function newReport({ city, category, source, text, delivery, zone }) {
    const id = 'R' + (S.reports.length + 1) + 'T' + String(Date.now()).slice(-5);
    const r = { id, code: codeFor(id, 'RP'), city, zone: zone || '', category, source, text, delivery, status: 'Recibido', date: today() };
    S.reports.unshift(r);
    log('reporte', { city, category });
    return r;
  }
  function placeDialog() {
    modal('Punto de entrega', `<form data-form="place" class="db" style="padding:0">
      <label for="pgiver">Fuente de apoyo<select id="pgiver" name="giver" autofocus>${SOURCES_ALL.map(g => `<option ${S.point.giver === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></label>
      <label for="pplace">Lugar de entrega<input id="pplace" name="place" value="${esc(S.point.place)}" required></label>
      <button class="btn">Guardar</button></form>`);
  }
  function quickDialog(ced) {
    modal('Pedir registro en el punto de entrega', `<form data-form="quick" class="db" style="padding:0">
      <label for="qname">Nombre completo<input id="qname" name="name" required autocomplete="off" autofocus></label>
      <label for="qcity">Ciudad<select id="qcity" name="city">${C.CITIES.map(c => `<option ${c === 'Cali' ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      <label for="qzone">Sector<input id="qzone" name="zone" required placeholder="Por ejemplo: Siloé"></label>
      <label for="qact">Qué vende<input id="qact" name="activity" required placeholder="Por ejemplo: frutas"></label>
      <div class="choice"><label for="qok"><input id="qok" type="checkbox" required>La persona autorizó el uso de sus datos (Ley 1581 de 2012)</label></div>
      <input type="hidden" name="ced" value="${esc(ced)}"><button class="btn">Pedir registro y consultar</button></form>`);
  }

  // ---------- rutas ----------
  const ROLE_NAME = { comerciante: 'Comerciante', punto: 'Fuente de apoyo', coordinacion: 'Funcionarios' };
  const ROLE = { comerciante: `${ico('chat', 18)} Comerciante`, punto: `${ico('heart', 18)} Fuente de apoyo`, coordinacion: `${ico('lock', 18)} Funcionarios` };
  const VIEWS = { inicio: pub, comerciante: com, punto, coordinacion: coord, apoyo: apoyoView };
  const view = () => { const h = location.hash.slice(1).split('/')[0]; return VIEWS[h] ? h : 'inicio'; };
  function render() {
    const v = view();
    // «Sigue tu apoyo» es una página pública: conserva la cabecera clara de la portada.
    document.body.dataset.view = v === 'apoyo' ? 'inicio' : v;
    $('#role').innerHTML = ROLE[v] || '';
    const en = $('#enter');
    if (v === 'inicio' || v === 'apoyo') { en.textContent = 'Elegir perfil'; en.removeAttribute('aria-label'); }
    else {
      // En celular el botón dice en qué vista se está (la etiqueta de rol no cabe); en escritorio, «Cambiar de vista».
      en.innerHTML = `<span class="ewide">Cambiar de vista</span><span class="enarrow">${ROLE_NAME[v]}</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`;
      en.setAttribute('aria-label', `Vista actual: ${ROLE_NAME[v]}. Cambiar de vista`);
    }
    $('#view').innerHTML = VIEWS[v]();
    renderTour();
    if (v === 'comerciante') { const m = $('#msgs'); if (m) m.scrollTop = m.scrollHeight; }
    if (v === 'inicio') { privacyLive(); geoMount(); }
    // En pantallas amplias el geovisor se abre solo; en celular se abre al tocarlo, para no gastar datos.
    if (v === 'inicio' && !geo.open && !geo.auto && innerWidth >= 900) { geo.auto = true; setTimeout(() => { if (!lowEnd()) geoAbrir(); }, 800); }
    if (v === 'coordinacion' && !S.valid) setTimeout(() => runValid(false), 30);
  }
  function go(v) {
    closeModal();
    if (view() === v && (location.hash.slice(1) === v || v === 'inicio')) { render(); scrollTo(0, 0); }
    else location.hash = v;
  }
  function onRoute() {
    const v = view();
    if (v === 'inicio' && S.steps.entrega) step('verifica');
    if (v === 'comerciante') S.unread = false;
    bitError = null; anaError = null;
    if (v !== 'apoyo') TRK = null;
    if (v === 'apoyo' && S.steps.entrega) { const c = trkCode(); if (c && S.deliveries.some(x => !x.historic && x.code === c)) step('verifica'); }
    save(); closeModal(); render(); scrollTo(0, 0);
    if (jumpPend) { const id = jumpPend; jumpPend = null; showSection(id); }
  }
  window.addEventListener('hashchange', onRoute);

  // ---------- acciones ----------
  // Baja a una sección de la portada. Desde «Sigue tu apoyo» primero vuelve a la portada; si la sección está plegada, la abre.
  let jumpPend = null;
  const showSection = id => {
    const el = document.getElementById(id); if (!el) return;
    const d = el.closest('details.fold'); if (d && !d.open) { d.open = true; OPEN.add(d.dataset.fold); }
    el.scrollIntoView({ behavior: smooth() });
  };
  function jumpTo(id) { if (view() === 'apoyo') { jumpPend = id; location.hash = 'inicio'; } else showSection(id); }
  const keepY = fn => { const y = scrollY; fn(); render(); scrollTo(0, y); };
  const ACT = {
    enter: enterDialog,
    close: closeModal,
    geoopen: () => geoAbrir(),
    geocapa: el => { geo.capa = el.dataset.k; keepY(() => {}); },
    bitverify: () => verifyLocal(),
    bittamper: () => apiFetch('api/bitacora/demo/alterar', { method: 'POST' }).then(() => { BIT = null; bitLocal = null; keepY(() => {}); }),
    bitrestore: () => apiFetch('api/bitacora/demo/restaurar', { method: 'POST' }).then(() => { BIT = null; bitLocal = null; keepY(() => {}); }),
    anareload: () => { ANA = null; keepY(() => {}); },
    ctab: el => { S.ctab = el.dataset.k; if (S.ctab !== 'analitica') anaError = null; save(); const y = scrollY; render(); const h = document.querySelector('#view > section'); scrollTo(0, Math.min(y, h ? h.offsetTop + h.offsetHeight - 70 : 0)); },
    jump: el => jumpTo(el.dataset.to),
    tejemplo: () => abrirEjemplo(),
    sim: el => correrSim(el.dataset.id || ''),
    guiaon: () => guiaIr(Math.max(0, STEPS.findIndex(x => !S.steps[x[0]]))),
    guiair: el => guiaIr(Number(el.dataset.n)),
    guiafin: () => { S.guia = 'fin'; save(); renderTour(); },
    guiaoff: () => { S.guia = 'off'; save(); renderTour(); },
    ttry: el => { tourOpen = false; location.hash = 'apoyo/' + encodeURIComponent(el.dataset.code); },
    trkverify: () => trkVerify(),
    trkalter: () => trkDemo('alterar'),
    trkrestore: () => trkDemo('restaurar'),
    city: el => keepY(() => { S.city = el.dataset.c; save(); }),
    more: () => keepY(() => { more = !more; }),
    report: el => reportDialog(el.dataset.c),
    copyjson: () => {
      const pre = $('#json'), txt = pre?.textContent || '';
      const fallback = () => { const r = document.createRange(); r.selectNodeContents(pre); getSelection().removeAllRanges(); getSelection().addRange(r); toast('Texto seleccionado: cópialo con el menú o el teclado'); };
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(txt).then(() => toast('Datos abiertos copiados'), fallback); else fallback();
    },
    say: el => say(el.dataset.t),
    voice: () => voice(),
    channel: el => keepY(() => { S.chat.channel = el.dataset.ch; save(); }),
    resetchat: () => keepY(() => { endTyping(); S.chat = { channel: S.chat.channel, msgs: [], stage: 'new', draft: {}, rid: null, pending: null }; ['reg', 'cruce', 'consulta'].forEach(k => delete S.steps[k]); save(); }),
    place: placeDialog,
    support: el => keepY(() => { S.point.support = el.dataset.s; if (S.point.result && S.point.result.kind === 'done') S.point.result = null; save(); }),
    lookup: el => lookup(el.dataset.ced),
    deliver: el => deliver(el.dataset.u),
    vneed: el => { const n = S.needs.find(x => x.id === el.dataset.n); if (!n) return; const v = el.dataset.v;
      if (v === 'ok') { n.status = 'abierta'; if (n.photo && !n.evidence.includes('foto')) n.evidence.push('foto'); if (n.visitAsked && !n.evidence.includes('visita')) n.evidence.push('visita'); if (!n.evidence.some(e => e === 'foto' || e === 'visita')) n.evidence.push('visita'); step('cruce'); if (n.mine) chatNotice(n, `Un funcionario revisó tu evidencia. Tu necesidad ya salió en el muro de Llegó, sin tu nombre: «${tradeOf(n.activity)} en ${n.city} necesita ${n.label}».`); toast('Verificada y publicada en el muro'); }
      else if (v === 'visita') { n.visitAsked = true; n.photo = false; if (n.mine) chatNotice(n, 'Un funcionario pidió visitar tu puesto para confirmar el daño. Te contactaremos para acordar el día.'); toast('Visita en terreno solicitada'); }
      else { n.status = 'rechazada'; if (n.mine) chatNotice(n, 'No pudimos verificar tu necesidad con la evidencia enviada. Sigues en la lista de espera de tu ciudad. Si crees que es un error, escribe 4.'); toast('Necesidad rechazada; no sale en el muro'); }
      touch(); render(); },
    dispute: el => { const x = S.deliveries.find(y => y.id === el.dataset.d); if (!x) return; if (x.apiId) enCola(x.id, () => apiPost('api/funcionarios/disputas/' + x.apiId, { decision: el.dataset.v === 'si' ? 'entregada' : 'anular' })); if (el.dataset.v === 'si') { x.confirm = null; x.resolved = 'entregada'; toast('Disputa cerrada: la entrega vuelve como sin confirmar'); } else { x.status = 'anulada'; toast('Entrega anulada: puede recibir de nuevo'); } S.reports.filter(r => r.delivery === x.id).forEach(r => (r.status = 'Resuelto')); touch(); render(); },
    dismiss: el => keepY(() => { S.dismissed.push(el.dataset.id); save(); }),
    undismiss: el => keepY(() => { S.dismissed = []; save(); }),
    vtryced: el => verifyCed(el.dataset.c),
    programs: () => programsDialog(),
    waitonly: el => { S.waitOnly = !!el.dataset.v; touch(); render(); },
    otptry: el => { const i = $('#otpin'); if (i) { i.value = el.dataset.c; i.focus(); } },
    nocode: () => closeDelivery(false),
    quickreg: el => quickDialog(el.dataset.ced),
    decide: el => { keepY(() => { if (el.dataset.same === '1') S.links.push([el.dataset.a, el.dataset.b]); else S.distinct.push(el.dataset.a + '|' + el.dataset.b); touch(); }); toast(el.dataset.same === '1' ? 'Registros unidos en una sola persona' : 'Marcadas como personas distintas'); },
    advance: el => keepY(() => { const r = S.reports.find(x => x.id === el.dataset.id); if (r) r.status = RSTATES[Math.min(2, RSTATES.indexOf(r.status) + 1)]; touch(); }),
    valid: el => runValid(el.dataset.h === '1'),
    donate: el => donateDialog(el.dataset.n),
    ncity: el => keepY(() => { S.ncity = el.dataset.c; save(); }),
    stage: el => { const o = S.offers.find(x => x.id === el.dataset.o); if (o) { const y = scrollY; advance(o); scrollTo(0, y); } },
    handoff: el => { const o = S.offers.find(x => x.id === el.dataset.o); if (o) { handoff(o); $('#result')?.scrollIntoView({ behavior: smooth(), block: 'center' }); } },
    validate: el => keepY(() => { const r = S.records.find(x => x.rid === el.dataset.r); if (r) r.valid = true; touch(); }),
    speak: () => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(calcResult().text); u.lang = 'es-CO'; speechSynthesis.speak(u); } catch { toast('Este navegador no puede leer en voz alta'); } },
    rule: el => keepY(() => { S.rule = el.dataset.r; if (S.point.result?.kind === 'done') S.point.result = null; touch(); }),
    tour: () => { tourOpen = !tourOpen; renderTour(); },
    goto: el => { tourOpen = false; go(el.dataset.v); },
    reset: () => modal('Reiniciar la demo', `<p style="margin:0">Se borran las inscripciones, entregas, reportes y la conversación de prueba de este navegador.</p><div class="row"><button class="btn" data-act="doreset">Reiniciar</button><button class="btn ghost" data-act="close">Cancelar</button></div>`),
    doreset: () => { try { localStorage.removeItem(KEY); } catch { /* sin almacenamiento */ } S = fresh(); cache = null; rres = null; more = false; tourOpen = false; save(); go('inicio'); toast('Demo reiniciada'); }
  };
  const FORM = {
    chat: f => { const t = f.t.value; f.t.value = ''; say(t); },
    lookup: f => lookup(f.ced.value),
    otp: f => { const R = S.point.result, del = R && S.deliveries.find(x => x.id === R.id); if (!del) return; if (String(f.otp.value).trim() === del.otp) closeDelivery(true); else { R.err = true; render(); } },
    track: f => { const c = cleanCode(f.code.value); if (c) location.hash = 'apoyo/' + encodeURIComponent(c); },
    rcheck: f => keepY(() => { const c = f.code.value.trim().toUpperCase(); rres = { code: c, rep: S.reports.find(x => x.code === c) }; }),
    report: f => {
      const v = Object.fromEntries(new FormData(f));
      const sent = S.reportDay === today() ? S.reportCount || 0 : 0;
      if (sent >= REPORT_LIMIT) { modal('Ya enviaste varios reportes hoy', `<p style="margin:0">Para evitar abusos, cada dispositivo puede enviar hasta ${REPORT_LIMIT} reportes al día. Si es urgente, mira dónde denunciar.</p>${guide()}<button class="btn" data-act="close">Entendido</button>`); return; }
      S.reportDay = today(); S.reportCount = sent + 1;
      const r = newReport({ city: v.city, zone: v.zone, category: v.category, source: 'Página pública', text: v.text });
      if (S.steps.entrega) step('verifica');
      touch();
      keepY(() => { });
      modal('Recibimos tu reporte', `<div class="ticket" style="margin:0"><span class="muted small">Código de seguimiento</span><span class="code">${esc(r.code)}</span><dl><dt>Tipo</dt><dd>${esc(r.category)}</dd><dt>Ciudad</dt><dd>${esc(r.city)}</dd><dt>Estado</dt><dd>${esc(r.status)}</dd></dl></div><p class="muted" style="margin:0">Guárdalo para consultar el estado en la página pública. No guardamos quién lo envió.</p><button class="btn" data-act="close">Listo</button>`);
    },
    csv: f => importCsv(f.csv.value),
    vced: f => verifyCed(f.ced.value),
    program: f => {
      const v = Object.fromEntries(new FormData(f));
      const list = t => String(t || '').split(',').map(x => x.trim()).filter(Boolean);
      const p = { id: 'p' + Date.now(), nombre: v.nombre.trim(), tipo: v.tipo, poblacion: v.poblacion.trim() || 'Por definir', territorios: list(v.territorios), apoyos: list(v.apoyos), regla: v.regla, corte: v.corte || today(), estado: 'Borrador' };
      if (!p.nombre || !p.territorios.length || !p.apoyos.length) return;
      S.programs.push(p); touch(); render(); toast(`Programa «${p.nombre}» creado como borrador`);
      if (API.ok) apiFetch('api/funcionarios/programas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p) }).catch(() => {});
    },
    donate: f => {
      const v = Object.fromEntries(new FormData(f));
      const n = S.needs.find(x => x.id === v.need);
      if (!n || n.status !== 'abierta') { closeModal(); return; }
      const id = 'A' + (S.offers.length + 1) + 'D' + String(Date.now()).slice(-4);
      const o = { id, code: codeFor(id, 'AP'), donor: v.donor, need: n.id, city: n.city, support: n.support, label: n.label, stage: 0, hist: [{ s: 0, date: today() }], live: true };
      S.offers.push(o); n.offer = id; n.status = 'tomada';
      log('aporte', { city: n.city, donor: v.donor, label: n.label, offer: id });
      step('dona');
      chatNotice(n, `Buenas noticias: ${v.donor} tomó lo que pediste (${n.label}). Código del aporte: ${o.code}.\nTe aviso cuando vaya en camino.`);
      if (!myOffers().some(x => x.id === id)) S.point.giver = v.donor;
      touch(); closeModal(); keepY(() => { });
      toast(`Aporte ${o.code} declarado`, view() === 'punto' ? null : ['Seguir el aporte', 'punto']);
    },
    place: f => { const v = Object.fromEntries(new FormData(f)); S.point.giver = v.giver; S.point.place = v.place; save(); closeModal(); render(); },
    quick: f => {
      const v = Object.fromEntries(new FormData(f));
      const rid = 'Q' + Date.now();
      S.records.push({ rid, source: 'Inscripción en punto de entrega', id: v.ced, name: v.name, city: v.city, zone: v.zone, activity: v.activity, damage: 'Sin dato' });
      touch();
      const p = personOfRid(rid);
      log('inscripcion', { city: v.city, newPerson: p.sources.length === 1, channel: 'punto' });
      closeModal(); lookup(v.ced);
    }
  };
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const f = ACT[el.dataset.act];
    if (f) { e.preventDefault(); f(el, e); }
  });
  document.addEventListener('submit', e => {
    const f = FORM[e.target.dataset.form];
    if (f) { e.preventDefault(); f(e.target); }
  });
  document.addEventListener('toggle', e => { if (e.target.classList?.contains('calcwrap')) { S.calcOpen = e.target.open; save(); } }, true);
  document.addEventListener('input', e => {
    const k = e.target.dataset?.calc;
    if (!k) return;
    S.calc[k] = Number(String(e.target.value).replace(/\D/g, '')) || 0;
    save();
    const R = calcResult(), out = $('#calcout');
    if (out) { out.className = 'calcout' + (R.bad ? ' bad' : ''); out.innerHTML = (R.n ? `<b class="n">${R.n} al día</b>` : '') + esc(R.text); }
  });
  $('#modal').addEventListener('click', e => { if (e.target === e.currentTarget) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && tourOpen) { tourOpen = false; renderTour(); } });

  // En táctil, con movimiento reducido, ahorro de datos o equipos modestos no se sigue al cursor.
  const lowEnd = () => matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('(pointer: coarse)').matches
    || !!(navigator.connection && navigator.connection.saveData) || (navigator.hardwareConcurrency || 4) <= 2;
  // El símbolo de la barra superior gira hacia el cursor cuando está cerca (±20°).
  function logoLean() {
    const svg = document.querySelector('.top .logo svg');
    let busy = false;
    window.addEventListener('pointermove', e => {
      if (busy) return; busy = true;
      requestAnimationFrame(() => {
        busy = false;
        const r = svg.getBoundingClientRect();
        if (!r.width) return;
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        const near = Math.hypot(dx, dy) < 260;
        svg.style.setProperty('--rot', near ? `${Math.max(-20, Math.min(20, (dx + dy) / 8)).toFixed(1)}deg` : '0deg');
      });
    }, { passive: true });
  }
  // «La tilde llega»: la animación corre sola con CSS al mostrarse el login; al tocar el logo se repite.
  function initLogo() {
    const box = $('#lmark');
    if (box) box.addEventListener('click', () => {
      box.classList.add('off'); void box.offsetWidth; box.classList.remove('off');
    });
    if (!lowEnd()) logoLean();
  }

  // Accesibilidad: letra más grande, más contraste, sin animaciones y lectura en voz alta (voz del
  // navegador, sin costo ni red). Discreto: un botón en la cabecera; se guarda en este celular.
  (function accesibilidad() {
    const btn = $('#a11yb'), panel = $('#a11y'), root = document.documentElement, KEY_A = 'llego-a11y';
    if (!btn || !panel) return;
    const guardar = () => { try { localStorage.setItem(KEY_A, JSON.stringify(['big', 'hc', 'calm'].filter(k => root.classList.contains(k)))); } catch { /* sin almacenamiento */ } };
    const abrir = on => { panel.hidden = !on; btn.setAttribute('aria-expanded', String(on)); if (on) panel.querySelector('button[data-a11y]').focus(); };
    btn.addEventListener('click', () => abrir(panel.hidden));
    $('#a11yx').addEventListener('click', () => { abrir(false); btn.focus(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { abrir(false); btn.focus(); } });
    document.addEventListener('click', e => { if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) abrir(false); });
    for (const b of panel.querySelectorAll('[data-a11y]')) {
      b.setAttribute('aria-pressed', String(root.classList.contains(b.dataset.a11y)));
      b.addEventListener('click', () => { const on = root.classList.toggle(b.dataset.a11y); b.setAttribute('aria-pressed', String(on)); guardar(); });
    }
    const leer = $('#a11yleer'), voz = window.speechSynthesis;
    if (!voz || !window.SpeechSynthesisUtterance) { leer.hidden = true; return; }
    const parar = () => { voz.cancel(); leer.setAttribute('aria-pressed', 'false'); leer.textContent = 'Escuchar esta página'; };
    leer.addEventListener('click', () => {
      if (voz.speaking) return parar();
      const visible = el => el.offsetParent !== null && !el.closest('details:not([open]), [hidden], .sr, .acts');
      const textos = [...$('#view').querySelectorAll('h1, h2, h3, p, .estado, .line li')].filter(visible).map(el => el.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean);
      const unicos = textos.filter((t, i) => !textos.slice(0, i).some(o => o.includes(t))).slice(0, 60);
      if (!unicos.length) return;
      const es = voz.getVoices().find(v => /^es[-_]CO/i.test(v.lang)) || voz.getVoices().find(v => /^es/i.test(v.lang));
      unicos.forEach((t, i) => { const u = new SpeechSynthesisUtterance(t); u.lang = es ? es.lang : 'es-CO'; if (es) u.voice = es; u.rate = 0.95; if (i === unicos.length - 1) u.onend = parar; voz.speak(u); });
      leer.setAttribute('aria-pressed', 'true'); leer.textContent = 'Detener la lectura';
    });
    window.addEventListener('hashchange', () => { if (voz.speaking) parar(); });
  })();
  load();
  save();
  render();
  initLogo();
  // Si la página se sirve junto con la API (docker compose), se indica en el pie.
  if (location.protocol.startsWith('http')) fetch('datos-reales.json').then(r => (r.ok ? r.json() : null)).then(j => { if (j) { REAL = j; if (view() === 'inicio') keepY(() => {}); } }).catch(() => {});
  if (location.protocol.startsWith('http')) apiFetch('api/salud').then(r => (r.ok ? r.json() : null)).then(j => { const f = document.querySelector('footer'); if (j && j.estado === 'ok') { API.ok = true; API.demo = !!j.demo; API.croma = j.croma || 'simulado'; if (view() === 'inicio' || view() === 'apoyo') keepY(() => {}); if (view() === 'coordinacion' && S.ctab === 'analitica') keepY(() => {}); } if (j && j.estado === 'ok' && f) { const p = document.createElement('p'); p.className = 'small'; p.textContent = `API conectada: ${j.personas} personas en el registro único${j.demo ? ' (modo demo)' : ''}.`; f.querySelector('.wrap, div')?.appendChild(p); } }).catch(() => {});
}

