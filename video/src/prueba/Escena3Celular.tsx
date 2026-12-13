import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FUENTE } from "./tema";

type Estado = "Recibió" | "Duplicado" | "Sin ayuda";
const FILAS: { n: string; e: Estado; t: number }[] = [
  { n: "Puesto #A-102 · Galería", e: "Recibió", t: 113 },
  { n: "Puesto #B-217 · Plaza de mercado", e: "Duplicado", t: 134 },
  { n: "Puesto #C-045 · Calle 12", e: "Recibió", t: 121 },
  { n: "Puesto #D-390 · Terminal", e: "Sin ayuda", t: 172 },
];
const COLOR: Record<Estado, { fg: string; bg: string }> = {
  Recibió: { fg: C.verde, bg: "#DCFCE7" },
  Duplicado: { fg: "#92400E", bg: "#FEF3C7" },
  "Sin ayuda": { fg: C.rojo, bg: "#FEE2E2" },
};

export const Escena3Celular: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entrada = spring({ frame, fps, config: { damping: 16 } });
  const zoom = interpolate(frame, [169, 205], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const ease = zoom * zoom * (3 - 2 * zoom);
  const escala = 1 + 0.55 * ease;
  // la fila "Sin ayuda" queda en el centro al hacer zoom
  const desplazaY = -ease * 140;
  return (
    <AbsoluteFill style={{ background: C.fondo, fontFamily: FUENTE, justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "absolute", left: 140, top: 400, width: 560, fontSize: 56, fontWeight: 700, color: C.texto,
        opacity: entrada - zoom }}>
        Cada unidad productiva, un estado claro
      </div>
      <div style={{ transform: `translateY(${(1 - entrada) * 200 + desplazaY}px) scale(${escala})`, transformOrigin: "50% 62%", opacity: entrada }}>
        <div style={{ width: 460, height: 900, borderRadius: 64, background: "#0F1B2D", padding: 18,
          boxShadow: "0 40px 80px rgba(15,27,45,0.25)" }}>
          <div style={{ width: "100%", height: "100%", borderRadius: 48, background: "#fff", overflow: "hidden" }}>
            <div style={{ background: C.azul, color: "#fff", padding: "56px 28px 24px", fontSize: 32, fontWeight: 700 }}>
              Unidades productivas
            </div>
            {FILAS.map((f) => {
              const s = spring({ frame: frame - f.t, fps, config: { damping: 14 } });
              const col = COLOR[f.e];
              const marcado = f.t < frame;
              const resalta = f.e !== "Recibió" && marcado;
              const destacar = f.e === "Sin ayuda" ? ease : 0;
              return (
                <div key={f.n} style={{ margin: "18px 20px", padding: "20px 22px", borderRadius: 20,
                  border: `3px solid ${resalta ? col.fg : "#E2E8F0"}`,
                  background: resalta ? col.bg : "#fff",
                  boxShadow: destacar ? `0 0 ${30 * destacar}px ${col.fg}66` : "none" }}>
                  <div style={{ fontSize: 26, color: C.texto, fontWeight: 600 }}>{f.n}</div>
                  <div style={{ marginTop: 14, display: "inline-block", fontSize: 26, fontWeight: 800, padding: "6px 18px",
                    borderRadius: 999, color: col.fg, background: marcado ? col.bg : "#F1F5F9",
                    opacity: marcado ? s : 0.5, transform: `scale(${marcado ? 0.7 + 0.3 * s : 1})` }}>
                    {marcado ? f.e : "Verificando…"}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
