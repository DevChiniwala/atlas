package verification

import (
	"context"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"os"
	"os/exec"
	"strings"
	"testing"
)

// These execute real containers only when the maintainer explicitly supplies a local image ID.
func TestContainerDenialsAndIsolation(t *testing.T) {
	image := os.Getenv("ATLAS_TEST_IMAGE")
	if image == "" {
		t.Skip("set ATLAS_TEST_IMAGE to an approved local verifier image ID")
	}
	dir := t.TempDir()
	if err := os.Chmod(dir, 0755); err != nil {
		t.Fatal(err)
	}
	cases := []struct {
		name    string
		argv    []string
		timeout int
		want    string
	}{
		{"nonroot isolated runtime", []string{"/usr/local/bin/node", "-e", `const fs=require('fs'),os=require('os');if(process.getuid()!==65534||fs.existsSync('/work/.git')||fs.existsSync('/var/run/docker.sock')||Object.keys(os.networkInterfaces()).some(n=>n!=='lo'))process.exit(1);try{fs.writeFileSync('/atlas-forbidden','x');process.exit(2)}catch{}`}, 10, "PASS"},
		{"failed check", []string{"/usr/local/bin/node", "-e", "process.exit(1)"}, 10, "FAIL"},
		{"missing executable", []string{"/atlas-does-not-exist"}, 10, "NOT_VERIFIED"},
		{"timeout", []string{"/usr/local/bin/node", "-e", "setInterval(()=>{},1000)"}, 1, "NOT_VERIFIED"},
		{"runner control FD inaccessible", []string{"/usr/local/bin/node", "-e", `try{require('fs').openSync('/proc/'+process.ppid+'/fd/1','w');process.exit(1)}catch(e){if(e.code!=='EACCES'&&e.code!=='EPERM')throw e}`}, 10, "PASS"},
		{"escaped background process", []string{"/usr/local/bin/node", "-e", `require('child_process').spawn('/usr/local/bin/node',['-e','setInterval(()=>{},1000)'],{detached:true,stdio:'ignore'}).unref()`}, 10, "NOT_VERIFIED"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			result := execute(context.Background(), dir, image, Check{Name: tc.name, Argv: tc.argv, Timeout: tc.timeout})
			if result.Status != tc.want {
				t.Fatalf("%+v", result)
			}
		})
	}
	t.Run("cancelled", func(t *testing.T) {
		ctx, cancel := context.WithCancel(context.Background())
		cancel()
		result := execute(ctx, dir, image, Check{Name: "cancel", Argv: []string{"/bin/true"}, Timeout: 10})
		if result.Status != "NOT_VERIFIED" {
			t.Fatalf("%+v", result)
		}
	})
	t.Run("bounded redacted output", func(t *testing.T) {
		result := execute(context.Background(), dir, image, Check{Name: "logs", Argv: []string{"/usr/local/bin/node", "-e", `console.log('token=private-value');console.log('x'.repeat(100000))`}, Timeout: 10})
		if result.Status != "PASS" || !result.Truncated || strings.Contains(result.Log, "private-value") || len(result.Log) > 65536 {
			t.Fatalf("status=%s truncated=%t bytes=%d", result.Status, result.Truncated, len(result.Log))
		}
	})
}

func TestExpiredContainerRecovery(t *testing.T) {
	image := os.Getenv("ATLAS_TEST_IMAGE")
	if image == "" {
		t.Skip("set ATLAS_TEST_IMAGE for real Docker recovery test")
	}
	owner := ledger.Hash(t.TempDir())
	cmd := exec.Command("docker", "run", "--detach", "--rm", "--pull=never", "--network=none", "--read-only", "--user=65534:65534", "--cap-drop=ALL", "--security-opt=no-new-privileges", "--memory=128m", "--pids-limit=64", "--label", "io.atlas.managed=1", "--label", "io.atlas.repository="+owner, "--label", "io.atlas.expires=1", "--entrypoint", "/usr/local/bin/node", image, "-e", "setInterval(()=>{},1000)")
	b, err := cmd.CombinedOutput()
	if err != nil {
		t.Fatalf("start recovery fixture: %v %s", err, b)
	}
	id := strings.TrimSpace(string(b))
	defer exec.Command("docker", "rm", "-f", id).Run()
	found, err := RecoverContainers(context.Background(), owner, false)
	if err != nil || len(found) != 1 || found[0].ID != id || !found[0].Expired || found[0].Removed {
		t.Fatalf("dry run: %+v %v", found, err)
	}
	other, err := RecoverContainers(context.Background(), ledger.Hash("other repository"), true)
	if err != nil || len(other) != 0 {
		t.Fatalf("cross repository: %+v %v", other, err)
	}
	found, err = RecoverContainers(context.Background(), owner, true)
	if err != nil || len(found) != 1 || !found[0].Removed {
		t.Fatalf("apply: %+v %v", found, err)
	}
}

func TestMissingDockerNeverFallsBackToHost(t *testing.T) {
	t.Setenv("PATH", t.TempDir())
	result := execute(context.Background(), t.TempDir(), "sha256:"+strings.Repeat("a", 64), Check{Name: "host must not run", Argv: []string{"/bin/true"}, Timeout: 1})
	if result.Status != "NOT_VERIFIED" {
		t.Fatalf("%+v", result)
	}
}

// execute is used by adversarial container tests, through the same production transport.
func execute(ctx context.Context, dir, image string, check Check) CheckResult {
	_ = dir
	result := CheckResult{Name: check.Name, Argv: check.Argv, Status: "NOT_VERIFIED", Exit: -1}
	m, b, e := inputBundle(nil, strings.Repeat("0", 40))
	if e != nil {
		return result
	}
	c, e := startContainer(ctx, m, b, Policy{Image: image, Checks: []Check{check}}, ledger.Hash("container-tests"))
	if e != nil {
		result.Log = e.Error()
		return result
	}
	defer c.close()
	return c.operation(ctx, "run-check", check)
}
