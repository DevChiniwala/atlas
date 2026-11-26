package agents

import (
	"context"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"os/exec"
	"testing"
)

func TestRecordedSessionMetadataAndTurnBoundary(t *testing.T) {
	root := t.TempDir()
	for _, args := range [][]string{{"init", root}, {"-C", root, "-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "--allow-empty", "-m", "base"}} {
		if e := exec.Command("git", args...).Run(); e != nil {
			t.Fatal(e)
		}
	}
	ctx := context.Background()
	repo, e := gitops.Discover(ctx, root)
	if e != nil {
		t.Fatal(e)
	}
	s, e := ledger.Open(repo.Common)
	if e != nil {
		t.Fatal(e)
	}
	defer s.Close()
	event, e := Normalize("claude", ledger.Hash(repo.Common), root, "", []byte(`{"hook_event_name":"Stop","session_id":"fixture","transcript_path":"PRIVATE"}`))
	if e != nil {
		t.Fatal(e)
	}
	for range 2 {
		if e = Record(ctx, s, event); e != nil {
			t.Fatal(e)
		}
	}
	var status, sha, task string
	if e = s.DB.QueryRow("SELECT status,observed_sha,COALESCE(task_id,'') FROM sessions").Scan(&status, &sha, &task); e != nil || status != "active" || !gitops.IsOID(sha) || task != "" {
		t.Fatalf("session metadata: %s %s %v", status, sha, e)
	}
	var n int
	s.DB.QueryRow("SELECT COUNT(*) FROM events").Scan(&n)
	if n != 1 {
		t.Fatal("duplicate projection")
	}
	event.ID = "forged"
	event.Repo = "wrong"
	if Record(ctx, s, event) == nil {
		t.Fatal("forged repository accepted")
	}
	event.Repo = ledger.Hash(repo.Common)
	event.ID = "missing-task"
	t.Setenv("ATLAS_TASK_ID", "does-not-exist")
	if Record(ctx, s, event) == nil {
		t.Fatal("nonexistent task accepted")
	}
	s.DB.QueryRow("SELECT COUNT(*) FROM events").Scan(&n)
	if n != 1 {
		t.Fatal("partial event persisted")
	}
}
