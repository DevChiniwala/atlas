package conflicts

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"os"
	"os/exec"
	"path/filepath"
	"time"
)

type Report struct {
	Schema         string            `json:"schema_version"`
	Repository     gitops.Repository `json:"repository"`
	Refs           []string          `json:"refs"`
	Heads          []string          `json:"input_shas"`
	Base           string            `json:"base_sha"`
	Tree           string            `json:"candidate_tree_oid"`
	Classification string            `json:"classification"`
	Gate           string            `json:"gate"`
	Evidence       json.RawMessage   `json:"evidence,omitempty"`
	Reason         string            `json:"reason,omitempty"`
}

func Worker() string {
	if p := os.Getenv("ATLAS_ANALYZER"); p != "" {
		return p
	}
	exe, _ := os.Executable()
	for _, p := range []string{filepath.Join(filepath.Dir(exe), "..", "analyzers", "typescript", "worker.mjs")} {
		if a, e := filepath.Abs(p); e == nil {
			if _, e = os.Stat(a); e == nil {
				return a
			}
		}
	}
	return ""
}
func Preflight(ctx context.Context, c *gitops.Candidate) (Report, error) {
	r := Report{Schema: "1", Repository: c.Repo, Refs: c.Refs, Heads: c.Heads, Base: c.Base, Tree: c.Tree, Classification: "UNKNOWN", Gate: "NOT_VERIFIED"}
	if c.Textual {
		r.Classification = "TEXTUAL_CONFLICT"
		r.Gate = "FAIL"
		r.Reason = c.Messages
		return r, nil
	}
	snapshots := map[string]map[string]string{}
	// The first unavailable snapshot is part of the report. Keep it deterministic.
	for _, input := range []struct{ name, oid string }{
		{"base", c.Base}, {"left", c.Heads[0]}, {"right", c.Heads[1]}, {"candidate", c.Tree},
	} {
		files, e := c.Snapshot(ctx, input.oid)
		if e != nil {
			r.Reason = e.Error()
			return r, nil
		}
		snapshots[input.name] = files
	}
	worker := Worker()
	if worker == "" {
		r.Reason = "TypeScript analyzer unavailable; set ATLAS_ANALYZER to the trusted bundled worker"
		return r, nil
	}
	data, _ := json.Marshal(snapshots)
	ctx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, "node", worker)
	cmd.Env = gitops.Env()
	cmd.Stdin = bytes.NewReader(data)
	var out, stderr limited
	cmd.Stdout = &out
	cmd.Stderr = &stderr
	if e := cmd.Run(); e != nil {
		r.Reason = fmt.Sprintf("analyzer failed: %v", e)
		return r, nil
	}
	if out.overflow {
		r.Reason = "analyzer output limit exceeded"
		return r, nil
	}
	var result struct {
		Classification string `json:"classification"`
	}
	if e := json.Unmarshal(out.Bytes(), &result); e != nil {
		return r, e
	}
	switch result.Classification {
	case "CONTRACT_BREAK":
		r.Gate = "FAIL"
	case "UNKNOWN", "NO_DETECTED_CONFLICT":
	default:
		return r, fmt.Errorf("invalid analyzer classification")
	}
	r.Classification = result.Classification
	r.Evidence = out.Bytes()
	return r, nil
}

type limited struct {
	buffer   bytes.Buffer
	overflow bool
}

func (b *limited) Len() int      { return b.buffer.Len() }
func (b *limited) Bytes() []byte { return b.buffer.Bytes() }

func (b *limited) Write(p []byte) (int, error) {
	n := len(p)
	if b.Len()+n > 8<<20 {
		b.overflow = true
		return n, nil
	}
	_, e := b.buffer.Write(p)
	return n, e
}
