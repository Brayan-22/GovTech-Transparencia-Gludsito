// Captura de las pantallas del prototipo «Llegó» para el video de entrega.
//
//   node captura/grabar.mjs                 graba los 10 clips
//   node captura/grabar.mjs duplicado       regraba solo ese clip (corre antes, sin grabar, lo que necesita)
//   BASE=http://localhost:8080 node captura/grabar.mjs
//
// Usa SOLO el prototipo local (cualquier otra petición, como la tipografía de Google, se bloquea y el
// navegador usa la sans-serif del sistema). Los datos son ficticios; las acciones de la demo escriben en la
// API en memoria del prototipo y en el localStorage de un perfil de navegador nuevo. Los clips comparten
// estado y se encadenan: la vendedora se inscribe -> se verifica -> recibe un kit -> otra fuente intenta
// entregárselo. Al terminar se restaura la bitácora (la alteración simulada es solo de la demo).
import puppeteer from "puppeteer-core";
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { iniciarGrabacion } from "./grabadora.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const VIDEO = resolve(AQUI, "..");
const SALIDA = resolve(VIDEO, "public/assets");
const BASE = process.env.BASE || "http://localhost:8080";
const USUARIO = "jurado"; // acceso de demostración público del prototipo (prototipo/README.md)
const CLAVE = "Llego2026";
const CEDULA = "9001234567"; // cédula de prueba que trae la demo (DEMO_ID)
const NOMBRE = "Vendedora de ejemplo"; // sin nombre real: la demo sugiere uno, aquí se escribe un rótulo neutro

const TODOS = [
  "login-logo", "whatsapp-inscripcion", "funcionario-verifica", "fuente-entrega", "duplicado",
  "funcionario-sin-apoyo", "anomalias", "tablero-publico", "bitacora-alterada", "programas",
];
const pedidos = process.argv.slice(2);
for (const p of pedidos) if (!TODOS.includes(p)) throw new Error(`Clip desconocido: ${p}`);
const grabar = new Set(pedidos.length ? pedidos : TODOS);

const CHROME = execSync(
  `ls ${VIDEO}/node_modules/.remotion/chrome-headless-shell/*/linux64/chrome-headless-shell-linux64/chrome-headless-shell`,
).toString().trim();

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
let REC = false; // true mientras se graba: ritmo humano; false: se avanza rápido
let T0 = 0;
let MARCAS = {};
const marca = (n) => { if (REC) MARCAS[n] = +((Date.now() - T0) / 1000).toFixed(2); }; // s desde el inicio del clip

async function preparar(browser, { ancho, alto, escala, movil }) {
  const page = await browser.newPage();
  await page.setViewport({ width: ancho, height: alto, deviceScaleFactor: escala, isMobile: movil, hasTouch: movil });
  await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "light" }]); // tema claro
  await page.setRequestInterception(true);
  page.on("request", (r) => {
    const u = r.url();
    if (u.startsWith(BASE) || u.startsWith("data:") || u.startsWith("blob:")) r.continue();
    else r.abort(); // nada fuera de localhost (tipografías de Google incluidas)
  });
  await page.goto(BASE, { waitUntil: "load" });
  await page.addStyleTag({ content: "#tourbtn,#tour{display:none!important} html{scroll-behavior:auto!important} #toast{display:none!important}" });
  return page;
}

const pausa = (ms) => dormir(REC ? ms : Math.min(ms, 60));
async function escribir(page, sel, texto, retardo = 110) {
  await page.evaluate((s) => document.querySelector(s).focus({ preventScroll: true }), sel);
  await page.type(sel, texto, { delay: REC ? retardo : 0 });
}
async function tocar(page, sel) {
  await page.waitForSelector(sel, { timeout: 8000 });
  await page.evaluate((s) => document.querySelector(s).click(), sel);
}
async function tocarTexto(page, texto, ambito = "button, a") {
  const ok = await page.evaluate((t, a) => {
    const el = [...document.querySelectorAll(a)].find((e) => e.textContent.replace(/\s+/g, " ").trim().includes(t) && e.offsetParent);
    if (!el) return false;
    el.click();
    return true;
  }, texto, ambito);
  if (!ok) throw new Error(`No hay un botón con el texto «${texto}»`);
}
// Desplazamiento suave (o instantáneo si no se graba). `y` es la posición absoluta de la página.
async function irA(page, y, ms = 900) {
  await page.evaluate((y, ms) => new Promise((res) => {
    const y0 = scrollY, t0 = performance.now();
    if (!ms) { scrollTo(0, y); return res(); }
    const paso = (t) => {
      const k = Math.min(1, (t - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      scrollTo(0, y0 + (y - y0) * e);
      k < 1 ? requestAnimationFrame(paso) : res();
    };
    requestAnimationFrame(paso);
  }), y, REC ? ms : 0);
}
// Desplaza para dejar el elemento `sel` a `margen` px del borde superior (bajo la barra fija).
const yDe = (page, sel, margen) => page.evaluate((s, m) => document.querySelector(s).getBoundingClientRect().top + scrollY - m, sel, margen);
async function irAElemento(page, sel, margen = 80, ms = 900) { await irA(page, await yDe(page, sel, margen), ms); }
async function irAHash(page, h) {
  await page.evaluate((h) => { location.hash = h; }, h);
  await page.waitForFunction((h) => document.body.dataset.view === h || (h === "inicio" && document.body.dataset.view === "inicio"), {}, h);
  await dormir(250);
  await page.evaluate(() => scrollTo(0, 0));
}
async function botListo(page) {
  await page.waitForFunction(() => !document.querySelector(".b.typing"), { timeout: 8000 });
  await pausa(230);
}
async function conClip(page, nombre, cfg, fn) {
  if (!grabar.has(nombre)) { REC = false; await fn(); return; }
  console.log("grabando", nombre);
  const g = await iniciarGrabacion(page, cfg);
  REC = true;
  MARCAS = {};
  T0 = Date.now();
  const t0 = T0;
  await dormir(500); // quieto al inicio
  await fn();
  await dormir(600); // quieto al final
  REC = false;
  const n = await g.detener(resolve(SALIDA, `${nombre}.mp4`));
  mkdirSync(resolve(AQUI, "marcas"), { recursive: true });
  writeFileSync(resolve(AQUI, "marcas", `${nombre}.json`), JSON.stringify(MARCAS, null, 1));
  console.log(`  ${nombre}.mp4  ${((Date.now() - t0) / 1000).toFixed(1)} s, ${n} fotogramas`);
}

// Guarda en las marcas el recuadro de un elemento (fracciones del viewport) para resaltarlo en el montaje.
async function rect(page, sel, nombre) {
  if (!REC) return;
  const r = await page.evaluate((s) => {
    const e = document.querySelector(s); if (!e) return null;
    const b = e.getBoundingClientRect();
    return { x: b.left / innerWidth, y: b.top / innerHeight, w: b.width / innerWidth, h: b.height / innerHeight };
  }, sel);
  if (r) MARCAS["rect_" + nombre] = Object.fromEntries(Object.entries(r).map(([k, v]) => [k, +v.toFixed(4)]));
}

const MOVIL = { ancho: 390, alto: 844, escala: 2, movil: true };
const ESCRITORIO = { ancho: 1280, alto: 720, escala: 2, movil: false };

mkdirSync(SALIDA, { recursive: true });
const browser = await puppeteer.launch({ executablePath: CHROME, args: ["--no-sandbox", "--font-render-hinting=none"] });
try {
  // ---------- login-logo (escritorio): la animación «la tilde llega» ----------
  {
    const p = await preparar(browser, ESCRITORIO);
    await p.waitForSelector("#lmark");
    await p.addStyleTag({ content: ".lbox{zoom:1.7}" }); // el login es pequeño en escritorio: se agranda para el video
    await conClip(p, "login-logo", ESCRITORIO, async () => {
      await dormir(400);
      await tocar(p, "#lmark"); // el clic en el logo repite la animación
      await dormir(2600);
      await p.evaluate(() => document.querySelector("#lmark").click()); // una segunda vez, completa
      await dormir(2400);
    });
    await p.close();
  }

  // ---------- sesión móvil ----------
  const page = await preparar(browser, MOVIL);
  await page.type("#lusuario", USUARIO);
  await page.type("#lclave", CLAVE);
  await page.evaluate(() => document.querySelector("#loginform button[type=submit]").click());
  await page.waitForFunction(() => !document.body.classList.contains("locked"));
  await dormir(1200);
  const cfg = MOVIL;
  // La demo sugiere un nombre de ejemplo en un botón de respuesta rápida: se rotula con el texto neutro del video.
  await page.evaluate((n) => {
    const reemplazar = () => document.querySelectorAll(".qr button").forEach((b) => { if (b.textContent.includes("Rosa Elvira")) b.textContent = n; });
    new MutationObserver(reemplazar).observe(document.body, { childList: true, subtree: true });
  }, NOMBRE);

  // ---------- 1. whatsapp-inscripcion ----------
  await irAHash(page, "comerciante");
  await irAElemento(page, ".phone", 72, 0);
  await conClip(page, "whatsapp-inscripcion", cfg, async () => {
    await escribir(page, "#chatin", "hola", 90);
    await pausa(250);
    await page.keyboard.press("Enter");
    await botListo(page);
    await tocar(page, '.qr button[data-t="1"]'); // Sí, autorizo
    await botListo(page);
    await tocar(page, '.qr button[data-t="1"]'); // Inscribirme
    await botListo(page);
    await tocar(page, `.qr button[data-t="${CEDULA}"]`); // cédula de prueba
    await botListo(page);
    await escribir(page, "#chatin", NOMBRE, 45);
    await pausa(200);
    await page.keyboard.press("Enter");
    await botListo(page);
    await tocar(page, '.qr button[data-t="2"]'); // Pereira
    await botListo(page);
    await tocar(page, '.qr button[data-t="1"]'); // primer sector
    await botListo(page);
    await tocar(page, ".qr button"); // «Arepas y jugos»
    await botListo(page);
    await tocar(page, '.qr button[data-t="1"]'); // daño
    await botListo(page);
    marca("inscrito");
    await pausa(900);
  });

  // ---------- 2. funcionario-verifica ----------
  await irAHash(page, "coordinacion");
  await tocar(page, '[data-act="ctab"][data-k="registro"]');
  await dormir(500);
  await page.evaluate(() => { const h = [...document.querySelectorAll("h3")].find((e) => e.textContent.includes("Últimas inscripciones")); h.id = "x-insc"; });
  await irAElemento(page, "#x-insc", 130, 0);
  await conClip(page, "funcionario-verifica", cfg, async () => {
    marca("vigente");
    await rect(page, "#x-insc ~ ul li .tag.ok", "vigente");
    await pausa(2600); // se lee «Registraduría: vigente»
    marca("validar");
    await tocar(page, '[data-act="validate"]');
    await pausa(500);
    await rect(page, "#c-listas ul.list li:first-child .tag.ok", "validada");
    await pausa(1900); // «Validada»
  });

  // ---------- 3. fuente-entrega ----------
  await irAHash(page, "punto");
  await irAElemento(page, "form.ced", 150, 0);
  let otp = "";
  await conClip(page, "fuente-entrega", cfg, async () => {
    await pausa(500);
    await escribir(page, "#cedin", CEDULA, 120);
    await pausa(350);
    marca("consultar");
    await tocarTexto(page, "Consultar", "form.ced button");
    marca("resultado");
    await pausa(1300);
    await rect(page, "#result .result", "resultado");
    await pausa(900); // «No tiene kit de mercancía: puede recibir» (el sí o no)
    await irAElemento(page, "form.ced", 130, 400);
    marca("entregar");
    await tocarTexto(page, "Entregar y pedir el código", "#result button");
    await pausa(1800);
    otp = await page.evaluate(() => document.querySelector('[data-act="otptry"]').dataset.c);
    await irAElemento(page, "#result", 150, 500);
    await pausa(500);
    marca("codigo");
    await escribir(page, "#otpin", otp, 220); // la vendedora dicta su código
    await pausa(500);
    marca("confirmar");
    await tocarTexto(page, "Confirmar", "form[data-form=otp] button");
    await pausa(1000);
    await rect(page, "#result .result", "confirmada");
    await pausa(1400); // «Entrega confirmada: LLEGÓ»
  });
  if (!otp) { // cuando no se graba este clip hay que correr el flujo igual, y confirmarlo
    // (conClip ya lo ejecutó en modo rápido, así que otp quedó asignado)
  }

  // ---------- 4. duplicado ----------
  await page.evaluate(() => scrollTo(0, 0));
  await dormir(300);
  await conClip(page, "duplicado", cfg, async () => {
    await pausa(500);
    await tocarTexto(page, "Cambiar", ".where button"); // otra fuente de apoyo
    await pausa(1200);
    await page.select("#pgiver", "Fundación Reactiva");
    await pausa(900);
    await tocarTexto(page, "Guardar", "dialog button");
    await pausa(600);
    await irAElemento(page, "form.ced", 150, 500);
    await escribir(page, "#cedin", CEDULA, 120);
    await pausa(350);
    marca("consultar");
    await tocarTexto(page, "Consultar", "form.ced button");
    marca("resultado");
    await pausa(1400);
    await rect(page, "#result .result", "duplicado");
    await pausa(1200); // «Sí, ya tiene un kit de mercancía: no entregar»
  });

  // ---------- 5. funcionario-sin-apoyo ----------
  await irAHash(page, "coordinacion");
  await tocar(page, '[data-act="ctab"][data-k="sinapoyo"]');
  await dormir(400);
  // Los nombres de la lista son sintéticos pero con forma de nombres reales: se difuminan en el video.
  await page.addStyleTag({ content: "#c-sinapoyo td:first-child b{filter:blur(6px);}" });
  await irAElemento(page, "#c-sinapoyo", 110, 0);
  await conClip(page, "funcionario-sin-apoyo", cfg, async () => {
    await pausa(500);
    await irAElemento(page, "#c-sinapoyo .scroll", 100, 700);
    await pausa(500);
    marca("comuna");
    await irAElemento(page, "#c-sinapoyo h3", 110, 900); // «Por comuna»
    await pausa(1300);
  });

  // ---------- 6. anomalias ----------
  await tocar(page, '[data-act="ctab"][data-k="anomalias"]');
  await dormir(400);
  await irAElemento(page, "#c-anomalias", 110, 0);
  const yCard = (txt) => page.evaluate((t) => {
    const c = [...document.querySelectorAll("li.anom")].find((e) => e.textContent.includes(t));
    return c.getBoundingClientRect().top + scrollY - 118;
  }, txt);
  await conClip(page, "anomalias", cfg, async () => {
    await pausa(300);
    marca("cedula");
    await irA(page, await yCard("cancelada por muerte"), 500);
    await rect(page, "li.anom:nth-child(2)", "cedula");
    await pausa(1100);
    marca("fuente");
    await irA(page, await yCard("Fundación Ayuda Ya"), 700);
    await rect(page, "li.anom:nth-child(1)", "fuente");
    await pausa(2400);
  });

  // ---------- 7. tablero-publico ----------
  await irAHash(page, "inicio");
  await dormir(600);
  await conClip(page, "tablero-publico", cfg, async () => {
    await pausa(900);
    await page.evaluate(() => { const h = [...document.querySelectorAll("h2")].find((e) => e.textContent.includes("Cada fuente de apoyo")); h.id = "x-fuentes"; });
    marca("fuentes");
    await irAElemento(page, "#x-fuentes", 70, 1300);
    await pausa(1000);
  });

  // ---------- 8. bitacora-alterada ----------
  await page.waitForSelector("#s-bitacora", { timeout: 10000 });
  await irAElemento(page, "#s-bitacora", 80, 0);
  await dormir(500);
  await conClip(page, "bitacora-alterada", cfg, async () => {
    await pausa(900); // «Cadena íntegra»
    await irAElemento(page, "#s-bitacora .btnrow", 300, 600);
    await pausa(200);
    marca("alterar");
    await tocar(page, '[data-act="bittamper"]');
    await page.waitForSelector(".chain.bad", { timeout: 8000 });
    await irAElemento(page, "#s-bitacora", 80, 500);
    marca("rota");
    await rect(page, ".chain.bad", "rota");
    await pausa(3600); // «Cadena rota en el acto N»
  });
  // la alteración es solo de la demo: se deshace siempre
  await page.evaluate(() => document.querySelector('[data-act="bitrestore"]')?.click());
  await dormir(600);

  // ---------- 9. programas ----------
  await irAHash(page, "coordinacion");
  await tocar(page, '[data-act="ctab"][data-k="programas"]');
  await dormir(400);
  await irAElemento(page, "#c-programas", 110, 0);
  await conClip(page, "programas", cfg, async () => {
    await pausa(2200);
    await irAElemento(page, "#c-programas ul.lg", 110, 1200);
    await pausa(2600);
    await irAElemento(page, "#c-programas ul.lg li:nth-child(2)", 160, 1400);
    await pausa(2200);
  });
} finally {
  await browser.close();
}
