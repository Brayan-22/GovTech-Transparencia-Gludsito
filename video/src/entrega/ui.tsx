import type React from "react";
import { Easing, interpolate, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { Clip } from "./config";
import { f, FPS } from "./config";
import { C, DISP, TEXTO } from "./tema";

const limitar = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Progreso 0..1 con salida suave desde el frame `inicio`.
export const useAparece = () => {
  const frame = useCurrentFrame();
  return (inicio: number, dur = 12) =>
    interpolate(frame, [inicio, inicio + dur], [0, 1], { ...limitar, easing: Easing.out(Easing.cubic) });
};

export const useSalto = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (inicio: number, damping = 14) => spring({ frame: frame - inicio, fps, config: { damping } });
};

// Marcador discreto e inequívoco de material pendiente (este corte no es el entregable).
export const Pendiente: React.FC<{ texto: string; style?: React.CSSProperties }> = ({ texto, style }) => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 10,
      padding: "8px 16px",
      borderRadius: 999,
      border: `2px dashed ${C.aviso}`,
      background: C.avisoFondo,
      color: C.aviso,
      fontFamily: TEXTO,
      fontWeight: 700,
      fontSize: 22,
      ...style,
    }}
  >
    <span style={{ width: 10, height: 10, borderRadius: 5, background: C.aviso }} />
    {texto}
  </div>
);

// Mockup de celular. Cada clip `listo` se reproduce desde `ini` (s del archivo) a velocidad `vel`, a partir de la
// voz en el segundo `desde`, hasta que arranca el siguiente. Los `focos` hacen un zoom suave y un marco sobre el dato
// clave (coordenadas en fracciones del viewport grabado: 390 x 844). Sin clip listo muestra el recuadro de pendiente.
const ASPECTO = 1688 / 780; // alto / ancho de las grabaciones

const Plano: React.FC<{ clip: Clip }> = ({ clip }) => {
  const frame = useCurrentFrame();
  const ts = clip.desde + frame / FPS; // segundo de la voz equivalente
  const vel = clip.vel ?? 1;
  const ini = clip.ini ?? 0;
  const focos = clip.focos ?? [];
  // Un solo foco activo a la vez; progreso 0..1 con entrada y salida suaves.
  let zoom = 1;
  let ox = 0.5;
  let oy = 0.5;
  const marcos: React.ReactNode[] = [];
  focos.forEach((fo, i) => {
    const p = interpolate(ts, [fo.desde, fo.desde + 0.45, fo.hasta - 0.35, fo.hasta], [0, 1, 1, 0], {
      ...limitar,
      easing: Easing.inOut(Easing.cubic),
    });
    if (p <= 0) return;
    const z = 1 + ((fo.zoom ?? 1.18) - 1) * p;
    if (z > zoom) {
      zoom = z;
      const cx = fo.x + fo.w / 2;
      const cy = fo.y + fo.h / 2;
      const S = fo.zoom ?? 1.18;
      // Origen de la escala que lleva el centro del dato hacia el centro de la pantalla (acotado a 0..1).
      ox = Math.min(1, Math.max(0, (0.5 - cx * S) / (1 - S)));
      oy = Math.min(1, Math.max(0, (0.5 - cy * S) / (1 - S)));
    }
    const color = fo.tono === "malo" ? C.malo : fo.tono === "aviso" ? C.aviso : C.acento;
    const px = 0.012;
    const py = 0.006;
    marcos.push(
      <div
        key={i}
        style={{
          position: "absolute",
          left: `${(fo.x - px) * 100}%`,
          top: `${(fo.y - py) * 100}%`,
          width: `${(fo.w + px * 2) * 100}%`,
          height: `${(fo.h + py * 2) * 100}%`,
          border: `5px solid ${color}`,
          borderRadius: 18,
          boxShadow: `0 0 0 ${6 * p}px ${color}22, 0 0 28px ${color}55`,
          opacity: p,
        }}
      />,
    );
  });
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: "100%",
        aspectRatio: `${1 / ASPECTO}`,
        transform: `scale(${zoom})`,
        transformOrigin: `${ox * 100}% ${oy * 100}%`,
      }}
    >
      <OffthreadVideo
        src={staticFile(`assets/${clip.archivo}`)}
        muted
        trimBefore={Math.round(ini * FPS)}
        playbackRate={vel}
        style={{ width: "100%", height: "100%", display: "block" }}
      />
      {marcos}
    </div>
  );
};

export const Celular: React.FC<{ clips: Clip[] }> = ({ clips }) => {
  const frame = useCurrentFrame();
  const sec = (frame - f(0)) / FPS;
  let activo = 0;
  clips.forEach((c, i) => {
    if (sec >= c.desde) activo = i;
  });
  const clip = clips[activo];
  return (
    <div
      style={{
        width: 430,
        height: 880,
        borderRadius: 64,
        background: C.tinta,
        padding: 16,
        boxShadow: "0 30px 70px rgba(6,75,75,0.22)",
        position: "relative",
      }}
    >
      <div style={{ position: "absolute", top: 24, left: "50%", marginLeft: -7, width: 14, height: 14, borderRadius: 7, background: C.tinta, zIndex: 3 }} />
      <div style={{ width: "100%", height: "100%", borderRadius: 50, overflow: "hidden", background: C.suave, position: "relative" }}>
        {clips.map((c, i) => {
          if (!c.listo) return null;
          const desde = f(c.desde);
          const sig = clips[i + 1];
          // Cada plano dura hasta que arranca el siguiente (o hasta el final de la escena).
          const dur = sig ? f(sig.desde) - desde : undefined;
          return (
            <Sequence key={i} from={desde} durationInFrames={dur} layout="none">
              <Plano clip={c} />
            </Sequence>
          );
        })}
        {!clip.listo ? (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `repeating-linear-gradient(135deg, ${C.suave} 0 22px, ${C.fondo} 22px 44px)`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 22,
              padding: 40,
              textAlign: "center",
            }}
          >
            <Pendiente texto="Pendiente: grabación de pantalla" style={{ fontSize: 24, padding: "12px 20px" }} />
            <div
              key={clip.archivo}
              style={{
                fontFamily: "ui-monospace, Menlo, Consolas, monospace",
                fontSize: 19,
                color: C.tinta,
                background: C.fondo,
                border: `2px solid ${C.linea}`,
                borderRadius: 12,
                padding: "10px 10px",
              }}
            >
              {clip.archivo}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export type Frase = { t: number; texto: string; marca?: { texto: string; t: number } };

// Frases clave de la voz, apareciendo cuando se dicen; la más reciente en tinta, las anteriores atenuadas.
export const Frases: React.FC<{ frases: Frase[]; tam?: number }> = ({ frases, tam = 54 }) => {
  const frame = useCurrentFrame();
  const ap = useAparece();
  const ultima = frases.reduce((a, fr, i) => (frame >= f(fr.t) ? i : a), -1);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
      {frases.map((fr, i) => {
        const p = ap(f(fr.t), 14);
        const marcaP = fr.marca ? ap(f(fr.marca.t), 10) : 0;
        const partes = fr.marca ? fr.texto.split(fr.marca.texto) : [fr.texto];
        return (
          <div
            key={i}
            style={{
              opacity: p * (i === ultima ? 1 : 0.45),
              transform: `translateX(${(1 - p) * 40}px)`,
              borderLeft: `8px solid ${i === ultima ? C.resalte : C.linea}`,
              paddingLeft: 28,
              fontFamily: DISP,
              fontWeight: 800,
              fontSize: tam,
              lineHeight: 1.12,
              color: C.tinta,
              letterSpacing: "-0.01em",
            }}
          >
            {fr.marca ? (
              <>
                {partes[0]}
                <span style={{ background: `linear-gradient(${C.resalte}, ${C.resalte}) 0 100% / ${marcaP * 100}% 0.55em no-repeat` }}>{fr.marca.texto}</span>
                {partes[1]}
              </>
            ) : (
              fr.texto
            )}
          </div>
        );
      })}
    </div>
  );
};
