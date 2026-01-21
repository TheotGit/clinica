# --- Dockerfile para API Clinica Dental ---

# 1️⃣ Base image
FROM node:20-alpine

# 2️⃣ Setear directorio de trabajo
WORKDIR /usr/src/app

# 3️⃣ Copiar package.json y package-lock.json
COPY package*.json ./

# 4️⃣ Instalar solo dependencias de producción
RUN npm install --production

# 5️⃣ Copiar el resto del código
COPY . .

# 6️⃣ Exponer puerto (usado por Traefik)
ENV PORT=3000
EXPOSE 3000

# 7️⃣ Comando de inicio
CMD ["node", "index.js"]
