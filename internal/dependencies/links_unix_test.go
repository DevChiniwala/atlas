//go:build !windows

package dependencies

import (
	"context"
	"os"
	"path/filepath"
	"syscall"
	"testing"
)

func TestRelativePnpmLinkAndEscapeDenials(t *testing.T) {
	repo, p := fixture(t)
	source := filepath.Join(repo, "installed")
	pkg := filepath.Join(source, "@fixture/types")
	store := filepath.Join(source, ".pnpm/types@1.0.0/node_modules/@fixture/types")
	if e := os.MkdirAll(filepath.Dir(store), 0755); e != nil {
		t.Fatal(e)
	}
	if e := os.Rename(pkg, store); e != nil {
		t.Fatal(e)
	}
	if e := os.Symlink("../.pnpm/types@1.0.0/node_modules/@fixture/types", pkg); e != nil {
		t.Fatal(e)
	}
	preview(t, repo, p)
	if e := os.Remove(pkg); e != nil {
		t.Fatal(e)
	}
	if e := os.Symlink(t.TempDir(), pkg); e != nil {
		t.Fatal(e)
	}
	if _, e := Import(context.Background(), repo, p, false, ""); e == nil {
		t.Fatal("external package link accepted")
	}
	if e := os.Remove(pkg); e != nil {
		t.Fatal(e)
	}
	if e := os.Symlink("../.pnpm/types@1.0.0/node_modules/@fixture/types", pkg); e != nil {
		t.Fatal(e)
	}
	if e := os.Remove(filepath.Join(store, "index.d.ts")); e != nil {
		t.Fatal(e)
	}
	if e := os.Symlink("LICENSE", filepath.Join(store, "index.d.ts")); e != nil {
		t.Fatal(e)
	}
	if _, e := Import(context.Background(), repo, p, false, ""); e == nil {
		t.Fatal("selected symlink accepted")
	}
}
func TestDestinationSymlinkCannotEscape(t *testing.T) {
	repo, p := fixture(t)
	outside := t.TempDir()
	if e := os.Symlink(outside, filepath.Join(repo, "vendor")); e != nil {
		t.Fatal(e)
	}
	if _, e := Import(context.Background(), repo, p, false, ""); e == nil {
		t.Fatal("destination symlink accepted")
	}
	entries, _ := os.ReadDir(outside)
	if len(entries) != 0 {
		t.Fatal("wrote outside repository")
	}
}

func TestSelectedPipeRefusedBeforeOpen(t *testing.T) {
	repo, p := fixture(t)
	file := filepath.Join(repo, "installed/@fixture/types/index.d.ts")
	if e := os.Remove(file); e != nil {
		t.Fatal(e)
	}
	if e := syscall.Mkfifo(file, 0600); e != nil {
		t.Fatal(e)
	}
	if _, e := Import(context.Background(), repo, p, false, ""); e == nil {
		t.Fatal("selected pipe accepted")
	}
}
