.PHONY: build test integration demo doctor web-dev bench
build:
	go build -o bin/atlas ./cmd/atlas
test:
	go test ./...
	pnpm test
integration: build
	pnpm demo
demo: build
	pnpm demo
doctor: build
	./bin/atlas doctor
web-dev:
	pnpm --filter @atlas/web dev
bench: build
	pnpm bench
