//go:build !windows

package sandbox

import (
	"archive/tar"
	"bytes"
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestPrepareAndTrackedIntegrity(t *testing.T) {
	data := []byte{0, 255, 128, 13, 10}
	m := Manifest{Profile: Profile, Tree: strings.Repeat("a", 64), Entries: []Entry{{"dir/bytes", Blob(data, 64), "100755", int64(len(data))}}}
	var b bytes.Buffer
	w := tar.NewWriter(&b)
	j, _ := json.Marshal(m)
	if e := w.WriteHeader(&tar.Header{Name: "manifest.json", Mode: 0600, Typeflag: tar.TypeReg, Size: int64(len(j))}); e != nil {
		t.Fatal(e)
	}
	w.Write(j)
	if e := w.WriteHeader(&tar.Header{Name: "source/dir/bytes", Mode: 0755, Typeflag: tar.TypeReg, Size: int64(len(data))}); e != nil {
		t.Fatal(e)
	}
	w.Write(data)
	w.Close()
	root := t.TempDir()
	got, e := Prepare(root, &b)
	if e != nil || got.Hash() != m.Hash() {
		t.Fatal("prepare failed", e)
	}
	file := filepath.Join(root, "dir", "bytes")
	if e = VerifyTree(root, m); e != nil {
		t.Fatal(e)
	}
	if e = os.Chmod(file, 0644); e != nil {
		t.Fatal(e)
	}
	if VerifyTree(root, m) == nil {
		t.Fatal("mode mutation accepted")
	}
	os.Chmod(file, 0755)
	if e = os.WriteFile(file, []byte{0, 255, 128, 13, 11}, 0755); e != nil {
		t.Fatal(e)
	}
	if VerifyTree(root, m) == nil {
		t.Fatal("byte mutation accepted")
	}
	os.Remove(file)
	if e = os.Symlink("/etc/passwd", file); e != nil {
		t.Fatal(e)
	}
	if VerifyTree(root, m) == nil {
		t.Fatal("link mutation accepted")
	}
}
