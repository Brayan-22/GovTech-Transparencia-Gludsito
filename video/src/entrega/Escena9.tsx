import type React from "react";
import { AbsoluteFill } from "remotion";
import { f } from "./config";
import { w, wFin } from "./marcas";
import { Marca } from "./Marca";
import { C, DISP, TEXTO } from "./tema";
import { useAparece, useSalto } from "./ui";

const LINEA1: [string, number][] = ["Para", "que", "la", "ayuda", "llegue", "una", "sola", "vez,"].map((p) => [p, w(9, p)]);
const LINEA2: [string, number][] = ["y", "a", "quien", "le", "toca."].map((p) => [p, w(9, p)]);

const Marcador: React.FC<{ texto: string; nota: string; t: number }> = ({ texto, nota, t }) => {
  const ap = useAparece();
  const p = ap(f(t), 14);
  return (
    <div style={{ opacity: p, transform: `translateY(${(1 - p) * 16}px)`, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
      <div style={{ padding: "18px 44px", border: `4px dashed ${C.aviso}`, background: C.avisoFondo, color: C.aviso, borderRadius: 22, fontFamily: "ui-monospace, Menlo, Consolas, monospace", fontWeight: 700, fontSize: 48 }}>{texto}</div>
      <div style={{ fontSize: 22, color: C.aviso, fontWeight: 700 }}>{nota}</div>
    </div>
  );
};

export const Escena9: React.FC = () => {
  const ap = useAparece();
  const salto = useSalto();
  const logoP = salto(f(0), 14);
  const palabra = ([w, t]: [string, number]) => {
    const p = ap(f(t), 10);
    return (
      <span key={w + t} style={{ display: "inline-block", opacity: p, transform: `translateY(${(1 - p) * 26}px)`, marginRight: 22 }}>
        {w}
      </span>
    );
  };
  return (
    <AbsoluteFill style={{ background: C.fondo, fontFamily: TEXTO, alignItems: "center" }}>
      <div style={{ position: "absolute", top: 90, opacity: Math.min(1, logoP), transform: `scale(${0.8 + 0.2 * Math.min(1, logoP)})` }}>
        <Marca size={150} />
      </div>
      <div style={{ position: "absolute", top: 340, width: 1800, textAlign: "center", fontFamily: DISP, fontWeight: 900, fontSize: 76, lineHeight: 1.14, color: C.tinta, letterSpacing: "-0.02em" }}>
        <div>{LINEA1.map(palabra)}</div>
        <div>{LINEA2.map(palabra)}</div>
      </div>
      <div style={{ position: "absolute", top: 650, display: "flex", gap: 70 }}>
        <Marcador texto="[enlace desplegado]" nota="Pendiente: enlace definitivo" t={wFin(9, "toca") - 0.2} />
        <Marcador texto="[nombre del equipo]" nota="Pendiente: nombre del equipo" t={wFin(9, "toca") - 0.05} />
      </div>
      <div style={{ position: "absolute", bottom: 80, fontSize: 32, fontWeight: 600, color: C.atenuado, opacity: ap(f(wFin(9, "toca")), 14) }}>
        GovTech Hackathon 2026 · Track Transparencia · MinTIC
      </div>
    </AbsoluteFill>
  );
};
