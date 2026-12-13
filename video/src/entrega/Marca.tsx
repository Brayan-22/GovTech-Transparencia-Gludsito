import type React from "react";
import { C, DISP } from "./tema";

const PATH =
  "M5 27C4 15 14 6 27 6c8 0 14 3 15 7 .6 2.4-1.6 3.6-4 2.6-2.6-1-5.6-1.6-8.6-1.4 3 1.2 5 3 5.4 4.8.4 2-1.8 2.8-3.6 1.6C27 17.6 22 17 18 19c-4 2-6.6 5.6-8 9.4-1.2 3.4-4.6 2.8-5-1.4z";

// Logo de Llegó copiado de prototipo/front/index.html (mismo SVG y misma palabra).
export const Isotipo: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <path fill={C.profundo} d={PATH} />
    <path fill={C.resalte} transform="rotate(180 24 24)" d={PATH} />
    <circle fill={C.profundo} cx="23.5" cy="23.5" r="4.6" />
  </svg>
);

export const Marca: React.FC<{ size: number; palabra?: boolean }> = ({ size, palabra = true }) => (
  <div style={{ display: "flex", alignItems: "center", gap: size * 0.16 }}>
    <Isotipo size={size} />
    {palabra ? (
      <span
        style={{
          fontFamily: DISP,
          fontWeight: 900,
          fontSize: size * 0.8,
          letterSpacing: "-0.035em",
          lineHeight: 1,
          color: C.profundo,
          transform: "skewX(-9deg)",
          display: "inline-block",
        }}
      >
        Llegó
      </span>
    ) : null}
  </div>
);
