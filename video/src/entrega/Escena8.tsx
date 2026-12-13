import type React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { f } from "./config";
import { w } from "./marcas";
import { Marca } from "./Marca";
import { C, DISP, TEXTO } from "./tema";
import { useAparece, useSalto } from "./ui";

const ENTIDADES = [
  { n: "Registraduría", sub: "Cédulas", y: 330, t: w(8, "Registraduría") - 0.1 },
  { n: "SECOP II", sub: "Contratación", y: 520, t: w(8, "SECOP") - 0.1 },
  { n: "DANE", sub: "Estadísticas", y: 710, t: w(8, "DANE") - 0.1 },
];
const CAPTIONS = [
  { t: w(8, "no"), texto: "No reemplaza los sistemas de las entidades" },
  { t: w(8, "conecta") - 0.1, texto: "Se conecta con datos que el Estado ya tiene" },
  { t: w(8, "publica") - 0.1, texto: "No publica datos personales" },
  { t: w(8, "sirve") - 0.1, texto: "Sirve para cualquier emergencia, no solo para este sismo" },
];

export const Escena8: React.FC = () => {
  const frame = useCurrentFrame();
  const ap = useAparece();
  const salto = useSalto();
  const idx = CAPTIONS.reduce((a, c, i) => (frame >= f(c.t) ? i : a), 0);
  const cap = CAPTIONS[idx];
  const capP = ap(f(cap.t), 12);
  const centroP = salto(f(w(8, "no")), 14);
  const salidaP = ap(f(w(8, "publica")), 14);
  const emergP = ap(f(w(8, "cualquier")), 14);
  return (
    <AbsoluteFill style={{ background: C.fondo, fontFamily: TEXTO }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 90, textAlign: "center", fontFamily: DISP, fontWeight: 800, fontSize: 56, color: C.profundo, letterSpacing: "-0.015em", opacity: capP, transform: `translateY(${(1 - capP) * 14}px)` }}>
        {cap.texto}
      </div>

      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {ENTIDADES.map((e) => {
          const p = ap(f(e.t + 0.15), 14);
          const x1 = 560;
          const x2 = 800;
          return <line key={e.n} x1={x1} y1={e.y} x2={x1 + (x2 - x1) * p} y2={520 + (e.y - 520) * (1 - p)} stroke={C.acento} strokeWidth={5} strokeLinecap="round" strokeDasharray="2 14" />;
        })}
        <line x1={1120} y1={520} x2={1120 + 290 * salidaP} y2={520} stroke={C.acento} strokeWidth={6} strokeLinecap="round" />
        <path d={`M${1410 + 290 * salidaP - 300 - 22 + 0} 498 L${1410 + 290 * salidaP - 300} 520 L${1410 + 290 * salidaP - 300 - 22} 542`} fill="none" stroke={C.acento} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" opacity={salidaP} />
      </svg>

      {ENTIDADES.map((e) => {
        const p = salto(f(e.t), 14);
        return (
          <div key={e.n} style={{ position: "absolute", left: 200, top: e.y - 62, width: 360, height: 124, borderRadius: 24, background: "#fff", border: `3px solid ${C.linea}`, boxShadow: "0 14px 30px rgba(6,75,75,0.10)", padding: "20px 28px", opacity: Math.min(1, p), transform: `translateX(${(1 - Math.min(1, p)) * -60}px)` }}>
            <div style={{ fontFamily: DISP, fontWeight: 900, fontSize: 42, color: C.profundo }}>{e.n}</div>
            <div style={{ fontSize: 26, color: C.atenuado, fontWeight: 600 }}>{e.sub}</div>
          </div>
        );
      })}

      <div style={{ position: "absolute", left: 800, top: 410, width: 320, height: 220, borderRadius: 32, background: C.suave, border: `3px solid ${C.acento}`, display: "flex", alignItems: "center", justifyContent: "center", opacity: Math.min(1, centroP), transform: `scale(${0.85 + 0.15 * Math.min(1, centroP)})` }}>
        <Marca size={70} />
      </div>

      <div style={{ position: "absolute", left: 1440, top: 420, width: 320, height: 200, borderRadius: 28, background: C.profundo, color: "#f1fbf7", padding: "26px 30px", opacity: salidaP, transform: `translateX(${(1 - salidaP) * 40}px)` }}>
        <svg width={64} height={50} viewBox="0 0 64 50" aria-hidden="true">
          <rect x="4" y="26" width="14" height="22" rx="3" fill={C.resalte} />
          <rect x="25" y="12" width="14" height="36" rx="3" fill={C.resalte} />
          <rect x="46" y="2" width="14" height="46" rx="3" fill={C.resalte} />
        </svg>
        <div style={{ fontFamily: DISP, fontWeight: 900, fontSize: 40, lineHeight: 1.1, marginTop: 10 }}>Solo cifras agregadas</div>
      </div>

      <div style={{ position: "absolute", left: 0, right: 0, top: 880, display: "flex", justifyContent: "center", alignItems: "center", gap: 22, opacity: emergP, transform: `translateY(${(1 - emergP) * 20}px)` }}>
        <span style={{ fontFamily: DISP, fontWeight: 800, fontSize: 40, padding: "10px 30px", borderRadius: 999, background: C.suave, border: `2px solid ${C.linea}`, color: C.profundo }}>Este sismo</span>
        <span style={{ fontFamily: DISP, fontWeight: 900, fontSize: 44, color: C.acento }}>+</span>
        <span style={{ fontFamily: DISP, fontWeight: 900, fontSize: 40, padding: "10px 34px", borderRadius: 999, background: C.profundo, color: "#f1fbf7" }}>Cualquier emergencia</span>
      </div>
    </AbsoluteFill>
  );
};
