// Configuración del corte final (guion de 8 escenas, voz ElevenLabs voice_id aaHazWoK3mKbTTLZFgIE, eleven_flash_v2_5).
// Los .mp3 viven en public/audio/v2/. Los segundos de voz de cada palabra clave salen de las marcas de tiempo
// que devolvió ElevenLabs al generar cada escena. Duraciones medidas con ffprobe.
export const FPS = 30;
export const T = 12; // frames de transición entre escenas (zoom-blur)
export const D = 10; // frames de silencio antes de la voz

export type Esc = { id: number; nombre: string; archivo: string | null; dur: number; ret: number; extra: number };

export const ESC: Esc[] = [
  { id: 1, nombre: "El problema y la pregunta", archivo: "audio/v2/scene_01.mp3", dur: 10.867, ret: 24, extra: 0 },
  { id: 2, nombre: "La solución", archivo: "audio/v2/scene_02.mp3", dur: 13.505, ret: 0, extra: 0 },
  { id: 3, nombre: "Rosa se inscribe", archivo: "audio/v2/scene_03.mp3", dur: 10.527, ret: 0, extra: 0 },
  { id: 4, nombre: "Duplicado detenido y entrega confirmada", archivo: "audio/v2/scene_04.mp3", dur: 14.942, ret: 0, extra: 0 },
  { id: 5, nombre: "ESTADO y PLATA", archivo: "audio/v2/scene_05.mp3", dur: 11.703, ret: 0, extra: 0 },
  { id: 6, nombre: "Funcionarios, tablero y sello", archivo: "audio/v2/scene_06.mp3", dur: 10.762, ret: 0, extra: 0 },
  { id: 61, nombre: "Sigue un apoyo", archivo: "audio/v2/scene_06b.mp3", dur: 12.304, ret: 0, extra: 0 },
  { id: 62, nombre: "Descarga los datos", archivo: "audio/v2/scene_06c.mp3", dur: 6.687, ret: 0, extra: 0 },
  { id: 63, nombre: "Reportar irregularidades", archivo: "audio/v2/scene_06d.mp3", dur: 19.412, ret: 0, extra: 0 },
  { id: 7, nombre: "Viabilidad", archivo: "audio/v2/scene_07.mp3", dur: 15.177, ret: 0, extra: -0.1334 },
  { id: 8, nombre: "Cierre", archivo: "audio/v2/scene_08.mp3", dur: 7.889, ret: 12, extra: 10 },
];

// Margen visual (frames) tras el fin de la voz de cada escena. La pausa real entre dos voces es
// (MARGEN - T + D + ret siguiente) frames: con 6 queda en ~0,15 s más el silencio propio del audio. El cierre sostiene `extra` s.
export const MARGEN = 6;

export const FRAMES: number[] = ESC.map((e) => D + e.ret + Math.ceil(e.dur * FPS) + MARGEN + Math.round(e.extra * FPS));
export const DURACION = FRAMES.reduce((a, b) => a + b, 0) - (FRAMES.length - 1) * T;

// Segundo de la voz de la escena `i` (0-based) -> frame local de esa escena.
export const fr = (i: number, seg: number) => D + ESC[i].ret + Math.round(seg * FPS);
