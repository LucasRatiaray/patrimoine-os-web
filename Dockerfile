# syntax=docker/dockerfile:1

# --- Développement (compose.dev.yml) ---
# Fichiers statiques indépendants du processeur : la compilation tourne sur
# l'architecture de la machine de build, même pour une image ARM.
FROM --platform=$BUILDPLATFORM node:24-alpine AS dev
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps --ignore-scripts
COPY . .
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host"]

# --- Build de production ---
# Vite intègre ces valeurs au bundle : l'image est propre à un domaine.
FROM dev AS build
ARG VITE_API_URL
ARG VITE_SITE_URL
ARG VITE_SENTRY_DSN
ARG VITE_SENTRY_ENVIRONMENT=production
ARG VITE_PLAUSIBLE_SRC
ARG VITE_PLAUSIBLE_DOMAIN
ARG VITE_APP_RELEASE=dev
RUN test -n "$VITE_API_URL" && test -n "$VITE_SITE_URL" \
 || (echo "VITE_API_URL et VITE_SITE_URL sont obligatoires" && exit 1)
RUN npm run build
# En-têtes de sécurité : la CSP autorise l'origine de l'API de ce build.
RUN ./render-nginx-conf.sh security-headers.conf /app/security-headers.rendered.conf

# --- Image servie en production : nginx sans droits root (port 8080) ---
FROM nginxinc/nginx-unprivileged:stable-alpine AS prod
LABEL org.opencontainers.image.source="https://github.com/LucasRatiaray/patrimoine-os-web" \
      org.opencontainers.image.title="patrimoine-os-web"
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/security-headers.rendered.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz >/dev/null || exit 1
