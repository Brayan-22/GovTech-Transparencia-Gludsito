import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FUENTE } from "./tema";

export const Escena4Cierre: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 200 } });
  const sub = interpolate(frame, [25, 50], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: C.texto, justifyContent: "center", alignItems: "center", fontFamily: FUENTE }}>
      <div style={{ fontSize: 110, fontWeight: 800, color: "#fff", opacity: s, transform: `translateY(${(1 - s) * 40}px)` }}>
        Video de prueba · Transparencia
      </div>
      <div style={{ marginTop: 30, width: 500 * sub, height: 6, background: "#60A5FA", borderRadius: 3 }} />
    </AbsoluteFill>
  );
};
