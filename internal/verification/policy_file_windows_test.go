package verification

import (
	"os"
	"os/exec"
	"path/filepath"
	"testing"
)

func TestPolicyWindowsJunctionRefused(t *testing.T) {
	root := t.TempDir()
	target := t.TempDir()
	if e := os.WriteFile(filepath.Join(target, "config.json"), []byte(`{"version":1}`), 0600); e != nil {
		t.Fatal(e)
	}
	link := filepath.Join(root, ".atlas")
	cmd := exec.Command("cmd.exe", "/d", "/c", "mklink", "/J", link, target)
	if b, e := cmd.CombinedOutput(); e != nil {
		t.Fatal("junction fixture failed", e, string(b))
	}
	t.Cleanup(func() {
		if e := os.Remove(link); e != nil && !os.IsNotExist(e) {
			t.Error(e)
		}
	})
	if _, e := Load(root); e == nil {
		t.Fatal("junction accepted")
	}
}
