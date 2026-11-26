package sandbox

import (
	"archive/tar"
	"bytes"
	"encoding/json"
	"strings"
	"testing"
)

func TestManifestRejectsAmbiguousInputs(t *testing.T) {
	for _, paths := range [][]string{{"../escape"}, {".git/config"}, {"a", "A"}, {"a", "a/b"}, {"link\\file"}, {""}} {
		m := Manifest{Profile: Profile, Tree: strings.Repeat("a", 40)}
		for _, p := range paths {
			m.Entries = append(m.Entries, Entry{p, Blob(nil, 40), "100644", 0})
		}
		Sort(&m)
		if m.Validate() == nil {
			t.Fatalf("accepted %v", paths)
		}
	}
	for _, size := range []int64{-1, MaxBytes + 1} {
		m := Manifest{Profile: Profile, Tree: strings.Repeat("a", 40), Entries: []Entry{{"a", Blob(nil, 40), "100644", size}}}
		if m.Validate() == nil {
			t.Fatal("accepted invalid size")
		}
	}
}
func TestArchiveRefusesLinksAndHashMismatch(t *testing.T) {
	for _, kind := range []byte{tar.TypeSymlink, tar.TypeLink, tar.TypeReg} {
		m := Manifest{Profile: Profile, Tree: strings.Repeat("a", 40), Entries: []Entry{{"a", Blob([]byte("expected"), 40), "100644", 8}}}
		var b bytes.Buffer
		w := tar.NewWriter(&b)
		j, _ := json.Marshal(m)
		w.WriteHeader(&tar.Header{Name: "manifest.json", Mode: 0600, Typeflag: tar.TypeReg, Size: int64(len(j))})
		w.Write(j)
		size := int64(0)
		if kind == tar.TypeReg {
			size = 8
		}
		w.WriteHeader(&tar.Header{Name: "source/a", Linkname: "/outside", Typeflag: kind, Mode: 0644, Size: size})
		if size > 0 {
			w.Write([]byte("tampered"))
		}
		w.Close()
		if _, e := Prepare(t.TempDir(), &b); e == nil {
			t.Fatal("accepted link or wrong blob")
		}
	}
}
