.PHONY: build test integration demo doctor web-dev bench lint fmt

EXE :=
ifeq ($(OS),Windows_NT)
EXE := .exe
endif

GO ?= go

build:
	$(GO) build -o bin/atlas$(EXE) ./cmd/atlas

test:
	$(GO) test ./...
	pnpm test

lint:
	$(GO) vet ./...
	pnpm format:web:check

fmt:
	$(GO) fmt ./...
	pnpm format:web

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
