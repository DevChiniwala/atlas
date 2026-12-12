package main

import (
	"encoding/json"
	"os"
	"os/exec"
	"path/filepath"
	"testing"

	"github.com/DevChiniwala/atlas/internal/ledger"
)

func commandOutput(t *testing.T, args ...string) (int, string) {
	t.Helper()
	out, err := os.CreateTemp(t.TempDir(), "stdout")
	if err != nil {
		t.Fatal(err)
	}
	defer out.Close()
	original := os.Stdout
	defer func() { os.Stdout = original }()
	os.Stdout = out
	code := run(args)
	if err := out.Close(); err != nil {
		t.Fatal(err)
	}
	raw, err := os.ReadFile(out.Name())
	if err != nil {
		t.Fatal(err)
	}
	return code, string(raw)
}

func TestPreflightLeavesFreshRepositoryUninitialized(t *testing.T) {
	root := t.TempDir()
	git := func(args ...string) {
		t.Helper()
		cmd := exec.Command("git", append([]string{"-C", root, "-c", "core.hooksPath=" + os.DevNull, "-c", "commit.gpgsign=false", "-c", "user.name=Fixture", "-c", "user.email=fixture@atlas.invalid"}, args...)...)
		if out, err := cmd.CombinedOutput(); err != nil {
			t.Fatalf("git %v: %s %v", args, out, err)
		}
	}
	git("init", "-b", "base")
	for _, branch := range []string{"base", "a", "b"} {
		if branch != "base" {
			git("checkout", "-b", branch, "base")
		}
		if err := os.WriteFile(filepath.Join(root, "test.txt"), []byte(branch+"\n"), 0600); err != nil {
			t.Fatal(err)
		}
		git("add", "test.txt")
		git("commit", "-m", branch)
	}
	code, raw := commandOutput(t, "--repo", root, "preflight", "a", "b")
	var report struct{ Classification string }
	if code != 1 || json.Unmarshal([]byte(raw), &report) != nil || report.Classification != "TEXTUAL_CONFLICT" {
		t.Fatalf("expected textual blocker, got %d %s", code, raw)
	}
	if _, err := os.Stat(filepath.Join(root, ".git", "atlas")); !os.IsNotExist(err) {
		t.Fatal("preflight should not create ledger files")
	}
}

func TestPruneRequiresExplicitConsent(t *testing.T) {
	root := t.TempDir()
	if err := exec.Command("git", "init", "-q", root).Run(); err != nil {
		t.Fatal(err)
	}
	invoke := func(args ...string) (int, string) {
		t.Helper()
		return commandOutput(t, append([]string{"--repo", root, "prune"}, args...)...)
	}
	if code, _ := invoke(); code != 0 {
		t.Fatalf("preview on fresh repo exited %d", code)
	}
	common := filepath.Join(root, ".git")
	if _, err := os.Stat(filepath.Join(common, "atlas")); !os.IsNotExist(err) {
		t.Fatal("preview initialized a fresh ledger")
	}
	s, err := ledger.Open(common)
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	if _, err = s.DB.Exec(`INSERT INTO events(idempotency_key,type,payload,recorded_at)
	VALUES('old','tool.observed','{}','2020-01-01T00:00:00Z'),('intent','integration.landing','{}','2020-01-01T00:00:00Z');
	INSERT INTO facts VALUES('unreferenced','symbol','fp','{}')`); err != nil {
		t.Fatal(err)
	}
	count := func(want int) {
		t.Helper()
		var n int
		if err := s.DB.QueryRow("SELECT (SELECT count(*) FROM events WHERE idempotency_key IN ('old','intent'))+(SELECT count(*) FROM facts)").Scan(&n); err != nil || n != want {
			t.Fatalf("preserved rows %d want %d, %v", n, want, err)
		}
	}
	for _, args := range [][]string{nil, {"--older-than", "1"}, {"--dry-run"}, {"--dry-run", "--older-than", "30"}} {
		code, raw := invoke(args...)
		var report struct {
			Applied  bool `json:"applied"`
			Eligible struct {
				Events int
				Facts  int `json:"unreferenced_facts"`
			} `json:"eligible"`
			Deleted ledger.PruneResult `json:"pruned"`
		}
		if code != 0 || json.Unmarshal([]byte(raw), &report) != nil || report.Applied || report.Eligible.Events != 1 || report.Eligible.Facts != 1 || report.Deleted != (ledger.PruneResult{}) {
			t.Fatalf("preview %v produced %d %s", args, code, raw)
		}
		count(3)
	}
	for _, args := range [][]string{
		{"--older-than"}, {"--apply", "--older-than"}, {"--older-than", "--apply", "30"},
		{"--older-than", "0", "--apply"}, {"--older-than", "999999999", "--apply"},
		{"--older-than", "7", "--older-than", "8", "--apply"}, {"--aply"}, {"--apply", "extra"},
		{"--dry-run", "--apply"}, {"--apply", "--apply"}, {"--apply", "--target", "refs/heads/atlas/x"},
	} {
		if code, _ := invoke(args...); code != 2 {
			t.Errorf("unexpected exit %d for %v", code, args)
		}
		count(3)
	}
	code, raw := invoke("--older-than", "30", "--apply")
	var applied struct {
		Applied bool
		Pruned  ledger.PruneResult
	}
	if code != 0 || json.Unmarshal([]byte(raw), &applied) != nil || !applied.Applied || applied.Pruned.Events != 1 || applied.Pruned.Facts != 1 {
		t.Fatalf("apply produced %d %s", code, raw)
	}
	count(1)
}

func TestConsentOptionsDoNotCrossCommands(t *testing.T) {
	absent := filepath.Join(t.TempDir(), "no-repository")
	for _, args := range [][]string{
		{"land", "--receipt", "id", "--target", "refs/heads/atlas/staging", "--dry-run"},
		{"land", "--receipt", "id", "--target", "refs/heads/atlas/staging", "extra"},
		{"land", "--receipt", "id", "--target", "refs/heads/atlas/a", "--target", "refs/heads/atlas/b"},
		{"verify", "a", "b", "--apply"}, {"init", "--dry-run"}, {"init", "unexpected"},
		{"agents", "run", "codex", "--dry-run"}, {"recover", "--apply", "--receipt", "id"},
		{"status", "--accept-execution"}, {"doctor", "--target", "ref"},
	} {
		code, _ := commandOutput(t, append([]string{"--repo", absent}, args...)...)
		if code != 2 {
			t.Errorf("expected usage denial before repo/provider access for %v, got %d", args, code)
		}
	}
}
