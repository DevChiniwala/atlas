package verification

import (
	"encoding/json"
	"errors"
	"os"
)

// InitializePolicy creates an unapproved, incomplete policy without following
// directory aliases or replacing existing files. As with the reader, root
// handles confine traversal; this is not a transaction against concurrent
// same-privilege filesystem mutation.
func InitializePolicy(repository string) error {
	root, err := os.OpenRoot(repository)
	if err != nil {
		return err
	}
	defer root.Close()
	if err = root.Mkdir(".atlas", 0700); err != nil && !os.IsExist(err) {
		return err
	}
	directory, err := root.Lstat(".atlas")
	if err != nil {
		return err
	}
	if !policyDirectory(directory) {
		return errors.New("policy directory must be a real directory")
	}
	scoped, err := root.OpenRoot(".atlas")
	if err != nil {
		return err
	}
	defer scoped.Close()
	opened, err := scoped.Stat(".")
	if err != nil {
		return err
	}
	if !policyDirectory(opened) || !os.SameFile(directory, opened) {
		return errors.New("policy directory changed while opening")
	}
	parentUnchanged := func() error {
		named, err := root.Lstat(".atlas")
		if err != nil {
			return err
		}
		if !policyDirectory(named) || !os.SameFile(directory, named) {
			return errors.New("policy directory changed during initialization")
		}
		return nil
	}
	existing := func() error {
		info, err := scoped.Lstat("config.json")
		if err != nil {
			return err
		}
		if !policyRegular(info) {
			return errors.New("policy must be a regular file without links or reparse points")
		}
		return parentUnchanged()
	}
	if err = parentUnchanged(); err != nil {
		return err
	}
	if _, err = scoped.Lstat("config.json"); err == nil {
		return existing()
	} else if !os.IsNotExist(err) {
		return err
	}
	file, err := scoped.OpenFile("config.json", os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0600)
	if os.IsExist(err) {
		return existing()
	}
	if err != nil {
		return err
	}
	defer file.Close()
	if err = json.NewEncoder(file).Encode(Policy{Version: 1, Checks: []Check{}}); err != nil {
		return err
	}
	if err = file.Sync(); err != nil {
		return err
	}
	written, err := file.Stat()
	if err != nil {
		return err
	}
	if err = file.Close(); err != nil {
		return err
	}
	named, err := scoped.Lstat("config.json")
	if err != nil {
		return err
	}
	if !samePolicyFile(written, named) {
		return errors.New("policy file changed during initialization")
	}
	return parentUnchanged()
}
