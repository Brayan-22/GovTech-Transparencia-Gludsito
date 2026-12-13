import type React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Isotipo } from "./Marca";
import { C, DISP, TEXTO } from "./tema";

const limitar = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type Msg = { f: number; de: "yo" | "bot"; texto: string }; // f = frame local en que aparece

// Texto con *negrita* al estilo WhatsApp.
const rico = (t: string) =>
  t.split(/(\*[^*]+\*)/g).map((p, i) => (p.startsWith("*") && p.endsWith("*") ? <b key={i}>{p.slice(1, -1)}</b> : <span key={i}>{p}</span>));

// Chat de WhatsApp dibujado en Remotion con los textos reales del bot (los pasó el equipo; ver Escenas3a5.tsx).
export const ChatWhatsApp: React.FC<{ msgs: Msg[]; ancho?: number; alto?: number; fuente?: number }> = ({ msgs, ancho = 430, alto = 880, fuente = 21 }) => {
  const frame = useCurrentFrame();
  const vis = msgs.filter((m) => frame >= m.f);
  return (
    <div style={{ width: ancho, height: alto, borderRadius: 64, background: C.tinta, padding: 16, boxShadow: "0 30px 70px rgba(6,75,75,0.22)", position: "relative", boxSizing: "border-box" }}>
      <div style={{ position: "absolute", top: 24, left: "50%", marginLeft: -7, width: 14, height: 14, borderRadius: 7, background: C.tinta, zIndex: 3 }} />
      <div style={{ width: "100%", height: "100%", borderRadius: 50, overflow: "hidden", background: "#efeae2", display: "flex", flexDirection: "column" }}>
        <div style={{ background: C.profundo, color: "#f1fbf7", padding: "46px 22px 16px", display: "flex", alignItems: "center", gap: 14, flexShrink: 0 }}>
          <div style={{ width: 46, height: 46, borderRadius: 23, background: C.fondo, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Isotipo size={32} />
          </div>
          <div>
            <div style={{ fontFamily: DISP, fontWeight: 800, fontSize: 26, lineHeight: 1.1 }}>Llegó</div>
            <div style={{ fontFamily: TEXTO, fontSize: 16, opacity: 0.8 }}>línea de apoyos · WhatsApp</div>
          </div>
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: "12px 14px 18px", gap: 8, overflow: "hidden" }}>
          {vis.map((m, i) => {
            const p = interpolate(frame, [m.f, m.f + 6], [0, 1], limitar);
            const yo = m.de === "yo";
            return (
              <div
                key={i}
                style={{
                  alignSelf: yo ? "flex-end" : "flex-start",
                  maxWidth: "86%",
                  background: yo ? "#d9fdd3" : "#ffffff",
                  color: C.tinta,
                  borderRadius: 16,
                  borderTopRightRadius: yo ? 4 : 16,
                  borderTopLeftRadius: yo ? 16 : 4,
                  padding: "9px 13px",
                  fontFamily: TEXTO,
                  fontSize: fuente,
                  lineHeight: 1.28,
                  whiteSpace: "pre-wrap",
                  boxShadow: "0 1px 1px rgba(0,0,0,0.12)",
                  opacity: p,
                  transform: `translateY(${(1 - p) * 14}px)`,
                  flexShrink: 0,
                }}
              >
                {rico(m.texto)}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// Celular básico con SMS (sin tildes, como llegan por la línea de mensajes de texto).
export const ChatSms: React.FC<{ msgs: Msg[]; numero: string; ancho?: number; alto?: number }> = ({ msgs, numero, ancho = 380, alto = 780 }) => {
  const frame = useCurrentFrame();
  const vis = msgs.filter((m) => frame >= m.f);
  return (
    <div style={{ width: ancho, height: alto, borderRadius: 44, background: "#2c3a39", padding: "26px 16px 30px", boxSizing: "border-box", boxShadow: "0 30px 70px rgba(6,75,75,0.22)" }}>
      <div style={{ width: "100%", height: "100%", borderRadius: 18, overflow: "hidden", background: "#f7f7f4", display: "flex", flexDirection: "column" }}>
        <div style={{ background: "#3a4a49", color: "#fff", padding: "12px 16px", fontFamily: TEXTO, flexShrink: 0 }}>
          <div style={{ fontSize: 16, opacity: 0.75 }}>Mensajes de texto</div>
          <div style={{ fontWeight: 700, fontSize: 22 }}>{numero}</div>
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: "10px 12px 14px", gap: 8, overflow: "hidden" }}>
          {vis.map((m, i) => {
            const p = interpolate(frame, [m.f, m.f + 6], [0, 1], limitar);
            const yo = m.de === "yo";
            return (
              <div
                key={i}
                style={{
                  alignSelf: yo ? "flex-end" : "flex-start",
                  maxWidth: "88%",
                  background: yo ? "#cfe3f7" : "#e4e6e3",
                  color: "#1c2625",
                  borderRadius: 12,
                  padding: "8px 11px",
                  fontFamily: TEXTO,
                  fontSize: 19,
                  lineHeight: 1.25,
                  opacity: p,
                  transform: `translateY(${(1 - p) * 12}px)`,
                  flexShrink: 0,
                }}
              >
                {m.texto}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
