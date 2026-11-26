FROM golang:1.27.1-bookworm@sha256:8d48e12ec56735e9358640898b9d9b9fcca110612ed8a5567438c0a1baa24e66 AS runner
WORKDIR /src
COPY go.mod go.sum ./
COPY cmd/atlas-runner ./cmd/atlas-runner
COPY internal/sandbox ./internal/sandbox
RUN CGO_ENABLED=0 GOTOOLCHAIN=local GOPROXY=off go test -mod=readonly ./internal/sandbox && CGO_ENABLED=0 GOTOOLCHAIN=local GOPROXY=off go build -mod=readonly -trimpath -o /atlas-runner ./cmd/atlas-runner

FROM node:22.23.4-bookworm-slim@sha256:5ec23b7c622b00547753bc6ffd78085dd868a68aeb41c8e0a1418f033e13d96d
WORKDIR /opt/atlas
COPY LICENSE THIRD_PARTY_NOTICES.md /opt/atlas/notices/atlas/
COPY --from=runner /atlas-runner /opt/atlas/runner
COPY --from=runner /usr/local/go/LICENSE /usr/local/go/PATENTS /opt/atlas/notices/go/
COPY node_modules/.pnpm/typescript@6.0.3/node_modules/typescript /opt/atlas/node_modules/typescript
USER 65534:65534
WORKDIR /work
ENTRYPOINT ["/usr/local/bin/node"]
