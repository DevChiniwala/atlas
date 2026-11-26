package agents

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"time"
)

type Capabilities struct {
	Observe bool `json:"observeToolCalls"`
	Block   bool `json:"canBlockPreWrite"`
	Stream  bool `json:"canStreamEvents"`
	Intent  bool `json:"supportsTaskIntent"`
	Exec    bool `json:"supportsControlledExec"`
}

func CapabilitiesFor(provider string) Capabilities {
	switch provider {
	case "claude":
		return Capabilities{Observe: true, Stream: true}
	case "codex":
		return Capabilities{Observe: true, Stream: true, Exec: true}
	default:
		return Capabilities{}
	}
}

type Event struct {
	Schema      string            `json:"schema_version"`
	ID          string            `json:"event_id"`
	Correlation string            `json:"correlation_id"`
	Provider    string            `json:"provider"`
	Session     string            `json:"session_id"`
	Repo        string            `json:"repo_id"`
	Worktree    string            `json:"worktree"`
	Type        string            `json:"event_type"`
	Timestamp   string            `json:"timestamp"`
	Payload     map[string]string `json:"payload"`
}

func Normalize(provider, repo, worktree, session string, raw []byte) (Event, error) {
	var v map[string]json.RawMessage
	event := Event{Schema: "1", Provider: provider, Repo: repo, Worktree: worktree, Timestamp: time.Now().UTC().Format(time.RFC3339Nano), Payload: map[string]string{}}
	if len(raw) > 1<<20 {
		return event, errors.New("agent event exceeds 1 MiB")
	}
	if e := json.Unmarshal(raw, &v); e != nil {
		return event, e
	}
	get := func(key string) string { var s string; json.Unmarshal(v[key], &s); return s }
	switch provider {
	case "claude":
		session = get("session_id")
		switch get("hook_event_name") {
		case "SessionStart":
			event.Type = "session.started"
		case "PreToolUse", "PostToolUse", "PostToolUseFailure":
			event.Type = "tool.observed"
			event.Payload["tool_name"] = get("tool_name")
			event.Payload["phase"] = get("hook_event_name")
		case "Stop":
			event.Type = "run.ended"
		default:
			return event, errors.New("unsupported Claude event")
		}
	case "codex":
		switch get("type") {
		case "thread.started":
			session = get("thread_id")
			event.Type = "session.started"
		case "turn.started":
			event.Type = "tool.observed"
		case "turn.completed", "turn.failed", "error":
			event.Type = "run.ended"
		case "item.started", "item.updated", "item.completed":
			event.Type = "tool.observed"
			var item struct {
				Type string `json:"type"`
			}
			json.Unmarshal(v["item"], &item)
			event.Payload["item_type"] = item.Type
		default:
			return event, errors.New("unsupported Codex event")
		}
		event.Payload["phase"] = get("type")
	default:
		return event, errors.New("unsupported provider")
	}
	if session == "" || len(session) > 256 || strings.ContainsAny(session, "\r\n\x00") {
		return event, errors.New("provider session ID required")
	}
	for _, s := range event.Payload {
		if len(s) > 128 || strings.ContainsAny(s, "\r\n\x00") {
			return event, errors.New("invalid metadata")
		}
	}
	event.Session = session
	event.Correlation = session
	sum := sha256.Sum256(append([]byte(provider+repo+session), raw...))
	event.ID = hex.EncodeToString(sum[:])
	return event, nil
}

// ClaudeSettings modifies only exact ATLAS-owned command entries. Dry-run is default.
func ClaudeSettings(root, binary string, install, apply bool) (map[string]any, error) {
	root, e := filepath.Abs(root)
	if e != nil {
		return nil, e
	}
	binary, e = filepath.Abs(binary)
	if e != nil {
		return nil, e
	}
	if strings.ContainsAny(root+binary, "\r\n\"$`\\") {
		root = filepath.ToSlash(root)
		binary = filepath.ToSlash(binary)
		if strings.ContainsAny(root+binary, "\r\n\"$`") {
			return nil, errors.New("unsupported hook path quoting")
		}
	}
	dir := filepath.Join(root, ".claude")
	file := filepath.Join(dir, "settings.local.json")
	for _, p := range []string{dir, file} {
		if i, e := os.Lstat(p); e == nil && i.Mode()&os.ModeSymlink != 0 {
			return nil, errors.New("symlink settings paths refused")
		}
	}
	if apply {
		if e = os.MkdirAll(dir, 0700); e != nil {
			return nil, e
		}
		lock, err := os.OpenFile(filepath.Join(dir, ".atlas-settings.lock"), os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0600)
		if err != nil {
			return nil, errors.New("settings locked; inspect .claude/.atlas-settings.lock before retrying")
		}
		lock.Close()
		defer os.Remove(filepath.Join(dir, ".atlas-settings.lock"))
	}
	settings := map[string]any{}
	raw, e := os.ReadFile(file)
	if e == nil {
		if len(raw) > 1<<20 {
			return nil, errors.New("settings too large")
		}
		if e = json.Unmarshal(raw, &settings); e != nil {
			return nil, e
		}
	} else if !os.IsNotExist(e) {
		return nil, e
	}
	hooks, ok := settings["hooks"].(map[string]any)
	if !ok && settings["hooks"] != nil {
		return nil, errors.New("invalid existing hooks configuration")
	}
	if hooks == nil {
		hooks = map[string]any{}
	}
	command := fmt.Sprintf("\"%s\" --repo \"%s\" agent-event claude", binary, root)
	for _, name := range []string{"SessionStart", "PreToolUse", "PostToolUse", "PostToolUseFailure", "Stop"} {
		list, ok := hooks[name].([]any)
		if !ok && hooks[name] != nil {
			return nil, errors.New("invalid existing event hook list")
		}
		out := []any{}
		for _, entry := range list {
			m, ok := entry.(map[string]any)
			if !ok {
				return nil, errors.New("invalid existing hook entry")
			}
			handlers, ok := m["hooks"].([]any)
			if !ok {
				return nil, errors.New("invalid existing handler list")
			}
			kept := []any{}
			for _, h := range handlers {
				hm, ok := h.(map[string]any)
				if !ok {
					return nil, errors.New("invalid existing handler")
				}
				if hm["command"] != command {
					kept = append(kept, h)
				}
			}
			if len(kept) > 0 {
				m["hooks"] = kept
				out = append(out, m)
			}
		}
		if install {
			out = append(out, map[string]any{"hooks": []any{map[string]any{"type": "command", "command": command, "timeout": 5}}})
		}
		if len(out) > 0 {
			hooks[name] = out
		} else {
			delete(hooks, name)
		}
	}
	if len(hooks) > 0 {
		settings["hooks"] = hooks
	} else {
		delete(settings, "hooks")
	}
	if apply {
		if e = os.MkdirAll(dir, 0700); e != nil {
			return nil, e
		}
		b, e := json.MarshalIndent(settings, "", "  ")
		if e != nil {
			return nil, e
		}
		f, err := os.CreateTemp(dir, ".atlas-settings-*")
		if err != nil {
			return nil, err
		}
		defer os.Remove(f.Name())
		if _, err = f.Write(b); err == nil {
			err = f.Sync()
		}
		closeErr := f.Close()
		if err != nil {
			return nil, err
		}
		if closeErr != nil {
			return nil, closeErr
		}
		if err = os.Rename(f.Name(), file); err != nil {
			return nil, err
		}
	}
	return settings, nil
}
