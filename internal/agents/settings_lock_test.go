package agents

import (
	"os"
	"path/filepath"
	"testing"
)

func TestSettingsLockPreservesExistingConfiguration(t *testing.T) {
	root := t.TempDir()
	dir := filepath.Join(root, ".claude")
	if err := os.Mkdir(dir, 0700); err != nil {
		t.Fatal(err)
	}
	original := []byte("{\"permissions\":{\"allow\":[\"Read\"]}}")
	file := filepath.Join(dir, "settings.local.json")
	if err := os.WriteFile(file, original, 0600); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, ".atlas-settings.lock"), nil, 0600); err != nil {
		t.Fatal(err)
	}
	if _, err := ClaudeSettings(root, filepath.Join(root, "atlas"), true, true); err == nil {
		t.Fatal("concurrent settings writer accepted")
	}
	after, err := os.ReadFile(file)
	if err != nil || string(after) != string(original) {
		t.Fatal("unrelated settings changed")
	}
	if _, err := ClaudeSettings(root, filepath.Join(root, "atlas"), true, false); err != nil {
		t.Fatal("dry run should remain available", err)
	}
}
