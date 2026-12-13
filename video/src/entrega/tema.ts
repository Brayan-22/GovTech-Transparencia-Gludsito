import { loadFont as cargarArchivo } from "@remotion/google-fonts/Archivo";
import { loadFont as cargarPublicSans } from "@remotion/google-fonts/PublicSans";

// Paleta de Llegó, tema claro (prototipo/front/index.html, líneas 13-23).
export const C = {
  fondo: "#fbfcf8",
  tinta: "#0f2e2d",
  atenuado: "#4b6664",
  suave: "#edf5f0",
  linea: "#dbe6df",
  profundo: "#064b4b",
  acento: "#006e66",
  resalte: "#52e0b4",
  ok: "#0b7450",
  okFondo: "#e2f4eb",
  aviso: "#8a5300",
  avisoFondo: "#fff1d4",
  malo: "#a34436",
  maloFondo: "#fbe8e4",
  gris: "#b9c9c2",
};

const archivo = cargarArchivo("normal", { weights: ["700", "800", "900"], subsets: ["latin"] });
const publicSans = cargarPublicSans("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });

export const DISP = archivo.fontFamily;
export const TEXTO = publicSans.fontFamily;
