# Interfaz estática servida con nginx. Se construye desde la carpeta prototipo/
# para tomar core.js del backend: una sola copia de la lógica de cruce y privacidad.
FROM nginx:1.29-alpine
COPY front/nginx.conf /etc/nginx/conf.d/default.conf
COPY front/index.html front/app.js /usr/share/nginx/html/
COPY front/*.webp /usr/share/nginx/html/
COPY back/src/core.js back/src/anomalias.js back/src/bitacora.js back/src/finanzas.js back/data/datos-reales.json /usr/share/nginx/html/
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
