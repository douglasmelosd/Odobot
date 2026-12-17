FROM node:24-alpine AS build

LABEL com.azure.containerizationassist.createdby="containerization-assist"

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL=/api
RUN VITE_API_URL="$VITE_API_URL" npm run build

FROM nginxinc/nginx-unprivileged:1-alpine AS runtime

LABEL com.azure.containerizationassist.createdby="containerization-assist"

COPY --from=build --chown=101:101 /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
USER 101
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 CMD wget --spider -q http://127.0.0.1:8080/healthz || exit 1
CMD ["nginx", "-g", "daemon off;"]
