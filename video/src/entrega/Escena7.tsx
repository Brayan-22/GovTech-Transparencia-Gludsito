import type React from "react";
import { w } from "./marcas";
import { ESCENAS } from "./config";
import { EscenaCelular } from "./EscenaCelular";

export const Escena7: React.FC = () => (
  <EscenaCelular
    cfg={ESCENAS[6]}
    tam={44}
    rotulo={{ t: w(7, "sello"), texto: "Cada paso se encadena y se sella en la red de Bitcoin (OpenTimestamps)" }}
    frases={[
      { t: w(7, "funcionarios"), texto: "A quién no le ha llegado nada, comuna por comuna" },
      { t: w(7, "alertas") - 0.1, texto: "Alertas: una cédula de una persona fallecida, una fuente sin entregas confirmadas" },
      { t: w(7, "ciudadanía") - 0.1, texto: "La ciudadanía ve cifras, sin un solo nombre" },
      { t: w(7, "nadie", 1) - 0.1, texto: "Nadie cambia una entrega a escondidas" },
    ]}
  />
);
