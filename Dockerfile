# syntax=docker/dockerfile:1
# Ghost MCP server served over Streamable HTTP.
# supergateway wraps the stdio server so a tunnel or reverse proxy can reach it.
# Auth (OAuth/SSO) stays in front of this container; it does not handle auth itself.

FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig.json ./
COPY types ./types
COPY src ./src
RUN npm ci --ignore-scripts \
 && npm run build \
 && npm prune --omit=dev
# The stdio-to-HTTP bridge, pinned. Installed here so the runtime stage makes no network calls.
RUN npm install --prefix /opt/supergateway --omit=dev supergateway@4.4.0

FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/build ./build
COPY --from=build /opt/supergateway /opt/supergateway
ENV PATH=/opt/supergateway/node_modules/.bin:$PATH
USER node
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:8000/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
# GHOST_API_URL and GHOST_ADMIN_API_KEY come from the runtime environment, never the image.
CMD ["supergateway", "--stdio", "node build/server.js", "--outputTransport", "streamableHttp", "--port", "8000", "--healthEndpoint", "/healthz"]
