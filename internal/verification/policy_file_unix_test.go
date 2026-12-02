//go:build unix

package verification

import (
	"context"
	"net"
	"os"
	"os/exec"
	"path/filepath"
	"syscall"
	"testing"
	"time"
)

func TestPolicySymlinksRefused(t *testing.T) {
	root, name := policyFixture(t)
	outside := filepath.Join(t.TempDir(), "config.json")
	if e := os.WriteFile(outside, []byte(`{"version":1}`), 0600); e != nil {
		t.Fatal(e)
	}
	for _, target := range []string{outside, "local.json"} {
		if target == "local.json" {
			if e := os.WriteFile(filepath.Join(root, ".atlas", target), []byte(`{"version":1}`), 0600); e != nil {
				t.Fatal(e)
			}
		}
		if e := os.Symlink(target, name); e != nil {
			t.Fatal(e)
		}
		if data, e := os.ReadFile(name); e != nil || string(data) != `{"version":1}` {
			t.Fatal("invalid readable-link fixture", e)
		}
		if _, e := Load(root); e == nil {
			t.Fatal("linked policy accepted")
		}
		if e := os.Remove(name); e != nil {
			t.Fatal(e)
		}
	}
	if e := os.RemoveAll(filepath.Join(root, ".atlas")); e != nil {
		t.Fatal(e)
	}
	if e := os.Symlink(filepath.Dir(outside), filepath.Join(root, ".atlas")); e != nil {
		t.Fatal(e)
	}
	if data, e := os.ReadFile(name); e != nil || string(data) != `{"version":1}` {
		t.Fatal("invalid linked-directory fixture", e)
	}
	if _, e := Load(root); e == nil {
		t.Fatal("linked directory accepted")
	}
}
func TestPolicyFIFO(t *testing.T) {
	if root := os.Getenv("ATLAS_POLICY_FIFO_CHILD"); root != "" {
		if _, e := Load(root); e == nil {
			os.Exit(2)
		}
		scoped, e := os.OpenRoot(filepath.Join(root, ".atlas"))
		if e != nil {
			os.Exit(3)
		}
		file, e := openPolicyFile(scoped)
		if e != nil {
			os.Exit(4)
		}
		info, e := file.Stat()
		if e != nil || policyRegular(info) {
			os.Exit(5)
		}
		os.Exit(0)
	}
	root, name := policyFixture(t)
	if e := syscall.Mkfifo(name, 0600); e != nil {
		t.Fatal(e)
	}
	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, os.Args[0], "-test.run=^TestPolicyFIFO$")
	cmd.Env = append(os.Environ(), "ATLAS_POLICY_FIFO_CHILD="+root)
	if b, e := cmd.CombinedOutput(); e != nil {
		t.Fatal("FIFO read did not refuse promptly", e, string(b))
	}
}
func TestPolicySocketRefused(t *testing.T) {
	root, _ := policyFixture(t)
	t.Chdir(root)
	listener, e := net.Listen("unix", filepath.Join(".atlas", "config.json"))
	if e != nil {
		t.Fatal(e)
	}
	defer listener.Close()
	if _, e := Load(root); e == nil {
		t.Fatal("socket accepted")
	}
}
