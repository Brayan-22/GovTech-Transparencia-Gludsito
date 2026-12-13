import { Composition } from "remotion";
import { MyComposition } from "./Composition";
import { DURACION, EntregaVideo } from "./entrega/EntregaVideo";
import { DURACION_PRUEBA, Prueba } from "./prueba/Prueba";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <MyComposition />
      <Composition id="Prueba" component={Prueba} durationInFrames={DURACION_PRUEBA} fps={30} width={1920} height={1080} />
      <Composition id="EntregaVideo" component={EntregaVideo} durationInFrames={DURACION} fps={30} width={1920} height={1080} />
    </>
  );
};
