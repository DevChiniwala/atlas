package agents

import (
	"context"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/ledger"
)

// These processes never run a provider. A descendant retains the inherited
// streams until the test releases it, with a hard expiry for failed cleanups.
func TestCodexPipeHelper(t *testing.T) {
	mode := os.Getenv("ATLAS_TEST_PIPE_MODE")
	if mode == "" {
		return
	}
	ready, release := os.Getenv("ATLAS_TEST_PIPE_READY"), os.Getenv("ATLAS_TEST_PIPE_RELEASE")
	if mode == "holder" {
		if os.WriteFile(ready, []byte("ready"), 0600) != nil {
			os.Exit(2)
		}
		limit := time.Now().Add(20 * time.Second)
		for time.Now().Before(limit) {
			if _, err := os.Stat(release); err == nil {
				if os.WriteFile(ready, []byte("released"), 0600) != nil {
					os.Exit(2)
				}
				os.Exit(0)
			}
			time.Sleep(10 * time.Millisecond)
		}
		os.Exit(3)
	}
	_, _ = io.ReadAll(os.Stdin)
	fmt.Println(`{"type":"thread.started","thread_id":"pipe-session"}`)
	child := exec.Command(os.Args[0], "-test.run=^TestCodexPipeHelper$")
	child.Env = append(os.Environ(), "ATLAS_TEST_PIPE_MODE=holder")
	child.Stdout, child.Stderr = os.Stdout, os.Stderr
	if child.Start() != nil {
		os.Exit(2)
	}
	limit := time.Now().Add(5 * time.Second)
	for {
		if _, err := os.Stat(ready); err == nil {
			break
		}
		if time.Now().After(limit) {
			os.Exit(2)
		}
		time.Sleep(10 * time.Millisecond)
	}
	switch mode {
	case "exit":
		fmt.Println(`{"type":"turn.completed"}`)
		os.Exit(0)
	case "malformed":
		fmt.Println("PRIVATE_PIPE_PAYLOAD")
	}
	time.Sleep(20 * time.Second)
	os.Exit(3)
}

func TestCodexInheritedPipesAreBounded(t *testing.T) {
	for _, mode := range []string{"cancel", "exit", "malformed"} {
		t.Run(mode, func(t *testing.T) {
			t.Setenv("ATLAS_TASK_ID", "")
			root := t.TempDir()
			for _, args := range [][]string{{"init", "-b", "main"}, {"-c", "user.name=Fixture", "-c", "user.email=fixture@atlas.invalid", "commit", "--allow-empty", "-m", "fixture"}} {
				if _, err := gitops.Run(context.Background(), root, nil, args...); err != nil {
					t.Fatal(err)
				}
			}
			repo, err := gitops.Discover(context.Background(), root)
			if err != nil {
				t.Fatal(err)
			}
			s, err := ledger.Open(t.TempDir())
			if err != nil {
				t.Fatal(err)
			}
			defer s.Close()
			ready, release := filepath.Join(t.TempDir(), "ready"), filepath.Join(t.TempDir(), "release")
			ctx, cancel := context.WithCancel(context.Background())
			defer cancel()
			cmd := exec.CommandContext(ctx, os.Args[0], "-test.run=^TestCodexPipeHelper$")
			cmd.Env = append(os.Environ(), "ATLAS_TEST_PIPE_MODE="+mode, "ATLAS_TEST_PIPE_READY="+ready, "ATLAS_TEST_PIPE_RELEASE="+release)
			cmd.Stdin = strings.NewReader("PRIVATE_PIPE_PROMPT")
			done := make(chan error, 1)
			go func() { done <- ingestCodex(ctx, cmd, root, ledger.Hash(repo.Common), s) }()
			// Acknowledge release before TempDir cleanup can remove the marker.
			defer func() {
				if err := os.WriteFile(release, []byte("release"), 0600); err != nil {
					t.Error(err)
					return
				}
				limit := time.Now().Add(5 * time.Second)
				for time.Now().Before(limit) {
					if data, err := os.ReadFile(ready); err == nil && string(data) == "released" {
						return
					}
					time.Sleep(10 * time.Millisecond)
				}
				t.Error("fake descendant did not acknowledge release")
			}()
			limit := time.Now().Add(5 * time.Second)
			for {
				var count int
				queryErr := s.DB.QueryRow("SELECT count(*) FROM sessions WHERE agent='codex'").Scan(&count)
				_, readyErr := os.Stat(ready)
				if queryErr == nil && count == 1 && readyErr == nil {
					break
				}
				if time.Now().After(limit) {
					cancel()
					os.WriteFile(release, []byte("release"), 0600)
					select {
					case <-done:
					case <-time.After(5 * time.Second):
					}
					t.Fatal("fake provider did not establish its session/pipe holder")
				}
				time.Sleep(10 * time.Millisecond)
			}
			if mode == "cancel" {
				cancel()
			}
			var result error
			select {
			case result = <-done:
			case <-time.After(4 * time.Second):
				cancel()
				os.WriteFile(release, []byte("release"), 0600)
				select {
				case <-done:
				case <-time.After(5 * time.Second):
				}
				t.Fatal("provider ingestion waited for an unrelated inherited pipe to close")
			}
			if result == nil || strings.Contains(result.Error(), "PRIVATE_PIPE") {
				t.Fatalf("expected a private failure for %s: %v", mode, result)
			}
			var state string
			if err := s.DB.QueryRow("SELECT status FROM sessions WHERE agent='codex'").Scan(&state); err != nil || state != "failed" {
				t.Fatalf("pipe failure left session state %q: %v", state, err)
			}
		})
	}
}
