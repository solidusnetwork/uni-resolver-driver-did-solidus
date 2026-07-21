# DIF Universal Resolver driver for did:solidus
# Pinned base images — DIF requires drivers not use :latest.
FROM node:22.12-slim AS build
WORKDIR /app
COPY package.json ./
RUN npm install --no-audit --no-fund
COPY tsconfig.json ./
COPY src ./src
RUN npx tsc

FROM node:22.12-slim
# Links the GHCR package to its source repo (shows the repo on the package page,
# and lets the package inherit repo visibility settings).
LABEL org.opencontainers.image.source="https://github.com/solidusnetwork/uni-resolver-driver-did-solidus"
LABEL org.opencontainers.image.description="DIF Universal Resolver driver for the did:solidus DID method"
LABEL org.opencontainers.image.licenses="Apache-2.0"
WORKDIR /app
ENV NODE_ENV=production
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force
COPY --from=build /app/dist ./dist
EXPOSE 8080
USER node
CMD ["node", "dist/index.js"]
