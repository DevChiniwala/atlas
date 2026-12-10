package main

import (
	"context"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"testing"
	"time"
)

func TestLinkedVersionIsReportedOutsideRepository(t *testing.T) {
	const linked = "0.1.0-build-fixture"
	binary := filepath.Join(t.TempDir(), "atlas")
	if runtime.GOOS == "windows" {
		binary += ".exe"
	}
	ctx, cancel := context.WithTimeout(context.Background(), 90*time.Second)
	defer cancel()
	build := exec.CommandContext(ctx, "go", "build", "-ldflags", "-X main.version="+linked, "-o", binary, ".")
	if output, err := build.CombinedOutput(); err != nil {
		t.Fatalf("build fixture version: %v: %s", err, output)
	}
	empty := t.TempDir()
	for _, arg := range []string{"version", "--version"} {
		t.Run(arg, func(t *testing.T) {
			ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
			defer cancel()
			cmd := exec.CommandContext(ctx, binary, arg)
			cmd.Dir = empty
			output, err := cmd.CombinedOutput()
			if err != nil || strings.TrimSpace(string(output)) != "atlas "+linked {
				t.Fatalf("linked version ignored for %s outside Git: %q (%v)", arg, output, err)
			}
		})
	}
}
