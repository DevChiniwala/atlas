package main

import (
	"archive/tar"
	"archive/zip"
	"bytes"
	"compress/gzip"
	"io"
	"os"
	"path/filepath"
	"testing"
	"time"
)

func TestArchives(t *testing.T) {
	expectedTimestamp := time.Date(1980, 1, 1, 0, 0, 0, 0, time.UTC)
	stage := t.TempDir()
	for name, contents := range map[string]string{"bin/atlas": "binary", "docs/licenses/example-LICENSE": "required copyright", "unicode/合同.txt": "contract"} {
		p := filepath.Join(stage, filepath.FromSlash(name))
		if e := os.MkdirAll(filepath.Dir(p), 0755); e != nil {
			t.Fatal(e)
		}
		if e := os.WriteFile(p, []byte(contents), 0600); e != nil {
			t.Fatal(e)
		}
	}
	for _, format := range []string{"zip", "tar.gz"} {
		t.Run(format, func(t *testing.T) {
			out := filepath.Join(t.TempDir(), "payload")
			if e := writeArchive(stage, out, format); e != nil {
				t.Fatal(e)
			}
			second := filepath.Join(t.TempDir(), "payload")
			if e := writeArchive(stage, second, format); e != nil {
				t.Fatal(e)
			}
			a, _ := os.ReadFile(out)
			b, _ := os.ReadFile(second)
			if !bytes.Equal(a, b) {
				t.Fatal("archive bytes are not reproducible")
			}
			files := map[string]string{}
			if format == "zip" {
				r, e := zip.OpenReader(out)
				if e != nil {
					t.Fatal(e)
				}
				defer r.Close()
				for _, f := range r.File {
					if !f.Modified.Equal(expectedTimestamp) {
						t.Fatalf("unexpected ZIP timestamp for %s: %s", f.Name, f.Modified)
					}
					input, e := f.Open()
					if e != nil {
						t.Fatal(e)
					}
					data, e := io.ReadAll(input)
					input.Close()
					if e != nil {
						t.Fatal(e)
					}
					files[f.Name] = string(data)
					if f.Name == "bin/atlas" && f.Mode().Perm() != 0755 {
						t.Fatal("lost executable permission")
					}
				}
			} else {
				gz, e := gzip.NewReader(bytes.NewReader(a))
				if e != nil {
					t.Fatal(e)
				}
				defer gz.Close()
				r := tar.NewReader(gz)
				for {
					h, e := r.Next()
					if e == io.EOF {
						break
					}
					if e != nil {
						t.Fatal(e)
					}
					data, e := io.ReadAll(r)
					if e != nil {
						t.Fatal(e)
					}
					files[h.Name] = string(data)
					if h.Name == "bin/atlas" && h.Mode != 0755 {
						t.Fatal("lost executable permission")
					}
				}
			}
			if files["docs/licenses/example-LICENSE"] != "required copyright" || files["unicode/合同.txt"] != "contract" {
				t.Fatal("archive lost payload")
			}
			if e := writeArchive(stage, out, format); e == nil {
				t.Fatal("existing output overwritten")
			}
			if e := writeArchive(stage, filepath.Join(stage, "self.zip"), format); e == nil {
				t.Fatal("archive inside source accepted")
			}
		})
	}
}
func TestSymlinkRejected(t *testing.T) {
	root := t.TempDir()
	outside := filepath.Join(t.TempDir(), "secret")
	if err := os.WriteFile(outside, []byte("private"), 0600); err != nil {
		t.Fatal(err)
	}
	if e := os.Symlink(outside, filepath.Join(root, "escape")); e != nil {
		t.Skip("symlinks unavailable")
	}
	output := filepath.Join(t.TempDir(), "archive.zip")
	if e := writeArchive(root, output, "zip"); e == nil {
		t.Fatal("symlink escaped payload")
	}
	if _, e := os.Stat(output); !os.IsNotExist(e) {
		t.Fatal("failed archive published")
	}
}
