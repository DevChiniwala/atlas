package verification

import (
	"context"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/sandbox"
	"os"
	"strings"
	"testing"
)

func TestExactInputContainer(t *testing.T) {
	image := os.Getenv("ATLAS_TEST_IMAGE")
	if image == "" {
		t.Skip("set ATLAS_TEST_IMAGE for real exact-input/mode tests")
	}
	files := []gitops.Entry{
		{Path: "bin/run", Mode: "100755", Data: []byte("#!/usr/local/bin/node\nconsole.log('executable')\n")},
		{Path: "binary, space-日.dat", Mode: "100644", Data: []byte{0, 255, 128, 13, 10, 42}},
	}
	for i := range files {
		files[i].OID = sandbox.Blob(files[i].Data, 40)
	}
	m, b, e := inputBundle(files, strings.Repeat("a", 40))
	if e != nil {
		t.Fatal(e)
	}
	check := Check{Name: "bytes and executable modes", Timeout: 10, Argv: []string{"/usr/local/bin/node", "-e", `const fs=require('fs'),cp=require('child_process');if(fs.statSync('bin/run').mode%512!==493||fs.statSync('binary, space-日.dat').mode%512!==420)throw Error('mode');if(!fs.readFileSync('binary, space-日.dat').equals(Buffer.from([0,255,128,13,10,42])))throw Error('bytes');if(!cp.execFileSync('./bin/run',{encoding:'utf8'}).includes('executable'))throw Error('execution');`}}
	c, e := startContainer(context.Background(), m, b, Policy{Image: image, Checks: []Check{check}}, "exact-input-tests")
	if e != nil {
		t.Fatal(e)
	}
	defer c.close()
	result := c.operation(context.Background(), "run-check", check)
	if result.Status != "PASS" {
		t.Fatalf("exact input: %+v", result)
	}
	mutation := Check{Name: "mode mutation", Timeout: 10, Argv: []string{"/usr/local/bin/node", "-e", `require('fs').chmodSync('bin/run',0o644)`}}
	result = c.operation(context.Background(), "run-check", mutation)
	if result.Status != "NOT_VERIFIED" || !strings.Contains(result.Log, "mode changed") {
		t.Fatalf("mode mutation accepted: %+v", result)
	}
	if c.tree(context.Background()) == nil {
		t.Fatal("mutated candidate accepted")
	}
}
func TestRunnerOutputCannotImpersonateControl(t *testing.T) {
	image := os.Getenv("ATLAS_TEST_IMAGE")
	if image == "" {
		t.Skip("set ATLAS_TEST_IMAGE")
	}
	result := execute(context.Background(), t.TempDir(), image, Check{Name: "fake result", Timeout: 10, Argv: []string{"/usr/local/bin/node", "-e", `console.log(JSON.stringify({status:'PASS',exit_code:0}));process.exit(17)`}})
	if result.Status != "FAIL" || result.Exit != 17 {
		t.Fatalf("child output accepted as control: %+v", result)
	}
}

func TestRemoteDockerContextRejectedBeforeProbe(t *testing.T) {
	t.Setenv("DOCKER_HOST", "tcp://remote.example.invalid:2376")
	t.Setenv("DOCKER_CONTEXT", "")
	t.Setenv("PATH", t.TempDir())
	e := localDocker(context.Background())
	if e == nil || !strings.Contains(e.Error(), "local Unix socket") {
		t.Fatalf("remote transport not rejected: %v", e)
	}
}
