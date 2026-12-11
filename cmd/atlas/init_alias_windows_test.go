package main

import (
	"os"
	"os/exec"
	"path/filepath"
	"testing"

	"github.com/DevChiniwala/atlas/internal/gitops"
)

func TestInitRejectsExternalPolicyDirectoryJunction(t *testing.T) {
	repository, external, common := t.TempDir(), t.TempDir(), t.TempDir()
	link := filepath.Join(repository, ".atlas")
	if output, err := exec.Command("cmd.exe", "/d", "/c", "mklink", "/J", link, external).CombinedOutput(); err != nil {
		t.Fatal("junction fixture unavailable", err, string(output))
	}
	t.Cleanup(func() {
		if err := os.Remove(link); err != nil && !os.IsNotExist(err) {
			t.Error(err)
		}
	})
	if code := initCommand(gitops.Repository{Root: repository, Common: common}); code != 4 {
		t.Errorf("external junction was accepted: exit=%d", code)
	}
	if _, err := os.Lstat(filepath.Join(external, "config.json")); !os.IsNotExist(err) {
		t.Error("init wrote through an external junction")
	}
	if _, err := os.Lstat(filepath.Join(common, "atlas")); !os.IsNotExist(err) {
		t.Error("denied junction initialized durable state")
	}
}
