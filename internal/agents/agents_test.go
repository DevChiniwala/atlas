package agents

import (
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestNormalizePrivacyAndIdempotency(t *testing.T) {
	raw := []byte(`{"hook_event_name":"PostToolUse","session_id":"s","tool_name":"Bash","tool_response":"SECRET","transcript_path":"private"}`)
	a, e := Normalize("claude", "repo", "tree", "", raw)
	if e != nil {
		t.Fatal(e)
	}
	b, _ := Normalize("claude", "repo", "tree", "", raw)
	if a.ID != b.ID {
		t.Fatal("unstable id")
	}
	encoded, _ := json.Marshal(a)
	if strings.Contains(string(encoded), "SECRET") || strings.Contains(string(encoded), "private") {
		t.Fatal("raw session data retained")
	}
	if CapabilitiesFor("codex").Block {
		t.Fatal("false interception claim")
	}
	for _, provider := range []string{"claude", "codex"} {
		if CapabilitiesFor(provider).Intent {
			t.Fatal("manual CLI intents are not provider-native adapter capabilities")
		}
	}
}
func TestCodexRequiresSession(t *testing.T) {
	if _, e := Normalize("codex", "r", "w", "", []byte(`{"type":"turn.completed"}`)); e == nil {
		t.Fatal("missing session accepted")
	}
	v, e := Normalize("codex", "r", "w", "", []byte(`{"type":"thread.started","thread_id":"s"}`))
	if e != nil || v.Type != "session.started" {
		t.Fatal(e, v)
	}
}
func TestSettingsPreserveAndDryRun(t *testing.T) {
	root := t.TempDir()
	os.Mkdir(filepath.Join(root, ".claude"), 0700)
	p := filepath.Join(root, ".claude", "settings.local.json")
	original := `{"permissions":{"allow":["Read"]},"hooks":{"Stop":[{"hooks":[{"type":"command","command":"echo keep"}]}]}}`
	os.WriteFile(p, []byte(original), 0600)
	exe := filepath.Join(root, "atlas")
	if _, e := ClaudeSettings(root, exe, true, false); e != nil {
		t.Fatal(e)
	}
	b, _ := os.ReadFile(p)
	if string(b) != original {
		t.Fatal("dry run changed settings")
	}
	for range 2 {
		if _, e := ClaudeSettings(root, exe, true, true); e != nil {
			t.Fatal(e)
		}
	}
	b, _ = os.ReadFile(p)
	if strings.Count(string(b), "agent-event") != 5 {
		t.Fatal("duplicate install")
	}
	if _, e := ClaudeSettings(root, exe, false, true); e != nil {
		t.Fatal(e)
	}
	b, _ = os.ReadFile(p)
	if !strings.Contains(string(b), "echo keep") || !strings.Contains(string(b), "permissions") || strings.Contains(string(b), "agent-event") {
		t.Fatal("uninstall corrupted settings")
	}
}
