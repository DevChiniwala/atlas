FROM golang:1.27.4-bookworm@sha256:ce59b41415e2524ae99926fe1f37ce48ba8c194dcbd2a56a65436cdcefa2bd34 AS runner
WORKDIR /src
COPY go.mod go.sum ./
COPY cmd/atlas-runner ./cmd/atlas-runner
COPY internal/sandbox ./internal/sandbox
RUN CGO_ENABLED=0 GOTOOLCHAIN=local GOPROXY=off go test -mod=readonly ./internal/sandbox && CGO_ENABLED=0 GOTOOLCHAIN=local GOPROXY=off go build -mod=readonly -trimpath -o /atlas-runner ./cmd/atlas-runner

FROM node:22.23.5-bookworm-slim@sha256:be979e5523c76fa4d5ca4ebd3099078f220aa47ec39c48ad5b5df9314debd6eb
WORKDIR /opt/atlas
COPY LICENSE THIRD_PARTY_NOTICES.md /opt/atlas/notices/atlas/
COPY --from=runner /atlas-runner /opt/atlas/runner
COPY --from=runner /usr/local/go/LICENSE /usr/local/go/PATENTS /opt/atlas/notices/go/
COPY node_modules/.pnpm/typescript@6.0.3/node_modules/typescript /opt/atlas/node_modules/typescript
USER 65534:65534
WORKDIR /work
ENTRYPOINT ["/usr/local/bin/node"]
