# Llegó · prototipo navegable

Prototipo del reto «Apoyos que se pueden seguir» (track Transparencia, GovTech Hackathon 2026).
Integra el diseño de la red social Llegó del equipo con el registro único y el flujo de cuatro
perfiles de `Flujo de llegó.com`: comerciante, fuente de apoyo, funcionarios y ciudadanía.

Todos los datos son ficticios y se generan en el navegador. No hay servidor ni base de datos: el
estado de la demo se guarda en `localStorage`.

## Cómo abrirlo

Sirve la carpeta con cualquier servidor estático y abre `index.html`:

```sh
cd prototipo
python3 -m http.server 8000
```

## Qué hay

- `index.html`: estilos y estructura (marca de Llegó, tema claro y oscuro, adaptable a celular).
- `core.js`: lógica pura. Genera listas ficticias con errores reales, cruza las listas por cédula
  con tolerancia a errores de digitación (Damerau-Levenshtein y similitud de nombres), detecta
  duplicados antes de entregar, arma los agregados públicos y revisa que no se publiquen datos
  personales.
- `app.js`: la interfaz.
  - **Ciudadanía** (página pública): comercios esperando por ciudad, mapa, reactivación
    («¿volvieron a vender?»), entregas por fuente, muro de necesidades sin nombre, verificación de
    constancias (LG) y aportes (AP), reportes anónimos y guía de dónde denunciar.
  - **Comerciante**: simulador de WhatsApp y SMS. Se inscribe, publica su necesidad sin nombre,
    confirma lo que recibe, responde si volvió a vender y calcula cuánto vender al día.
  - **Fuente de apoyo** (alcaldías, Gobierno, privados y donantes): declara aportes, sigue la
    logística (bodega, en camino, entrega) y consulta la cédula antes de entregar.
  - **Funcionarios**: registro único, casos dudosos con decisión humana, alertas de duplicidad,
    aportes detenidos más de 48 horas, reportes, cruce de listas en CSV, validador con caso oculto
    y bitácora de consultas.

Recorrido de la demo de 7 pasos: inscripción → registro único → aporte → consulta de cédula →
entrega → confirmación → verificación pública.

## Pendiente

- WhatsApp y SMS están simulados en la página.
- Falta integrar cifras reales de datos.gov.co y del DANE.
