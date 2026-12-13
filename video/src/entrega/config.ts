// Configuración única del corte: audios, duraciones y estado de cada material.
// Para pasar una grabación a "lista": poner el .mp4 en public/assets/ y marcar `listo: true`.
// Voz: grabación real de una compañera del equipo (corte 4), procesada en public/audio/narracion/mejorado/ (highpass 80 Hz, loudnorm -16 LUFS).
// La voz del clon sigue en public/audio/narracion/scene_0N.mp3 y la configuración anterior en respaldo-clon/*.txt.

export const FPS = 30;
export const T = 12; // frames de transición entre escenas (zoom-blur)
export const D = 10; // frames de silencio antes de que arranque cada audio dentro de su escena
export const G = 11; // pausa real objetivo entre el fin de una voz y el inicio de la siguiente (~0,37 s)
export const COLA_FINAL = 60; // 2 s sin voz al final del cierre

export type Voz = {
  archivo: string; // relativo a public/
  duracion: number; // s, medido con ffprobe sobre el mp3 procesado
  inicio: number; // s de silencio antes de la voz (medido)
  fin: number; // s en que termina la voz (duración menos el silencio final medido)
};
// Foco: zoom suave y marco sobre un dato (x, y, w, h en fracciones del viewport grabado), entre dos segundos de la voz.
export type Foco = { desde: number; hasta: number; x: number; y: number; w: number; h: number; zoom?: number; tono?: "ok" | "malo" | "aviso" };
// Plano de pantalla: desde = s de la voz en que aparece; ini = s del archivo donde arranca; vel = velocidad.
export type Clip = { archivo: string; desde: number; listo: boolean; ini?: number; vel?: number; focos?: Foco[] };

export type EscenaCfg = {
  id: number;
  nombre: string;
  estado: "animada" | "pendiente";
  voz: Voz | null;
  duracionFija?: number; // s, solo si no hay voz
  extra?: number; // s de sostén tras la voz
  clips?: Clip[];
};

const v = (n: string, duracion: number, inicio: number, cola: number): Voz => ({
  archivo: `audio/narracion/mejorado/${n}.mp3`,
  duracion,
  inicio,
  fin: +(duracion - cola).toFixed(3),
});

export const ESCENAS: EscenaCfg[] = [
  { id: 1, nombre: "El problema", estado: "animada", voz: v("scene_01", 12.6, 0.07, 0.58), extra: 1.6 },
  { id: 2, nombre: "La pregunta", estado: "animada", voz: v("scene_02", 4.968, 0.07, 0.862) },
  { id: 3, nombre: "La solución", estado: "animada", voz: v("scene_03", 9.576, 0.07, 0.986) },
  {
    id: 4,
    nombre: "Inscripción",
    estado: "animada",
    voz: v("scene_04", 10.32, 0.06, 1.32),
    // Planos de captura/grabar.mjs; los focos usan los recuadros que ese script guarda en captura/marcas/.
    clips: [
      { archivo: "whatsapp-inscripcion.mp4", desde: -0.3, ini: 0.35, vel: 1.94, listo: true },
      {
        archivo: "funcionario-verifica.mp4",
        desde: 6.3,
        ini: 2.0,
        listo: true,
        focos: [
          { desde: 6.35, hasta: 7.4, x: 0.05, y: 0.2767, w: 0.4796, h: 0.0355, zoom: 1.15, tono: "ok" },
          { desde: 7.55, hasta: 9.3, x: 0.7326, y: 0.226, w: 0.2174, h: 0.0355, zoom: 1.15, tono: "ok" },
        ],
      },
    ],
  },
  {
    id: 5,
    nombre: "Entrega con código LLEGÓ",
    estado: "animada",
    voz: v("scene_05", 12.528, 0.07, 0.628),
    clips: [
      // 1x hasta registrar la entrega; la espera de la pantalla del código va a 1,3x; el código y la confirmación, a 1x.
      {
        archivo: "fuente-entrega.mp4",
        desde: 1.53,
        ini: 0,
        listo: true,
        focos: [{ desde: 4.4, hasta: 6.9, x: 0.05, y: 0.3014, w: 0.9, h: 0.4966, zoom: 1, tono: "ok" }],
      },
      { archivo: "fuente-entrega.mp4", desde: 7.03, ini: 5.5, vel: 1.3, listo: true },
      {
        archivo: "fuente-entrega.mp4",
        desde: 9.04,
        ini: 8.1,
        listo: true,
        focos: [{ desde: 10.8, hasta: 12.4, x: 0.05, y: 0.1781, w: 0.9, h: 0.5638, zoom: 1, tono: "ok" }],
      },
    ],
  },
  {
    id: 6,
    nombre: "Duplicado detenido",
    estado: "animada",
    voz: v("scene_06", 6.12, 0.09, 0.68),
    clips: [
      // El cambio de fuente y el tecleo van a 1,43x; el aviso de duplicado, a 1x.
      { archivo: "duplicado.mp4", desde: -0.3, ini: 0.3, vel: 1.43, listo: true },
      {
        archivo: "duplicado.mp4",
        desde: 3.5,
        ini: 5.75,
        listo: true,
        focos: [{ desde: 3.7, hasta: 5.6, x: 0.05, y: 0.3108, w: 0.9, h: 0.4785, zoom: 1, tono: "malo" }],
      },
    ],
  },
  {
    id: 7,
    nombre: "Funcionarios y ciudadanía",
    estado: "animada",
    voz: v("scene_07", 20.136, 0.06, 0.736),
    clips: [
      { archivo: "funcionario-sin-apoyo.mp4", desde: -0.2, ini: 0.2, listo: true },
      {
        archivo: "anomalias.mp4",
        desde: 4.5,
        ini: 0.2,
        listo: true,
        focos: [
          { desde: 5.65, hasta: 7.2, x: 0.05, y: 0.1396, w: 0.9, h: 0.4076, zoom: 1, tono: "malo" },
          { desde: 7.5, hasta: 9.9, x: 0.05, y: 0.1401, w: 0.9, h: 0.4331, zoom: 1, tono: "aviso" },
        ],
      },
      { archivo: "tablero-publico.mp4", desde: 10.04, ini: 0.3, listo: true },
      {
        archivo: "bitacora-alterada.mp4",
        desde: 13.15,
        ini: 0.2,
        listo: true,
        focos: [{ desde: 16.35, hasta: 19.35, x: 0.05, y: 0.5171, w: 0.9, h: 0.1697, zoom: 1, tono: "malo" }],
      },
    ],
  },
  { id: 8, nombre: "Viabilidad e impacto", estado: "animada", voz: v("scene_08", 13.464, 0.07, 0.924) },
  { id: 9, nombre: "Cierre", estado: "animada", voz: v("scene_09", 4.56, 0.06, 0.94) },
];

// Frames de la escena i. Con voz: la voz arranca en D + inicio; la escena dura hasta que termina la voz
// (+ extra), más G frames de pausa real hasta el inicio de la voz siguiente.
const finVozFrames = (e: EscenaCfg) =>
  e.voz ? D + Math.ceil(e.voz.fin * FPS) + Math.round((e.extra ?? 0) * FPS) : 0;
const inicioVozSiguiente = (e: EscenaCfg | undefined) =>
  e && e.voz ? D + Math.round(e.voz.inicio * FPS) : 0;

export const FRAMES: number[] = ESCENAS.map((e, i) => {
  const sig = ESCENAS[i + 1];
  if (!e.voz) return Math.round((e.duracionFija ?? 4) * FPS) + T;
  if (!sig) return finVozFrames(e) + COLA_FINAL;
  return Math.max(finVozFrames(e) + T, G + T + finVozFrames(e) - inicioVozSiguiente(sig));
});

export const INICIOS: number[] = FRAMES.map((_, i) => FRAMES.slice(0, i).reduce((a, f) => a + f - T, 0));
export const DURACION = FRAMES.reduce((a, f) => a + f, 0) - (FRAMES.length - 1) * T;

// Segundos de audio -> frame dentro de la escena.
export const f = (seg: number) => D + Math.round(seg * FPS);
