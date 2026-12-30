# Étape de build : Vite remplace VITE_API_BASE_URL pendant la construction.
FROM node:22-alpine AS construction

WORKDIR /app

COPY bookydou-client/package.json bookydou-client/yarn.lock ./
RUN corepack enable && corepack prepare yarn@1.22.22 --activate && yarn install --frozen-lockfile

COPY bookydou-client/ ./

# En production, le navigateur appelle le même domaine via Caddy.
ARG VITE_API_BASE_URL=/api
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

RUN yarn build

# Le client compilé est servi en HTTP interne par Nginx ; Caddy gère HTTPS publiquement.
FROM nginx:1.30-alpine AS execution

COPY bookydou-client/nginx.conf /etc/nginx/conf.d/default.conf
COPY bookydou-client/nginx-entetes-securite.conf /etc/nginx/entetes-securite.conf
COPY --from=construction /app/dist /usr/share/nginx/html
COPY bookydou-client/configuration-runtime.template.js /usr/share/nginx/html/configuration-runtime.template.js
COPY bookydou-client/configurer-configuration-runtime.sh /docker-entrypoint.d/40-configurer-configuration-runtime.sh
RUN chmod +x /docker-entrypoint.d/40-configurer-configuration-runtime.sh

EXPOSE 80
