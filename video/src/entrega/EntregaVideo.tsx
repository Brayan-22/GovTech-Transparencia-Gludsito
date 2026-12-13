import { linearTiming, TransitionSeries } from "@remotion/transitions";
import type React from "react";
import { Html5Audio, Sequence, staticFile } from "remotion";
import { zoomBlur } from "../components/remocn/zoom-blur";
import { Escena1, Escena2 } from "./Escenas1y2";
import { Escena3, Escena4, Escena5 } from "./Escenas3a5";
import { Escena6, Escena7, Escena8, EscenaDatos, EscenaReporte, EscenaSigue } from "./Escenas6a8";
import { D, DURACION, ESC, FRAMES, T } from "./v2";

export { DURACION };

// Guion de 8 escenas (video/guion.md). La versión anterior de 9 escenas (voz de la compañera) sigue en
// Escena1..9.tsx y config.ts, sin usarse.
const COMPONENTES: React.FC[] = [Escena1, Escena2, Escena3, Escena4, Escena5, Escena6, EscenaSigue, EscenaDatos, EscenaReporte, Escena7, Escena8];
const timing = linearTiming({ durationInFrames: T });

export const EntregaVideo: React.FC = () => (
  <TransitionSeries>
    {ESC.flatMap((cfg, i) => {
      const Escena = COMPONENTES[i];
      return [
        i > 0 ? <TransitionSeries.Transition key={`t${i}`} presentation={zoomBlur({ blur: 10 })} timing={timing} /> : null,
        <TransitionSeries.Sequence key={`s${i}`} durationInFrames={FRAMES[i]}>
          <Escena />
          {cfg.archivo ? (
            <Sequence from={D + cfg.ret} layout="none">
              <Html5Audio src={staticFile(cfg.archivo)} volume={1} />
            </Sequence>
          ) : null}
        </TransitionSeries.Sequence>,
      ];
    })}
  </TransitionSeries>
);
