package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"os"
	"os/exec"
	"os/signal"
	"path/filepath"
	"strconv"
	"strings"
	"syscall"
	"time"

	"github.com/DevChiniwala/atlas/internal/agents"
	"github.com/DevChiniwala/atlas/internal/api"
	"github.com/DevChiniwala/atlas/internal/conflicts"
	"github.com/DevChiniwala/atlas/internal/connections"
	"github.com/DevChiniwala/atlas/internal/coordination"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/verification"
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
	apply := false
	verbose := false
	explicitTarget := false
	pos := []string{}
	seen := map[string]bool{}
	for i := 0; i < len(args); i++ {
		a := args[i]
		switch a {
		case "--text", "--apply", "--accept-execution", "--repo", "--target", "--receipt", "--context-task":
			if seen[a] {
				return failure(fmt.Errorf("duplicate option %s", a), 2)
			}
			seen[a] = true
		}
		switch a {
		case "--json":
			seen[a] = true
		case "--text", "--no-color", "--accept-execution":
		case "--verbose":
			verbose = true
		case "--repo", "--target", "--receipt", "--context-task":
			if i+1 >= len(args) || args[i+1] == "" || strings.HasPrefix(args[i+1], "--") {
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
		case "--apply":
			apply = true
		case "--older-than":
			// Keep a misplaced approval flag from being parsed as consent.
			if i+1 >= len(args) || strings.HasPrefix(args[i+1], "--") {
				return failure(errors.New(pruneUsage), 2)
			}
			i++
			pos = append(pos, a, args[i])
		default:
			pos = append(pos, a)
		}
	}
	if verbose {
		slog.SetDefault(slog.New(slog.NewTextHandler(os.Stderr, &slog.HandlerOptions{Level: slog.LevelDebug})))
	} else {
		slog.SetDefault(slog.New(slog.NewTextHandler(io.Discard, nil)))
	}
	if len(pos) == 0 {
		return failure(fmt.Errorf("usage: atlas init|doctor|status|preflight|verify|receipt|land|config|version"), 2)
	}
	if len(pos) == 2 && pos[1] == "--help" {
		pos = []string{"help", pos[0]}
	}
	if pos[0] != "help" && pos[0] != "--help" {
		if err := validateConsent(pos, seen); err != nil {
			return failure(err, 2)
		}
	}
	configExplain := len(pos) == 2 && pos[0] == "config" && pos[1] == "explain"
	asText := seen["--text"]
	supportsText := configExplain || pos[0] == "demo" || pos[0] == "preflight" || pos[0] == "verify" || pos[0] == "receipt" || pos[0] == "doctor"
	if asText && (seen["--json"] || !supportsText) {
		return failure(errors.New("use --text alone for doctor, demo, config explain, preflight, verify or receipt show"), 2)
	}
	if contextTask != "" && pos[0] != "preflight" {
		return failure(fmt.Errorf("--context-task is only supported by preflight"), 2)
	}
	if pos[0] != "open" && pos[0] != "mcp" {
		var stop context.CancelFunc
		ctx, stop = context.WithTimeout(ctx, 3*time.Hour)
		defer stop()
	}
	slog.Debug("dispatch", "command", pos[0], "repo", repo, "args", len(args))
	switch pos[0] {
	case "version", "--version":
		fmt.Println("atlas", version)
		return 0
	case "--help", "help":
		fmt.Println(`atlas [--repo PATH] COMMAND
  init | doctor | status | version
  preflight A B | verify A B [--target refs/heads/atlas/staging]
  receipt show ID | land --receipt ID --target REF
  config explain | config validate | config approve [--expect SHA256] --accept-execution
  deps import PLAN.json [--apply --expect PREVIEW_SHA256]
  context preview|fetch TASK --scope SCOPE [--accept-context-sharing --expect HASH]
  context show|forget TASK [--apply] | preflight A B [--context-task TASK]
  board preview|prepare --receipt ID --workspace NAME --channel NAME --agent HANDLE
  board publish ID --expect HASH --accept-workspace-visibility | board status ID
  board reconcile ID [--message-id NUMBER] [--expect HASH --accept-read]
  board observations ID
  task create TITLE | task update ID STATUS
  intent publish TASK AGENT SCOPE OPERATION | intent conflicts
  inspect --branch NAME | graph | graph stale
  graph affected PATH NAME | graph coverage PATH NAME
  claim acquire AGENT SCOPE TTL | claim renew|release AGENT SCOPE EPOCH TTL
  agents list | agents install|uninstall claude [--apply]
  agents run codex PROMPT | agent-event claude | agent-event codex SESSION
  connect opencrawl ENDPOINT | mcp | open | demo | recover [--apply]
  prune [--older-than DAYS] [--dry-run | --apply]  (preview by default)
Use --text on doctor, demo, config explain, preflight, verify or receipt show for a short report.
Reports default to JSON. Use --json explicitly for automation. --no-color is accepted.
--verbose enables debug logging to stderr.
Preflight never runs repository scripts. Verify requires an approved container policy.
Provider execution is explicit and may incur costs.`)
		return 0
	case "demo":
		exe, _ := os.Executable()
		cmd := exec.CommandContext(ctx, "node", filepath.Join(filepath.Dir(exe), "..", "scripts", "demo.mjs"))
		if asText {
			cmd.Args = append(cmd.Args, "--text")
		}
		cmd.Stdout, cmd.Stderr = os.Stdout, os.Stderr
		if err := cmd.Run(); err != nil {
			return failure(err, 4)
		}
		return 0
	case "doctor":
		return doctor(ctx, repo, asText)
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
	if pos[0] == "land" && (receipt == "" || !explicitTarget || len(pos) != 1) {
		return failure(fmt.Errorf("land requires --receipt and --target"), 2)
	}
	r, e := gitops.Discover(ctx, repo)
	if e != nil {
		return failure(e, 4)
	}
	if pos[0] == "config" {
		return configCommand(ctx, r, pos[1:], asText)
	}
	if pos[0] == "prune" {
		return pruneCommand(r, pos[1:], apply)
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
		return agentsCommand(ctx, r, pos, apply)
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
		return agentEventCommand(ctx, r, pos)
	}
	if pos[0] == "init" {
		return initCommand(r)
	}
	if pos[0] == "status" {
		return statusCommand(ctx, r)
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
			ls, le := ledger.OpenReadOnly(r.Common)
			if le == nil {
				defer ls.Close()
			}
			return preflightCommand(ctx, c, ls, contextTask, asText)
		}
		s, e := ledger.Open(r.Common)
		if e != nil {
			return failure(e, 4)
		}
		defer s.Close()
		return verifyCommand(ctx, c, r, s, target, asText)
	}
	if pos[0] == "receipt" {
		return receiptCommand(r, pos, asText)
	}
	var branch string
	if pos[0] == "inspect" {
		branch, e = inspectionBranch(pos)
		if e != nil {
			return failure(e, 2)
		}
	}
	s, e := ledger.Open(r.Common)
	if e != nil {
		return failure(e, 4)
	}
	defer s.Close()
	switch pos[0] {
	case "recover":
		if len(pos) != 1 {
			return failure(fmt.Errorf("recover [--apply]"), 2)
		}
		return recoverCommand(ctx, r, s, apply)
	case "open":
		return openCommand(ctx, r, s)
	case "task", "intent", "claim":
		return coordinate(ctx, r, s, pos)
	case "graph":
		return graphCommand(ctx, s, pos)
	case "inspect":
		return inspectCommand(s, branch)
	case "land":
		return landCommand(ctx, r, s, receipt, target)
	}
	return 2
}

func agentsCommand(ctx context.Context, r gitops.Repository, pos []string, apply bool) int {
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

func agentEventCommand(ctx context.Context, r gitops.Repository, pos []string) int {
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

func initCommand(r gitops.Repository) int {
	if e := verification.InitializePolicy(r.Root); e != nil {
		return failure(e, 4)
	}
	s, e := ledger.Open(r.Common)
	if e != nil {
		return failure(e, 4)
	}
	defer s.Close()
	approved := false
	if p, err := verification.Load(r.Root); err == nil && p.Validate() == nil {
		approved, e = s.LookupApproval(ledger.Hash(p))
		if e != nil {
			return failure(errApproval, 4)
		}
	}
	output(map[string]any{"initialized": true, "repository": r, "execution_approved": approved})
	return 0
}

func statusCommand(ctx context.Context, r gitops.Repository) int {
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

func openCommand(ctx context.Context, r gitops.Repository, s *ledger.Store) int {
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
	if pos[0] == "task" && len(pos) == 4 && pos[1] == "update" {
		if e := service.TaskUpdate(pos[2], pos[3]); e != nil {
			if errors.Is(e, coordination.ErrTaskUpdateRejected) {
				return failure(e, 2)
			}
			return failure(e, 4)
		}
		output(map[string]string{"id": pos[2], "status": pos[3]})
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
	return failure(fmt.Errorf("task create TITLE | task update ID STATUS | intent publish TASK AGENT SCOPE OPERATION | claim acquire AGENT SCOPE TTL"), 2)
}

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
	if errors.Is(e, os.ErrNotExist) {
		return "not connected"
	}
	if e != nil {
		return "not connected (saved configuration unavailable or invalid)"
	}
	return c.Status + " (last discovery " + c.CheckedAt + "; current connectivity not probed)"
}
func doctor(ctx context.Context, repo string, asText bool) int {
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
			version, err := verification.LocalDockerVersion(ctx)
			item["engine_available"] = err == nil
			if err == nil {
				item["engine_version"] = version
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
	analyzer := analyzerHealthy(ctx)
	if asText {
		printDoctor(os.Stdout, tools, analyzer, opencrawlStatus)
	} else {
		output(map[string]any{"schema_version": "1", "tools": tools, "analyzer_available": analyzer, "opencrawl": opencrawlStatus, "agent_adapters": map[string]any{"claude": agents.CapabilitiesFor("claude"), "codex": agents.CapabilitiesFor("codex")}, "provider_authentication": providerAuth, "verification": "NOT_VERIFIED"})
	}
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
