package main

import (
	"context"
	"encoding/json"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"

	"github.com/DevChiniwala/atlas/internal/conflicts"
	"github.com/DevChiniwala/atlas/internal/coordination"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/graph"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/verification"
)

func TestInspectUsesTheExactLocalBranch(t *testing.T) {
	root := t.TempDir()
	if _, err := gitops.Run(context.Background(), root, nil, "init", "-b", "main"); err != nil {
		t.Fatal(err)
	}
	store, err := ledger.Open(filepath.Join(root, ".git"))
	if err != nil {
		t.Fatal(err)
	}
	defer store.Close()
	svc := graph.Service{Store: store}
	tasks := coordination.Service{Store: store}
	task, err := tasks.Task("fixture task")
	if err != nil {
		t.Fatal(err)
	}
	for _, ref := range []string{"refs/heads/fix", "refs/heads/team/fix", "other/team/fix", "fix"} {
		if _, err := svc.CreateSession("operator", "repo", task, root, ref, "base"); err != nil {
			t.Fatal(err)
		}
	}
	for _, test := range []struct {
		arg   string
		count int
	}{{"fix", 2}, {"refs/heads/fix", 2}, {"team/fix", 1}, {"missing", 0}} {
		code, raw := commandOutput(t, "--repo", root, "inspect", "--branch", test.arg)
		var result struct{ Sessions []graph.Session }
		if code != 0 || json.Unmarshal([]byte(raw), &result) != nil || len(result.Sessions) != test.count {
			t.Errorf("inspect %q matched %d sessions, want %d (exit %d)", test.arg, len(result.Sessions), test.count, code)
		}
	}
	for _, args := range [][]string{{"--branch"}, {"--branch", "fix", "extra"}, {"--unknown"}, {"fix", "fix"}, {"--branch", "refs/heads/"}} {
		if code, _ := commandOutput(t, append([]string{"--repo", root, "inspect"}, args...)...); code != 2 {
			t.Errorf("accepted %v (%d)", args, code)
		}
	}
}

func TestPreflightTextAndJSONHaveSameDecision(t *testing.T) {
	dir := t.TempDir()
	git := func(args ...string) {
		t.Helper()
		cmd := exec.Command("git", append([]string{"-C", dir, "-c", "core.hooksPath=" + os.DevNull, "-c", "commit.gpgsign=false", "-c", "user.name=Test", "-c", "user.email=fixture@atlas.invalid"}, args...)...)
		cmd.Env = gitops.Env()
		if out, err := cmd.CombinedOutput(); err != nil {
			t.Fatalf("git %v: %s", args, out)
		}
	}
	git("init", "-b", "base")
	for _, name := range []string{"base", "left", "right"} {
		if name != "base" {
			git("checkout", "-b", name, "base")
		}
		if err := os.WriteFile(filepath.Join(dir, "space λ.ts"), []byte("export const tag = '"+name+"'\n"), 0600); err != nil {
			t.Fatal(err)
		}
		git("add", ".")
		git("commit", "-m", name)
	}
	args := []string{"--repo", dir, "preflight", "left", "right"}
	for _, flag := range []string{"--text", "--json", ""} {
		opts := append([]string{}, args...)
		if flag != "" {
			opts = append(opts, flag)
		}
		code, raw := commandOutput(t, opts...)
		if code != 1 || !strings.Contains(raw, "TEXTUAL_CONFLICT") {
			t.Fatalf("%q: %d %s", flag, code, raw)
		}
		if flag == "--text" {
			if json.Valid([]byte(raw)) || !strings.Contains(raw, "space λ.ts") || !strings.Contains(raw, "Next") {
				t.Errorf("missing text guidance: %s", raw)
			}
		} else if !json.Valid([]byte(raw)) {
			t.Errorf("lost JSON contract: %s", raw)
		}
	}
	if _, err := os.Stat(filepath.Join(dir, ".git", "atlas")); !os.IsNotExist(err) {
		t.Fatal("unexpected ledger")
	}
}

func TestReportFlagsRejectedBeforeRepositoryAccess(t *testing.T) {
	for _, args := range [][]string{{"preflight", "left", "right", "--json", "--text"}, {"--text", "--text", "doctor"}, {"land", "--receipt", "id", "--target", "refs/heads/atlas/staging", "--text"}, {"prune", "--text", "--apply"}, {"--text", "agents", "run", "codex", "prompt"}} {
		if code, _ := commandOutput(t, append([]string{"--repo", filepath.Join(t.TempDir(), "missing")}, args...)...); code != 2 {
			t.Errorf("expected usage error for %v, got %d", args, code)
		}
	}
}

func TestHumanReportsBoundAndEscapeUntrustedData(t *testing.T) {
	evidence := json.RawMessage(`{"introduced":[{"code":2339,"path":"consumer.ts","line":3,"column":6,"message":"Property 'userId' does not exist"}],"changes":[{"name":"AuthResponse","path":"api.ts","line":1,"side":"left","consumers":[{"from":{"name":"readUser","path":"consumer.ts","line":3}}]}],"limitations":["\u001b[31m\n\u202e"]}`)
	r := conflicts.Report{Classification: "CONTRACT_BREAK", Gate: "FAIL", Refs: []string{"refs/heads/agent/a", "refs/heads/agent/b"}, Heads: []string{"abc", "def"}, Base: "base", Tree: "tree", Evidence: evidence}
	var buf strings.Builder
	printPreflight(&buf, r, map[string]any{
		"historical_context": map[string]any{"status": "CACHED", "runs": "PRIVATE-CONTEXT"},
		"stale_decisions":    []graph.StaleDecision{{Reason: "PRIVATE-CONTEXT"}},
	})
	for _, s := range []string{"Gate  FAIL", "consumer.ts:3:6", "TS2339", "userId", "api.ts:1", "AuthResponse", "readUser", "CACHED", "1 potentially stale", "Next"} {
		if !strings.Contains(buf.String(), s) {
			t.Errorf("missing %s: %s", s, buf.String())
		}
	}
	if strings.ContainsAny(buf.String(), "\033\u202e") || strings.Contains(buf.String(), "PRIVATE-CONTEXT") {
		t.Fatal("unsafe context or control output")
	}
	if got := singleLine(strings.Repeat("λ", 10000)); len([]rune(got)) != 201 || !strings.HasSuffix(got, "…") {
		t.Fatal("unbounded output")
	}
	for _, state := range []string{"PASS", "FAIL", "NOT_VERIFIED"} {
		buf.Reset()
		v := verification.Receipt{ID: "demo", Report: conflicts.Report{Classification: "NO_DETECTED_CONFLICT"}, Verdict: state, Reason: "reported\n\033[0m", Checks: []verification.CheckResult{{Name: "typecheck", Status: state, Log: "PRIVATE-LOG", Argv: []string{"PRIVATE-COMMAND"}, Truncated: true}}}
		printReceipt(&buf, v)
		got := buf.String()
		if strings.Contains(got, "PRIVATE-") || strings.ContainsRune(got, '\033') || !strings.Contains(got, "log truncated") || !strings.Contains(got, "Verification  "+state) || !strings.Contains(got, "typecheck") || strings.Contains(got, "Landing is blocked") != (state != "PASS") {
			t.Fatalf("%s: %s", state, got)
		}
	}
}

func TestReadableReportGuidance(t *testing.T) {
	for state, want := range map[string]string{"UNKNOWN": "analysis limits", "NO_DETECTED_CONFLICT": "cannot authorize landing", "TEXTUAL_CONFLICT": "Resolve the Git conflict"} {
		var out strings.Builder
		printPreflight(&out, conflicts.Report{Classification: state, Gate: "NOT_VERIFIED"}, nil)
		if !strings.Contains(out.String(), want) {
			t.Error(out.String())
		}
	}
	var doctor strings.Builder
	printDoctor(&doctor, []map[string]any{{"name": "docker", "available": true, "engine_available": false}}, false, "not connected")
	if got := doctor.String(); !strings.Contains(got, "engine unavailable") || !strings.Contains(got, "analyzer unavailable") || !strings.Contains(got, "authentication was not tested") {
		t.Error(got)
	}
}
