package verification

import (
	"bytes"
	"context"
	"crypto/rand"
	"encoding/json"
	"errors"
	"fmt"
	"github.com/DevChiniwala/atlas/internal/conflicts"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/scratch"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"time"
)

type Check struct {
	Name    string   `json:"name"`
	Argv    []string `json:"argv"`
	Timeout int      `json:"timeout_seconds"`
}
type Policy struct {
	Version int     `json:"version"`
	Image   string  `json:"image"`
	Checks  []Check `json:"checks"`
}

func Load(root string) (Policy, error) {
	var p Policy
	b, e := os.ReadFile(filepath.Join(root, ".atlas", "config.json"))
	if e != nil {
		return p, e
	}
	if len(b) > 65536 {
		return p, errors.New("policy too large")
	}
	d := json.NewDecoder(bytes.NewReader(b))
	d.DisallowUnknownFields()
	if e = d.Decode(&p); e != nil {
		return p, e
	}
	var extra any
	if d.Decode(&extra) != io.EOF {
		return p, errors.New("extra policy data")
	}
	if p.Version != 1 {
		return p, errors.New("unsupported policy version")
	}
	return p, nil
}
func (p Policy) Validate() error {
	if p.Version != 1 || !regexp.MustCompile(`^sha256:[a-f0-9]{64}$`).MatchString(p.Image) {
		return errors.New("policy requires version 1 and a local immutable sha256 image ID")
	}
	if len(p.Checks) == 0 || len(p.Checks) > 16 {
		return errors.New("policy requires 1–16 checks")
	}
	names := map[string]bool{}
	for _, c := range p.Checks {
		if c.Name == "" || names[c.Name] || len(c.Argv) == 0 || len(c.Argv) > 128 || !strings.HasPrefix(c.Argv[0], "/") || c.Timeout < 1 || c.Timeout > 600 {
			return errors.New("invalid check: unique name, absolute executable and 1–600s timeout required")
		}
		names[c.Name] = true
		for _, a := range c.Argv {
			if strings.ContainsRune(a, 0) || len(a) > 4096 {
				return errors.New("invalid check argument")
			}
		}
	}
	return nil
}

type CheckResult struct {
	Name      string   `json:"name"`
	Argv      []string `json:"argv"`
	Status    string   `json:"status"`
	Exit      int      `json:"exit_code"`
	Duration  int64    `json:"duration_ms"`
	Log       string   `json:"log"`
	Truncated bool     `json:"truncated"`
}
type Receipt struct {
	ID         string           `json:"id"`
	Report     conflicts.Report `json:"report"`
	Target     string           `json:"target_ref"`
	Old        string           `json:"target_old_sha"`
	PolicyHash string           `json:"policy_hash"`
	Image      string           `json:"executor_image_digest"`
	Checks     []CheckResult    `json:"checks"`
	Verdict    string           `json:"verdict"`
	Reason     string           `json:"reason"`
	Created    string           `json:"created_at"`
	Hash       string           `json:"receipt_hash"`
}

func (r Receipt) Digest() string { r.Hash = ""; return ledger.Hash(r) }
func Target(ctx context.Context, r gitops.Repository, target string) (string, error) {
	if !strings.HasPrefix(target, "refs/heads/atlas/") {
		return "", errors.New("target must be under refs/heads/atlas/")
	}
	if _, e := gitops.Run(ctx, r.Root, nil, "check-ref-format", target); e != nil {
		return "", e
	}
	b, e := gitops.Run(ctx, r.Root, nil, "worktree", "list", "--porcelain")
	if e != nil {
		return "", e
	}
	if strings.Contains(string(b), "branch "+target+"\n") {
		return "", errors.New("target is checked out in a worktree")
	}
	if _, err := gitops.Run(ctx, r.Root, nil, "symbolic-ref", "-q", target); err == nil {
		return "", errors.New("symbolic target refs are forbidden")
	}
	b, e = gitops.Run(ctx, r.Root, nil, "rev-parse", "--verify", "--quiet", "--end-of-options", target+"^{commit}")
	if e != nil {
		var exit *exec.ExitError
		if errors.As(e, &exit) && exit.ExitCode() == 1 {
			return "", nil
		}
		return "", e
	}
	return strings.TrimSpace(string(b)), nil
}
func Verify(ctx context.Context, c *gitops.Candidate, p Policy, s *ledger.Store, target string) (Receipt, error) {
	r := Receipt{Target: target, PolicyHash: ledger.Hash(p), Image: p.Image, Verdict: "NOT_VERIFIED", Created: time.Now().UTC().Format(time.RFC3339Nano), Checks: []CheckResult{}}
	r.ID = rand.Text()
	report, e := conflicts.Preflight(ctx, c)
	if e != nil {
		return r, e
	}
	r.Report = report
	var graph struct {
		States map[string]struct {
			Symbols      []json.RawMessage `json:"symbols"`
			Dependencies []json.RawMessage `json:"dependencies"`
		} `json:"states"`
	}
	if len(report.Evidence) > 0 {
		if e = json.Unmarshal(report.Evidence, &graph); e != nil {
			return r, e
		}
		for name, oid := range map[string]string{"base": c.Base, "left": c.Heads[0], "right": c.Heads[1], "candidate": c.Tree} {
			facts := graph.States[name]
			if e = s.Facts(oid, "symbol", facts.Symbols); e != nil {
				return r, e
			}
			if e = s.Facts(oid, "dependency", facts.Dependencies); e != nil {
				return r, e
			}
		}
	}
	r.Old, e = Target(ctx, c.Repo, target)
	if e != nil {
		return r, e
	}
	finish := func(reason string) (Receipt, error) {
		r.Reason = reason
		for _, check := range p.Checks[len(r.Checks):] {
			r.Checks = append(r.Checks, CheckResult{Name: check.Name, Argv: check.Argv, Status: "NOT_VERIFIED", Exit: -1, Log: "Not run: " + reason})
		}
		r.Hash = r.Digest()
		return r, s.Receipt(r.ID, r)
	}
	if c.Textual {
		r.Verdict = "FAIL"
		return finish("textual merge conflict")
	}
	if r.Old != "" {
		for _, head := range c.Heads {
			if _, e = gitops.Run(ctx, c.Dir, nil, "merge-base", "--is-ancestor", r.Old, head); e != nil {
				return finish("staging target is not an ancestor of both inputs; rebase branches and retry")
			}
		}
	}
	if e = p.Validate(); e != nil {
		return finish(e.Error())
	}
	if !s.Approved(r.PolicyHash) {
		return finish("policy is not approved; review config and run atlas config approve --accept-execution")
	}
	probe, stopProbe := context.WithTimeout(ctx, 5*time.Second)
	e = exec.CommandContext(probe, "docker", "info", "--format", "{{.ServerVersion}}").Run()
	stopProbe()
	if e != nil {
		return finish("Docker engine unavailable; no host fallback")
	}
	files, e := c.Snapshot(ctx, c.Tree)
	if e != nil {
		return finish(e.Error())
	}
	parent, e := scratch.Create("verify", c.Repo.Common)
	if e != nil {
		return r, e
	}
	defer os.RemoveAll(parent)
	dir := filepath.Join(parent, "source")
	if e = os.Mkdir(dir, 0755); e != nil {
		return r, e
	}
	// The nonroot container must be able to traverse the mounted source on Unix.
	if e = os.Chmod(dir, 0755); e != nil {
		return r, e
	}
	for path, content := range files {
		p := filepath.Join(dir, filepath.FromSlash(path))
		if e = os.MkdirAll(filepath.Dir(p), 0755); e != nil {
			return r, e
		}
		if e = os.WriteFile(p, []byte(content), 0666); e != nil {
			return r, e
		}
	}
	for _, check := range p.Checks {
		result := executeOwned(ctx, dir, p.Image, check, ledger.Hash(c.Repo.Common))
		r.Checks = append(r.Checks, result)
		if result.Status != "PASS" {
			r.Verdict = result.Status
			return finish("required check " + check.Name + " did not pass")
		}
		for path, content := range files {
			local := filepath.Join(dir, filepath.FromSlash(path))
			info, statErr := os.Lstat(local)
			if statErr != nil || !info.Mode().IsRegular() {
				return finish("check replaced tracked candidate source")
			}
			b, e := os.ReadFile(local)
			if e != nil || string(b) != content {
				return finish("check modified tracked candidate source")
			}
		}
	}
	if report.Classification == "CONTRACT_BREAK" {
		r.Verdict = "FAIL"
		return finish("compiler contract blocker remains")
	}
	if report.Classification == "UNKNOWN" {
		return finish("static analysis incomplete")
	}
	r.Verdict = "PASS"
	return finish("all declared checks passed on the candidate tree")
}

type logBuffer struct {
	buffer    bytes.Buffer
	truncated bool
}

func (b *logBuffer) Len() int       { return b.buffer.Len() }
func (b *logBuffer) String() string { return b.buffer.String() }

func (b *logBuffer) Write(p []byte) (int, error) {
	n := len(p)
	left := 65536 - b.Len()
	if left < n {
		b.truncated = true
		p = p[:max(0, left)]
	}
	b.buffer.Write(p)
	return n, nil
}

var secret = regexp.MustCompile(`(?i)(bearer\s+|(?:token|password|secret|api[_-]?key)\s*[:=]\s*)[^\s"']+`)

func execute(ctx context.Context, dir, image string, c Check) CheckResult {
	return executeOwned(ctx, dir, image, c, "")
}
func executeOwned(ctx context.Context, dir, image string, c Check, owner string) CheckResult {
	started := time.Now()
	ctx, cancel := context.WithTimeout(ctx, time.Duration(c.Timeout)*time.Second)
	defer cancel()
	name := "atlas-" + ledger.Hash(started)[:20]
	args := []string{"run", "--rm", "--pull=never", "--name", name, "--network=none", "--user=65534:65534", "--cap-drop=ALL", "--security-opt=no-new-privileges", "--read-only", "--memory=512m", "--cpus=1", "--pids-limit=64", "--tmpfs=/tmp:rw,noexec,nosuid,size=64m", "--mount", "type=bind,src=" + dir + ",dst=/work,readonly", "--workdir=/work", "--entrypoint", c.Argv[0], image}
	if owner != "" {
		labels := []string{"--label", "io.atlas.managed=1", "--label", "io.atlas.repository=" + owner, "--label", "io.atlas.expires=" + strconv.FormatInt(started.Add(time.Duration(c.Timeout)*time.Second+30*time.Second).Unix(), 10)}
		args = append(args[:len(args)-1], append(labels, image)...)
	}
	args = append(args, c.Argv[1:]...)
	cmd := exec.CommandContext(ctx, "docker", args...)
	var log logBuffer
	cmd.Stdout = &log
	cmd.Stderr = &log
	e := cmd.Run()
	redacted := secret.ReplaceAllString(log.String(), "${1}[REDACTED]")
	if len(redacted) > 65536 {
		redacted = strings.ToValidUTF8(redacted[:65536], "")
		log.truncated = true
	}
	result := CheckResult{Name: c.Name, Argv: c.Argv, Status: "PASS", Exit: 0, Duration: time.Since(started).Milliseconds(), Log: redacted, Truncated: log.truncated}
	if e != nil {
		result.Status = "NOT_VERIFIED"
		result.Exit = -1
		var exit *exec.ExitError
		if errors.As(e, &exit) {
			result.Exit = exit.ExitCode()
			if result.Exit > 0 && result.Exit < 125 {
				result.Status = "FAIL"
			}
		}
	}
	if ctx.Err() != nil {
		result.Status = "NOT_VERIFIED"
		cleanup, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		exec.CommandContext(cleanup, "docker", "rm", "-f", name).Run()
	}
	return result
}
func Land(ctx context.Context, r gitops.Repository, p Policy, s *ledger.Store, id, target string) (string, error) {
	var receipt Receipt
	if e := s.ReadReceipt(id, &receipt); e != nil {
		return "", e
	}
	if len(receipt.Report.Refs) != 2 || len(receipt.Report.Heads) != 2 {
		return "", errors.New("malformed receipt inputs")
	}
	if receipt.Hash != receipt.Digest() || receipt.Verdict != "PASS" || receipt.Target != target || receipt.Report.Repository.Common != r.Common || receipt.PolicyHash != ledger.Hash(p) || !s.Approved(receipt.PolicyHash) {
		return "", errors.New("receipt is invalid, unaccepted, or policy/repository/target changed")
	}
	if e := p.Validate(); e != nil {
		return "", e
	}
	if receipt.Image != p.Image || receipt.Report.Classification != "NO_DETECTED_CONFLICT" {
		return "", errors.New("receipt execution environment or static verdict is inconsistent")
	}
	if len(receipt.Checks) != len(p.Checks) {
		return "", errors.New("incomplete receipt")
	}
	for i, v := range receipt.Checks {
		if v.Status != "PASS" || v.Exit != 0 || v.Name != p.Checks[i].Name || ledger.Hash(v.Argv) != ledger.Hash(p.Checks[i].Argv) {
			return "", errors.New("required checks did not pass")
		}
	}
	old, e := Target(ctx, r, target)
	if e != nil {
		return "", e
	}
	if old != receipt.Old {
		return "", errors.New("target changed; reverify")
	}
	c, e := gitops.Prepare(ctx, r, receipt.Report.Refs[0], receipt.Report.Refs[1])
	if e != nil {
		return "", e
	}
	defer c.Close()
	if c.Textual || c.Tree != receipt.Report.Tree || strings.Join(c.Heads, ",") != strings.Join(receipt.Report.Heads, ",") {
		return "", errors.New("input branches changed; reverify")
	}
	args := []string{"-c", "user.name=ATLAS", "-c", "user.email=atlas@localhost", "commit-tree", c.Tree, "-p", c.Heads[0], "-p", c.Heads[1]}
	b, e := gitops.Run(ctx, c.Dir, []byte("ATLAS verified integration "+id+"\n"), args...)
	if e != nil {
		return "", e
	}
	commit := strings.TrimSpace(string(b))
	entries, e := os.ReadDir(filepath.Join(c.Dir, "objects"))
	if e != nil {
		return "", e
	}
	for _, entry := range entries {
		if !entry.IsDir() || len(entry.Name()) != 2 {
			continue
		}
		source := filepath.Join(c.Dir, "objects", entry.Name())
		dest := filepath.Join(r.Common, "objects", entry.Name())
		if e = os.MkdirAll(dest, 0755); e != nil {
			return "", e
		}
		objects, e := os.ReadDir(source)
		if e != nil {
			return "", e
		}
		for _, object := range objects {
			data, e := os.ReadFile(filepath.Join(source, object.Name()))
			if e != nil {
				return "", e
			}
			objectPath := filepath.Join(dest, object.Name())
			if _, e := os.Stat(objectPath); e == nil {
				continue
			}
			if e = installObject(objectPath, data); e != nil {
				return "", e
			}
		}
	}
	if old == "" {
		old = strings.Repeat("0", len(commit))
	}
	txn := fmt.Sprintf("start\noption no-deref\nverify %s %s\noption no-deref\nverify %s %s\noption no-deref\nupdate %s %s %s\nprepare\ncommit\n", c.Refs[0], c.Heads[0], c.Refs[1], c.Heads[1], target, commit, old)
	// Persist the intended ref transition before crossing the Git/SQLite boundary.
	if e = s.Event("landing:"+id+":"+commit, "integration.landing", LandingAttempt{Receipt: id, Commit: commit, Target: target, Old: old}); e != nil {
		return "", e
	}
	if _, e = gitops.Run(ctx, r.Root, []byte(txn), "update-ref", "--stdin"); e != nil {
		return "", e
	}
	if e = s.Event("land:"+id, "integration.landed", map[string]string{"receipt": id, "commit": commit, "target": target}); e != nil {
		return commit, fmt.Errorf("ref landed but event write failed: %w", e)
	}
	return commit, nil
}

// A crash must not leave a partially written file at a Git object identity.
func installObject(dest string, data []byte) error {
	f, err := os.CreateTemp(filepath.Dir(dest), "atlas-object-")
	if err != nil {
		return err
	}
	defer os.Remove(f.Name())
	if _, err = f.Write(data); err == nil {
		err = f.Sync()
	}
	closeErr := f.Close()
	if err != nil {
		return err
	}
	if closeErr != nil {
		return closeErr
	}
	// Linking publishes a complete object without replacing an existing inode.
	if err = os.Link(f.Name(), dest); err != nil {
		// Another landing may have installed the same content-addressed object.
		if existing, readErr := os.ReadFile(dest); readErr == nil && bytes.Equal(existing, data) {
			return nil
		}
		return err
	}
	return nil
}
