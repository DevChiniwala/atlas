// Package scratch identifies ATLAS-owned temporary directories for explicit recovery.
package scratch

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"strings"
	"time"
)

const marker = "atlas-scratch-owner.json"

type Entry struct {
	Path    string `json:"path"`
	Owner   string `json:"owner"`
	Expires int64  `json:"expires_unix"`
}

func Owner(common string) string {
	b, _ := json.Marshal(common)
	h := sha256.Sum256(b)
	return hex.EncodeToString(h[:])
}
func Create(kind, common string) (string, error) {
	if kind != "candidate" && kind != "verify" {
		return "", errors.New("invalid scratch kind")
	}
	dir, err := os.MkdirTemp("", "atlas-"+kind+"-")
	if err != nil {
		return "", err
	}
	b, _ := json.Marshal(Entry{Owner: Owner(common), Expires: time.Now().Add(4 * time.Hour).Unix()})
	if err = os.WriteFile(filepath.Join(dir, marker), b, 0600); err != nil {
		os.RemoveAll(dir)
		return "", err
	}
	return dir, nil
}
func read(root, path, owner string, now int64) (Entry, error) {
	var e Entry
	root, err := filepath.EvalSymlinks(root)
	if err != nil {
		return e, err
	}
	root, err = filepath.Abs(root)
	if err != nil {
		return e, err
	}
	absolute, err := filepath.Abs(path)
	if err != nil {
		return e, err
	}
	resolved, err := filepath.EvalSymlinks(absolute)
	if err != nil {
		return e, err
	}
	info, err := os.Lstat(absolute)
	if err != nil || !info.IsDir() || info.Mode()&os.ModeSymlink != 0 || filepath.Dir(resolved) != root || filepath.Base(resolved) != filepath.Base(absolute) {
		return e, errors.New("scratch path is not a direct nonsymlink child of the temporary root")
	}
	name := filepath.Base(resolved)
	if !strings.HasPrefix(name, "atlas-candidate-") && !strings.HasPrefix(name, "atlas-verify-") {
		return e, errors.New("unrecognized scratch directory")
	}
	info, err = os.Lstat(filepath.Join(resolved, marker))
	if err != nil || !info.Mode().IsRegular() || info.Size() > 4096 {
		return e, errors.New("invalid scratch ownership marker")
	}
	raw, err := os.ReadFile(filepath.Join(resolved, marker))
	if err != nil {
		return e, err
	}
	if err = json.Unmarshal(raw, &e); err != nil {
		return e, err
	}
	if e.Owner != owner || e.Expires <= 0 || e.Expires > now {
		return e, errors.New("scratch directory is active or not owned by this repository")
	}
	e.Path = resolved
	return e, nil
}
func Expired(root, owner string, now int64) ([]Entry, error) {
	entries, err := os.ReadDir(root)
	if err != nil {
		return nil, err
	}
	if len(entries) > 10000 {
		return nil, errors.New("temporary directory scan budget exceeded")
	}
	out := []Entry{}
	for _, entry := range entries {
		if !entry.IsDir() {
			continue
		}
		e, err := read(root, filepath.Join(root, entry.Name()), owner, now)
		if err == nil {
			out = append(out, e)
		}
	}
	return out, nil
}

// Remove rechecks the absolute path and ownership immediately before deleting.
// Same-user filesystem races are not a privilege-isolation boundary.
func Remove(root string, e Entry, owner string, now int64) error {
	current, err := read(root, e.Path, owner, now)
	if err != nil {
		return err
	}
	return os.RemoveAll(current.Path)
}
