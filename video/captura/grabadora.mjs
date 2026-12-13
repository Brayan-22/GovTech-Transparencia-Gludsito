// Grabadora de video por CDP: Page.startScreencast entrega fotogramas con marca de tiempo solo cuando la
// página cambia; se guardan como JPEG y se unen con ffmpeg a 30 fps constantes (demuxer concat con las
// duraciones reales entre fotogramas).
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

export async function iniciarGrabacion(page, { ancho, alto, escala }) {
  const dir = mkdtempSync(join(tmpdir(), "llego-rec-"));
  const cdp = await page.createCDPSession();
  const cuadros = []; // { archivo, t } con t en segundos del reloj de CDP
  let n = 0;
  cdp.on("Page.screencastFrame", async ({ data, metadata, sessionId }) => {
    const archivo = join(dir, `f${String(n++).padStart(6, "0")}.jpg`);
    writeFileSync(archivo, Buffer.from(data, "base64"));
    cuadros.push({ archivo, t: metadata.timestamp });
    try { await cdp.send("Page.screencastFrameAck", { sessionId }); } catch { /* sesión cerrada */ }
  });
  const t0 = Date.now() / 1000;
  await cdp.send("Page.startScreencast", {
    format: "jpeg", quality: 92, maxWidth: ancho * escala, maxHeight: alto * escala, everyNthFrame: 1,
  });

  return {
    async detener(salida) {
      const duracion = Date.now() / 1000 - t0;
      await cdp.send("Page.stopScreencast");
      await new Promise((r) => setTimeout(r, 150));
      await cdp.detach();
      if (!cuadros.length) throw new Error("La grabación no recibió fotogramas");
      const inicio = cuadros[0].t;
      const lineas = [];
      cuadros.forEach((c, i) => {
        // El último fotograma se sostiene hasta el momento de detener.
        const fin = i + 1 < cuadros.length ? cuadros[i + 1].t : inicio + duracion;
        lineas.push(`file '${c.archivo}'`, `duration ${Math.max(0.001, fin - c.t).toFixed(4)}`);
      });
      lineas.push(`file '${cuadros[cuadros.length - 1].archivo}`.concat("'")); // el concat exige repetir el último
      const lista = join(dir, "lista.txt");
      writeFileSync(lista, lineas.join("\n"));
      execFileSync("ffmpeg", [
        "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lista,
        "-vf", `fps=30,scale=${ancho * escala}:${alto * escala}:flags=lanczos,format=yuv420p`,
        "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-movflags", "+faststart", "-an", salida,
      ]);
      rmSync(dir, { recursive: true, force: true });
      return cuadros.length;
    },
  };
}
