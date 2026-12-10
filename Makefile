.PHONY: build test integration demo doctor web-dev bench clean install lint fmt

EXE :=
ifeq ($(OS),Windows_NT)
EXE := .exe
endif

GO ?= go

build:
	$(GO) build -o bin/atlas$(EXE) ./cmd/atlas

install: build
	cp bin/atlas$(EXE) $(GOPATH)/bin/atlas$(EXE)

test:
	$(GO) test ./...
	pnpm test

lint:
	$(GO) vet ./...
	golangci-lint run ./...
	npx eslint .
	npx prettier --check "adapters/**/*.mjs" "analyzers/**/*.mjs" "scripts/**/*.mjs" "benchmarks/**/*.mjs" "pkg/**/*.mjs"
	pnpm format:web:check

fmt:
	$(GO) fmt ./...
	pnpm format:web

clean:
	rm -rf bin/
	rm -rf web/.next/ web/out/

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
