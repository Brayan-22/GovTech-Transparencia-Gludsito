import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { Html5Audio, staticFile } from "remotion";
import { zoomBlur } from "../components/remocn/zoom-blur";
import { Escena1Titulo } from "./Escena1Titulo";
import { Escena2Ciudades } from "./Escena2Ciudades";
import { Escena3Celular } from "./Escena3Celular";
import { Escena4Cierre } from "./Escena4Cierre";

const T = 15;
const timing = linearTiming({ durationInFrames: T });

// Voz por escena (null = escena sin voz).
const AUDIOS: (string | null)[] = ["audio/scene_01.mp3", "audio/scene_02.mp3", "audio/scene_03.mp3", "audio/scene_04.mp3"];
// Duración (frames) de cada escena. Voz AD-berto a 1,12x: 2,98 s / 5,20 s / 6,64 s / 3,19 s. F = voz + 25 frames (pausa ~0,35 s con la transición de 15); la última, voz + 0,15 s.
const FRAMES = [115, 181, 225, 102];
const ESCENAS = [Escena1Titulo, Escena2Ciudades, Escena3Celular, Escena4Cierre];

export const DURACION_PRUEBA = FRAMES.reduce((a, b) => a + b, 0) - (FRAMES.length - 1) * T;

export const Prueba: React.FC = () => (
  <TransitionSeries>
    {ESCENAS.flatMap((Escena, i) => {
      const audio = AUDIOS[i];
      return [
        i > 0 ? (
          <TransitionSeries.Transition
            key={`t${i}`}
            presentation={zoomBlur(i === 2 ? { blur: 12, rise: 40 } : { blur: 12 })}
            timing={timing}
          />
        ) : null,
        <TransitionSeries.Sequence key={`s${i}`} durationInFrames={FRAMES[i]}>
          <Escena />
          {audio ? <Html5Audio src={staticFile(audio)} volume={1} /> : null}
        </TransitionSeries.Sequence>,
      ];
    })}
  </TransitionSeries>
);
