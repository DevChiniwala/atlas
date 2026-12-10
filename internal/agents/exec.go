package agents

import (
	"bufio"
	"context"
	"encoding/json"
	"errors"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"io"
	"os/exec"
	"time"
)

// RunCodex is explicit controlled execution, never invoked by status/preflight.
func RunCodex(ctx context.Context, root, repo, prompt string, store *ledger.Store) error {
	if len(prompt) == 0 || len(prompt) > 32768 {
		return errors.New("prompt must contain 1–32768 bytes")
	}
	cmd := exec.CommandContext(ctx, "codex", "exec", "--json", "--cd", root, "--sandbox", "workspace-write", "-")
	cmd.Stdin = &stringReader{s: prompt}
	return ingestCodex(ctx, cmd, root, repo, store)
}

func ingestCodex(ctx context.Context, cmd *exec.Cmd, root, repo string, store *ledger.Store) error {
	cmd.Stderr = io.Discard
	// Let Cmd own the OS pipes so WaitDelay can bound inherited descriptors.
	// Our pipe carries only the bounded JSON stream into the metadata scanner.
	stdout, stream := io.Pipe()
	defer stdout.Close()
	defer stream.Close()
	cmd.Stdout = stream
	cmd.WaitDelay = time.Second
	if e := cmd.Start(); e != nil {
		if ctx.Err() != nil {
			return errors.New("Codex run cancelled or timed out")
		}
		return errors.New("Codex executable unavailable")
	}
	stop := context.AfterFunc(ctx, func() { _ = stdout.Close() })
	defer stop()
	wait := make(chan error, 1)
	go func() {
		err := cmd.Wait()
		_ = stream.Close()
		wait <- err
	}()
	scanner := bufio.NewScanner(stdout)
	scanner.Buffer(make([]byte, 65536), 1<<20)
	session := ""
	completed := false
	var ingestErr error
	for scanner.Scan() {
		raw := append([]byte(nil), scanner.Bytes()...)
		var envelope struct {
			Type   string `json:"type"`
			Thread string `json:"thread_id"`
		}
		if json.Unmarshal(raw, &envelope) != nil {
			ingestErr = errors.New("malformed Codex stream")
			break
		}
		if envelope.Type == "thread.started" {
			session = envelope.Thread
		}
		event, e := Normalize("codex", repo, root, session, raw)
		if e != nil {
			ingestErr = e
			break
		}
		if e = Record(ctx, store, event); e != nil {
			ingestErr = e
			break
		}
		if envelope.Type == "turn.completed" {
			completed = true
		}
		if envelope.Type == "turn.failed" || envelope.Type == "error" {
			ingestErr = errors.New("Codex reported a failed turn")
			break
		}
	}
	if scanner.Err() != nil {
		ingestErr = errors.New("Codex event stream exceeded limits or failed")
	}
	if ingestErr != nil {
		cmd.Process.Kill()
	}
	// A parser failure stops reading; release any copy goroutine blocked writing.
	_ = stdout.Close()
	e := <-wait
	if ctx.Err() != nil {
		ingestErr = errors.New("Codex run cancelled or timed out")
	}
	if session != "" {
		status := "completed"
		if e != nil || ingestErr != nil || !completed {
			status = "failed"
		}
		if endErr := endCodex(store, repo, session, status); endErr != nil {
			return endErr
		}
	}
	if ingestErr != nil {
		return ingestErr
	}
	if e != nil {
		return errors.New("Codex run did not complete successfully; raw provider output is not retained")
	}
	if !completed {
		return errors.New("Codex stream ended without a completed turn")
	}
	return nil
}

type stringReader struct{ s string }

func (r *stringReader) Read(p []byte) (int, error) {
	if r.s == "" {
		return 0, io.EOF
	}
	n := copy(p, r.s)
	r.s = r.s[n:]
	return n, nil
}
