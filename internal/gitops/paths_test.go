package gitops

import (
	"context"
	"strings"
	"testing"
)

func TestPortablePathBoundaries(t *testing.T) {
	for _, p := range []string{"../escape", "a/../../escape", "/absolute", "C:stream", "a\\b", ".git/config", "a/.GIT/config", "NUL", "aux.txt", "COM1.ts", "a/trailing.", "a/trailing ", "a/question?", "a/new\nline"} {
		if ValidPath(p) {
			t.Errorf("accepted %q", p)
		}
	}
	for _, p := range []string{"src/你好.ts", "space directory/file.ts", "a/b.ts", "community.ts"} {
		if !ValidPath(p) {
			t.Errorf("rejected %q", p)
		}
	}
}

func TestPortablePathDeviceAliasesAndEncoding(t *testing.T) {
	for _, p := range []string{"COM¹.ts", "lpt².txt", "src/COM³.d.ts", "LPT¹/data", "NUL .ts", "src/COM¹ .d.ts", "a/control\x01.ts", "a/tab\t.ts", "a/delete\x7f.ts", "a/invalid\xff.ts"} {
		if ValidPath(p) {
			t.Errorf("accepted nonportable path %q", p)
		}
	}
	for _, p := range []string{"COM10.ts", "COM¹x.ts", "src/device¹.ts", "src/你好.ts", "space directory/file.ts"} {
		if !ValidPath(p) {
			t.Errorf("rejected supported path %q", p)
		}
	}
}

func TestSnapshotRejectsDeviceAndControlNamesWithoutCheckout(t *testing.T) {
	ctx := context.Background()
	dir := t.TempDir()
	if _, err := Run(ctx, dir, nil, "init", "--bare"); err != nil {
		t.Fatal(err)
	}
	blob, err := Run(ctx, dir, []byte("export const value = 1;"), "hash-object", "-w", "--stdin")
	if err != nil {
		t.Fatal(err)
	}
	// Only Git objects are written. No reserved/device/control filename is ever
	// created in the host filesystem, including when tests run on Windows.
	for _, name := range []string{"COM¹.ts", "LPT³.ts", "NUL .ts", "tab\t.ts", "control\x01.ts", "invalid\xff.ts"} {
		entry := []byte("100644 blob " + strings.TrimSpace(string(blob)) + "\t" + name + "\x00")
		tree, err := Run(ctx, dir, entry, "mktree", "-z")
		if err != nil {
			t.Fatal(err)
		}
		candidate := &Candidate{Dir: dir}
		if _, err = candidate.Entries(ctx, strings.TrimSpace(string(tree))); err == nil {
			t.Errorf("snapshot accepted unsupported name %q", name)
		}
	}
}
