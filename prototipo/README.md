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
  - **Ciudadanía** (página pública): comercios esperando por ciudad y comuna, mapa, reactivación
    («¿volvieron a vender?»), % entregado frente a lo declarado y % confirmado por fuente, disputas,
    muro de necesidades verificadas con lo mínimo (tipo de negocio, ciudad, qué necesita, qué
    evidencia se revisó y quién lo dio), verificación de constancias (LG) y aportes (AP), reportes
    anónimos (límite de 3 por día y dispositivo) y guía de dónde denunciar. Los grupos de menos de 10
    personas no se publican con su número exacto.
  - **Comerciante**: simulador de WhatsApp y SMS. Se inscribe, pide lo que necesita con una foto
    que solo ve el funcionario, recibe el código LLEGÓ de un solo uso al recibir, puede reclamar
    «Esto no me llegó» (la entrega queda en disputa), responde si volvió a vender y calcula cuánto
    vender al día.
  - **Fuente de apoyo** (alcaldías, Gobierno, privados y donantes): declara aportes, sigue la
    logística y consulta la cédula antes de entregar. La consulta responde solo «sí o no» a si ya
    tiene un apoyo de ese tipo, sin decir de quién. La entrega se confirma con el código que dicta
    el comerciante; sin código queda «sin confirmar».
  - **Funcionarios**: registro único, verificación de evidencias antes de publicar en el muro, lista
    de quienes siguen sin apoyo (por espera y pérdida, con subgrupo «solo sin confirmar»), casos
    dudosos con decisión humana, alertas de duplicidad, disputas por resolver, fuentes que consultan
    muchas cédulas sin entregar, reportes agrupados por comuna, aportes detenidos, cruce de listas en
    CSV, validador y auditoría de consultas.

Estados de una entrega: confirmada (con código LLEGÓ), sin confirmar (cuenta como entregada pero
baja el % confirmado de la fuente) y en disputa (sale del conteo público hasta que un funcionario
la resuelve). Los tres cuentan para bloquear duplicados.

Recorrido de la demo de 7 pasos: inscripción → registro único y evidencia → aporte → consulta de
cédula → entrega → código LLEGÓ → verificación pública.

## Pendiente

- WhatsApp y SMS están simulados en la página.
- Falta integrar cifras reales de datos.gov.co y del DANE.
