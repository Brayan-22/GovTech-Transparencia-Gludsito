import type React from "react";
import { AbsoluteFill } from "remotion";
import type { EscenaCfg } from "./config";
import { f } from "./config";
import { C, DISP, TEXTO } from "./tema";
import { Celular, type Frase, Frases, Pendiente, useAparece, useSalto } from "./ui";

// Escenas con grabación de pantalla (4, 5 y 7): celular a la izquierda y frases clave de la voz a la derecha.
export const EscenaCelular: React.FC<{
  cfg: EscenaCfg;
  frases: Frase[];
  rotulo?: { t: number; texto: string };
  sello?: { t: number; texto: string };
  tam?: number;
}> = ({ cfg, frases, rotulo, sello, tam }) => {
  const ap = useAparece();
  const salto = useSalto();
  const sp = sello ? salto(f(sello.t), 10) : 0;
  const rp = rotulo ? ap(f(rotulo.t), 14) : 0;
  return (
    <AbsoluteFill style={{ background: C.fondo, fontFamily: TEXTO }}>
      <div style={{ position: "absolute", left: 150, top: 100 }}>
        <Celular clips={cfg.clips ?? []} />
      </div>
      <div
        style={{
          position: "absolute",
          left: 720,
          right: 110,
          top: 0,
          bottom: 0,
          display: "flex",
          alignItems: "center",
        }}
      >
        <Frases frases={frases} tam={tam} />
      </div>
      {rotulo ? (
        <div
          style={{
            position: "absolute",
            left: 720,
            bottom: 70,
            padding: "10px 22px",
            borderRadius: 14,
            background: C.suave,
            border: `2px solid ${C.linea}`,
            fontSize: 28,
            fontWeight: 600,
            color: C.atenuado,
            opacity: rp,
            transform: `translateY(${(1 - rp) * 12}px)`,
          }}
        >
          {rotulo.texto}
        </div>
      ) : null}
      {sello ? (
        <div
          style={{
            position: "absolute",
            left: 720,
            bottom: 110,
            padding: "14px 34px",
            border: `6px solid ${C.malo}`,
            borderRadius: 14,
            color: C.malo,
            fontFamily: DISP,
            fontWeight: 900,
            fontSize: 48,
            letterSpacing: "0.04em",
            opacity: Math.min(1, sp) * 0.92,
            transform: `rotate(-5deg) scale(${1.5 - 0.5 * Math.min(1, sp)})`,
            transformOrigin: "left center",
          }}
        >
          {sello.texto}
        </div>
      ) : null}
      {(cfg.clips ?? []).some((c) => !c.listo) ? (
        <Pendiente
          texto="Pendiente: grabación de pantalla"
          style={{ position: "absolute", right: 60, top: 44 }}
        />
      ) : null}
    </AbsoluteFill>
  );
};
