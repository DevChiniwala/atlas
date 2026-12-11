package verification

import (
	"bytes"
	"os"
	"path/filepath"
	"testing"
)

func TestInitializePolicyPreservesExistingAndRemainsUnapproved(t *testing.T) {
	repository := t.TempDir()
	if err := InitializePolicy(repository); err != nil {
		t.Fatal(err)
	}
	name := filepath.Join(repository, ".atlas", "config.json")
	original, err := os.ReadFile(name)
	if err != nil {
		t.Fatal(err)
	}
	policy, err := Load(repository)
	if err != nil {
		t.Fatal(err)
	}
	if err = policy.Validate(); err == nil {
		t.Fatal("new empty policy authorized verification")
	}
	if err = InitializePolicy(repository); err != nil {
		t.Fatal(err)
	}
	after, err := os.ReadFile(name)
	if err != nil || !bytes.Equal(original, after) {
		t.Fatal("repeated initialization changed policy")
	}
	custom := []byte("existing user content, including invalid JSON\n")
	if err = os.WriteFile(name, custom, 0600); err != nil {
		t.Fatal(err)
	}
	if err = InitializePolicy(repository); err != nil {
		t.Fatal(err)
	}
	after, err = os.ReadFile(name)
	if err != nil || !bytes.Equal(custom, after) {
		t.Fatal("existing user content was replaced")
	}
}

func TestInitializePolicyRejectsNonRegularConfig(t *testing.T) {
	for _, kind := range []string{"directory", "symlink"} {
		t.Run(kind, func(t *testing.T) {
			repository, external := t.TempDir(), t.TempDir()
			directory := filepath.Join(repository, ".atlas")
			if err := os.Mkdir(directory, 0700); err != nil {
				t.Fatal(err)
			}
			name := filepath.Join(directory, "config.json")
			if kind == "directory" {
				if err := os.Mkdir(name, 0700); err != nil {
					t.Fatal(err)
				}
			} else {
				target := filepath.Join(external, "untouched.json")
				if err := os.WriteFile(target, []byte("untouched"), 0600); err != nil {
					t.Fatal(err)
				}
				if err := os.Symlink(target, name); err != nil {
					t.Skipf("file symlink unavailable: %v", err)
				}
				defer func() {
					b, err := os.ReadFile(target)
					if err != nil || string(b) != "untouched" {
						t.Error("external file changed")
					}
				}()
			}
			if err := InitializePolicy(repository); err == nil {
				t.Fatal("non-regular policy was accepted")
			}
		})
	}
}
