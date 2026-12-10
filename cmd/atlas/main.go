package main

import "os"

// Set by scripts/build.mjs with -ldflags -X main.version=VERSION.
var version = "0.1.0-dev"

func main() { os.Exit(run(os.Args[1:])) }
