package connections

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestEndpointPrivacy(t *testing.T) {
	for _, raw := range []string{"https://user:PRIVATE@example.com/mcp", "https://example.com/mcp?token=PRIVATE", "https://example.com/mcp?", "https://example.com/mcp#PRIVATE", "http://example.com/mcp", " https://example.com/mcp", "https://example.com/\nPRIVATE"} {
		if _, e := Endpoint(raw); e == nil || strings.Contains(e.Error(), "PRIVATE") {
			t.Fatalf("unsafe endpoint accepted or disclosed")
		}
	}
	for _, raw := range []string{"https://example.com/mcp", "http://127.0.0.1:123/mcp", "http://[::1]:123/mcp"} {
		if _, e := Endpoint(raw); e != nil {
			t.Fatal(e)
		}
	}
}
func TestPrivateState(t *testing.T) {
	dir := t.TempDir()
	if e := Save(dir, "https://example.com/mcp"); e != nil {
		t.Fatal(e)
	}
	c, e := Read(dir)
	if e != nil || c.Endpoint != "https://example.com/mcp" {
		t.Fatalf("read: %+v %v", c, e)
	}
	file := filepath.Join(dir, "atlas", "connections", "opencrawl.json")
	before, _ := os.ReadFile(file)
	if Save(dir, "https://example.com/?token=PRIVATE") == nil {
		t.Fatal("accepted credential URL")
	}
	after, _ := os.ReadFile(file)
	if string(before) != string(after) {
		t.Fatal("invalid input changed state")
	}
	if e = Save(dir, "https://example.com/new"); e != nil {
		t.Fatal(e)
	}
}
func TestLinkedStateRejected(t *testing.T) {
	dir := t.TempDir()
	outside := t.TempDir()
	if e := os.Symlink(outside, filepath.Join(dir, "atlas")); e != nil {
		t.Skipf("symlink creation unavailable: %v", e)
	}
	if Save(dir, "https://example.com/mcp") == nil {
		t.Fatal("followed symlink")
	}
	entries, _ := os.ReadDir(outside)
	if len(entries) != 0 {
		t.Fatal("wrote outside private state")
	}
}
