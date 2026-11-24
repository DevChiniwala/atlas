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
