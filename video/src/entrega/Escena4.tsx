import type React from "react";
import { w } from "./marcas";
import { ESCENAS } from "./config";
import { EscenaCelular } from "./EscenaCelular";

export const Escena4: React.FC = () => (
  <EscenaCelular
    cfg={ESCENAS[3]}
    frases={[
      { t: w(4, "inscribe") - 0.1, texto: "Se inscribe por WhatsApp" },
      { t: w(4, "sin") - 0.1, texto: "Sin instalar nada" },
      { t: w(4, "funcionario") - 0.2, texto: "Un funcionario valida la cédula con la Registraduría" },
    ]}
  />
);
