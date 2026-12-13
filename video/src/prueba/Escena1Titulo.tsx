import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FUENTE } from "./tema";

const PALABRAS = ["¿Quién", "recibió", "qué", "ayuda?"];

export const Escena1Titulo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const linea = interpolate(frame, [40, 70], [0, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: C.fondo, justifyContent: "center", alignItems: "center", fontFamily: FUENTE }}>
      <div style={{ display: "flex", gap: 28, fontSize: 104, fontWeight: 800, color: C.texto }}>
        {PALABRAS.map((p, i) => {
          const s = spring({ frame: frame - i * 10, fps, config: { damping: 14, stiffness: 120 } });
          return (
            <span
              key={p}
              style={{
                display: "inline-block",
                opacity: s,
                transform: `translateY(${(1 - s) * 80}px) scale(${0.9 + 0.1 * s})`,
                color: i === 3 ? C.azul : C.texto,
              }}
            >
              {p}
            </span>
          );
        })}
      </div>
      <div style={{ position: "absolute", top: 640, width: 900 * linea, height: 8, background: C.azul, borderRadius: 4 }} />
    </AbsoluteFill>
  );
};
