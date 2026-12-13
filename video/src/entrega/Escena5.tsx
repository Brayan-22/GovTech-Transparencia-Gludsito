import type React from "react";
import { w } from "./marcas";
import { ESCENAS } from "./config";
import { EscenaCelular } from "./EscenaCelular";

export const Escena5: React.FC = () => (
  <EscenaCelular
    cfg={ESCENAS[4]}
    frases={[
      { t: w(5, "consulta") - 0.1, texto: "Consulta la cédula" },
      { t: w(5, "sistema") - 0.1, texto: "Solo responde sí o no", marca: { texto: "sí o no", t: w(5, "sí") } },
      { t: w(5, "dicta") - 0.1, texto: "Código LLEGÓ: entrega confirmada", marca: { texto: "LLEGÓ", t: w(5, "LLEGÓ") } },
    ]}
  />
);
