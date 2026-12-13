package verification

import (
	"context"
	"github.com/DevChiniwala/atlas/internal/conflicts"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/sandbox"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
	"testing"
)

func fixture(t *testing.T) (gitops.Repository, func(...string) string) {
	t.Helper()
	dir := t.TempDir()
	git := func(args ...string) string {
		t.Helper()
		cmd := exec.Command("git", append([]string{"-C", dir}, args...)...)
		cmd.Env = append(gitops.Env(), "GIT_AUTHOR_NAME=Test", "GIT_AUTHOR_EMAIL=test@atlas.invalid", "GIT_COMMITTER_NAME=Test", "GIT_COMMITTER_EMAIL=test@atlas.invalid")
		b, e := cmd.CombinedOutput()
		if e != nil {
			t.Fatalf("%v: %s %v", args, b, e)
		}
		return strings.TrimSpace(string(b))
	}
	git("init", "-b", "main")
	os.WriteFile(filepath.Join(dir, "a.ts"), []byte("export const a=1"), 0600)
	git("add", ".")
	git("commit", "-m", "base")
	git("checkout", "-b", "left")
	os.WriteFile(filepath.Join(dir, "l.ts"), []byte("export const l=1"), 0600)
	git("add", ".")
	git("commit", "-m", "left")
	git("checkout", "-b", "right", "main")
	os.WriteFile(filepath.Join(dir, "r.ts"), []byte("export const r=1"), 0600)
	git("add", ".")
	git("commit", "-m", "right")
	r, e := gitops.Discover(context.Background(), dir)
	if e != nil {
		t.Fatal(e)
	}
	return r, git
}
func TestPolicyValidation(t *testing.T) {
	p := Policy{Version: 1, Image: "sha256:" + strings.Repeat("a", 64), Checks: []Check{{"test", []string{"/bin/true"}, 10}}}
	if e := p.Validate(); e != nil {
		t.Fatal(e)
	}
	p.Checks = nil
	if p.Validate() == nil {
		t.Fatal("empty checks accepted")
	}
	p.Checks = []Check{{"test", []string{"sh"}, 10}}
	if p.Validate() == nil {
		t.Fatal("relative executable accepted")
	}
}
func TestProtectedAndSymbolicTargets(t *testing.T) {
	r, git := fixture(t)
	ctx := context.Background()
	if _, e := Target(ctx, r, "refs/heads/main"); e == nil {
		t.Fatal("protected target accepted")
	}
	if _, e := Target(ctx, r, "refs/heads/atlas/new"); e != nil {
		t.Fatal(e)
	}
	git("symbolic-ref", "refs/heads/atlas/link", "refs/heads/main")
	if _, e := Target(ctx, r, "refs/heads/atlas/link"); e == nil {
		t.Fatal("symbolic target accepted")
	}
}

// Synthetic receipts test landing preconditions only, not execution verification.
func TestLandingFencesAndCAS(t *testing.T) {
	ctx := context.Background()
	r, git := fixture(t)
	s, e := ledger.Open(r.Common)
	if e != nil {
		t.Fatal(e)
	}
	defer s.Close()
	p := Policy{Version: 1, Image: "sha256:" + strings.Repeat("a", 64), Checks: []Check{{"test", []string{"/bin/true"}, 10}}}
	s.Approve(ledger.Hash(p))
	c, e := gitops.Prepare(ctx, r, "left", "right")
	if e != nil {
		t.Fatal(e)
	}
	defer c.Close()
	v := Receipt{ID: "synthetic-test-only", Target: "refs/heads/atlas/staging", PolicyHash: ledger.Hash(p), Image: p.Image, Verdict: "PASS", Checks: []CheckResult{{Name: "test", Argv: p.Checks[0].Argv, Status: "PASS", Exit: 0}}, Report: conflicts.Report{Repository: r, Refs: c.Refs, Heads: c.Heads, Tree: c.Tree, Classification: "NO_DETECTED_CONFLICT"}}
	entries, e := c.Entries(ctx, c.Tree)
	if e != nil {
		t.Fatal(e)
	}
	manifest, _, e := inputBundle(entries, c.Tree)
	if e != nil {
		t.Fatal(e)
	}
	v.ExecutionProfile = sandbox.Profile
	v.ManifestHash = manifest.Hash()
	v.Hash = v.Digest()
	if e = s.Receipt(v.ID, v); e != nil {
		t.Fatal(e)
	}
	for _, kind := range []string{"image", "classification", "argv", "legacy", "manifest"} {
		bad := v
		bad.ID = "inconsistent-" + kind
		bad.Checks = append([]CheckResult(nil), v.Checks...)
		switch kind {
		case "legacy":
			bad.ExecutionProfile = ""
			bad.ManifestHash = ""
		case "manifest":
			bad.ManifestHash = strings.Repeat("a", 64)
		case "image":
			bad.Image = "sha256:" + strings.Repeat("b", 64)
		case "classification":
			bad.Report.Classification = "UNKNOWN"
		case "argv":
			bad.Checks[0].Argv = []string{"/bin/false"}
		}
		bad.Hash = bad.Digest()
		if e = s.Receipt(bad.ID, bad); e != nil {
			t.Fatal(e)
		}
		if _, e = Land(ctx, r, p, s, bad.ID, bad.Target); e == nil {
			t.Fatalf("inconsistent %s receipt accepted", kind)
		}
	}
	changed := p
	changed.Image = "sha256:" + strings.Repeat("b", 64)
	if _, e = Land(ctx, r, changed, s, v.ID, v.Target); e == nil {
		t.Fatal("changed policy accepted")
	}
	git("update-ref", "refs/heads/left", c.Heads[1])
	if _, e = Land(ctx, r, p, s, v.ID, v.Target); e == nil {
		t.Fatal("stale input accepted")
	}
	git("update-ref", "refs/heads/left", c.Heads[0])
	git("update-ref", v.Target, c.Base)
	if _, e = Land(ctx, r, p, s, v.ID, v.Target); e == nil {
		t.Fatal("changed target accepted")
	}
	git("update-ref", "-d", v.Target)
	var wg sync.WaitGroup
	results := make(chan error, 2)
	for range 2 {
		wg.Add(1)
		go func() { defer wg.Done(); _, e := Land(ctx, r, p, s, v.ID, v.Target); results <- e }()
	}
	wg.Wait()
	close(results)
	passes := 0
	for e := range results {
		if e == nil {
			passes++
		}
	}
	if passes != 1 {
		t.Fatalf("CAS successes = %d", passes)
	}
	if tree := git("rev-parse", v.Target+"^{tree}"); tree != c.Tree {
		t.Fatal("wrong landed tree")
	}
}
func TestReceiptTampering(t *testing.T) {
	r, _ := fixture(t)
	s, e := ledger.Open(r.Common)
	if e != nil {
		t.Fatal(e)
	}
	defer s.Close()
	ctx := context.Background()
	p := Policy{Version: 1, Image: "sha256:" + strings.Repeat("a", 64), Checks: []Check{{"test", []string{"/bin/true"}, 10}}}
	if e = s.Approve(ledger.Hash(p)); e != nil {
		t.Fatal(e)
	}
	c, e := gitops.Prepare(ctx, r, "left", "right")
	if e != nil {
		t.Fatal(e)
	}
	defer c.Close()
	entries, e := c.Entries(ctx, c.Tree)
	if e != nil {
		t.Fatal(e)
	}
	manifest, _, e := inputBundle(entries, c.Tree)
	if e != nil {
		t.Fatal(e)
	}
	// Synthetic gate-precondition fixture, not evidence of container execution.
	// A positive control below proves all other landing preconditions hold.
	v := Receipt{ID: "synthetic-tamper-control", Target: "refs/heads/atlas/staging", PolicyHash: ledger.Hash(p), Image: p.Image, Verdict: "PASS", ExecutionProfile: sandbox.Profile, ManifestHash: manifest.Hash(), Checks: []CheckResult{{Name: "test", Argv: p.Checks[0].Argv, Status: "PASS", Exit: 0}}, Report: conflicts.Report{Repository: r, Refs: c.Refs, Heads: c.Heads, Tree: c.Tree, Classification: "NO_DETECTED_CONFLICT"}}
	v.Hash = v.Digest()
	for _, kind := range []string{"changed-content", "empty-hash", "uppercase-hash", "wrong-storage-key"} {
		bad := v
		bad.ID = "synthetic-tamper-" + kind
		bad.Hash = bad.Digest()
		switch kind {
		case "changed-content":
			bad.Reason = "changed after hashing"
		case "empty-hash":
			bad.Hash = ""
		case "uppercase-hash":
			bad.Hash = strings.ToUpper(bad.Hash)
		}
		key := bad.ID
		if kind == "wrong-storage-key" {
			key = "unrelated-receipt-id"
		}
		if e = s.Receipt(key, bad); e != nil {
			t.Fatal(e)
		}
		if _, e = Land(ctx, r, p, s, key, bad.Target); e == nil || e.Error() != "receipt is invalid, unaccepted, or policy/repository/target changed" {
			t.Fatalf("expected fingerprint rejection for %s, got %v", kind, e)
		}
		if old, e := Target(ctx, r, v.Target); e != nil || old != "" {
			t.Fatal("ref changed after refusal", old, e)
		}
	}
	if e = s.Receipt(v.ID, v); e != nil {
		t.Fatal(e)
	}
	if _, e = Land(ctx, r, p, s, v.ID, v.Target); e != nil {
		t.Fatal("untampered control rejected", e)
	}
}
func TestRedactionAndLogLimit(t *testing.T) {
	var b logBuffer
	b.Write([]byte(strings.Repeat("a", 70000)))
	if !b.truncated || b.Len() != 65536 {
		t.Fatal("unbounded log")
	}
	s := secret.ReplaceAllString("token=private bearer abc123", "${1}[REDACTED]")
	if strings.Contains(s, "private") || strings.Contains(s, "abc123") {
		t.Fatal(s)
	}
}
