package main

import (
	"context"
	"crypto/rand"
	"encoding/json"
	"errors"
	"fmt"
	"github.com/DevChiniwala/atlas/internal/agents"
	"github.com/DevChiniwala/atlas/internal/api"
	"github.com/DevChiniwala/atlas/internal/conflicts"
	"github.com/DevChiniwala/atlas/internal/connections"
	"github.com/DevChiniwala/atlas/internal/coordination"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/graph"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/scratch"
	"github.com/DevChiniwala/atlas/internal/verification"
	"io"
	"os"
	"os/exec"
	"os/signal"
	"path/filepath"
	"strconv"
	"strings"
	"syscall"
	"time"
)

func output(v any) { json.NewEncoder(os.Stdout).Encode(v) }
func failure(e error, code int) int {
	output(map[string]any{"schema_version": "1", "error": e.Error(), "exit_code": code})
	return code
}
func run(args []string) int {
	ctx, cancel := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer cancel()
	return command(ctx, args)
}
func command(ctx context.Context, args []string) int {
	repo := "."
	target := "refs/heads/atlas/staging"
	receipt := ""
	contextTask := ""
	accept := false
	apply := false
	explicitTarget := false
	pos := []string{}
	for i := 0; i < len(args); i++ {
		a := args[i]
		switch a {
		case "--json", "--no-color":
		case "--repo", "--target", "--receipt", "--context-task":
			if i+1 >= len(args) {
				return failure(fmt.Errorf("%s requires a value", a), 2)
			}
			i++
			switch a {
			case "--repo":
				repo = args[i]
			case "--target":
				target = args[i]
				explicitTarget = true
			case "--receipt":
				receipt = args[i]
			case "--context-task":
				contextTask = args[i]
				if contextTask == "" {
					return failure(fmt.Errorf("--context-task requires a task ID"), 2)
				}
			}
		case "--accept-execution":
			accept = true
		case "--apply":
			apply = true
		default:
			pos = append(pos, a)
		}
	}
	if len(pos) == 0 {
		return failure(fmt.Errorf("usage: atlas init|doctor|status|preflight|verify|receipt|land|config|version"), 2)
	}
	if contextTask != "" && pos[0] != "preflight" {
		return failure(fmt.Errorf("--context-task is only supported by preflight"), 2)
	}
	if pos[0] != "open" && pos[0] != "mcp" {
		var stop context.CancelFunc
		ctx, stop = context.WithTimeout(ctx, 3*time.Hour)
		defer stop()
	}
	switch pos[0] {
	case "version", "--version":
		fmt.Println("atlas 0.1.0-dev")
		return 0
	case "--help", "help":
		fmt.Println(`atlas [--repo PATH] COMMAND
  init | doctor | status | version
  preflight A B | verify A B [--target refs/heads/atlas/staging]
  receipt show ID | land --receipt ID --target REF
  config validate | config approve --accept-execution
  deps import PLAN.json [--apply --expect PREVIEW_SHA256]
  context preview|fetch TASK --scope SCOPE [--accept-context-sharing --expect HASH]
  context show|forget TASK [--apply] | preflight A B [--context-task TASK]
  board preview|prepare --receipt ID --workspace NAME --channel NAME --agent HANDLE
  board publish ID --expect HASH --accept-workspace-visibility | board status ID
  board reconcile ID [--message-id NUMBER] [--expect HASH --accept-read]
  board observations ID
  task create TITLE | intent publish TASK AGENT SCOPE OPERATION
  claim acquire AGENT SCOPE TTL | claim renew|release AGENT SCOPE EPOCH TTL
  agents list | agents install|uninstall claude [--apply]
  agents run codex PROMPT | agent-event claude | agent-event codex SESSION
  connect opencrawl ENDPOINT | mcp | open | demo | recover [--apply] | prune
JSON output; --json and --no-color accepted. Preflight never runs repository scripts.
Verify requires an approved container policy. Provider execution is explicit and may incur costs.`)
		return 0
	case "demo":
		exe, _ := os.Executable()
		cmd := exec.CommandContext(ctx, "node", filepath.Join(filepath.Dir(exe), "..", "scripts", "demo.mjs"))
		cmd.Stdout, cmd.Stderr = os.Stdout, os.Stderr
		if err := cmd.Run(); err != nil {
			return failure(err, 4)
		}
		return 0
	case "doctor":
		return doctor(ctx, repo)
	case "connect":
		if len(pos) != 3 || pos[1] != "opencrawl" {
			return failure(fmt.Errorf("connect opencrawl ENDPOINT"), 2)
		}
		endpoint, e := connections.Endpoint(pos[2])
		if e != nil {
			return failure(e, 2)
		}
		r, e := gitops.Discover(ctx, repo)
		if e != nil {
			return failure(e, 4)
		}
		result, e := connectOpenCrawl(ctx, r, endpoint, probeOpenCrawl)
		if e != nil {
			return failure(e, 4)
		}
		output(result)
		return 0
	}
	known := map[string]bool{"board": true, "context": true, "deps": true, "init": true, "status": true, "preflight": true, "verify": true, "receipt": true, "land": true, "config": true, "task": true, "intent": true, "claim": true, "agents": true, "agent-event": true, "open": true, "mcp": true, "recover": true, "graph": true, "inspect": true, "prune": true}
	if !known[pos[0]] {
		return failure(fmt.Errorf("unsupported command: %s", pos[0]), 2)
	}
	if pos[0] == "land" && (receipt == "" || !explicitTarget) {
		return failure(fmt.Errorf("land requires --receipt and --target"), 2)
	}
	r, e := gitops.Discover(ctx, repo)
	if e != nil {
		return failure(e, 4)
	}
	if pos[0] == "deps" {
		return importDependencies(ctx, r.Root, pos[1:], apply)
	}
	if pos[0] == "context" {
		return contextCommand(ctx, r, pos[1:], apply)
	}
	if pos[0] == "board" {
		boardArgs := pos[1:]
		if receipt != "" {
			boardArgs = append(boardArgs, "--receipt", receipt)
		}
		return boardCommand(ctx, r, boardArgs, apply)
	}
	if pos[0] == "agents" {
		if len(pos) == 4 && pos[1] == "run" && pos[2] == "codex" {
			s, e := ledger.Open(r.Common)
			if e != nil {
				return failure(e, 4)
			}
			defer s.Close()
			if e = agents.RunCodex(ctx, r.Root, ledger.Hash(r.Common), pos[3], s); e != nil {
				return failure(e, 4)
			}
			output(map[string]string{"status": "completed"})
			return 0
		}
		if len(pos) == 2 && pos[1] == "list" {
			output(map[string]any{"claude": agents.CapabilitiesFor("claude"), "codex": agents.CapabilitiesFor("codex"), "note": "Claude hooks and Codex event ingestion; no provider model calls or pre-write enforcement"})
			return 0
		}
		if len(pos) == 3 && pos[2] == "claude" && (pos[1] == "install" || pos[1] == "uninstall") {
			exe, _ := os.Executable()
			settings, e := agents.ClaudeSettings(r.Root, exe, pos[1] == "install", apply)
			if e != nil {
				return failure(e, 2)
			}
			output(map[string]any{"applied": apply, "settings": settings})
			return 0
		}
		return failure(fmt.Errorf("agents list | agents install|uninstall claude [--apply]"), 2)
	}
	if pos[0] == "mcp" {
		exe, _ := os.Executable()
		cmd := exec.CommandContext(ctx, "node", filepath.Join(filepath.Dir(exe), "..", "adapters", "mcp", "server.mjs"), r.Root)
		cmd.Stdout = os.Stdout
		cmd.Stdin = os.Stdin
		cmd.Stderr = os.Stderr
		if e := cmd.Run(); e != nil {
			return 4
		}
		return 0
	}
	if pos[0] == "agent-event" {
		if len(pos) < 2 || len(pos) > 3 {
			return failure(fmt.Errorf("agent-event claude | agent-event codex SESSION"), 2)
		}
		raw, e := io.ReadAll(io.LimitReader(os.Stdin, (1<<20)+1))
		if e != nil {
			return failure(e, 4)
		}
		session := ""
		if len(pos) == 3 {
			session = pos[2]
		}
		event, e := agents.Normalize(pos[1], ledger.Hash(r.Common), r.Root, session, raw)
		if e != nil {
			return failure(e, 2)
		}
		s, e := ledger.Open(r.Common)
		if e != nil {
			return failure(e, 4)
		}
		defer s.Close()
		if e = agents.Record(ctx, s, event); e != nil {
			return failure(e, 4)
		}
		return 0
	}
	if pos[0] == "init" {
		dir := filepath.Join(r.Root, ".atlas")
		if e = os.MkdirAll(dir, 0700); e != nil {
			return failure(e, 4)
		}
		f, e := os.OpenFile(filepath.Join(dir, "config.json"), os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0600)
		if e == nil {
			e = json.NewEncoder(f).Encode(verification.Policy{Version: 1, Checks: []verification.Check{}})
			f.Close()
		} else if os.IsExist(e) {
			e = nil
		}
		if e != nil {
			return failure(e, 4)
		}
		s, e := ledger.Open(r.Common)
		if e != nil {
			return failure(e, 4)
		}
		s.Close()
		output(map[string]any{"initialized": true, "repository": r, "execution_approved": false})
		return 0
	}
	if pos[0] == "status" {
		b, e := gitops.Run(ctx, r.Root, nil, "worktree", "list", "--porcelain")
		if e != nil {
			return failure(e, 4)
		}
		dirty, e := gitops.Run(ctx, r.Root, nil, "status", "--porcelain=v1", "-z")
		if e != nil {
			return failure(e, 4)
		}
		output(map[string]any{"schema_version": "1", "repository": r, "worktrees": string(b), "dirty": len(dirty) > 0, "note": "only committed branch snapshots are analyzed"})
		return 0
	}
	if pos[0] == "preflight" || pos[0] == "verify" {
		if len(pos) != 3 {
			return failure(fmt.Errorf("%s requires two branches", pos[0]), 2)
		}
		c, e := gitops.Prepare(ctx, r, pos[1], pos[2])
		if e != nil {
			return failure(e, 4)
		}
		defer c.Close()
		if pos[0] == "preflight" {
			report, e := conflicts.Preflight(ctx, c)
			if e != nil {
				return failure(e, 4)
			}
			enriched := map[string]any{
				"schema_version":     report.Schema,
				"repository":         report.Repository,
				"refs":               report.Refs,
				"input_shas":         report.Heads,
				"base_sha":           report.Base,
				"candidate_tree_oid": report.Tree,
				"classification":     report.Classification,
				"gate":               report.Gate,
				"evidence":           report.Evidence,
				"reason":             report.Reason,
			}
			if ls, le := ledger.Open(r.Common); le == nil {
				defer ls.Close()
				svc := graph.Service{Store: ls}
				if contextTask != "" {
					enriched["historical_context"] = cachedContext(ls, contextTask, append([]string{report.Base}, report.Heads...))
				}
				if stale, se := svc.StaleDecisions(); se == nil && len(stale) > 0 {
					enriched["stale_decisions"] = stale
				}
			}
			if contextTask != "" && enriched["historical_context"] == nil {
				enriched["historical_context"] = map[string]any{"status": "UNAVAILABLE", "authority": "untrusted_support_only", "network_used": false}
			}
			output(enriched)
			switch report.Classification {
			case "CONTRACT_BREAK", "TEXTUAL_CONFLICT":
				return 1
			case "UNKNOWN":
				return 3
			default:
				return 0
			}
		}
		p, e := verification.Load(r.Root)
		if e != nil {
			return failure(e, 2)
		}
		s, e := ledger.Open(r.Common)
		if e != nil {
			return failure(e, 4)
		}
		defer s.Close()
		v, e := verification.Verify(ctx, c, p, s, target)
		if e != nil {
			return failure(e, 4)
		}
		if len(v.Report.Evidence) > 0 {
			// Receipt and graph are persisted atomically inside verification.Verify.
		}
		output(v)
		switch v.Verdict {
		case "PASS":
			return 0
		case "FAIL":
			return 1
		default:
			return 3
		}
	}
	s, e := ledger.Open(r.Common)
	if e != nil {
		return failure(e, 4)
	}
	defer s.Close()
	if pos[0] == "recover" {
		if len(pos) != 1 {
			return failure(fmt.Errorf("recover [--apply]"), 2)
		}
		recoveryID := rand.Text()
		if apply {
			if err := s.Event("recovery:"+recoveryID, "recovery.requested", map[string]string{"repository": r.Common}); err != nil {
				return failure(err, 4)
			}
		}
		results, err := verification.Recover(ctx, r, s, apply)
		if err != nil {
			return failure(err, 4)
		}
		containers, containerErr := verification.RecoverContainers(ctx, ledger.Hash(r.Common), apply)
		directories, scratchErr := scratch.Expired(os.TempDir(), scratch.Owner(r.Common), time.Now().Unix())
		if scratchErr != nil {
			return failure(scratchErr, 4)
		}
		if apply {
			for _, dir := range directories {
				if err = scratch.Remove(os.TempDir(), dir, scratch.Owner(r.Common), time.Now().Unix()); err != nil {
					return failure(err, 4)
				}
			}
		}
		containerStatus := "available"
		if containerErr != nil {
			containerStatus = containerErr.Error()
		}
		if apply {
			if err = s.Event("recovery-completed:"+recoveryID, "recovery.completed", map[string]any{"containers": containers, "status": containerStatus, "scratch_directories": directories}); err != nil {
				return failure(err, 4)
			}
		}
		output(map[string]any{"schema_version": "1", "attempts": results, "refs_modified": false, "containers": containers, "container_status": containerStatus, "scratch_directories": directories, "applied": apply})
		return 0
	}
	if pos[0] == "open" {
		exe, _ := os.Executable()
		web := filepath.Join(filepath.Dir(exe), "..", "web", "out")
		if _, e := os.Stat(filepath.Join(web, "index.html")); e != nil {
			return failure(fmt.Errorf("build the web export first: pnpm --filter @atlas/web build"), 4)
		}
		if e := api.Serve(ctx, r, s, web); e != nil {
			return failure(e, 4)
		}
		return 0
	}
	if pos[0] == "task" || pos[0] == "intent" || pos[0] == "claim" {
		return coordinate(ctx, r, s, pos)
	}
	if pos[0] == "graph" {
		svc := graph.Service{Store: s}
		if len(pos) == 1 {
			view, e := svc.FullGraph()
			if e != nil {
				return failure(e, 4)
			}
			output(view)
			return 0
		}
		switch pos[1] {
		case "affected":
			if len(pos) != 4 {
				return failure(fmt.Errorf("usage: graph affected PATH NAME"), 2)
			}
			affected, e := svc.AffectedAgents(pos[2], pos[3])
			if e != nil {
				return failure(e, 4)
			}
			output(map[string]any{"affected": affected})
			if len(affected) > 0 {
				return 1
			}
			return 0
		case "stale":
			stale, e := svc.StaleDecisions()
			if e != nil {
				return failure(e, 4)
			}
			output(map[string]any{"stale_decisions": stale})
			if len(stale) > 0 {
				return 1
			}
			return 0
		case "coverage":
			if len(pos) != 4 {
				return failure(fmt.Errorf("usage: graph coverage PATH NAME"), 2)
			}
			coverage, e := svc.ReceiptCoverage(pos[2], pos[3])
			if e != nil {
				return failure(e, 4)
			}
			output(map[string]any{"coverage": coverage})
			return 0
		default:
			return failure(fmt.Errorf("usage: graph [affected PATH NAME | stale | coverage PATH NAME]"), 2)
		}
	}
	if pos[0] == "inspect" {
		branch := ""
		for i, a := range pos[1:] {
			if a == "--branch" && i+2 <= len(pos[1:]) {
				branch = pos[i+2]
			}
		}
		if branch == "" && len(pos) > 1 {
			branch = pos[1]
		}
		if branch == "" {
			return failure(fmt.Errorf("usage: inspect --branch NAME"), 2)
		}
		svc := graph.Service{Store: s}
		view, e := svc.FullGraph()
		if e != nil {
			return failure(e, 4)
		}
		var matchedSessions []graph.Session
		for _, sess := range view.Sessions {
			if strings.HasSuffix(sess.BranchRef, "/"+branch) || sess.BranchRef == branch {
				matchedSessions = append(matchedSessions, sess)
			}
		}
		sessionIDs := map[string]bool{}
		for _, s := range matchedSessions {
			sessionIDs[s.ID] = true
		}
		var matchedChangesets []graph.Changeset
		changesetIDs := map[string]bool{}
		for _, cs := range view.Changesets {
			if sessionIDs[cs.SessionID] {
				matchedChangesets = append(matchedChangesets, cs)
				changesetIDs[cs.ID] = true
			}
		}
		var matchedSymbols []graph.Symbol
		for _, sym := range view.Symbols {
			if changesetIDs[sym.ChangesetID] {
				matchedSymbols = append(matchedSymbols, sym)
			}
		}
		var matchedEdges []graph.Edge
		for _, edge := range view.Edges {
			if changesetIDs[edge.ChangesetID] {
				matchedEdges = append(matchedEdges, edge)
			}
		}
		var matchedDecisions []graph.Decision
		for _, d := range view.Decisions {
			if changesetIDs[d.ChangesetID] {
				matchedDecisions = append(matchedDecisions, d)
			}
		}
		output(map[string]any{
			"branch":     branch,
			"sessions":   matchedSessions,
			"changesets": matchedChangesets,
			"symbols":    matchedSymbols,
			"edges":      matchedEdges,
			"decisions":  matchedDecisions,
		})
		return 0
	}
	if pos[0] == "prune" {
		days := 30
		for i, a := range pos[1:] {
			if a == "--older-than" && i+2 <= len(pos[1:]) {
				d, e := strconv.Atoi(pos[i+2])
				if e != nil || d < 1 {
					return failure(fmt.Errorf("--older-than requires a positive integer (days)"), 2)
				}
				days = d
			}
		}
		cutoff := time.Now().UTC().AddDate(0, 0, -days)
		result, e := s.Prune(cutoff)
		if e != nil {
			return failure(e, 4)
		}
		output(map[string]any{"pruned": result, "older_than_days": days, "cutoff": cutoff.Format(time.RFC3339)})
		return 0
	}
	if pos[0] == "receipt" {
		if len(pos) != 3 || pos[1] != "show" {
			return failure(fmt.Errorf("usage: receipt show ID"), 2)
		}
		var v verification.Receipt
		if e = s.ReadReceipt(pos[2], &v); e != nil {
			return failure(e, 2)
		}
		output(v)
		return 0
	}
	p, e := verification.Load(r.Root)
	if e != nil {
		return failure(e, 2)
	}
	if pos[0] == "land" {
		commit, e := verification.Land(ctx, r, p, s, receipt, target)
		if e != nil {
			return failure(e, 1)
		}
		output(map[string]string{"commit": commit, "target": target})
		return 0
	}
	if pos[0] == "config" {
		if len(pos) != 2 {
			return failure(fmt.Errorf("usage: config validate|approve"), 2)
		}
		if e = p.Validate(); e != nil {
			return failure(e, 2)
		}
		switch pos[1] {
		case "validate":
		case "approve":
			if !accept {
				return failure(fmt.Errorf("review policy then supply --accept-execution"), 2)
			}
			if e = s.Approve(ledger.Hash(p)); e != nil {
				return failure(e, 4)
			}
		default:
			return failure(fmt.Errorf("unknown config action"), 2)
		}
		output(map[string]any{"policy_hash": ledger.Hash(p), "approved": s.Approved(ledger.Hash(p))})
		return 0
	}
	return 2
}
func coordinate(ctx context.Context, r gitops.Repository, s *ledger.Store, pos []string) int {
	service := coordination.Service{Store: s}
	if len(pos) == 2 && pos[0] == "intent" && pos[1] == "conflicts" {
		risks, err := service.Risks()
		if err != nil {
			return failure(err, 4)
		}
		output(map[string]any{"schema_version": "1", "risks": risks, "gate": "NOT_VERIFIED"})
		if len(risks) > 0 {
			return 1
		}
		return 0
	}
	if pos[0] == "task" && len(pos) == 3 && pos[1] == "create" {
		id, e := service.Task(pos[2])
		if e != nil {
			return failure(e, 2)
		}
		output(map[string]string{"id": id})
		return 0
	}
	if pos[0] == "intent" && len(pos) == 6 && pos[1] == "publish" {
		head, e := gitops.Run(ctx, r.Root, nil, "rev-parse", "--verify", "HEAD")
		if e != nil {
			return failure(e, 4)
		}
		id, e := service.Intent(pos[2], pos[3], pos[4], pos[5], strings.TrimSpace(string(head)))
		if e != nil {
			if errors.Is(e, coordination.ErrClaimLookupUnavailable) {
				return failure(e, 4)
			}
			return failure(e, 2)
		}
		output(map[string]string{"id": id})
		return 0
	}
	if pos[0] == "claim" && len(pos) >= 4 {
		var epoch int64
		ttl := 300
		var e error
		if pos[1] == "acquire" && len(pos) == 5 {
			ttl, e = strconv.Atoi(pos[4])
		} else if (pos[1] == "renew" || pos[1] == "release") && len(pos) == 6 {
			epoch, e = strconv.ParseInt(pos[4], 10, 64)
			if e == nil {
				ttl, e = strconv.Atoi(pos[5])
			}
		} else {
			return failure(fmt.Errorf("claim acquire AGENT SCOPE TTL | claim renew|release AGENT SCOPE EPOCH TTL"), 2)
		}
		if e != nil {
			return failure(e, 2)
		}
		c, e := service.Lease(pos[1], pos[2], pos[3], epoch, ttl)
		if e != nil {
			return failure(e, 1)
		}
		output(c)
		return 0
	}
	return failure(fmt.Errorf("task create TITLE | intent publish TASK AGENT SCOPE OPERATION | claim acquire AGENT SCOPE TTL"), 2)
}

// limitedOutput bounds subprocess diagnostics without forwarding remote text.
type limitedOutput struct {
	data     []byte
	overflow bool
}

func (b *limitedOutput) Write(p []byte) (int, error) {
	n := len(p)
	if len(b.data)+n > 1<<20 {
		b.overflow = true
		return n, nil
	}
	b.data = append(b.data, p...)
	return n, nil
}
func probeOpenCrawl(ctx context.Context, endpoint string) ([]byte, error) {
	ctx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()
	exe, e := os.Executable()
	if e != nil {
		return nil, e
	}
	cmd := exec.CommandContext(ctx, "node", filepath.Join(filepath.Dir(exe), "..", "adapters", "opencrawl", "cli.mjs"), endpoint)
	cmd.Env = gitops.Env()
	var out, errout limitedOutput
	cmd.Stdout = &out
	cmd.Stderr = &errout
	if cmd.Run() != nil || out.overflow || errout.overflow {
		return nil, fmt.Errorf("OpenCrawl discovery failed; connection state unchanged")
	}
	return out.data, nil
}
func connectOpenCrawl(ctx context.Context, r gitops.Repository, raw string, probe func(context.Context, string) ([]byte, error)) (json.RawMessage, error) {
	endpoint, e := connections.Endpoint(raw)
	if e != nil {
		return nil, e
	}
	if token := os.Getenv("ATLAS_OPENCRAWL_TOKEN"); token != "" && strings.Contains(endpoint, token) {
		return nil, connections.ErrEndpoint
	}
	b, e := probe(ctx, endpoint)
	if e != nil {
		return nil, fmt.Errorf("OpenCrawl discovery failed; connection state unchanged")
	}
	var response struct {
		Capabilities []struct {
			Name string `json:"name"`
		} `json:"capabilities"`
		Capture bool `json:"capture_enabled"`
		Posting bool `json:"board_posting_enabled"`
	}
	if len(b) > 1<<20 || json.Unmarshal(b, &response) != nil || response.Capabilities == nil || response.Capture || response.Posting {
		return nil, fmt.Errorf("invalid OpenCrawl discovery response; connection state unchanged")
	}
	if e = connections.Save(r.Common, endpoint); e != nil {
		return nil, fmt.Errorf("cannot save private connector state: %w", e)
	}
	return json.RawMessage(b), nil
}
func connectionStatus(ctx context.Context, repo string) string {
	r, e := gitops.Discover(ctx, repo)
	if e != nil {
		return "repository unavailable"
	}
	c, e := connections.Read(r.Common)
	if e != nil {
		return "not connected (reconnect to migrate legacy configuration)"
	}
	return c.Status + " (last discovery " + c.CheckedAt + "; current connectivity not probed)"
}
func doctor(ctx context.Context, repo string) int {
	tools := []map[string]any{}
	missing := false
	for _, name := range []string{"git", "node", "docker", "claude", "codex"} {
		p, e := exec.LookPath(name)
		item := map[string]any{"name": name, "available": e == nil}
		if e == nil {
			item["path"] = p
		}
		if name == "git" && e != nil {
			missing = true
		}
		if name == "docker" && e == nil {
			c, cancel := context.WithTimeout(ctx, 5*time.Second)
			b, e := exec.CommandContext(c, "docker", "version", "--format", "{{.Server.Version}}").Output()
			cancel()
			item["engine_available"] = e == nil
			if e == nil {
				item["engine_version"] = strings.TrimSpace(string(b))
			}
		}
		if (name == "claude" || name == "codex") && e == nil {
			c, cancel := context.WithTimeout(ctx, 5*time.Second)
			b, e := exec.CommandContext(c, name, "--version").Output()
			cancel()
			if e == nil {
				item["version"] = strings.TrimSpace(string(b))
			}
		}
		tools = append(tools, item)
	}
	opencrawlStatus := connectionStatus(ctx, repo)
	providerAuth := "not probed"
	for _, t := range tools {
		if (t["name"] == "claude" || t["name"] == "codex") && t["version"] != nil {
			providerAuth = "cli detected"
			break
		}
	}
	output(map[string]any{"schema_version": "1", "tools": tools, "analyzer_available": analyzerHealthy(ctx), "opencrawl": opencrawlStatus, "agent_adapters": map[string]any{"claude": agents.CapabilitiesFor("claude"), "codex": agents.CapabilitiesFor("codex")}, "provider_authentication": providerAuth, "verification": "NOT_VERIFIED"})
	if missing {
		return 4
	}
	return 0
}
func analyzerHealthy(ctx context.Context) bool {
	worker := conflicts.Worker()
	if worker == "" {
		return false
	}
	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, "node", worker, "--health")
	cmd.Env = gitops.Env()
	var out limitedOutput
	cmd.Stdout = &out
	if cmd.Run() != nil || out.overflow {
		return false
	}
	var health struct {
		Protocol string `json:"schema_version"`
		Version  string `json:"analyzer_version"`
	}
	return json.Unmarshal(out.data, &health) == nil && health.Protocol == "1" && strings.HasPrefix(health.Version, "atlas-ts/")
}
