package main

import (
	"context"
	"errors"
	"github.com/DevChiniwala/atlas/internal/connections"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
)

func TestConnectionProbeFailurePreservesState(t *testing.T) {
	r := gitops.Repository{Root: t.TempDir(), Common: t.TempDir()}
	if e := connections.Save(r.Common, "https://example.com/mcp"); e != nil {
		t.Fatal(e)
	}
	file := filepath.Join(r.Common, "atlas", "connections", "opencrawl.json")
	before, _ := os.ReadFile(file)
	called := false
	probe := func(context.Context, string) ([]byte, error) { called = true; return nil, errors.New("PRIVATE") }
	t.Setenv("ATLAS_OPENCRAWL_TOKEN", "opaque-private-token")
	if _, e := connectOpenCrawl(context.Background(), r, "https://example.com/opaque-private-token", probe); e == nil || called || strings.Contains(e.Error(), "opaque-private-token") {
		t.Fatal("credential path reached probe or leaked")
	}
	if _, e := connectOpenCrawl(context.Background(), r, "https://example.com/?token=PRIVATE", probe); e == nil || called || strings.Contains(e.Error(), "PRIVATE") {
		t.Fatal("invalid URL reached probe or leaked")
	}
	if _, e := connectOpenCrawl(context.Background(), r, "https://example.com/new", probe); e == nil || strings.Contains(e.Error(), "PRIVATE") {
		t.Fatal("failed probe leaked or passed")
	}
	after, _ := os.ReadFile(file)
	if string(before) != string(after) {
		t.Fatal("failed probe changed connection")
	}
	if _, e := os.Stat(filepath.Join(r.Root, ".atlas")); !os.IsNotExist(e) {
		t.Fatal("created tracked configuration")
	}
	_, e := connectOpenCrawl(context.Background(), r, "https://example.com/new", func(context.Context, string) ([]byte, error) {
		return []byte(`{"capabilities":[],"capture_enabled":false,"board_posting_enabled":false}`), nil
	})
	if e != nil {
		t.Fatal(e)
	}
}
func TestConnectionStatusUsesRequestedRepo(t *testing.T) {
	dir := t.TempDir()
	if e := exec.Command("git", "init", dir).Run(); e != nil {
		t.Fatal(e)
	}
	r, e := gitops.Discover(context.Background(), dir)
	if e != nil {
		t.Fatal(e)
	}
	if status := connectionStatus(context.Background(), dir); status != "not connected" {
		t.Fatalf("fresh repository: %s", status)
	}
	if e = connections.Save(r.Common, "https://example.com/mcp"); e != nil {
		t.Fatal(e)
	}
	got := connectionStatus(context.Background(), dir)
	if !strings.Contains(got, "verified") || strings.Contains(got, "example.com") {
		t.Fatalf("unexpected status: %s", got)
	}
	if strings.Contains(connectionStatus(context.Background(), t.TempDir()), "verified") {
		t.Fatal("ignored repository")
	}
}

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
