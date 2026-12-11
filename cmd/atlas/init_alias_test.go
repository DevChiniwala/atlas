package main

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/DevChiniwala/atlas/internal/gitops"
)

func TestInitRejectsExternalPolicyDirectoryLink(t *testing.T) {
	repository, external, common := t.TempDir(), t.TempDir(), t.TempDir()
	if err := os.Symlink(external, filepath.Join(repository, ".atlas")); err != nil {
		t.Skipf("directory symlink unavailable: %v", err)
	}
	if code := initCommand(gitops.Repository{Root: repository, Common: common}); code != 4 {
		t.Errorf("external policy directory was accepted: exit=%d", code)
	}
	if _, err := os.Lstat(filepath.Join(external, "config.json")); !os.IsNotExist(err) {
		t.Error("init wrote outside the selected repository")
	}
	if _, err := os.Lstat(filepath.Join(common, "atlas")); !os.IsNotExist(err) {
		t.Error("rejected policy path initialized durable state")
	}
}
