package agents

import (
	"context"
	"encoding/json"
	"fmt"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
)

func TestCodexStreamHelper(t *testing.T) {
	mode := os.Getenv("ATLAS_TEST_CODEX_HELPER")
	if mode == "" {
		return
	}
	_, _ = io.ReadAll(os.Stdin)
	if mode == "malformed" {
		fmt.Println("not JSON")
		os.Exit(0)
	}
	fmt.Println(`{"type":"thread.started","thread_id":"fixture-session"}`)
	if mode == "incomplete" {
		os.Exit(0)
	}
	fmt.Println(`{"type":"item.completed","item":{"type":"agent_message","text":"private transcript token=do-not-retain"}}`)
	fmt.Println(`{"type":"item.completed","item":{"type":"agent_message","text":"private transcript token=do-not-retain"}}`)
	fmt.Println(`{"type":"turn.completed","usage":{"input_tokens":1}}`)
	if mode == "failure" {
		os.Exit(1)
	}
	os.Exit(0)
}

func TestControlledCodexProcess(t *testing.T) {
	for _, mode := range []string{"success", "malformed", "failure", "incomplete"} {
		t.Run(mode, func(t *testing.T) {
			s, err := ledger.Open(t.TempDir())
			if err != nil {
				t.Fatal(err)
			}
			defer s.Close()
			cmd := exec.CommandContext(context.Background(), os.Args[0], "-test.run=^TestCodexStreamHelper$")
			cmd.Env = append(os.Environ(), "ATLAS_TEST_CODEX_HELPER="+mode)
			cmd.Stdin = strings.NewReader("private prompt")
			root := filepath.Join(t.TempDir(), "private worktree")
			for _, args := range [][]string{{"init", root}, {"-C", root, "-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "--allow-empty", "-m", "base"}} {
				if e := exec.Command("git", args...).Run(); e != nil {
					t.Fatal(e)
				}
			}
			repo, e := gitops.Discover(context.Background(), root)
			if e != nil {
				t.Fatal(e)
			}
			err = ingestCodex(context.Background(), cmd, root, ledger.Hash(repo.Common), s)
			if (err == nil) != (mode == "success") {
				t.Fatalf("unexpected result: %v", err)
			}
			rows, err := s.DB.Query("SELECT payload FROM events")
			if err != nil {
				t.Fatal(err)
			}
			defer rows.Close()
			count := 0
			for rows.Next() {
				var payload string
				if err = rows.Scan(&payload); err != nil {
					t.Fatal(err)
				}
				count++
				if strings.Contains(payload, "private transcript") || strings.Contains(payload, "private prompt") || strings.Contains(payload, "do-not-retain") {
					t.Fatal("retained raw provider content")
				}
				var event Event
				if e := json.Unmarshal([]byte(payload), &event); e != nil {
					t.Fatal(e)
				}
				for key := range event.Payload {
					if key != "phase" && key != "item_type" {
						t.Fatalf("unexpected retained metadata field %q", key)
					}
				}
			}
			if mode == "success" && count != 3 {
				t.Fatalf("duplicate stream event not deduplicated: %d", count)
			}
		})
	}
}
