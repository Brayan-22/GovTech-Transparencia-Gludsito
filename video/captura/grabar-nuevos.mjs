// Clips web del sitio desplegado para el video (sin chat): geovisor, bitácora «Comprobar ahora» y accesibilidad.
//   node captura/grabar-nuevos.mjs            graba los 3
// Solo lectura: no se escribe ningún teléfono ni se entrega nada. Datos ficticios del prototipo.
import puppeteer from "puppeteer-core";
import { execSync } from "node:child_process";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { iniciarGrabacion } from "./grabadora.mjs";

const VIDEO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BASE = process.env.BASE || "https://www.xn--lleg-tqa.com/";
const CH = execSync(`ls ${VIDEO}/node_modules/.remotion/chrome-headless-shell/*/linux64/chrome-headless-shell-linux64/chrome-headless-shell`).toString().trim();
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({ executablePath: CH, args: ["--no-sandbox"] });
async function nueva() {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "light" }]);
  await page.goto(BASE, { waitUntil: "networkidle2", timeout: 60000 });
  await page.addStyleTag({ content: "#tourbtn,#tour,#guia{display:none!important} html{scroll-behavior:auto!important} #toast{display:none!important}" });
  await page.waitForSelector("#s-bitacora", { timeout: 30000 }).catch(() => {});
  await dormir(1500);
  return page;
}
async function suave(page, sel, offset = 80, ms = 700) {
  const y = await page.evaluate((s, o) => { const el = document.querySelector(s); const d = el && el.closest("details"); if (d) d.open = true; return el ? el.getBoundingClientRect().top + scrollY - o : 0; }, sel, offset);
  const y0 = await page.evaluate(() => scrollY);
  for (let i = 1; i <= 14; i++) { await page.evaluate((v) => window.scrollTo(0, v), y0 + ((y - y0) * i) / 14); await dormir(ms / 14); }
}
const SOLO = process.argv.slice(2);
async function clip(nombre, fn) {
  if (SOLO.length && !SOLO.includes(nombre)) return;
  const page = await nueva();
  const rec = await iniciarGrabacion(page, { ancho: 390, alto: 844, escala: 2 });
  await fn(page);
  const n = await rec.detener(`${VIDEO}/public/assets/${nombre}.mp4`);
  console.log(nombre, n, "fotogramas");
  await page.close();
}

await clip("geovisor", async (page) => {
  await dormir(500);
  await suave(page, "#s-geovisor", 70, 1000);
  await dormir(700);
  await page.tap("[data-act=geoopen]").catch(() => {});
  await dormir(5500);
});
await clip("bitacora-verificar", async (page) => {
  await dormir(400);
  await suave(page, "#s-bitacora", 40, 1200);
  await dormir(900);
  await page.tap("[data-act=bitverify]").catch(() => {});
  await dormir(3500);
});
await clip("accesibilidad", async (page) => {
  await dormir(600);
  await page.tap("#a11yb").catch(() => {});
  await dormir(1400);
  const botones = await page.$$("#a11y button, #a11y [role=switch]");
  for (const b of botones) {
    const t = await b.evaluate((e) => e.textContent.trim());
    if (/Letra más grande|Más contraste/.test(t)) { await b.tap().catch(() => {}); await dormir(1300); }
  }
  await dormir(1200);
});
await clip("sigue-apoyo", async (page) => {
  await dormir(400);
  await suave(page, "#s-sigue", 120, 1000);
  await dormir(900);
  await page.tap("[data-act=tejemplo]").catch(() => {});
  await dormir(3000);
  for (let i = 0; i < 6; i++) { await page.evaluate(() => window.scrollBy(0, 230)); await dormir(900); }
  await dormir(800);
});
await clip("descargas", async (page) => {
  await dormir(400);
  await suave(page, "#s-descargas", 70, 1400);
  await dormir(2600);
  await page.evaluate(() => window.scrollBy(0, 260));
  await dormir(2200);
});
await clip("reportes-portada", async (page) => {
  await dormir(400);
  await suave(page, "#s-verificar", 60, 1200);
  await dormir(1200);
  await page.evaluate(() => { const b = [...document.querySelectorAll("[data-act=report]")].pop(); if (b) b.click(); });
  await dormir(2200);
  // elegir una categoría sin enviar nada
  await page.evaluate(() => { const b = [...document.querySelectorAll("button, label, [role=radio], li")].find((e) => /Me cobraron por un apoyo/.test(e.textContent) && e.offsetParent); if (b) b.click(); });
  await dormir(2500);
  await page.evaluate(() => window.scrollBy(0, 220));
  await dormir(2200);
});
await clip("funcionarios-reportes", async (page) => {
  await dormir(300);
  await page.evaluate(() => { location.hash = "coordinacion"; });
  await dormir(2500);
  await page.evaluate(() => { const b = document.querySelector("[data-act=ctab][data-k=alertas]"); if (b) b.click(); });
  await dormir(1500);
  await suave(page, "#c-reportes", 70, 1200);
  await dormir(3500);
  await page.evaluate(() => window.scrollBy(0, 300));
  await dormir(2200);
  await page.evaluate(() => { window.scrollTo(0, 0); const b = document.querySelector("[data-act=ctab][data-k=anomalias]"); if (b) b.click(); });
  await dormir(3200);
});
await clip("prueba-trampas", async (page) => {
  await dormir(400);
  await suave(page, "#s-prueba", 60, 1300);
  await dormir(4500);
});
await browser.close();
