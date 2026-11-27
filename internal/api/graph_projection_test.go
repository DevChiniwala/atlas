package api

import (
	"context"
	"encoding/json"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/graph"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/verification"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func TestAPIJobUsesSharedReceiptGraphProjection(t *testing.T) {
	root := t.TempDir()
	ctx := context.Background()
	git := func(args ...string) {
		t.Helper()
		if _, e := gitops.Run(ctx, root, nil, args...); e != nil {
			t.Fatal(e)
		}
	}
	git("init", "-b", "main")
	if e := os.WriteFile(filepath.Join(root, "a.ts"), []byte("export const a=1;"), 0600); e != nil {
		t.Fatal(e)
	}
	git("add", ".")
	git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-m", "base")
	git("branch", "left")
	git("branch", "right")
	repo, e := gitops.Discover(ctx, root)
	if e != nil {
		t.Fatal(e)
	}
	store, e := ledger.Open(repo.Common)
	if e != nil {
		t.Fatal(e)
	}
	defer store.Close()
	worker, e := filepath.Abs("../../analyzers/typescript/worker.mjs")
	if e != nil {
		t.Fatal(e)
	}
	t.Setenv("ATLAS_ANALYZER", worker)
	// Force deterministic NOT_VERIFIED before contacting any container engine.
	t.Setenv("DOCKER_CONTEXT", "")
	t.Setenv("DOCKER_HOST", "tcp://remote.example.invalid:2376")
	policy := verification.Policy{Version: 1, Image: "sha256:" + strings.Repeat("a", 64), Checks: []verification.Check{{Name: "required", Argv: []string{"/bin/true"}, Timeout: 1}}}
	b, _ := json.Marshal(policy)
	if e = os.Mkdir(filepath.Join(root, ".atlas"), 0700); e != nil {
		t.Fatal(e)
	}
	if e = os.WriteFile(filepath.Join(root, ".atlas", "config.json"), b, 0600); e != nil {
		t.Fatal(e)
	}
	if e = store.Approve(ledger.Hash(policy)); e != nil {
		t.Fatal(e)
	}
	server := &Server{Repo: repo, Store: store, Host: "127.0.0.1:7431", Token: "test"}
	r := httptest.NewRequest("POST", "http://"+server.Host+"/api/v1/verify", strings.NewReader(`{"left":"left","right":"right","approved":true}`))
	r.Header.Set("Authorization", "Bearer test")
	r.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	server.Handler().ServeHTTP(w, r)
	if w.Code != 202 {
		t.Fatalf("job start: %d %s", w.Code, w.Body.String())
	}
	var response Job
	if e = json.Unmarshal(w.Body.Bytes(), &response); e != nil {
		t.Fatal(e)
	}
	deadline := time.Now().Add(40 * time.Second)
	for {
		server.mu.Lock()
		job := *server.jobs[response.ID]
		server.mu.Unlock()
		if job.State != "running" {
			if job.State != "completed" || job.Receipt == nil || job.Receipt.Verdict != "NOT_VERIFIED" {
				t.Fatalf("job: %+v", job)
			}
			break
		}
		if time.Now().After(deadline) {
			t.Fatal("job did not finish")
		}
		time.Sleep(25 * time.Millisecond)
	}
	r = httptest.NewRequest("GET", "http://"+server.Host+"/api/v1/graph", nil)
	r.Header.Set("Authorization", "Bearer test")
	w = httptest.NewRecorder()
	server.Handler().ServeHTTP(w, r)
	var view graph.GraphView
	if w.Code != 200 || json.Unmarshal(w.Body.Bytes(), &view) != nil || len(view.Symbols) == 0 || len(view.Decisions) == 0 {
		t.Fatalf("API receipt omitted graph: %s", w.Body.String())
	}
	for _, d := range view.Decisions {
		if d.Assessment != "UNKNOWN" {
			t.Fatal("missing checks declared compatible")
		}
	}
	for _, s := range view.Symbols {
		if s.CommitSHA == "" || !strings.HasPrefix(s.AnalyzerVersion, "atlas-ts/5") {
			t.Fatalf("missing provenance: %+v", s)
		}
	}
}
