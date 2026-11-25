package main

import (
	"os/exec"
	"testing"
)

func TestUsage(t *testing.T) {
	if got := run(nil); got != 2 {
		t.Fatalf("got %d", got)
	}
}
func TestUnknown(t *testing.T) {
	if got := run([]string{"land"}); got != 2 {
		t.Fatalf("unimplemented landing must refuse: %d", got)
	}
}
func TestVersion(t *testing.T) {
	if got := run([]string{"version"}); got != 0 {
		t.Fatalf("got %d", got)
	}
}

func TestAdversarialUnicodePaths(t *testing.T) {
	for _, path := range []string{"日本語/パス", "émojis/🚀/file", "spaces in path/dir"} {
		got := run([]string{"--repo", path, "status"})
		if got == 0 {
			t.Fatalf("non-existent unicode repo %q should fail, got exit 0", path)
		}
	}
}

func TestAdversarialFlagDangles(t *testing.T) {
	if got := run([]string{"--repo"}); got != 2 {
		t.Fatalf("dangling --repo should exit 2, got %d", got)
	}
	if got := run([]string{"--target"}); got != 2 {
		t.Fatalf("dangling --target should exit 2, got %d", got)
	}
	if got := run([]string{"--receipt"}); got != 2 {
		t.Fatalf("dangling --receipt should exit 2, got %d", got)
	}
}

func TestAdversarialInjectionAttempts(t *testing.T) {
	for _, cmd := range []string{
		"; rm -rf /",
		"$(whoami)",
		"`id`",
		"../../../etc/passwd",
		"status\x00inject",
	} {
		got := run([]string{cmd})
		if got == 0 {
			t.Fatalf("injection attempt %q should not succeed, got exit 0", cmd)
		}
	}
}

func TestPruneUnknownFlags(t *testing.T) {
	dir := t.TempDir()
	if err := exec.Command("git", "init", dir).Run(); err != nil {
		t.Skip("git not available")
	}
	got := run([]string{"--repo", dir, "prune", "--older-than", "-5"})
	if got != 2 {
		t.Fatalf("negative --older-than should exit 2, got %d", got)
	}
	got = run([]string{"--repo", dir, "prune", "--older-than", "abc"})
	if got != 2 {
		t.Fatalf("non-numeric --older-than should exit 2, got %d", got)
	}
}
