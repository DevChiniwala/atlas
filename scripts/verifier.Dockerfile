FROM golang:1.27.5-bookworm@sha256:d4287285014a0f2664e06158c254c19ac707abbdc2120e66cf6a5b6b6d29ed8f AS runner
WORKDIR /src
COPY go.mod go.sum ./
COPY cmd/atlas-runner ./cmd/atlas-runner
COPY internal/sandbox ./internal/sandbox
RUN CGO_ENABLED=0 GOTOOLCHAIN=local GOPROXY=off go test -mod=readonly ./internal/sandbox && CGO_ENABLED=0 GOTOOLCHAIN=local GOPROXY=off go build -mod=readonly -trimpath -o /atlas-runner ./cmd/atlas-runner

FROM node:22.24.0-bookworm-slim@sha256:bb1bfa8eeb0ecbb463fc52f1b689d147b73f53cc57ab6cf0d22eb27504e27070
WORKDIR /opt/atlas
COPY LICENSE THIRD_PARTY_NOTICES.md /opt/atlas/notices/atlas/
COPY --from=runner /atlas-runner /opt/atlas/runner
COPY --from=runner /usr/local/go/LICENSE /usr/local/go/PATENTS /opt/atlas/notices/go/
COPY node_modules/.pnpm/typescript@6.0.3/node_modules/typescript /opt/atlas/node_modules/typescript
# An install in a private directory can give copied dependency files mode 0700.
# Normalize access only for these public files inside the verifier image.
RUN chmod -R a+rX /opt/atlas/node_modules/typescript /opt/atlas/notices
USER 65534:65534
RUN ["/usr/local/bin/node", "/opt/atlas/node_modules/typescript/bin/tsc", "--version"]
WORKDIR /work
ENTRYPOINT ["/usr/local/bin/node"]
