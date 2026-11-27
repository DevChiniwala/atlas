package main

import (
	"context"
	"errors"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/DevChiniwala/atlas/internal/connections"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/history"
	"github.com/DevChiniwala/atlas/internal/ledger"
)

func contextFixture(t *testing.T) (gitops.Repository, *ledger.Store, history.Preview) {
	t.Helper()
	dir := t.TempDir()
	git := func(args ...string) {
		t.Helper()
		if _, e := gitops.Run(context.Background(), dir, nil, args...); e != nil {
			t.Fatal(e)
		}
	}
	git("init")
	if e := os.WriteFile(filepath.Join(dir, "auth.ts"), []byte("export type AuthResponse=string;"), 0644); e != nil {
		t.Fatal(e)
	}
	git("add", ".")
	git("-c", "user.name=Fixture", "-c", "user.email=fixture@atlas.invalid", "commit", "-m", "base")
	r, e := gitops.Discover(context.Background(), dir)
	if e != nil {
		t.Fatal(e)
	}
	s, e := ledger.Open(r.Common)
	if e != nil {
		t.Fatal(e)
	}
	t.Cleanup(s.Close)
	if _, e = s.DB.Exec("INSERT INTO tasks VALUES('task','PRIVATE_TITLE_SENTINEL','open','2026-11-27')"); e != nil {
		t.Fatal(e)
	}
	if e = connections.Save(r.Common, "https://example.com/mcp"); e != nil {
		t.Fatal(e)
	}
	p, _, e := history.Prepare(context.Background(), r, s, "task", "symbol:auth.ts#AuthResponse")
	if e != nil {
		t.Fatal(e)
	}
	return r, s, p
}
func TestContextFetchConsentAndInputRaces(t *testing.T) {
	r, s, p := contextFixture(t)
	calls := 0
	probe := func(_ context.Context, endpoint, query string) (history.Response, error) {
		calls++
		if endpoint != "https://example.com/mcp" || query != "auth.ts AuthResponse" {
			t.Fatal("unexpected outbound data")
		}
		return history.Response{Schema: "1", Status: "UNAVAILABLE", Reason: "context_unavailable", Evidence: []history.Evidence{}}, errors.New("private_remote_error")
	}
	for _, test := range []struct {
		accept bool
		hash   string
	}{{false, p.Hash}, {true, ""}, {true, strings.Repeat("0", 64)}} {
		if _, code, e := fetchTaskContext(context.Background(), r, s, "task", p.Scope, test.hash, test.accept, probe); code != 2 || e == nil {
			t.Fatal("missing/moved consent accepted", code, e)
		}
	}
	if calls != 0 {
		t.Fatal("network used before consent")
	}
	run, code, e := fetchTaskContext(context.Background(), r, s, "task", p.Scope, p.Hash, true, probe)
	if e != nil || code != 3 || run.Response.Status != "UNAVAILABLE" || calls != 1 {
		t.Fatal(run, code, e)
	}
	for _, change := range []string{"head", "connection"} {
		t.Run(change, func(t *testing.T) {
			r, s, p := contextFixture(t)
			probe := func(context.Context, string, string) (history.Response, error) {
				if change == "head" {
					if _, e := gitops.Run(context.Background(), r.Root, nil, "-c", "user.name=Fixture", "-c", "user.email=fixture@atlas.invalid", "commit", "--allow-empty", "-m", "changed"); e != nil {
						t.Fatal(e)
					}
				} else {
					if e := connections.Save(r.Common, "https://changed.example/mcp"); e != nil {
						t.Fatal(e)
					}
				}
				return history.Response{Schema: "1", Status: "UNAVAILABLE", Evidence: []history.Evidence{}}, nil
			}
			if _, code, e := fetchTaskContext(context.Background(), r, s, "task", p.Scope, p.Hash, true, probe); code != 3 || e == nil {
				t.Fatal("changed inputs retained", code, e)
			}
			runs, e := history.List(s, "task", []string{p.Snapshot}, time.Now())
			if e != nil || len(runs) != 0 {
				t.Fatal("discarded response persisted", e)
			}
		})
	}
}
func TestContextCommandRejectsUnsupportedOrImplicitActions(t *testing.T) {
	r, _, _ := contextFixture(t)
	for _, args := range [][]string{{}, {"fetch", "task"}, {"preview", "task", "--scope", "file:auth.ts", "--accept-context-sharing"}, {"preview", "task", "--scope", "file:auth.ts", "--scope", "file:auth.ts"}, {"forget", "task", "--scope", "file:auth.ts"}, {"post", "task"}, {"fetch", "task", "--scope", "file:auth.ts", "--expect", "x"}} {
		if code := contextCommand(context.Background(), r, args, false); code != 2 {
			t.Fatal(args, code)
		}
	}
	if code := contextCommand(context.Background(), r, []string{"preview", "task", "--scope", "file:auth.ts"}, true); code != 2 {
		t.Fatal("implicit apply accepted")
	}
	if code := command(context.Background(), []string{"--repo", r.Root, "status", "--context-task", "task"}); code != 2 {
		t.Fatal("context flag silently ignored")
	}
}
