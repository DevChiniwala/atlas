package verification

import (
	"context"
	"os"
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

func TestMissingDockerNeverFallsBackToHost(t *testing.T) {
	t.Setenv("PATH", t.TempDir())
	result := execute(context.Background(), t.TempDir(), "sha256:"+strings.Repeat("a", 64), Check{Name: "host must not run", Argv: []string{"/bin/true"}, Timeout: 1})
	if result.Status != "NOT_VERIFIED" {
		t.Fatalf("%+v", result)
	}
}
