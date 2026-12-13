import type React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Isotipo } from "./Marca";
import { C, DISP } from "./tema";

const limitar = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Corte entre el acento y la «o» del glifo «ó».
// La tilde es el acento del propio glifo «ó» (Archivo 900): en el alto de línea 1, el acento ocupa 0,109 a 0,241 em
// y la «o» empieza en 0,294 em (medido sobre un render a 1000 px). Se corta en 0,267 em.
const CORTE = 0.267;
export const FRAMES_VUELO = 10; // frames entre el inicio del vuelo y el primer contacto con la «o»

// Logo de Llegó donde la palabra se escribe «Llego» y la tilde llega y se posa sobre la «o».
// `entrada`: frame en que empieza a aparecer el isotipo; `contacto`: frame en que la tilde toca la «o».
export const LogoTilde: React.FC<{ size: number; entrada: number; contacto: number; sinTilde?: boolean }> = ({
  size,
  entrada,
  contacto,
  sinTilde,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fs = size * 0.8;
  const simbolo = interpolate(frame, [entrada, entrada + 8], [0, 1], { ...limitar });
  const inicioVuelo = contacto - FRAMES_VUELO;
  const vuelo = spring({ frame: frame - inicioVuelo, fps, config: { damping: 8, stiffness: 60, mass: 1 } });
  const visible = frame >= inicioVuelo ? 1 : 0;
  const desde = frame - contacto;
  // Golpe en la «o»: se aplasta un poco y vuelve.
  const golpe = desde >= 0 ? Math.exp(-desde / 4) * Math.cos(desde / 1.6) : 0;
  const color = interpolate(desde, [2, 12], [0, 1], { ...limitar });
  const destello = interpolate(desde, [0, 16], [1, 0], { ...limitar });
  const letras = ["L", "l", "e", "g"];
  const letra = (ch: string, i: number) => {
    const p = interpolate(frame, [entrada + 8 + i * 2, entrada + 8 + i * 2 + 8], [0, 1], { ...limitar });
    return (
      <span key={i} style={{ display: "inline-block", opacity: p, transform: `translateY(${(1 - p) * 0.28}em)` }}>
        {ch}
      </span>
    );
  };
  const po = interpolate(frame, [entrada + 8 + 8, entrada + 8 + 16], [0, 1], { ...limitar });
  return (
    <div style={{ display: "flex", alignItems: "center", gap: size * 0.16 }}>
      <div style={{ opacity: simbolo, transform: `scale(${0.7 + 0.3 * simbolo})` }}>
        <Isotipo size={size} />
      </div>
      <span
        style={{
          fontFamily: DISP,
          fontWeight: 900,
          fontSize: fs,
          letterSpacing: "-0.035em",
          lineHeight: 1,
          color: C.profundo,
          transform: "skewX(-9deg)",
          display: "inline-block",
          whiteSpace: "nowrap",
        }}
      >
        {letras.map(letra)}
        <span style={{ position: "relative", display: "inline-block", lineHeight: 1 }}>
          {/* Base: la «ó» real de la fuente sin su acento (se recorta la franja superior). */}
          <span
            style={{
              display: "inline-block",
              opacity: po,
              clipPath: `inset(${CORTE}em -0.5em 0 -0.5em)`,
              transform: `translateY(${(1 - po) * 0.28}em) scale(${1 + 0.06 * golpe}, ${1 - 0.06 * golpe})`,
              transformOrigin: "50% 100%",
            }}
          >
            ó
          </span>
          {/* Tilde: el acento de esa misma «ó» (solo la franja superior), animado aparte. En reposo coincide con el glifo. */}
          {!sinTilde && visible ? (
            <span
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                opacity: Math.min(1, vuelo * 3),
                transform: `translateY(${(1 - vuelo) * -0.9}em) rotate(${(1 - vuelo) * -14}deg)`,
                transformOrigin: "50% 100%",
                filter: destello > 0.02 ? `drop-shadow(0 0 ${0.14 * destello}em ${C.resalte})` : undefined,
              }}
            >
              <span
                style={{
                  display: "inline-block",
                  color: desde < 2 ? C.resalte : mezcla(C.resalte, C.profundo, color),
                  clipPath: `inset(0 -0.5em ${1 - CORTE}em -0.5em)`,
                }}
              >
                ó
              </span>
            </span>
          ) : null}
        </span>
      </span>
    </div>
  );
};

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mezcla = (a: string, b: string, t: number) => {
  const x = hex(a);
  const y = hex(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(",")})`;
};
