import type React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Celular as CelularVideo, Frases, useAparece } from "./ui";
import { ChatSms, ChatWhatsApp, type Msg } from "./Chat";
import type { Clip } from "./config";
import { fr } from "./v2";
import { C, DISP, TEXTO } from "./tema";

const limitar = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ---------------------------------------------------------------------------------------------
// TEXTOS DEL BOT (WhatsApp y SMS). Los entregó el equipo ya probados; son los de la versión que se
// despliega hacia las 12:15-12:30. Cédula, nombre y código son ficticios. Para cambiar un texto basta
// con editarlo aquí.
// ---------------------------------------------------------------------------------------------
const WA_HOLA =
  "¡Hola! Soy Llegó, la línea para seguir los apoyos del sismo a comerciantes de Manizales, Pereira y Cali.\n\nEsto es un prototipo: use datos de prueba, no reales.\n\nPara inscribir su negocio necesito su autorización para usar sus datos (Ley 1581 de 2012). ¿Autoriza?\n1. Sí, autorizo\n2. No";
export const WA_CEDULA = "Gracias. ¿Cuál es su número de cédula? Escríbalo solo con números.\nEjemplo: 9001234567";
export const WA_NOMBRE = "¿Cuál es su nombre completo?\nEjemplo: Rosa Pérez";
export const WA_CIUDAD = "¿En qué ciudad está su negocio? Responda con un número:\n1. Manizales\n2. Pereira\n3. Cali";
const WA_VENDE = "¿Qué vende? Escríbalo en pocas palabras.\nEjemplo: arepas";
const WA_DANO = "¿Qué le pasó con el sismo? Responda con un número:\n1. Se dañó mi puesto o local\n2. Perdí mercancía\n3. Las dos cosas";
const WA_MENU = "¿Qué quiere hacer? Responda con un número:\n1. Ver en qué va mi apoyo\n2. Guía: qué hacer con la plata\n3. Reportar un cobro o un problema\n4. No me llegó un apoyo\n0. No recibir más mensajes";
const WA_LISTO =
  "✅ Listo, Rosa. Su negocio quedó inscrito.\nSu número de seguimiento es *LG-0210*. Guárdelo.\n\nCuando una entidad le vaya a entregar un apoyo, le llegará por aquí un código de 4 números: entrégueselo solo a quien le dé el apoyo.\n\n" + WA_MENU;
const WA_CODIGO = "Su código Llegó es *4821*. Entrégueselo a quien le dé el apoyo, solo al recibirlo. No lo comparta con nadie más.";
const WA_CONFIRMADA = "✅ Entrega confirmada (constancia). ¡Gracias!";
const WA_ESTADO = "Sus apoyos (seguimiento LG-0210):\n• Confirmados: 1\n• Esperando su código: 0\n• En revisión: 0\n\nEscriba MENÚ para ver las opciones.";
// Guía de la plata: salida real de finanzas.js (textoPlan + AVISO_CORTO) con un monto de ejemplo.
const WA_PLATA =
  "Un ejemplo de cómo repartir $ 300.000:\n• Mercancía y puesto: $ 195.000 (65 %)\n• Deudas: $ 30.000 (10 %)\n• Colchón para imprevistos: $ 45.000 (15 %)\n• Gastos de la casa: $ 30.000 (10 %)\n\nRecuerda: es una guía, no una asesoría. La decisión es tuya.";
const SMS_1 = "Llego (prueba: use datos ficticios). Si envia sus datos autoriza su uso (Ley 1581). Envie: cedula, nombre, ciudad (1 Manizales 2 Pereira 3 Cali). 2 = salir";
const SMS_2 = "Que vende y que le paso con el sismo? (1 puesto 2 mercancia 3 ambos) Ej: arepas, 1";
const SMS_3 = "Listo. Seguimiento LG-0210. Al recibir un apoyo le llega un codigo de 4 numeros. Responda: 1 Estado 2 Guia 3 Reportar 4 No me llego 0 Salir";

const Pie: React.FC<{ texto: string; left: number; top: number; t: number; i: number }> = ({ texto, left, top, t, i }) => {
  const ap = useAparece();
  return (
    <div style={{ position: "absolute", left, top, fontFamily: TEXTO, fontWeight: 700, fontSize: 25, color: C.acento, opacity: ap(fr(i, t), 12) }}>{texto}</div>
  );
};

// ---------- Escena 3: Rosa se inscribe ----------
export const Escena3: React.FC = () => {
  const frame = useCurrentFrame();
  const ap = useAparece();
  const s = (x: number) => fr(2, x);
  const wa: Msg[] = [
    { f: s(2.35), de: "yo", texto: "HOLA" },
    { f: s(2.8), de: "bot", texto: WA_HOLA },
    { f: s(3.35), de: "yo", texto: "1" },
    { f: s(3.65), de: "bot", texto: WA_CEDULA },
    { f: s(4.1), de: "yo", texto: "9001234567" },
    { f: s(4.4), de: "bot", texto: WA_NOMBRE },
    { f: s(4.8), de: "yo", texto: "Rosa Pérez" },
    { f: s(5.05), de: "bot", texto: WA_CIUDAD },
    { f: s(5.45), de: "yo", texto: "2" },
    { f: s(5.7), de: "bot", texto: WA_VENDE },
    { f: s(6.1), de: "yo", texto: "arepas" },
    { f: s(6.35), de: "bot", texto: WA_DANO },
    { f: s(6.75), de: "yo", texto: "1" },
    { f: s(7.1), de: "bot", texto: WA_LISTO },
  ];
  const sms: Msg[] = [
    { f: s(7.9), de: "yo", texto: "HOLA" },
    { f: s(8.3), de: "bot", texto: SMS_1 },
    { f: s(8.7), de: "yo", texto: "9001234567, Rosa Perez, 2" },
    { f: s(9.1), de: "bot", texto: SMS_2 },
    { f: s(9.5), de: "yo", texto: "arepas, 1" },
    { f: s(9.9), de: "bot", texto: SMS_3 },
  ];
  const smsP = interpolate(frame, [s(7.35), s(7.75)], [0, 1], limitar);
  return (
    <AbsoluteFill style={{ background: C.fondo, fontFamily: TEXTO }}>
      <div style={{ position: "absolute", left: 110, top: 70 }}>
        <ChatWhatsApp msgs={wa} fuente={19} />
      </div>
      <Pie texto="WhatsApp · +57 311 5950596" left={150} top={975} t={2.2} i={2} />
      <div style={{ position: "absolute", left: 640, top: 120, opacity: smsP, transform: `translateX(${(1 - smsP) * 80}px)` }}>
        <ChatSms msgs={sms} numero="+57 304 673 7700" />
      </div>
      <Pie texto="SMS · +57 304 673 7700" left={700} top={940} t={7.5} i={2} />
      <div style={{ position: "absolute", left: 1090, right: 80, top: 0, bottom: 0, display: "flex", alignItems: "center", paddingBottom: 40 }}>
        <Frases
          tam={44}
          frases={[
            { t: 0.2, texto: "Rosa vende arepas en Pereira" },
            { t: 2.2, texto: "Escribe HOLA por WhatsApp", marca: { texto: "HOLA", t: 2.3 } },
            { t: 3.6, texto: "Una pregunta a la vez" },
            { t: 5.4, texto: "Poca señal o sin internet: también por SMS", marca: { texto: "SMS", t: 9.3 } },
          ]}
        />
      </div>
      <div style={{ position: "absolute", right: 80, bottom: 60, fontSize: 22, color: C.atenuado, fontWeight: 600, opacity: ap(s(7.2), 12) }}>
        Prototipo: cédula, nombre y números de ejemplo (ficticios)
      </div>
    </AbsoluteFill>
  );
};

// ---------- Escena 4: duplicado detenido y entrega confirmada ----------
const CLIPS4: Clip[] = [
  {
    archivo: "fuente-entrega.mp4",
    desde: 0,
    ini: 0.8,
    listo: true,
    focos: [{ desde: 1.7, hasta: 4.5, x: 0.05, y: 0.3014, w: 0.9, h: 0.4966, zoom: 1, tono: "ok" }],
  },
  {
    archivo: "duplicado.mp4",
    desde: 4.5,
    ini: 3.4,
    listo: true,
    focos: [{ desde: 6.6, hasta: 7.5, x: 0.05, y: 0.3108, w: 0.9, h: 0.4785, zoom: 1, tono: "malo" }],
  },
];

export const Escena4: React.FC = () => {
  const frame = useCurrentFrame();
  const s = (x: number) => fr(3, x);
  const chatP = interpolate(frame, [s(7.5), s(7.85)], [0, 1], limitar);
  const msgs: Msg[] = [
    { f: s(7.9), de: "bot", texto: WA_CODIGO },
    { f: s(10.6), de: "bot", texto: WA_CONFIRMADA },
  ];
  return (
    <AbsoluteFill style={{ background: C.fondo, fontFamily: TEXTO }}>
      <div style={{ position: "absolute", left: 150, top: 100, opacity: 1 - chatP }}>
        <CelularVideo clips={CLIPS4} />
      </div>
      <div style={{ position: "absolute", left: 150, top: 100, opacity: chatP }}>
        <ChatWhatsApp msgs={msgs} />
      </div>
      <div style={{ position: "absolute", left: 720, right: 110, top: 0, bottom: 0, display: "flex", alignItems: "center" }}>
        <Frases
          tam={40}
          frases={[
            { t: 0.3, texto: "La entidad consulta antes de entregar" },
            { t: 2.9, texto: "Sí o no: ¿ya lo tiene?", marca: { texto: "Sí o no", t: 3.0 } },
            { t: 4.7, texto: "Si otra intenta repetirlo, Llegó lo detiene" },
            { t: 7.55, texto: "Rosa dicta su código de 4 dígitos" },
            { t: 10.5, texto: "Entrega confirmada" },
            { t: 11.3, texto: "Solo ve la respuesta que necesita, nunca la lista completa" },
          ]}
        />
      </div>
    </AbsoluteFill>
  );
};

// ---------- Escena 5: ESTADO y PLATA ----------
export const Escena5: React.FC = () => {
  const ap = useAparece();
  const s = (x: number) => fr(4, x);
  const msgs: Msg[] = [
    { f: 0, de: "bot", texto: WA_MENU },
    { f: s(0.4), de: "yo", texto: "1" },
    { f: s(0.8), de: "bot", texto: WA_ESTADO },
    { f: s(2.75), de: "yo", texto: "2" },
    { f: s(3.2), de: "bot", texto: WA_PLATA },
  ];
  return (
    <AbsoluteFill style={{ background: C.fondo, fontFamily: TEXTO }}>
      <div style={{ position: "absolute", left: 150, top: 100 }}>
        <ChatWhatsApp msgs={msgs} fuente={19} />
      </div>
      <div style={{ position: "absolute", left: 150, top: 990, fontSize: 22, color: C.atenuado, fontWeight: 600, opacity: ap(s(3.2), 12) }}>
        Ejemplo con un monto de prueba
      </div>
      <div style={{ position: "absolute", left: 720, right: 110, top: 0, bottom: 0, display: "flex", alignItems: "center" }}>
        <Frases
          tam={46}
          frases={[
            { t: 0.3, texto: "1 · ESTADO: en qué va mi apoyo", marca: { texto: "ESTADO", t: 0.4 } },
            { t: 2.7, texto: "2 · PLATA: guía para usarlo", marca: { texto: "PLATA", t: 2.9 } },
            { t: 5.0, texto: "Las cifras salen de reglas fijas" },
            { t: 7.3, texto: "La inteligencia artificial solo las explica" },
            { t: 9.7, texto: "Es una guía, no una asesoría" },
          ]}
        />
      </div>
      <div style={{ position: "absolute", right: 110, bottom: 70, fontFamily: DISP, fontWeight: 800, fontSize: 26, color: C.acento, opacity: ap(s(9.9), 12) }}>
        Si la IA falla, responden las reglas fijas
      </div>
    </AbsoluteFill>
  );
};
