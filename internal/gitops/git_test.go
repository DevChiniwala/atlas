package gitops

import (
	"context"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
)

func TestCandidateIsolation(t *testing.T) {
	ctx := context.Background()
	root := t.TempDir()
	git := func(args ...string) string {
		t.Helper()
		cmd := exec.Command("git", append([]string{"-C", root}, args...)...)
		cmd.Env = append(Env(), "GIT_AUTHOR_NAME=Fixture", "GIT_AUTHOR_EMAIL=fixture@atlas.invalid", "GIT_COMMITTER_NAME=Fixture", "GIT_COMMITTER_EMAIL=fixture@atlas.invalid")
		b, e := cmd.CombinedOutput()
		if e != nil {
			t.Fatalf("%v: %s %v", args, b, e)
		}
		return strings.TrimSpace(string(b))
	}
	write := func(p, s string) {
		t.Helper()
		if e := os.WriteFile(filepath.Join(root, p), []byte(s), 0600); e != nil {
			t.Fatal(e)
		}
	}
	git("init", "-b", "main")
	write("auth.ts", "export interface AuthResponse { userId: string }")
	git("add", ".")
	git("commit", "-m", "base")
	git("checkout", "-b", "agent/a")
	write("auth.ts", "export interface AuthResponse { subjectId: string }")
	git("commit", "-am", "contract")
	git("checkout", "-b", "agent/b", "main")
	write("consumer.ts", "import type {AuthResponse} from './auth'; export const get=(r:AuthResponse)=>r.userId;")
	git("add", ".")
	git("commit", "-m", "consumer")
	write("untracked.txt", "keep me")
	before := git("status", "--porcelain=v1")
	head := git("rev-parse", "HEAD")
	r, e := Discover(ctx, root)
	if e != nil {
		t.Fatal(e)
	}
	c, e := Prepare(ctx, r, "agent/a", "agent/b")
	if e != nil {
		t.Fatal(e)
	}
	defer c.Close()
	if c.Textual {
		t.Fatal("cross-file change should merge cleanly")
	}
	files, e := c.Snapshot(ctx, c.Tree)
	if e != nil {
		t.Fatal(e)
	}
	if !strings.Contains(files["auth.ts"], "subjectId") || !strings.Contains(files["consumer.ts"], "userId") {
		t.Fatal(files)
	}
	if before != git("status", "--porcelain=v1") || head != git("rev-parse", "HEAD") {
		t.Fatal("active checkout changed")
	}
	git("checkout", "-b", "agent/c", "main")
	write("auth.ts", "export interface AuthResponse { accountId: number }")
	git("commit", "-am", "conflict")
	conflict, e := Prepare(ctx, r, "agent/a", "agent/c")
	if e != nil {
		t.Fatal(e)
	}
	defer conflict.Close()
	if !conflict.Textual {
		t.Fatal("textual conflict missing")
	}
}
func TestMultipleMergeBasesRejected(t *testing.T) {
	ctx := context.Background()
	root := t.TempDir()
	git := func(args ...string) string {
		t.Helper()
		cmd := exec.Command("git", append([]string{"-C", root}, args...)...)
		cmd.Env = append(Env(), "GIT_AUTHOR_NAME=Fixture", "GIT_AUTHOR_EMAIL=fixture@atlas.invalid", "GIT_COMMITTER_NAME=Fixture", "GIT_COMMITTER_EMAIL=fixture@atlas.invalid")
		b, e := cmd.CombinedOutput()
		if e != nil {
			t.Fatalf("%v: %s %v", args, b, e)
		}
		return strings.TrimSpace(string(b))
	}
	write := func(p, s string) {
		t.Helper()
		os.WriteFile(filepath.Join(root, p), []byte(s), 0600)
	}
	git("init", "-b", "main")
	write("a.ts", "base")
	git("add", ".")
	git("commit", "-m", "root")
	git("checkout", "-b", "left")
	write("left.ts", "left-1")
	git("add", ".")
	git("commit", "-m", "left-1")
	leftTip := git("rev-parse", "HEAD")
	git("checkout", "main")
	git("checkout", "-b", "right")
	write("right.ts", "right-1")
	git("add", ".")
	git("commit", "-m", "right-1")
	rightTip := git("rev-parse", "HEAD")
	git("merge", leftTip, "-m", "merge-to-right")
	git("checkout", "left")
	// Merge the immutable original right tip, not its new merge commit. Merging
	// the moving ref here merely fast-forwards left and never makes criss-cross.
	git("merge", rightTip, "-m", "merge-to-left")
	bases := strings.Fields(git("merge-base", "--all", "left", "right"))
	if len(bases) != 2 {
		t.Fatalf("fixture requires two merge bases, got %v", bases)
	}
	r, e := Discover(ctx, root)
	if e != nil {
		t.Fatal(e)
	}
	_, e = Prepare(ctx, r, "left", "right")
	if e == nil {
		t.Fatal("expected multiple merge bases to be rejected")
	}
	if !strings.Contains(e.Error(), "multiple merge bases") {
		t.Fatalf("unexpected error: %v", e)
	}
}

func TestCancelledContextDuringSnapshot(t *testing.T) {
	ctx := context.Background()
	root := t.TempDir()
	git := func(args ...string) string {
		t.Helper()
		cmd := exec.Command("git", append([]string{"-C", root}, args...)...)
		cmd.Env = append(Env(), "GIT_AUTHOR_NAME=Fixture", "GIT_AUTHOR_EMAIL=fixture@atlas.invalid", "GIT_COMMITTER_NAME=Fixture", "GIT_COMMITTER_EMAIL=fixture@atlas.invalid")
		b, e := cmd.CombinedOutput()
		if e != nil {
			t.Fatalf("%v: %s %v", args, b, e)
		}
		return strings.TrimSpace(string(b))
	}
	write := func(p, s string) {
		t.Helper()
		os.WriteFile(filepath.Join(root, p), []byte(s), 0600)
	}
	git("init", "-b", "main")
	write("a.ts", "export const a = 1;")
	git("add", ".")
	git("commit", "-m", "base")
	git("checkout", "-b", "agent/a")
	write("b.ts", "export const b = 2;")
	git("add", ".")
	git("commit", "-m", "add-b")
	git("checkout", "-b", "agent/b", "main")
	write("c.ts", "export const c = 3;")
	git("add", ".")
	git("commit", "-m", "add-c")
	r, e := Discover(ctx, root)
	if e != nil {
		t.Fatal(e)
	}
	c, e := Prepare(ctx, r, "agent/a", "agent/b")
	if e != nil {
		t.Fatal(e)
	}
	defer c.Close()
	cancelled, cancel := context.WithCancel(ctx)
	cancel()
	_, e = c.Snapshot(cancelled, c.Tree)
	if e == nil {
		t.Fatal("expected cancelled context to cause snapshot failure")
	}
}

func TestSubmoduleRejected(t *testing.T) {
	ctx := context.Background()
	root := t.TempDir()
	gitEnv := append(Env(),
		"GIT_AUTHOR_NAME=Fixture", "GIT_AUTHOR_EMAIL=fixture@atlas.invalid",
		"GIT_COMMITTER_NAME=Fixture", "GIT_COMMITTER_EMAIL=fixture@atlas.invalid",
		"GIT_CONFIG_COUNT=1",
		"GIT_CONFIG_KEY_0=protocol.file.allow",
		"GIT_CONFIG_VALUE_0=always",
	)
	git := func(dir string, args ...string) string {
		t.Helper()
		cmd := exec.Command("git", append([]string{"-C", dir}, args...)...)
		cmd.Env = gitEnv
		b, e := cmd.CombinedOutput()
		if e != nil {
			t.Fatalf("%v: %s %v", args, b, e)
		}
		return strings.TrimSpace(string(b))
	}
	sub := filepath.Join(root, "sub")
	os.MkdirAll(sub, 0700)
	git(sub, "init", "-b", "main")
	os.WriteFile(filepath.Join(sub, "lib.ts"), []byte("export const x = 1;"), 0600)
	git(sub, "add", ".")
	git(sub, "commit", "-m", "sub-init")
	git(root, "init", "-b", "main")
	os.WriteFile(filepath.Join(root, "app.ts"), []byte("export const y = 2;"), 0600)
	git(root, "add", ".")
	git(root, "commit", "-m", "init")
	git(root, "submodule", "add", sub, "vendor/sub")
	git(root, "commit", "-m", "add-submodule")
	git(root, "checkout", "-b", "agent/a")
	os.WriteFile(filepath.Join(root, "app.ts"), []byte("export const y = 3;"), 0600)
	git(root, "commit", "-am", "modify")
	git(root, "checkout", "-b", "agent/b", "main")
	os.WriteFile(filepath.Join(root, "app.ts"), []byte("export const y = 4;"), 0600)
	git(root, "commit", "-am", "modify-2")
	r, e := Discover(ctx, root)
	if e != nil {
		t.Fatal(e)
	}
	c, e := Prepare(ctx, r, "agent/a", "agent/b")
	if e != nil {
		t.Fatal(e)
	}
	defer c.Close()
	_, e = c.Snapshot(ctx, c.Tree)
	if e == nil {
		t.Fatal("expected submodule to be rejected in snapshot")
	}
	if !strings.Contains(e.Error(), "symlink/submodule") {
		t.Fatalf("unexpected error: %v", e)
	}
}

func TestPaths(t *testing.T) {
	for _, p := range []string{"../x", "a/../../x", ".git/config", "a\\b", "C:/x", "/root", "a/.GIT/config"} {
		if ValidPath(p) {
			t.Errorf("accepted %q", p)
		}
	}
	if !ValidPath("src/space ü.ts") {
		t.Fatal("valid path rejected")
	}
}
