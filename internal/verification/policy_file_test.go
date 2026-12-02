package verification

import (
	"bytes"
	"errors"
	"io"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func policyFixture(t *testing.T) (string, string) {
	t.Helper()
	root := t.TempDir()
	directory := filepath.Join(root, ".atlas")
	if e := os.Mkdir(directory, 0700); e != nil {
		t.Fatal(e)
	}
	return root, filepath.Join(directory, "config.json")
}
func TestPolicyBoundariesAndSchemaPreserved(t *testing.T) {
	root, name := policyFixture(t)
	valid := []byte(`{"version":1,"checks":[]}`)
	for _, size := range []int{len(valid), policyByteLimit} {
		data := append(append([]byte{}, valid...), bytes.Repeat([]byte(" "), size-len(valid))...)
		if e := os.WriteFile(name, data, 0600); e != nil {
			t.Fatal(e)
		}
		p, e := Load(root)
		if e != nil || p.Version != 1 {
			t.Fatal(size, p, e)
		}
	}
	for _, data := range [][]byte{bytes.Repeat([]byte("x"), policyByteLimit+1), bytes.Repeat([]byte("x"), policyByteLimit*8)} {
		if e := os.WriteFile(name, data, 0600); e != nil {
			t.Fatal(e)
		}
		if _, e := Load(root); !errors.Is(e, errPolicyTooLarge) {
			t.Fatal("size not rejected", len(data), e)
		}
	}
	for _, data := range []string{`{"version":1,"checks":[],"unknown":true}`, `{"version":1} {}`, `{"version":2}`, `{"version":1`} {
		if e := os.WriteFile(name, []byte(data), 0600); e != nil {
			t.Fatal(e)
		}
		if _, e := Load(root); e == nil {
			t.Fatal("invalid schema accepted")
		}
	}
	if e := os.Remove(name); e != nil {
		t.Fatal(e)
	}
	if _, e := Load(root); !errors.Is(e, os.ErrNotExist) {
		t.Fatal("missing-file identity lost", e)
	}
	if e := os.Mkdir(name, 0700); e != nil {
		t.Fatal(e)
	}
	if _, e := Load(root); e == nil {
		t.Fatal("directory accepted as policy")
	}
}

type endlessPolicy struct{ count int }

func (r *endlessPolicy) Read(p []byte) (int, error) {
	for i := range p {
		p[i] = 'x'
	}
	r.count += len(p)
	return len(p), nil
}
func TestPolicyReaderBoundsConsumedBytes(t *testing.T) {
	r := &endlessPolicy{}
	if _, e := policyBytes(r); !errors.Is(e, errPolicyTooLarge) || r.count != policyByteLimit+1 {
		t.Fatal("reader exceeded budget", r.count, e)
	}
	sentinel := errors.New("read failure")
	if _, e := policyBytes(io.MultiReader(strings.NewReader("{"), errorPolicyReader{sentinel})); !errors.Is(e, sentinel) {
		t.Fatal("read error lost", e)
	}
}

type errorPolicyReader struct{ err error }

func (r errorPolicyReader) Read([]byte) (int, error) { return 0, r.err }
func TestPolicyIdentityRejectsReplacement(t *testing.T) {
	root, name := policyFixture(t)
	if e := os.WriteFile(name, []byte(`{"version":1}`), 0600); e != nil {
		t.Fatal(e)
	}
	before, e := os.Stat(name)
	if e != nil {
		t.Fatal(e)
	}
	replacement := filepath.Join(root, "replacement")
	if e := os.WriteFile(replacement, []byte(`{"version":1}`), 0600); e != nil {
		t.Fatal(e)
	}
	other, e := os.Stat(replacement)
	if e != nil {
		t.Fatal(e)
	}
	if samePolicyFile(before, other) {
		t.Fatal("different inode accepted")
	}
	if e = os.WriteFile(name, []byte(`{"version":1,"checks":[]}`), 0600); e != nil {
		t.Fatal(e)
	}
	after, e := os.Stat(name)
	if e != nil {
		t.Fatal(e)
	}
	if samePolicyFile(before, after) {
		t.Fatal("changed metadata accepted")
	}
}
