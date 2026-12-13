import type React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Celular, Frases, useAparece, useSalto } from "./ui";
import type { Clip } from "./config";
import { LogoTilde } from "./LogoTilde";
import { C, DISP, TEXTO } from "./tema";
import { fr, FRAMES } from "./v2";
import { ChatWhatsApp, type Msg } from "./Chat";
import { WA_CEDULA, WA_CIUDAD, WA_NOMBRE } from "./Escenas3a5";

// Nombre del clip de bitácora: «bitacora-verificar.mp4» (sitio desplegado) o, de respaldo, la alteración simulada.
export const CLIP_BITACORA = "bitacora-verificar.mp4";

// ---------- Escena 6: funcionarios, tablero y sello ----------
const CLIPS6: Clip[] = [
  { archivo: "geovisor.mp4", desde: 0, ini: 3.0, listo: true },
  {
    archivo: "anomalias.mp4",
    desde: 2.55,
    ini: 0.2,
    listo: true,
  },
  { archivo: "tablero-publico.mp4", desde: 3.45, ini: 0.2, vel: 0.75, listo: true },
  { archivo: CLIP_BITACORA, desde: 7.75, ini: 1.0, listo: true },
];

export const Escena6: React.FC = () => {
  const ap = useAparece();
  const s = (x: number) => fr(5, x);
  return (
    <AbsoluteFill style={{ background: C.fondo, fontFamily: TEXTO }}>
      <div style={{ position: "absolute", left: 150, top: 100 }}>
        <Celular clips={CLIPS6} />
      </div>
      <div style={{ position: "absolute", left: 720, right: 110, top: 0, bottom: 0, display: "flex", alignItems: "center" }}>
        <Frases
          tam={44}
          frases={[
            { t: 0.2, texto: "Funcionarios: dónde falta que llegue" },
            { t: 2.7, texto: "Alertas de anomalías" },
            { t: 3.45, texto: "Ciudadanía: solo cifras, sin nombres" },
            { t: 6.4, texto: "Rosa ya cuenta, sin nombre ni cédula" },
            { t: 8.0, texto: "Cada acto, sellado y verificable" },
          ]}
        />
      </div>
      <div style={{ position: "absolute", left: 720, bottom: 56, fontSize: 24, color: C.atenuado, fontWeight: 600, opacity: ap(s(0.6), 12) * (1 - ap(s(2.6), 8)) }}>
        Ubicación aproximada por sector; nunca puntos de personas
      </div>
      <div style={{ position: "absolute", left: 720, bottom: 56, fontSize: 24, color: C.atenuado, fontWeight: 600, opacity: ap(s(8.6), 12) }}>
        Cada acto se encadena por hash y se sella con OpenTimestamps (Bitcoin)
      </div>
    </AbsoluteFill>
  );
};

// ---------- Escena 7: viabilidad ----------
const CLIPS7: Clip[] = [{ archivo: "accesibilidad.mp4", desde: 12.7, ini: 0.4, listo: true }];

export const Escena7: React.FC = () => {
  const ap = useAparece();
  const frame = useCurrentFrame();
  const s = (x: number) => fr(9, x);
  const p = ap(s(9.3), 14);
  const chatOp = interpolate(frame, [s(12.5), s(12.8)], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const msgs: Msg[] = [
    { f: s(0.6), de: "bot", texto: WA_CEDULA },
    { f: s(1.9), de: "yo", texto: "9001234567" },
    { f: s(2.7), de: "bot", texto: WA_NOMBRE },
    { f: s(10.5), de: "bot", texto: WA_CIUDAD },
  ];
  return (
    <AbsoluteFill style={{ background: C.fondo, fontFamily: TEXTO }}>
      <div style={{ position: "absolute", left: 150, top: 100 }}>
        <Celular clips={CLIPS7} />
      </div>
      <div style={{ position: "absolute", left: 150, top: 100, opacity: chatOp }}>
        <ChatWhatsApp msgs={msgs} fuente={19} />
      </div>
      <div style={{ position: "absolute", left: 720, right: 110, top: 70, height: 600, display: "flex", alignItems: "center" }}>
        <Frases
          tam={40}
          frases={[
            { t: 0.8, texto: "El celular que ya tienen: por chat, sin instalar nada" },
            { t: 5.2, texto: "Datos abiertos: datos.gov.co (SECOP II)" },
            { t: 9.2, texto: "Cifras del DANE", marca: { texto: "DANE", t: 9.3 } },
            { t: 10.4, texto: "Una pregunta a la vez, opciones con números" },
            { t: 12.8, texto: "Lectura en voz alta" },
          ]}
        />
      </div>
      <div style={{ position: "absolute", left: 720, right: 110, top: 740, padding: "20px 34px", borderRadius: 22, background: C.suave, border: `3px solid ${C.linea}`, opacity: p, transform: `translateY(${(1 - p) * 20}px)` }}>
        <div style={{ fontSize: 24, color: C.atenuado, fontWeight: 600, marginBottom: 8 }}>DANE · GEIH, jul-sep 2026 · proporción de ocupados informales</div>
        <div style={{ display: "flex", gap: 40, fontFamily: DISP, fontWeight: 900, fontSize: 38, color: C.profundo }}>
          <span>Cali A.M. 44,5 %</span>
          <span>Pereira A.M. 38,4 %</span>
          <span>Manizales A.M. 33,9 %</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- Escena 8: cierre ----------
const TAG: [string, number][] = [["Para", 0.546], ["que", 0.778], ["la", 0.882], ["ayuda", 0.975], ["llegue", 1.253], ["una", 1.602], ["vez,", 1.857], ["y", 2.205], ["a", 2.298], ["quien", 2.368], ["le", 2.542], ["toca.", 2.658]];

export const Escena8: React.FC = () => {
  const ap = useAparece();
  const salto = useSalto();
  const s = (x: number) => fr(10, x);
  const contacto = s(0.25);
  const link = Math.min(1, salto(s(3.1), 12));
  const nums = ap(s(4.3), 14);
  const frame8 = useCurrentFrame();
  const zoom = 1 + 0.035 * Math.min(1, Math.max(0, (frame8 - s(7.0)) / (FRAMES[10] - s(7.0))));
  const equipo = ap(s(5.6), 14);
  const repo = ap(s(6.6), 14);
  return (
    <AbsoluteFill style={{ background: C.fondo, fontFamily: TEXTO, alignItems: "center", transform: `scale(${zoom})`, transformOrigin: "50% 45%" }}>
      <div style={{ position: "absolute", top: 40 }}>
        <LogoTilde size={150} entrada={contacto - 34 < 0 ? 0 : contacto - 34} contacto={contacto} />
      </div>
      <div style={{ position: "absolute", top: 225, width: 1700, textAlign: "center", fontFamily: DISP, fontWeight: 800, fontSize: 52, color: C.tinta, letterSpacing: "-0.01em" }}>
        {TAG.map(([w, t]) => {
          const p = ap(s(t), 10);
          return (
            <span key={w + t} style={{ display: "inline-block", opacity: p, transform: `translateY(${(1 - p) * 20}px)`, marginRight: 14 }}>
              {w}
            </span>
          );
        })}
      </div>
      <div style={{ position: "absolute", top: 300, fontFamily: DISP, fontWeight: 900, fontSize: 110, color: C.profundo, letterSpacing: "-0.02em", opacity: link, transform: `scale(${0.9 + 0.1 * link})` }}>
        <span style={{ background: `linear-gradient(${C.resalte}, ${C.resalte}) 0 92% / 100% 0.14em no-repeat` }}>www.llegó.com</span>
      </div>
      <div style={{ position: "absolute", top: 440, display: "flex", gap: 40, alignItems: "center", opacity: nums, transform: `translateY(${(1 - nums) * 16}px)` }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {[["WhatsApp", "+57 311 5950596"], ["SMS", "+57 304 673 7700"]].map(([k, v]) => (
            <div key={k} style={{ padding: "12px 38px", borderRadius: 24, background: C.suave, border: `3px solid ${C.linea}`, textAlign: "center" }}>
              <div style={{ fontSize: 24, color: C.atenuado, fontWeight: 700 }}>{k}</div>
              <div style={{ fontFamily: DISP, fontWeight: 900, fontSize: 50, color: C.tinta }}>{v}</div>
            </div>
          ))}
        </div>
        <div style={{ textAlign: "center" }}>
          <Img src={staticFile("img/qr-whatsapp.png")} style={{ width: 290, height: 290, borderRadius: 16, border: `3px solid ${C.linea}` }} />
          <div style={{ fontFamily: DISP, fontWeight: 800, fontSize: 28, color: C.tinta, marginTop: 4 }}>Escanea y escribe HOLA</div>
        </div>
      </div>
      <div style={{ position: "absolute", top: 800, padding: "12px 48px", borderRadius: 999, background: C.profundo, color: "#f1fbf7", fontFamily: DISP, fontWeight: 900, fontSize: 54, letterSpacing: "-0.01em", opacity: equipo, transform: `scale(${0.9 + 0.1 * equipo})` }}>
        Equipo Gludcito Rebirth
      </div>
      <div style={{ position: "absolute", top: 925, textAlign: "center", opacity: repo }}>
        
        <div style={{ fontFamily: DISP, fontWeight: 800, fontSize: 36, color: C.tinta }}>github.com/Brayan-22/GovTech-Transparencia-Gludsito</div>
      </div>
      <div style={{ position: "absolute", bottom: 12, fontSize: 22, fontWeight: 600, color: C.atenuado, opacity: ap(s(4.3), 14) }}>
        GovTech Hackathon 2026 · Track Transparencia · MinTIC · Prototipo con datos ficticios
      </div>
    </AbsoluteFill>
  );
};

// ---------- Tramos de demo sin voz ----------
const PASOS6 = ["Inscrito", "Verificado", "Cruzado", "Entregado", "Confirmado", "Sellado"];

export const EscenaSigue: React.FC = () => {
  const ap = useAparece();
  const s = (x: number) => fr(6, x);
  return (
    <AbsoluteFill style={{ background: C.fondo, fontFamily: TEXTO }}>
      <div style={{ position: "absolute", left: 150, top: 100 }}>
        <Celular clips={[{ archivo: "sigue-apoyo.mp4", desde: 0, ini: 0, vel: 0.85, listo: true }]} />
      </div>
      <div style={{ position: "absolute", left: 720, top: 90, right: 110, fontFamily: DISP, fontWeight: 900, fontSize: 56, color: C.tinta, lineHeight: 1.1, opacity: ap(s(0.3), 14) }}>
        Cualquiera puede seguir un apoyo
      </div>
      <div style={{ position: "absolute", left: 720, top: 270, right: 110, display: "flex", flexDirection: "column", gap: 20 }}>
        {PASOS6.map((t, i) => {
          const p = ap(s([4.06, 4.82, 5.63, 6.33, 7.15, 8.12][i]), 10);
          return (
            <div key={t} style={{ display: "flex", alignItems: "center", gap: 22, opacity: p, transform: `translateX(${(1 - p) * 40}px)` }}>
              <div style={{ width: 54, height: 54, borderRadius: 27, background: C.ok, color: "#fff", fontFamily: DISP, fontWeight: 900, fontSize: 30, display: "flex", alignItems: "center", justifyContent: "center" }}>{i + 1}</div>
              <div style={{ fontFamily: DISP, fontWeight: 800, fontSize: 42, color: C.tinta }}>{t}</div>
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 720, right: 110, bottom: 60, fontSize: 26, color: C.atenuado, fontWeight: 600, opacity: ap(s(1.2), 12) }}>
        Constancia de ejemplo: sin nombres ni cédulas
      </div>
      <div style={{ position: "absolute", left: 720, right: 110, bottom: 110, fontFamily: DISP, fontWeight: 800, fontSize: 34, color: C.acento, opacity: ap(s(9.1), 12) }}>
        Cada paso deja una huella que se comprueba en el navegador
      </div>
    </AbsoluteFill>
  );
};

export const EscenaDatos: React.FC = () => {
  const ap = useAparece();
  const s = (x: number) => fr(7, x);
  return (
    <AbsoluteFill style={{ background: C.fondo, fontFamily: TEXTO }}>
      <div style={{ position: "absolute", left: 150, top: 100 }}>
        <Celular clips={[{ archivo: "descargas.mp4", desde: 0, ini: 0, vel: 0.85, listo: true }]} />
      </div>
      <div style={{ position: "absolute", left: 720, right: 110, top: 0, bottom: 0, display: "flex", alignItems: "center" }}>
        <Frases
          tam={46}
          frases={[
            { t: 0.7, texto: "Los datos son abiertos" },
            { t: 1.7, texto: "Tablero y bitácora" },
            { t: 3.5, texto: "Descarga en CSV y JSON", marca: { texto: "CSV y JSON", t: 3.6 } },
            { t: 5.2, texto: "Sin nombres ni cédulas" },
          ]}
        />
      </div>
      <div style={{ position: "absolute", left: 720, right: 110, bottom: 60, fontSize: 26, color: C.atenuado, fontWeight: 600, opacity: ap(s(0.8), 12) }}>
        Listos para una hoja de cálculo
      </div>
    </AbsoluteFill>
  );
};

// ---------- Reportar irregularidades (6d) ----------
export const EscenaReporte: React.FC = () => {
  const ap = useAparece();
  const s = (x: number) => fr(8, x);
  return (
    <AbsoluteFill style={{ background: C.fondo, fontFamily: TEXTO }}>
      <div style={{ position: "absolute", left: 150, top: 100 }}>
        <Celular
          clips={[
            { archivo: "reportes-portada.mp4", desde: 0, ini: 0, vel: 0.8, listo: true },
            { archivo: "funcionarios-reportes.mp4", desde: 12.2, ini: 2.0, listo: true },
          ]}
        />
      </div>
      <div style={{ position: "absolute", left: 720, top: 90, right: 110, fontFamily: DISP, fontWeight: 900, fontSize: 64, color: C.tinta, lineHeight: 1.1, opacity: ap(s(0.1), 14) }}>
        ¿Algo no cuadra?
      </div>
      <div style={{ position: "absolute", left: 720, right: 110, top: 250, bottom: 0, display: "flex", alignItems: "flex-start" }}>
        <Frases
          tam={38}
          frases={[
            { t: 1.0, texto: "Reporta sin registrarte y sin dar tu nombre" },
            { t: 6.5, texto: "Me cobraron por un apoyo", marca: { texto: "cobraron", t: 6.7 } },
            { t: 8.0, texto: "Dicen que me entregaron y no me llegó" },
            { t: 10.2, texto: "Una colecta que parece falsa" },
            { t: 12.1, texto: "Recibes un código para seguir tu reporte", marca: { texto: "código", t: 13.2 } },
            { t: 14.5, texto: "La alcaldía lo ve en su tablero, por sector", marca: { texto: "tablero", t: 15.6 } },
            { t: 17.6, texto: "Junto a las alertas de entregas dobles" },
          ]}
        />
      </div>
      <div style={{ position: "absolute", left: 720, right: 110, bottom: 60, fontSize: 26, color: C.atenuado, fontWeight: 600, opacity: ap(s(1.2), 12) }}>
        Reportes de ejemplo: datos ficticios
      </div>
    </AbsoluteFill>
  );
};
