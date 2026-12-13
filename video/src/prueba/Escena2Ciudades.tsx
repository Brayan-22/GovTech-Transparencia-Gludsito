import { AbsoluteFill, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { PerCharacterRise } from "../components/remocn/per-character-rise";
import { C, FUENTE } from "./tema";

const CIUDADES = [
  { n: "Manizales", x: 520, y: 380 },
  { n: "Pereira", x: 960, y: 560 },
  { n: "Cali", x: 1400, y: 380 },
];
// Frame en que la voz nombra cada ciudad (marcas de palabra de AD-berto a 1,12x: 0 s, 1,06 s, 1,87 s).
const ENTRADA = [2, 31, 55];
const LINEAS = [
  [0, 1],
  [1, 2],
  [0, 2],
];

export const Escena2Ciudades: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: C.fondo, fontFamily: FUENTE }}>
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        {LINEAS.map(([a, b], i) => {
          const p = interpolate(frame, [ENTRADA[b] + 2, ENTRADA[b] + 27], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          const A = CIUDADES[a];
          const B = CIUDADES[b];
          return (
            <line key={i} x1={A.x} y1={A.y} x2={A.x + (B.x - A.x) * p} y2={A.y + (B.y - A.y) * p}
              stroke={C.gris} strokeWidth={5} strokeDasharray="4 14" strokeLinecap="round" />
          );
        })}
        {CIUDADES.map((c, i) => {
          const s = spring({ frame: frame - ENTRADA[i], fps, config: { damping: 12 } });
          const pulso = (Math.max(0, frame - ENTRADA[i]) % 45) / 45;
          return (
            <g key={c.n}>
              <circle cx={c.x} cy={c.y} r={22 + pulso * 50 } fill="none" stroke={C.azul} strokeWidth={4}
                opacity={(1 - pulso) * 0.6 * s} />
              <circle cx={c.x} cy={c.y} r={24 * s} fill={C.azul} />
            </g>
          );
        })}
      </svg>
      {CIUDADES.map((c, i) => {
        const s = spring({ frame: frame - ENTRADA[i] - 4, fps });
        return (
          <div key={c.n} style={{ position: "absolute", left: c.x - 150, top: c.y + 50, width: 300, textAlign: "center",
            fontSize: 54, fontWeight: 700, color: C.texto, opacity: s, transform: `translateY(${(1 - s) * 20}px)` }}>
            {c.n}
          </div>
        );
      })}
      <div style={{ position: "absolute", top: 780, width: "100%", height: 120, display: "flex", justifyContent: "center" }}>
        <Sequence from={60} layout="none">
          <PerCharacterRise text="Tres ciudades, tres registros que no se cruzan" fontSize={62} fontWeight={600} color={C.texto} distance={30} />
        </Sequence>
      </div>
    </AbsoluteFill>
  );
};
