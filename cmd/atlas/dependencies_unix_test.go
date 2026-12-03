//go:build !windows

package main

import (
	"context"
	"os"
	"path/filepath"
	"syscall"
	"testing"
)

func TestImportPlanSpecialFilesRefusedBeforeOpen(t *testing.T) {
	repo := t.TempDir()
	pipe := filepath.Join(repo, "plan.json")
	if e := syscall.Mkfifo(pipe, 0600); e != nil {
		t.Fatal(e)
	}
	if code := importDependencies(context.Background(), repo, []string{"import", "plan.json"}, false); code != 2 {
		t.Fatal(code)
	}
	if e := os.Remove(pipe); e != nil {
		t.Fatal(e)
	}
	if e := os.WriteFile(filepath.Join(repo, "regular.json"), []byte(`{}`), 0600); e != nil {
		t.Fatal(e)
	}
	if e := os.Symlink("regular.json", pipe); e != nil {
		t.Fatal(e)
	}
	if code := importDependencies(context.Background(), repo, []string{"import", "plan.json"}, false); code != 2 {
		t.Fatal(code)
	}
}
