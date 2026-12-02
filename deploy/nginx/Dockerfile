# syntax=docker/dockerfile:1
# --- Etape 1 : build du frontend React (frontend/m3)
FROM node:22-alpine AS web
WORKDIR /web
COPY frontend/m3/package.json frontend/m3/package-lock.json ./
RUN npm ci
COPY frontend/m3/ ./
# Le frontend appelle l'API sur la même origine que la page (via Nginx)
ARG VITE_API_BASE_URL=https://localhost
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_ENABLE_DEV_TOKEN_LOGIN=false
RUN npm run build

# --- Etape 2 : Nginx (reverse proxy + fichiers statiques)
FROM nginx:1.27-alpine
RUN apk add --no-cache openssl
COPY deploy/nginx/nginx.conf /etc/nginx/nginx.conf
COPY deploy/nginx/templates/ /etc/nginx/templates/
COPY deploy/nginx/snippets/ /etc/nginx/snippets/
COPY deploy/nginx/docker-entrypoint.d/05-self-signed-cert.sh /docker-entrypoint.d/05-self-signed-cert.sh
RUN sed -i 's/\r$//' /docker-entrypoint.d/05-self-signed-cert.sh \
 && chmod +x /docker-entrypoint.d/05-self-signed-cert.sh
COPY --from=web /web/dist /usr/share/nginx/html
