package scratch

import (
	"encoding/json"
	"os"
	"path/filepath"
	"testing"
)

func TestRecoveryOwnershipExpiryAndContainment(t *testing.T) {
	root := t.TempDir()
	dir := filepath.Join(root, "atlas-candidate-fixture")
	os.Mkdir(dir, 0700)
	write := func(owner string, expiry int64) {
		t.Helper()
		b, _ := json.Marshal(Entry{Owner: owner, Expires: expiry})
		if err := os.WriteFile(filepath.Join(dir, marker), b, 0600); err != nil {
			t.Fatal(err)
		}
	}
	write("ours", 200)
	found, err := Expired(root, "ours", 100)
	if err != nil || len(found) != 0 {
		t.Fatalf("active directory selected: %+v %v", found, err)
	}
	write("other", 1)
	found, err = Expired(root, "ours", 100)
	if err != nil || len(found) != 0 {
		t.Fatalf("foreign directory selected: %+v %v", found, err)
	}
	write("ours", 1)
	found, err = Expired(root, "ours", 100)
	if err != nil || len(found) != 1 {
		t.Fatalf("%+v %v", found, err)
	}
	if err = Remove(t.TempDir(), found[0], "ours", 100); err == nil {
		t.Fatal("outside-root deletion accepted")
	}
	if _, err = os.Stat(dir); err != nil {
		t.Fatal("dry run deleted directory")
	}
	if err = Remove(root, found[0], "ours", 100); err != nil {
		t.Fatal(err)
	}
	if _, err = os.Stat(dir); !os.IsNotExist(err) {
		t.Fatal("expired directory not removed")
	}
}
func TestCorruptMarkerNeverAuthorizesDeletion(t *testing.T) {
	root := t.TempDir()
	dir := filepath.Join(root, "atlas-verify-fixture")
	os.Mkdir(dir, 0700)
	os.WriteFile(filepath.Join(dir, marker), []byte("{}"), 0600)
	if err := Remove(root, Entry{Path: dir}, "ours", 100); err == nil {
		t.Fatal("corrupt marker accepted")
	}
	if err := Remove(root, Entry{Path: root}, "ours", 100); err == nil {
		t.Fatal("temporary root deletion accepted")
	}
}

func TestSymlinkCannotRedirectCleanup(t *testing.T) {
	root := t.TempDir()
	outside := t.TempDir()
	link := filepath.Join(root, "atlas-candidate-link")
	if err := os.Symlink(outside, link); err != nil {
		t.Skipf("OS does not permit test symlinks: %v", err)
	}
	b, _ := json.Marshal(Entry{Owner: "ours", Expires: 1})
	os.WriteFile(filepath.Join(outside, marker), b, 0600)
	if err := Remove(root, Entry{Path: link}, "ours", 100); err == nil {
		t.Fatal("symlink cleanup accepted")
	}
	if _, err := os.Stat(outside); err != nil {
		t.Fatal("outside directory removed")
	}
}
