# syntax=docker/dockerfile:1
# docker build --build-arg APP=hurka-spion hurka-web

FROM node:26-alpine AS build
WORKDIR /web
COPY --parents package.json package-lock.json apps/*/package.json packages/*/package.json ./
RUN npm ci --no-audit --no-fund
COPY packages packages

ARG APP
COPY apps/${APP} apps/${APP}
RUN npm run build -w "${APP}" && mv "apps/${APP}/dist" /dist


FROM nginxinc/nginx-unprivileged:alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY docker/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --chmod=755 docker/40-hurka-config.sh /docker-entrypoint.d/40-hurka-config.sh
COPY --from=build /dist /usr/share/nginx/html
EXPOSE 8080
