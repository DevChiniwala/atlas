package api

import (
	"context"
	"encoding/json"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/verification"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestInspectionPolicyAndBranches(t *testing.T) {
	root := t.TempDir()
	db, e := ledger.Open(t.TempDir())
	if e != nil {
		t.Fatal(e)
	}
	defer db.Close()
	s := &Server{Repo: gitops.Repository{Root: root}, Store: db, Host: "127.0.0.1:7431", Token: "test"}
	get := func(path string) string {
		t.Helper()
		r := httptest.NewRequest("GET", "http://"+s.Host+"/api/v1/"+path, nil)
		r.Header.Set("Authorization", "Bearer test")
		w := httptest.NewRecorder()
		s.Handler().ServeHTTP(w, r)
		if w.Code != 200 {
			t.Fatalf("%s: %d %s", path, w.Code, w.Body.String())
		}
		return w.Body.String()
	}
	git := func(args ...string) string {
		t.Helper()
		b, e := gitops.Run(context.Background(), root, nil, args...)
		if e != nil {
			t.Fatal(e)
		}
		return string(b)
	}
	git("init", "-b", "main")
	git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "--allow-empty", "-m", "baseline")
	git("branch", "agent/b")
	git("branch", "agent/a")
	before := git("show-ref")
	var branches struct {
		Branches  []struct{ Ref, SHA string }
		Truncated bool
	}
	if e := json.Unmarshal([]byte(get("branches")), &branches); e != nil {
		t.Fatal(e)
	}
	if len(branches.Branches) != 3 || branches.Branches[0].Ref != "refs/heads/agent/a" || branches.Truncated {
		t.Fatalf("unexpected branches: %+v", branches)
	}
	if before != git("show-ref") {
		t.Fatal("read modified refs")
	}
	if !strings.Contains(get("policy"), `"missing"`) {
		t.Fatal("missing status")
	}
	if e := os.Mkdir(filepath.Join(root, ".atlas"), 0700); e != nil {
		t.Fatal(e)
	}
	write := func(b []byte) {
		t.Helper()
		if e := os.WriteFile(filepath.Join(root, ".atlas", "config.json"), b, 0600); e != nil {
			t.Fatal(e)
		}
	}
	write([]byte(`{"version":1}`))
	if !strings.Contains(get("policy"), `"invalid"`) {
		t.Fatal("invalid policy accepted")
	}
	p := verification.Policy{Version: 1, Image: "sha256:" + strings.Repeat("a", 64), Checks: []verification.Check{{Name: "SECRET_FIXTURE", Argv: []string{"/bin/test", "SECRET_FIXTURE"}, Timeout: 10}}}
	raw, _ := json.Marshal(p)
	write(raw)
	body := get("policy")
	if strings.Contains(body, "SECRET_FIXTURE") || !strings.Contains(body, ledger.Hash(p)) || !strings.Contains(body, `"approved":false`) {
		t.Fatal("unsafe projection or incorrect approval")
	}
	if e := db.Approve(ledger.Hash(p)); e != nil {
		t.Fatal(e)
	}
	if !strings.Contains(get("policy"), `"approved":true`) {
		t.Fatal("approval missing")
	}
	p.Checks[0].Timeout++
	raw, _ = json.Marshal(p)
	write(raw)
	if !strings.Contains(get("policy"), `"approved":false`) {
		t.Fatal("changed policy reused approval")
	}
}
