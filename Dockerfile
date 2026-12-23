# Ubeba front-end demo: static site plus a tiny Node server (tools/serve.mjs).
# Build stage: Python assembles src/ into site/; npm supplies GSAP and Lenis.
FROM node:22-alpine AS build
RUN apk add --no-cache python3
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src ./src
COPY prototype/fonts ./prototype/fonts
COPY tools/build.py ./tools/build.py
RUN python3 tools/build.py

# Runtime stage: no npm packages needed, only Node itself.
FROM node:22-alpine
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8080
WORKDIR /app
COPY --from=build /app/site ./site
COPY tools/serve.mjs ./tools/serve.mjs
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget -q -O /dev/null "http://127.0.0.1:${PORT}/healthz" || exit 1
CMD ["node", "tools/serve.mjs"]
