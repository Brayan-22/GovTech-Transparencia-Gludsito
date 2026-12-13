import type React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { PerCharacterRise } from "../components/remocn/per-character-rise";
import { f } from "./config";
import { w } from "./marcas";
import { C, DISP, TEXTO } from "./tema";
import { useAparece, useSalto } from "./ui";

const PALABRAS: [string, number][] = [
  ["¿A", w(2, "¿a")],
  ["quién", w(2, "quién")],
  ["le", w(2, "le")],
  ["llegó?", w(2, "llegó")],
];

export const Escena2: React.FC = () => {
  const salto = useSalto();
  const ap = useAparece();
  const barra = ap(f(w(2, "llegó")), 14);
  return (
    <AbsoluteFill style={{ background: C.fondo, fontFamily: TEXTO }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 250, height: 90, fontFamily: DISP, color: C.atenuado }}>
        <Sequence from={f(0.05)} layout="none">
          <PerCharacterRise text="Hoy nadie puede responder una pregunta sencilla" fontSize={50} fontWeight={700} color={C.atenuado} distance={24} speed={1.4} />
        </Sequence>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 440, display: "flex", justifyContent: "center", gap: 30, fontFamily: DISP, fontWeight: 900, fontSize: 168, letterSpacing: "-0.03em", color: C.tinta, lineHeight: 1.1 }}>
        {PALABRAS.map(([p, t], i) => {
          const s = salto(f(t), 16);
          const ultima = i === PALABRAS.length - 1;
          return (
            <span
              key={p}
              style={{
                position: "relative",
                opacity: Math.min(1, s),
                transform: `translateY(${(1 - s) * 50}px)`,
                padding: "0 14px",
                color: ultima && barra > 0.5 ? C.profundo : C.tinta,
              }}
            >
              {ultima ? (
                <span
                  style={{ position: "absolute", left: 0, right: 0, bottom: 14, height: "46%", background: C.resalte, transformOrigin: "left", transform: `scaleX(${barra})`, zIndex: -1, borderRadius: 8 }}
                />
              ) : null}
              {p}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
