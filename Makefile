.PHONY: build test integration demo doctor web-dev bench
EXE :=
ifeq ($(OS),Windows_NT)
EXE := .exe
endif
build:
	go build -o bin/atlas$(EXE) ./cmd/atlas
test:
	go test ./...
	pnpm test
integration: build
	pnpm demo
demo: build
	pnpm demo
doctor: build
	./bin/atlas$(EXE) doctor
web-dev:
	pnpm --filter @atlas/web dev
bench: build
	pnpm bench
