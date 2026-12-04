package main

import (
	"context"
	"testing"

	"github.com/DevChiniwala/atlas/internal/coordination"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/ledger"
)

func TestIntentClaimLookupFailureExitCode(t *testing.T) {
	ctx := context.Background()
	dir := t.TempDir()
	for _, args := range [][]string{{"init", "-b", "main"}, {"-c", "user.name=Fixture", "-c", "user.email=fixture@atlas.invalid", "commit", "--allow-empty", "-m", "intent fixture"}} {
		if _, err := gitops.Run(ctx, dir, nil, args...); err != nil {
			t.Fatal(err)
		}
	}
	repo, err := gitops.Discover(ctx, dir)
	if err != nil {
		t.Fatal(err)
	}
	store, err := ledger.Open(repo.Common)
	if err != nil {
		t.Fatal(err)
	}
	defer store.Close()
	task, err := (coordination.Service{Store: store}).Task("Intent exit contract")
	if err != nil {
		t.Fatal(err)
	}
	args := []string{"intent", "publish", task, "agent", "symbol:Auth", "modify"}
	if code := coordinate(ctx, repo, store, args); code != 0 {
		t.Fatalf("no-claim positive control returned %d", code)
	}
	if _, err = store.DB.Exec("DROP TABLE claims"); err != nil {
		t.Fatal(err)
	}
	if code := coordinate(ctx, repo, store, args); code != 4 {
		t.Fatalf("unavailable claim storage must return environment failure, got %d", code)
	}
	args[5] = "invalid-operation"
	if code := coordinate(ctx, repo, store, args); code != 2 {
		t.Fatalf("invalid usage must retain exit 2, got %d", code)
	}
	var count int
	if err = store.DB.QueryRow("SELECT count(*) FROM intents").Scan(&count); err != nil || count != 1 {
		t.Fatal("failed command changed intent history", count, err)
	}
}
