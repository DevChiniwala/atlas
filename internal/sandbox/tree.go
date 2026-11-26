package sandbox

import (
	"archive/tar"
	"encoding/json"
	"errors"
	"io"
	"os"
	"path/filepath"
	"strings"
)

func Prepare(root string, r io.Reader) (Manifest, error) {
	var m Manifest
	tr := tar.NewReader(io.LimitReader(r, MaxBytes+16<<20))
	h, e := tr.Next()
	if e != nil || h.Name != "manifest.json" || h.Typeflag != tar.TypeReg || h.Size > 4<<20 || h.Size < 0 {
		return m, errors.New("missing bounded manifest")
	}
	b, e := io.ReadAll(tr)
	if e != nil || json.Unmarshal(b, &m) != nil {
		return m, errors.New("invalid manifest JSON")
	}
	if e = m.Validate(); e != nil {
		return m, e
	}
	for _, entry := range m.Entries {
		h, e = tr.Next()
		if e != nil || h.Typeflag != tar.TypeReg || h.Name != "source/"+entry.Path || h.Size != entry.Size {
			return m, errors.New("archive entry differs from manifest")
		}
		mode := os.FileMode(0644)
		if entry.Mode == "100755" {
			mode = 0755
		}
		if h.Mode != int64(mode) {
			return m, errors.New("archive mode differs from manifest")
		}
		data, e := io.ReadAll(tr)
		if e != nil || int64(len(data)) != entry.Size || Blob(data, len(entry.OID)) != entry.OID {
			return m, errors.New("blob hash differs from manifest")
		}
		file := filepath.Join(root, filepath.FromSlash(entry.Path))
		if e = os.MkdirAll(filepath.Dir(file), 0700); e != nil {
			return m, e
		}
		f, e := os.OpenFile(file, os.O_WRONLY|os.O_CREATE|os.O_EXCL, mode)
		if e != nil {
			return m, e
		}
		_, e = f.Write(data)
		closed := f.Close()
		if e != nil {
			return m, e
		}
		if closed != nil {
			return m, closed
		}
		if e = os.Chmod(file, mode); e != nil {
			return m, e
		}
	}
	if _, e = tr.Next(); e != io.EOF {
		return m, errors.New("unexpected archive entries")
	}
	return m, VerifyTree(root, m)
}
func VerifyTree(root string, m Manifest) error {
	if e := m.Validate(); e != nil {
		return e
	}
	for _, entry := range m.Entries {
		// Reject symlink ancestors before opening any tracked path.
		p := root
		for _, part := range strings.Split(entry.Path, "/") {
			p = filepath.Join(p, part)
			info, e := os.Lstat(p)
			if e != nil || info.Mode()&os.ModeSymlink != 0 {
				return errors.New("tracked path missing or linked")
			}
		}
		info, e := os.Lstat(p)
		if e != nil || !info.Mode().IsRegular() || info.Size() != entry.Size {
			return errors.New("tracked candidate file type/size changed")
		}
		mode := os.FileMode(0644)
		if entry.Mode == "100755" {
			mode = 0755
		}
		if info.Mode().Perm() != mode {
			return errors.New("tracked candidate mode changed")
		}
		f, e := os.Open(p)
		if e != nil {
			return e
		}
		data, e := io.ReadAll(io.LimitReader(f, entry.Size+1))
		f.Close()
		if e != nil || int64(len(data)) != entry.Size || Blob(data, len(entry.OID)) != entry.OID {
			return errors.New("tracked candidate bytes changed")
		}
	}
	return nil
}
