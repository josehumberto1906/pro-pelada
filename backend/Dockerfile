FROM node:20-alpine
RUN apk add --no-cache openssl
WORKDIR /usr/src/app

COPY package*.json ./
RUN npm install

COPY . .
# Gera o cliente do Prisma (sem conectar ao banco)
RUN npx prisma generate

# Executa sem privilégios de administrador
RUN chown -R node:node /usr/src/app
USER node

EXPOSE 3000

# Confere se a API responde (a porta vem de PORT; o padrão é 3000)
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://localhost:'+(process.env.PORT||3000)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# Cria ou atualiza as tabelas e inicia a API
CMD ["sh", "-c", "npx prisma db push --skip-generate && node server.js"]
