FROM node:22.23.4-bookworm-slim@sha256:5ec23b7c622b00547753bc6ffd78085dd868a68aeb41c8e0a1418f033e13d96d
WORKDIR /opt/atlas
COPY node_modules/.pnpm/typescript@6.0.3/node_modules/typescript /opt/atlas/node_modules/typescript
USER 65534:65534
WORKDIR /work
ENTRYPOINT ["/usr/local/bin/node"]
