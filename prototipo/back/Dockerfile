# API de Llegó. Sin dependencias externas: solo Node.
FROM node:22-alpine
ENV NODE_ENV=production PORT=3000
WORKDIR /app
COPY package.json ./
COPY src ./src
COPY data ./data
COPY scripts ./scripts
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s CMD wget -q -O /dev/null http://127.0.0.1:3000/api/salud || exit 1
CMD ["node", "src/server.js"]
