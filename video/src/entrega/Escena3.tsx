import type React from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame } from "remotion";
import { f } from "./config";
import { w } from "./marcas";
import { Marca } from "./Marca";
import { C, DISP, TEXTO } from "./tema";
import { useAparece, useSalto } from "./ui";

const limitar = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Icono: React.FC<{ tipo: number; color: string }> = ({ tipo, color }) => (
  <svg width={96} height={96} viewBox="0 0 48 48" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
    {tipo === 0 ? (
      <>
        <path d="M24 5l15 6v11c0 10-6.5 17-15 21C15.5 39 9 32 9 22V11z" />
        <path d="M17 24l5 5 9-10" />
      </>
    ) : tipo === 1 ? (
      <>
        <path d="M6 16l18-9 18 9v18l-18 9-18-9z" />
        <path d="M6 16l18 9 18-9M24 25v18" />
      </>
    ) : (
      <>
        <rect x="14" y="4" width="20" height="40" rx="5" />
        <path d="M19 25l4 4 7-8" />
      </>
    )}
  </svg>
);

const PASOS = [
  { n: "Verificar", sub: "La entidad consulta antes de entregar", t: w(3, "verifica") - 0.15 },
  { n: "Entregar", sub: "La ayuda sale al comerciante", t: w(3, "ayuda") },
  { n: "Confirmar", sub: "El comerciante dice que le llegó", t: w(3, "confirma") },
];

export const Escena3: React.FC = () => {
  const frame = useCurrentFrame();
  const ap = useAparece();
  const salto = useSalto();
  const subirP = interpolate(frame, [f(w(3, "Antes") - 0.4), f(w(3, "Antes") + 0.3)], [0, 1], limitar);
  const logoP = ap(f(0.15), 18);
  const subP = ap(f(w(3, "registro")), 14) * (1 - ap(f(w(3, "Antes") - 0.4), 10));
  const slotsP = ap(f(w(3, "Antes") - 0.2), 14);
  return (
    <AbsoluteFill style={{ background: C.fondo, fontFamily: TEXTO }}>
      {/* Partículas que se arman en el logo */}
      {Array.from({ length: 64 }, (_, i) => {
        const a = random(`a${i}`) * Math.PI * 2;
        const rad = 500 + random(`r${i}`) * 400;
        const dx = 920 + (random(`x${i}`) - 0.5) * 360;
        const dy = 330 + (random(`y${i}`) - 0.5) * 200;
        const p = interpolate(frame, [f(0) + (i % 8), f(0.9) + (i % 8)], [0, 1], { ...limitar });
        const e = 1 - Math.pow(1 - p, 3);
        const x = dx + Math.cos(a) * rad * (1 - e);
        const y = dy + Math.sin(a) * rad * (1 - e);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y - subirP * 220,
              width: 14,
              height: 14,
              borderRadius: 7,
              background: i % 3 === 0 ? C.resalte : C.profundo,
              opacity: Math.min(1, p * 2) * (1 - logoP),
            }}
          />
        );
      })}
      {/* Logo animado */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 270,
          display: "flex",
          justifyContent: "center",
          opacity: logoP,
          transform: `translateY(${-subirP * 220}px) scale(${(0.85 + 0.15 * logoP) * (1 - subirP * 0.35)})`,
        }}
      >
        <Marca size={190} />
      </div>
      {/* Registro único */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 640, display: "flex", justifyContent: "center", gap: 18, opacity: subP, transform: `translateY(${(1 - subP) * 16}px)` }}>
        {["Un registro único", "Manizales", "Pereira", "Cali"].map((t, i) => (
          <span
            key={t}
            style={{
              fontFamily: DISP,
              fontWeight: 800,
              fontSize: 44,
              padding: "10px 28px",
              borderRadius: 999,
              background: i === 0 ? C.profundo : C.suave,
              color: i === 0 ? "#f1fbf7" : C.profundo,
              border: `2px solid ${i === 0 ? C.profundo : C.linea}`,
            }}
          >
            {t}
          </span>
        ))}
      </div>
      {/* Tres pasos */}
      <div style={{ position: "absolute", left: 130, right: 130, top: 470, display: "flex", gap: 56, opacity: slotsP }}>
        {PASOS.map((p, i) => {
          const act = salto(f(p.t), 14);
          const on = frame >= f(p.t);
          return (
            <div
              key={p.n}
              style={{
                flex: 1,
                height: 400,
                borderRadius: 32,
                border: `3px ${on ? "solid" : "dashed"} ${on ? C.acento : C.linea}`,
                background: on ? "#fff" : "transparent",
                boxShadow: on ? "0 18px 40px rgba(6,75,75,0.12)" : "none",
                padding: 36,
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                gap: 20,
                opacity: on ? 1 : 0.5,
                transform: `translateY(${on ? (1 - Math.min(1, act)) * 24 : 0}px)`,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", width: "100%", alignItems: "center" }}>
                <div style={{ width: 120, height: 120, borderRadius: 60, background: on ? C.resalte : C.suave, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Icono tipo={i} color={C.profundo} />
                </div>
                <span style={{ fontFamily: DISP, fontWeight: 900, fontSize: 80, color: C.linea }}>{i + 1}</span>
              </div>
              <div style={{ fontFamily: DISP, fontWeight: 900, fontSize: 64, color: C.profundo, letterSpacing: "-0.02em" }}>{p.n}</div>
              <div style={{ fontSize: 30, color: C.atenuado, lineHeight: 1.3, fontWeight: 600 }}>{p.sub}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
