package verification

import (
	"errors"
	"io"
	"os"
)

const policyByteLimit = 64 * 1024

var errPolicyTooLarge = errors.New("policy too large")

func policyBytes(reader io.Reader) ([]byte, error) {
	data, e := io.ReadAll(io.LimitReader(reader, policyByteLimit+1))
	if e != nil {
		return nil, e
	}
	if len(data) > policyByteLimit {
		return nil, errPolicyTooLarge
	}
	return data, nil
}
func policyDirectory(info os.FileInfo) bool {
	return info.IsDir() && info.Mode()&os.ModeSymlink == 0 && !policyReparse(info)
}
func policyRegular(info os.FileInfo) bool { return info.Mode().IsRegular() && !policyReparse(info) }
func samePolicyFile(a, b os.FileInfo) bool {
	return policyRegular(a) && policyRegular(b) && os.SameFile(a, b) && a.Size() == b.Size() && a.ModTime().Equal(b.ModTime())
}

// Root-relative handles confine traversal. Observed links/reparse points and
// identity/type/metadata changes are refused. This is a byte bound, not an I/O
// deadline or a filesystem transaction against same-privilege in-place writes.
func readPolicyFile(repository string) ([]byte, error) {
	root, e := os.OpenRoot(repository)
	if e != nil {
		return nil, e
	}
	defer root.Close()
	directory, e := root.Lstat(".atlas")
	if e != nil {
		return nil, e
	}
	if !policyDirectory(directory) {
		return nil, errors.New("policy directory must be a real directory")
	}
	scoped, e := root.OpenRoot(".atlas")
	if e != nil {
		return nil, e
	}
	defer scoped.Close()
	openedDir, e := scoped.Stat(".")
	if e != nil {
		return nil, e
	}
	if !policyDirectory(openedDir) || !os.SameFile(directory, openedDir) {
		return nil, errors.New("policy directory changed while opening")
	}
	before, e := scoped.Lstat("config.json")
	if e != nil {
		return nil, e
	}
	if !policyRegular(before) {
		return nil, errors.New("policy must be a regular file without links or reparse points")
	}
	if before.Size() > policyByteLimit {
		return nil, errPolicyTooLarge
	}
	file, e := openPolicyFile(scoped)
	if e != nil {
		return nil, e
	}
	defer file.Close()
	opened, e := file.Stat()
	if e != nil {
		return nil, e
	}
	if !samePolicyFile(before, opened) {
		return nil, errors.New("policy file changed while opening")
	}
	data, e := policyBytes(file)
	if e != nil {
		return nil, e
	}
	after, e := file.Stat()
	if e != nil {
		return nil, e
	}
	named, e := scoped.Lstat("config.json")
	if e != nil {
		return nil, e
	}
	parent, e := root.Lstat(".atlas")
	if e != nil {
		return nil, e
	}
	if !samePolicyFile(opened, after) || !samePolicyFile(after, named) || !policyDirectory(parent) || !os.SameFile(directory, parent) || int64(len(data)) != after.Size() {
		return nil, errors.New("policy changed during read")
	}
	return data, nil
}
