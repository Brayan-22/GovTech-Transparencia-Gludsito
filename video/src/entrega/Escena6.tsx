import type React from "react";
import { w } from "./marcas";
import { ESCENAS } from "./config";
import { EscenaCelular } from "./EscenaCelular";

// Duplicado detenido: la grabación de duplicado.mp4 en el celular, la frase de la voz y el sello.
export const Escena6: React.FC = () => (
  <EscenaCelular
    cfg={ESCENAS[5]}
    tam={58}
    frases={[
      { t: w(6, "otra") - 0.1, texto: "Otra entidad intenta entregarle lo mismo" },
      { t: w(6, "Llegó") - 0.1, texto: "Llegó lo detiene antes de que pase" },
    ]}
    sello={{ t: w(6, "detiene"), texto: "Duplicado evitado" }}
  />
);
