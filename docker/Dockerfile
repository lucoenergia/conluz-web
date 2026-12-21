FROM node:25-alpine AS build
WORKDIR /app
COPY package*.json .npmrc ./
RUN npm ci
COPY . .

# This is necessary to hotswap variables at container intialization
ARG CONLUZ_API_URL="CONLUZ_API_URL"

# App version (the git tag, e.g. 1.0.12), inlined into the bundle by Vite at
# build time. Passed by .github/workflows/build-and-push-image.yml; local
# builds default to "dev". Unlike CONLUZ_API_URL it is not a runtime
# placeholder: never set CONLUZ_APP_VERSION on the running container, because
# docker/env.sh would rewrite any literal "CONLUZ_APP_VERSION" in the assets.
ARG APP_VERSION=dev
ENV CONLUZ_APP_VERSION=$APP_VERSION

# Shelly in the UI (#406), off unless built with
# --build-arg CONLUZ_SHELLY_ENABLED=true. Inlined into the bundle by Vite at
# build time, like CONLUZ_APP_VERSION: setting it on the running container
# changes nothing, and docker/env.sh would rewrite any literal
# "CONLUZ_SHELLY_ENABLED" left in the assets.
ARG CONLUZ_SHELLY_ENABLED=false

RUN npm run build

FROM nginx:stable-alpine-slim AS production

# Upgrades the base image's Alpine packages, so security fixes land without waiting for an upstream rebuild (#498).
# CACHE_BUST changes on every CI run, so BuildKit rebuilds this layer instead of reusing a cached, outdated one.
ARG CACHE_BUST
RUN apk upgrade --no-cache

ARG APP_VERSION=dev
LABEL org.opencontainers.image.version=$APP_VERSION

COPY --from=build /app/dist /usr/share/nginx/html
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf

COPY docker/env.sh /docker-entrypoint.d/env.sh
RUN chmod +x /docker-entrypoint.d/env.sh

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
