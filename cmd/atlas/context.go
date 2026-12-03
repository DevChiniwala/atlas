package main

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"

	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/history"
	"github.com/DevChiniwala/atlas/internal/ledger"
)

func contextProbe(ctx context.Context, endpoint, query string) (history.Response, error) {
	ctx, cancel := context.WithTimeout(ctx, 25*time.Second)
	defer cancel()
	exe, e := os.Executable()
	if e != nil {
		return history.Response{}, e
	}
	request, _ := json.Marshal(map[string]string{"endpoint": endpoint, "query": query})
	cmd := exec.CommandContext(ctx, "node", filepath.Join(filepath.Dir(exe), "..", "adapters", "opencrawl", "context.mjs"))
	cmd.Env = gitops.Env()
	cmd.Stdin = bytes.NewReader(request)
	var stdout, stderr limitedOutput
	cmd.Stdout = &stdout
	cmd.Stderr = &stderr
	if cmd.Run() != nil || stdout.overflow || stderr.overflow {
		return history.Response{}, fmt.Errorf("context adapter unavailable")
	}
	return history.Decode(stdout.data)
}
func fetchTaskContext(ctx context.Context, r gitops.Repository, s *ledger.Store, task, scope, expected string, accepted bool, probe func(context.Context, string, string) (history.Response, error)) (history.Run, int, error) {
	if !accepted || expected == "" {
		return history.Run{}, 2, fmt.Errorf("fetch requires --accept-context-sharing and --expect PREVIEW_HASH")
	}
	p, endpoint, e := history.Prepare(ctx, r, s, task, scope)
	if e != nil {
		return history.Run{}, 2, e
	}
	if p.Hash != expected {
		return history.Run{}, 2, fmt.Errorf("context preview changed; review a fresh preview")
	}
	response, e := probe(ctx, endpoint, p.Query)
	if e != nil {
		response = history.Response{Schema: "1", Status: "UNAVAILABLE", Reason: "context_unavailable", Evidence: []history.Evidence{}}
	}
	current, _, e := history.Prepare(ctx, r, s, task, scope)
	if e != nil || current.Hash != expected {
		return history.Run{}, 3, fmt.Errorf("context inputs changed during retrieval; response discarded")
	}
	run, e := history.Save(s, p, response, time.Now())
	if e != nil {
		return history.Run{}, 4, e
	}
	code := 0
	if response.Status != "AVAILABLE" {
		code = 3
	}
	return run, code, nil
}
func cachedContext(s *ledger.Store, task string, snapshots []string) map[string]any {
	runs, e := history.List(s, task, snapshots, time.Now())
	if e != nil {
		return map[string]any{"status": "UNAVAILABLE", "reason": "context_cache_unavailable", "authority": "untrusted_support_only", "runs": []history.Run{}}
	}
	status := "UNAVAILABLE"
	for _, r := range runs {
		if !r.Stale && (r.Response.Status == "AVAILABLE" || r.Response.Status == "PARTIAL") {
			status = "CACHED"
			break
		}
		status = "STALE_OR_UNAVAILABLE"
	}
	return map[string]any{"status": status, "authority": "untrusted_support_only", "network_used": false, "runs": runs}
}
func contextCommand(ctx context.Context, r gitops.Repository, args []string, apply bool) int {
	usage := func() int {
		return failure(fmt.Errorf("context preview|fetch TASK --scope file:PATH|symbol:PATH#NAME [--accept-context-sharing --expect HASH] | context show|forget TASK [--apply]"), 2)
	}
	if len(args) < 2 {
		return usage()
	}
	action, task := args[0], args[1]
	scope, expected := "", ""
	accepted := false
	seen := map[string]bool{}
	for i := 2; i < len(args); i++ {
		flag := args[i]
		if seen[flag] {
			return usage()
		}
		seen[flag] = true
		switch flag {
		case "--accept-context-sharing":
			accepted = true
		case "--scope", "--expect":
			if i+1 >= len(args) {
				return usage()
			}
			i++
			if flag == "--scope" {
				scope = args[i]
			} else {
				expected = args[i]
			}
		default:
			return usage()
		}
	}
	if action != "preview" && action != "fetch" && action != "show" && action != "forget" {
		return usage()
	}
	if apply && action != "forget" || action != "fetch" && (accepted || expected != "") || (action == "show" || action == "forget") && scope != "" || (action == "preview" || action == "fetch") && scope == "" {
		return usage()
	}
	s, e := ledger.Open(r.Common)
	if e != nil {
		return failure(fmt.Errorf("context ledger unavailable"), 4)
	}
	defer s.Close()
	switch action {
	case "preview":
		p, _, e := history.Prepare(ctx, r, s, task, scope)
		if e != nil {
			return failure(e, 2)
		}
		output(p)
		return 0
	case "fetch":
		run, code, e := fetchTaskContext(ctx, r, s, task, scope, expected, accepted, contextProbe)
		if e != nil {
			return failure(e, code)
		}
		output(run)
		return code
	case "show":
		head, e := gitops.Run(ctx, r.Root, nil, "rev-parse", "--verify", "HEAD^{commit}")
		if e != nil {
			return failure(fmt.Errorf("committed HEAD required"), 2)
		}
		output(cachedContext(s, task, []string{strings.TrimSpace(string(head))}))
		return 0
	case "forget":
		count, e := history.Forget(s, task, apply)
		if e != nil {
			return failure(e, 2)
		}
		output(map[string]any{"task_id": task, "applied": apply, "runs": count})
		return 0
	}
	return usage()
}
