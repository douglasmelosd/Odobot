FROM node:24-alpine AS build

LABEL com.azure.containerizationassist.createdby="containerization-assist"

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:24-alpine AS runtime

LABEL com.azure.containerizationassist.createdby="containerization-assist"

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=20s --retries=3 CMD node -e "const s=require('node:net').connect(3000,'127.0.0.1');s.on('connect',()=>s.end());s.on('error',()=>process.exit(1))"
CMD ["node", "dist/main.js"]
