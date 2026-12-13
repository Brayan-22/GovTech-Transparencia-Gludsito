import type React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { f } from "./config";
import { w } from "./marcas";
import { C, DISP, TEXTO } from "./tema";
import { useAparece, useSalto } from "./ui";

const CIUDADES = ["Manizales", "Pereira", "Cali"];
const CARD_X = [110, 710, 1310];
const CARD_W = 500;
const CARD_Y = 250;
const filaY = (r: number) => CARD_Y + 160 + r * 98;
const dotX = (c: number) => CARD_X[c] + 62;

// Fuentes de ayuda: aparecen cuando la voz las nombra (marcas de marcas.ts: alcaldías, Gobierno, empresas).
const FUENTES = [
  { n: "Alcaldías", x: 560, t: w(1, "alcaldías") },
  { n: "Gobierno nacional", x: 960, t: w(1, "Gobierno") },
  { n: "Empresas y donantes", x: 1360, t: w(1, "empresas") },
];
// [ciudad, fila] que recibe cada fuente. M0, P2 y C3 reciben dos veces; M2, M4, P0, P3, C1 y C2 nada.
const ENVIOS: [number, number][][] = [
  [[0, 0], [1, 2], [2, 0], [0, 3]],
  [[0, 0], [1, 1], [2, 3], [2, 4]],
  [[1, 2], [2, 3], [0, 1], [1, 4]],
];
const VUELO = 16; // frames de vuelo de cada ayuda

type Envio = { c: number; r: number; salida: number; llegada: number; src: number };
const envios: Envio[] = ENVIOS.flatMap((lista, src) =>
  lista.map(([c, r], k) => {
    const salida = f(FUENTES[src].t + 0.12 + k * 0.17);
    return { c, r, src, salida, llegada: salida + VUELO };
  }),
);

export const Escena1: React.FC = () => {
  const frame = useCurrentFrame();
  const ap = useAparece();
  const salto = useSalto();
  const cuenta = (c: number, r: number) => envios.filter((e) => e.c === c && e.r === r);

  return (
    <AbsoluteFill style={{ background: C.fondo, fontFamily: TEXTO }}>
      {/* Fuentes de ayuda */}
      {FUENTES.map((fu, i) => {
        const p = salto(f(fu.t), 12);
        return (
          <div
            key={fu.n}
            style={{
              position: "absolute",
              left: fu.x - 190,
              top: 70,
              width: 380,
              height: 74,
              borderRadius: 37,
              background: C.profundo,
              color: "#f1fbf7",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: DISP,
              fontWeight: 800,
              fontSize: 32,
              opacity: Math.min(1, p),
              transform: `scale(${0.8 + 0.2 * p})`,
            }}
          >
            {fu.n}
          </div>
        );
      })}

      {/* Listas */}
      {CIUDADES.map((ciudad, c) => {
        const caida = salto(f(0.1) + c * 4, 13);
        const sep = ap(f(w(1, "cada") + c * 0.3), 12);
        return (
          <div
            key={ciudad}
            style={{
              position: "absolute",
              left: CARD_X[c],
              top: CARD_Y,
              width: CARD_W,
              height: 640,
              borderRadius: 28,
              background: "#fff",
              border: `3px solid ${sep > 0 ? C.acento : C.linea}`,
              boxShadow: "0 18px 40px rgba(6,75,75,0.10)",
              transform: `translateY(${(1 - caida) * -1000}px)`,
            }}
          >
            <div style={{ padding: "26px 34px", fontFamily: DISP, fontWeight: 900, fontSize: 46, color: C.profundo, letterSpacing: "-0.02em" }}>
              {ciudad}
            </div>
            <div style={{ position: "absolute", left: 0, right: 0, top: 96, height: 3, background: C.linea }} />
          </div>
        );
      })}

      {/* Filas (puntos = comercios, sin nombres) */}
      {CIUDADES.map((_, c) =>
        [0, 1, 2, 3, 4].map((r) => {
          const caida = salto(f(0.1) + c * 4, 13);
          const lleg = cuenta(c, r);
          const recibidas = lleg.filter((e) => frame >= e.llegada).length;
          const doble = lleg.length === 2;
          const sinNada = lleg.length === 0;
          const pDoble = doble ? ap(f(w(1, "dos")), 10) : 0;
          const pNada = sinNada ? ap(f(w(1, "Otros")), 10) : 0;
          const color = recibidas > 0 ? C.ok : C.gris;
          const y = filaY(r) + (1 - caida) * -1000;
          return (
            <div key={`${c}-${r}`}>
              <div
                style={{
                  position: "absolute",
                  left: dotX(c) - 22,
                  top: y - 22,
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  background: color,
                  border: pNada > 0 ? `4px dashed ${C.malo}` : "4px solid transparent",
                  boxSizing: "border-box",
                  transform: `scale(${1 + (recibidas > 0 ? 0.0 : 0)})`,
                }}
              />
              <div style={{ position: "absolute", left: dotX(c) + 50, top: y - 14, width: 200, height: 14, borderRadius: 7, background: C.linea }} />
              <div style={{ position: "absolute", left: dotX(c) + 50, top: y + 6, width: 120, height: 11, borderRadius: 6, background: C.suave }} />
              {doble ? (
                <div
                  style={{
                    position: "absolute",
                    left: dotX(c) + 300,
                    top: y - 24,
                    padding: "6px 20px",
                    borderRadius: 999,
                    background: C.avisoFondo,
                    color: C.aviso,
                    border: `2px solid ${C.aviso}`,
                    fontFamily: DISP,
                    fontWeight: 900,
                    fontSize: 30,
                    opacity: pDoble,
                    transform: `scale(${0.7 + 0.3 * pDoble})`,
                  }}
                >
                  ×2
                </div>
              ) : null}
              {sinNada ? (
                <div
                  style={{
                    position: "absolute",
                    left: dotX(c) + 300,
                    top: y - 24,
                    padding: "6px 20px",
                    borderRadius: 999,
                    background: C.maloFondo,
                    color: C.malo,
                    border: `2px solid ${C.malo}`,
                    fontFamily: DISP,
                    fontWeight: 900,
                    fontSize: 30,
                    opacity: pNada,
                    transform: `scale(${0.7 + 0.3 * pNada})`,
                  }}
                >
                  0
                </div>
              ) : null}
            </div>
          );
        }),
      )}

      {/* Ayudas en vuelo */}
      {envios.map((e, i) => {
        const p = interpolate(frame, [e.salida, e.llegada], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
        if (frame < e.salida || frame > e.llegada + 2) return null;
        const x0 = FUENTES[e.src].x;
        const y0 = 144;
        const x = x0 + (dotX(e.c) - x0) * p;
        const y = y0 + (filaY(e.r) - y0) * p;
        return <div key={i} style={{ position: "absolute", left: x - 14, top: y - 14, width: 28, height: 28, borderRadius: 14, background: C.resalte, border: `3px solid ${C.profundo}` }} />;
      })}

      {/* Las listas no se cruzan (voz: «nadie las cruza») */}
      {[610, 1210].map((x, i) => {
        const p = ap(f(w(1, "nadie") + i * 0.25), 10);
        return (
          <div key={x} style={{ position: "absolute", left: x, top: CARD_Y + 270, width: 100, height: 100, opacity: p, transform: `scale(${0.6 + 0.4 * p})` }}>
            <svg width={100} height={100} viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="34" fill={C.fondo} stroke={C.malo} strokeWidth="5" />
              <path d="M36 36l28 28M64 36L36 64" stroke={C.malo} strokeWidth="7" strokeLinecap="round" />
            </svg>
          </div>
        );
      })}

      {/* Rótulo con la cifra y su fuente (visible desde «dos veces» hasta el final de la escena) */}
      {(() => {
        const p = ap(f(w(1, "dos") + 0.1), 14);
        return (
          <div
            style={{
              position: "absolute",
              left: 110,
              top: 922,
              padding: "10px 26px",
              borderRadius: 16,
              background: C.suave,
              border: `2px solid ${C.linea}`,
              opacity: p,
              transform: `translateY(${(1 - p) * 14}px)`,
            }}
          >
            <div style={{ fontSize: 32, fontWeight: 700, color: C.tinta, lineHeight: 1.3 }}>566 contratos de urgencia en las tres ciudades desde el sismo</div>
            <div style={{ fontSize: 26, color: C.atenuado, lineHeight: 1.3 }}>Fuente: SECOP II, datos.gov.co, consultado el 12-dic-2026</div>
          </div>
        );
      })()}
    </AbsoluteFill>
  );
};
