import type React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { fr } from "./v2";
import { LogoTilde } from "./LogoTilde";
import { Marca } from "./Marca";
import { C, DISP, TEXTO } from "./tema";
import { useAparece, useSalto } from "./ui";

const limitar = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ---------- Escena 1: el problema y la pregunta ----------
const CIUDADES = ["Manizales", "Pereira", "Cali"];
const CIUDAD_T = [2.46, 3.16, 3.85]; // la voz nombra cada ciudad
const CX = [130, 700, 1270];
const CW = 520;
const CY = 120;
const FILA = 84;
const filaY = (r: number) => CY + 100 + r * FILA;
// [ciudad, fila]
const UNA: [number, number][] = [[0, 0], [0, 3], [1, 1], [1, 4], [2, 0], [2, 2], [2, 4]];
const DOS: [number, number][] = [[0, 0], [1, 1], [2, 2]];
const esUna = (c: number, r: number) => UNA.findIndex(([a, b]) => a === c && b === r);
const esDos = (c: number, r: number) => DOS.findIndex(([a, b]) => a === c && b === r);

const Chip: React.FC<{ texto: string; fondo: string; color: string; p: number }> = ({ texto, fondo, color, p }) => (
  <div style={{ padding: "6px 16px", borderRadius: 999, background: fondo, color, fontWeight: 700, fontSize: 24, opacity: p, transform: `scale(${0.8 + 0.2 * p})` }}>{texto}</div>
);

export const Escena1: React.FC = () => {
  const frame = useCurrentFrame();
  const ap = useAparece();
  const salto = useSalto();
  const s = (x: number) => fr(0, x);
  const contacto = s(10.45);
  const cardsOp = interpolate(frame, [s(9.3), s(9.85)], [1, 0], limitar);
  const rotuloOp = ap(s(0.5), 14) * interpolate(frame, [s(9.2), s(9.6)], [1, 0], limitar);
  const sepP = ap(s(6.85), 12);
  const preguntaP = ap(contacto + 8, 14);
  return (
    <AbsoluteFill style={{ background: C.fondo, fontFamily: TEXTO }}>
      <div style={{ opacity: cardsOp }}>
        {CIUDADES.map((ciudad, c) => {
          const p = Math.min(1, salto(s(0.3) + c * 4, 13));
          const resalta = ap(s(CIUDAD_T[c]), 10);
          return (
            <div key={ciudad} style={{ position: "absolute", left: CX[c], top: CY, width: CW, height: 560, borderRadius: 28, background: C.suave, border: `3px solid ${C.linea}`, opacity: p, transform: `translateY(${(1 - p) * -60}px)` }}>
              <div style={{ padding: "22px 30px 0", fontFamily: DISP, fontWeight: 900, fontSize: 46, color: C.profundo }}>
                <span style={{ background: `linear-gradient(${C.resalte}, ${C.resalte}) 0 100% / ${resalta * 100}% 0.28em no-repeat` }}>{ciudad}</span>
                <span style={{ fontSize: 22, fontWeight: 700, color: C.atenuado, marginLeft: 16, fontFamily: TEXTO }}>su propia lista</span>
              </div>
              {Array.from({ length: 5 }, (_, r) => {
                const iu = esUna(c, r);
                const id = esDos(c, r);
                const pu = iu >= 0 ? ap(s(1.35 + iu * 0.14), 10) : 0;
                const pd = id >= 0 ? ap(s(8.0 + id * 0.18), 10) : 0;
                const nada = iu < 0 ? ap(s(9.1 + r * 0.06 + c * 0.05), 10) : 0;
                return (
                  <div key={r} style={{ position: "absolute", left: 24, right: 24, top: filaY(r) - CY, height: 64, borderRadius: 16, background: C.fondo, border: `2px solid ${nada > 0.1 ? C.malo : C.linea}`, display: "flex", alignItems: "center", padding: "0 18px", gap: 16, boxShadow: nada > 0.5 ? `0 0 0 ${4 * nada}px ${C.malo}22` : undefined }}>
                    <div style={{ width: 30, height: 30, borderRadius: 15, background: C.gris }} />
                    <div style={{ width: 130, height: 14, borderRadius: 7, background: C.linea }} />
                    <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
                      {iu >= 0 ? <Chip texto="Apoyo" fondo={C.okFondo} color={C.ok} p={pu} /> : null}
                      {id >= 0 ? <Chip texto="otra vez" fondo={C.avisoFondo} color={C.aviso} p={pd} /> : null}
                      {iu < 0 ? <Chip texto="Nada" fondo={C.maloFondo} color={C.malo} p={nada} /> : null}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
        {[0, 1].map((i) => (
          <div key={i} style={{ position: "absolute", left: CX[i] + CW + 12, top: CY + 230, width: 46, height: 100, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", opacity: sepP }}>
            <div style={{ fontSize: 56, fontWeight: 900, color: C.malo, fontFamily: DISP }}>✕</div>
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", left: 130, right: 130, bottom: 110, textAlign: "center", fontSize: 28, color: C.atenuado, fontWeight: 600, opacity: rotuloOp }}>
        566 contratos de urgencia manifiesta en Cali, Pereira y Manizales desde el 10-ago-2026 · $260,7 mil millones · Fuente: SECOP II (datos.gov.co), consultado el 12-dic-2026
      </div>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 90 }}>
        <LogoTilde size={230} entrada={contacto - 34} contacto={contacto} />
        <div style={{ marginTop: 46, fontFamily: DISP, fontWeight: 800, fontSize: 70, color: C.tinta, opacity: preguntaP, transform: `translateY(${(1 - preguntaP) * 16}px)` }}>¿A quién le llegó?</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- Escena 2: la solución ----------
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
  { n: "Verificar", sub: "La entidad consulta antes de entregar", t: 3.7 },
  { n: "Entregar", sub: "El apoyo llega al comerciante", t: 4.7 },
  { n: "Confirmar", sub: "El comerciante confirma que le llegó", t: 6.9 },
];

export const Escena2: React.FC = () => {
  const ap = useAparece();
  const salto = useSalto();
  const s = (x: number) => fr(1, x);
  const regP = Math.min(1, salto(s(0.8), 14));
  const llego = ap(s(8.0), 10);
  const barra = ap(s(8.6), 12);
  return (
    <AbsoluteFill style={{ background: C.fondo, fontFamily: TEXTO }}>
      <div style={{ position: "absolute", left: 80, top: 56, opacity: ap(s(0.1), 14) }}>
        <Marca size={78} />
      </div>
      <div style={{ position: "absolute", left: 360, top: 190, width: 1200, height: 270, borderRadius: 32, background: C.suave, border: `4px solid ${C.acento}`, opacity: regP, transform: `scale(${0.92 + 0.08 * regP})`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 28 }}>
        <div style={{ fontFamily: DISP, fontWeight: 900, fontSize: 78, color: C.profundo, letterSpacing: "-0.02em" }}>Registro único</div>
        <div style={{ display: "flex", gap: 22 }}>
          {["Manizales", "Pereira", "Cali"].map((c, i) => {
            const p = ap(s(2.2 + i * 0.3), 10);
            return (
              <div key={c} style={{ padding: "10px 30px", borderRadius: 999, background: C.profundo, color: "#f1fbf7", fontFamily: DISP, fontWeight: 800, fontSize: 36, opacity: p, transform: `translateY(${(1 - p) * 18}px)` }}>
                {c}
              </div>
            );
          })}
        </div>
      </div>
      <div style={{ position: "absolute", left: 240, right: 240, top: 478, height: 78, display: "flex", alignItems: "center", justifyContent: "center", gap: 26, opacity: barra }}>
        <div style={{ fontFamily: DISP, fontWeight: 800, fontSize: 36, color: C.tinta }}>No reemplaza a nadie: une lo que ya hacen</div>
        {[["Alcaldías", 11.08], ["Nación", 12.0], ["Donantes", 12.7]].map(([n, t]) => {
          const p = ap(s(t as number), 10);
          return (
            <div key={n as string} style={{ padding: "8px 26px", borderRadius: 999, background: C.avisoFondo, color: C.aviso, fontFamily: DISP, fontWeight: 800, fontSize: 32, opacity: p, transform: `scale(${0.85 + 0.15 * p})` }}>
              {n}
            </div>
          );
        })}
      </div>
      {PASOS.map((p, i) => {
        const pp = Math.min(1, salto(s(p.t), 13));
        const ultimo = i === 2;
        const ok = ultimo ? llego : 0;
        return (
          <div key={p.n} style={{ position: "absolute", left: CX[i], top: 580, width: CW, height: 330, borderRadius: 28, background: ultimo && ok > 0.5 ? C.okFondo : C.fondo, border: `4px solid ${ultimo && ok > 0.5 ? C.ok : C.linea}`, opacity: pp, transform: `translateY(${(1 - pp) * 40}px)`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, textAlign: "center", padding: 30 }}>
            <Icono tipo={i} color={ultimo && ok > 0.5 ? C.ok : C.acento} />
            <div style={{ fontFamily: DISP, fontWeight: 900, fontSize: 50, color: C.tinta }}>{i + 1}. {p.n}</div>
            <div style={{ fontSize: 27, color: C.atenuado, fontWeight: 600 }}>{p.sub}</div>
            {ultimo ? <div style={{ position: "absolute", top: -26, right: 26, padding: "6px 22px", borderRadius: 999, background: C.ok, color: "#fff", fontFamily: DISP, fontWeight: 800, fontSize: 30, opacity: ok, transform: `scale(${0.8 + 0.2 * ok})` }}>Le llegó</div> : null}
          </div>
        );
      })}
      {[0, 1].map((i) => (
        <div key={i} style={{ position: "absolute", left: CX[i] + CW + 6, top: 720, width: 52, textAlign: "center", fontSize: 54, color: C.acento, fontFamily: DISP, opacity: ap(s(PASOS[i + 1].t), 10) }}>→</div>
      ))}
    </AbsoluteFill>
  );
};
