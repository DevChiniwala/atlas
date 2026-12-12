package ledger

import (
	"errors"
	"os"
	"path/filepath"
	"runtime"
	"testing"
)

func TestExistingLedgerModes(t *testing.T) {
	name := "sample # 50% Δ"
	if runtime.GOOS != "windows" {
		name += "?v=1"
	}
	root := filepath.Join(t.TempDir(), name)
	for _, open := range []func(string) (*Store, error){OpenReadOnly, OpenForPrune} {
		if _, err := open(root); !errors.Is(err, os.ErrNotExist) {
			t.Fatalf("missing file: %v", err)
		}
	}
	if _, err := os.Stat(root); !os.IsNotExist(err) {
		t.Fatal("read created state")
	}
	writer, err := Open(root)
	if err != nil {
		t.Fatal(err)
	}
	defer writer.Close()
	if err = writer.Event("initial", "tool.observed", map[string]any{}); err != nil {
		t.Fatal(err)
	}
	if _, err = os.Stat(filepath.Join(root, "atlas", "ledger.sqlite")); err != nil {
		t.Fatal(err)
	}
	reader, err := OpenReadOnly(root)
	if err != nil {
		t.Fatal(err)
	}
	defer reader.Close()
	var n int
	if err := reader.DB.QueryRow("SELECT count(*) FROM events").Scan(&n); err != nil || n != 1 {
		t.Fatal("reader missed committed WAL data", n, err)
	}
	if err = reader.Event("blocked", "tool.observed", nil); err == nil {
		t.Fatal("write accepted over read-only connection")
	}
	if _, err = writer.DB.Exec("PRAGMA user_version=2"); err != nil {
		t.Fatal(err)
	}
	for _, open := range []func(string) (*Store, error){OpenReadOnly, OpenForPrune} {
		if other, err := open(root); err == nil {
			other.Close()
			t.Fatal("retention must not migrate schema")
		}
	}
	if err := writer.DB.QueryRow("PRAGMA user_version").Scan(&n); err != nil || n != 2 {
		t.Fatal("old version changed", n, err)
	}
}

func TestLedgerRefusesLinkedState(t *testing.T) {
	dir := t.TempDir()
	external := t.TempDir()
	if err := os.Symlink(external, filepath.Join(dir, "atlas")); err != nil {
		t.Skip("symlinks unavailable")
	}
	if s, err := Open(dir); err == nil {
		s.Close()
		t.Fatal("state escaped its directory")
	}
	if _, err := os.Stat(filepath.Join(external, "ledger.sqlite")); !os.IsNotExist(err) {
		t.Fatal("external state changed")
	}
}
