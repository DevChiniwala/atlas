package main

import (
	"context"
	"encoding/json"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"

	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/verification"
)

func configRepo(t *testing.T) string {
	t.Helper()
	dir := t.TempDir()
	if out, err := exec.Command("git", "-C", dir, "init", "--template=", "-b", "main").CombinedOutput(); err != nil {
		t.Fatalf("git init: %v %s", err, out)
	}
	// No real container daemon should be probed by these tests.
	t.Setenv("DOCKER_HOST", "tcp://remote.example.invalid:2376")
	t.Setenv("DOCKER_CONTEXT", "")
	return dir
}
func writeChecks(t *testing.T, dir string, seconds int) verification.Policy {
	t.Helper()
	p := verification.Policy{Version: 1, Image: "sha256:" + strings.Repeat("a", 64), Checks: []verification.Check{
		{Name: "PRIVATE LABEL", Argv: []string{"/bin/test", "PRIVATE ARGUMENT"}, Timeout: seconds},
		{Name: "typecheck", Argv: []string{"/tsc"}, Timeout: 45},
	}}
	if err := os.MkdirAll(filepath.Join(dir, ".atlas"), 0700); err != nil {
		t.Fatal(err)
	}
	b, err := json.Marshal(p)
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, ".atlas", "config.json"), b, 0600); err != nil {
		t.Fatal(err)
	}
	return p
}
func readConfigOutput(t *testing.T, dir string, exit int, args ...string) map[string]any {
	t.Helper()
	got, out := commandOutput(t, append([]string{"--repo", dir}, args...)...)
	if got != exit || strings.Contains(out, "PRIVATE") {
		t.Fatalf("%v unexpected exit or unredacted output: %d", args, got)
	}
	var obj map[string]any
	if err := json.Unmarshal([]byte(out), &obj); err != nil {
		t.Fatal(err)
	}
	return obj
}
func TestInitReportsExistingApproval(t *testing.T) {
	dir := configRepo(t)
	p := writeChecks(t, dir, 12)
	result := readConfigOutput(t, dir, 0, "config", "approve", "--accept-execution")
	if result["approved"] != true || result["policy_hash"] != ledger.Hash(p) {
		t.Fatal("approval missing")
	}
	if readConfigOutput(t, dir, 0, "init")["execution_approved"] != true {
		t.Fatal("reinitializing reports a different approval status than the stored policy")
	}
	writeChecks(t, dir, 13)
	if readConfigOutput(t, dir, 0, "init")["execution_approved"] != false {
		t.Fatal("previous approval carried across a policy change")
	}
}
func TestConfigReadsNeverCreateState(t *testing.T) {
	for _, args := range [][]string{{"config", "validate"}, {"config", "approve"}, {"config", "other"}, {"config", "explain", "extra"}} {
		t.Run(strings.Join(args, "-"), func(t *testing.T) {
			dir := configRepo(t)
			p := writeChecks(t, dir, 12)
			exit := 2
			if args[1] == "validate" {
				exit = 0
			}
			obj := readConfigOutput(t, dir, exit, args...)
			if exit == 0 && (obj["approved"] != false || obj["policy_hash"] != ledger.Hash(p)) {
				t.Fatalf("validate shape changed: %v", obj)
			}
			if _, err := os.Stat(filepath.Join(dir, ".git", "atlas")); !os.IsNotExist(err) {
				t.Fatal("a read or denial initialized a ledger")
			}
		})
	}
}
func TestExplainPolicyLifecycle(t *testing.T) {
	dir := configRepo(t)
	explain := func(status string, exit int) map[string]any {
		t.Helper()
		result := readConfigOutput(t, dir, exit, "config", "explain", "--json")
		if result["status"] != status ||
			result["verification"] != "NOT_VERIFIED" ||
			result["schema_version"] != "1" ||
			result["exit_code"] != float64(exit) ||
			result["policy_path"] != ".atlas/config.json" ||
			result["next_step"] == nil {
			t.Fatalf("wrong summary: %v", result)
		}
		return result
	}
	explain("missing", 2)
	for _, p := range []string{".atlas", filepath.Join(".git", "atlas")} {
		if _, err := os.Stat(filepath.Join(dir, p)); !os.IsNotExist(err) {
			t.Fatal("created new project files")
		}
	}
	readConfigOutput(t, dir, 0, "init")
	explain("incomplete", 2)
	config := filepath.Join(dir, ".atlas", "config.json")
	if err := os.WriteFile(config, []byte(`{"PRIVATE KEY":true}`), 0600); err != nil {
		t.Fatal(err)
	}
	explain("invalid", 2)
	readConfigOutput(t, dir, 2, "config", "validate")
	p := writeChecks(t, dir, 12)
	summary := explain("valid", 3)
	if summary["policy_hash"] != ledger.Hash(p) ||
		summary["approval"] != "unapproved" ||
		summary["image_status"] != "engine_unavailable" ||
		summary["required_checks"] != float64(2) ||
		summary["image"] != p.Image {
		t.Fatalf("inaccurate summary %v", summary)
	}
	if budgets := summary["timeouts_seconds"].([]any); len(budgets) != 2 || budgets[0] != float64(12) || budgets[1] != float64(45) {
		t.Fatal(budgets)
	}
	code, out := commandOutput(t, "--repo", dir, "config", "explain", "--text")
	if code != 3 || strings.Contains(out, "PRIVATE") ||
		!strings.Contains(out, "NOT_VERIFIED") || !strings.Contains(out, ".atlas/config.json") ||
		!strings.Contains(out, "Linux") {
		t.Fatalf("unexpected text status %d", code)
	}
	readConfigOutput(t, dir, 0, "config", "approve", "--accept-execution")
	if explain("valid", 3)["approval"] != "approved" {
		t.Fatal("approved policy still needs a local engine")
	}
	writeChecks(t, dir, 13)
	if explain("valid", 3)["approval"] != "unapproved" {
		t.Fatal("approval survived a policy change")
	}
}
func TestConfigExplainCannotAuthorizeExecution(t *testing.T) {
	dir := configRepo(t)
	p := writeChecks(t, dir, 12)
	common := filepath.Join(dir, ".git")
	ctx := context.Background()
	present := func(_ context.Context, id string) verification.ImageStatus {
		if id != p.Image {
			t.Fatalf("unexpected image %s", id)
		}
		return verification.ImagePresent
	}
	result := explainConfig(ctx, common, p, nil, present)
	if result.Approval != "unapproved" || result.ExitCode != 3 ||
		!strings.Contains(result.Next, "Review") || !strings.Contains(result.Next, "--expect "+ledger.Hash(p)) {
		t.Fatalf("unexpected decision: %+v", result)
	}
	if _, err := os.Stat(filepath.Join(common, "atlas")); !os.IsNotExist(err) {
		t.Fatal("diagnosis created local state")
	}
	readConfigOutput(t, dir, 0, "config", "approve", "--accept-execution")
	result = explainConfig(ctx, common, p, nil, present)
	if result.ExitCode != 0 || result.Approval != "approved" ||
		result.Verification != "NOT_VERIFIED" || !strings.Contains(result.Next, "preflight") {
		t.Fatalf("unexpected ready policy: %+v", result)
	}
	unconfirmed := func(context.Context, string) verification.ImageStatus { return verification.ImageUnconfirmed }
	if r := explainConfig(ctx, common, p, nil, unconfirmed); r.ExitCode != 3 || r.Approval != "approved" ||
		!strings.Contains(r.Next, "exact image ID") {
		t.Fatal(r)
	}
	s, err := ledger.Open(common)
	if err != nil {
		t.Fatal(err)
	}
	if _, err = s.DB.Exec("DROP TABLE approvals"); err != nil {
		t.Fatal(err)
	}
	if s.Approved(ledger.Hash(p)) {
		t.Fatal("unreadable ledger approved a policy")
	}
	s.Close()
	refused := func(context.Context, string) verification.ImageStatus {
		t.Fatal("queried engine despite unreadable policy or ledger")
		return verification.ImagePresent
	}
	if r := explainConfig(ctx, common, p, nil, refused); r.ExitCode != 4 || r.Approval != "unknown" ||
		r.ImageStatus != verification.ImageUnchecked {
		t.Fatal(r)
	}
	if r := explainConfig(ctx, common, p, os.ErrPermission, refused); r.Status != "unreadable" || r.ExitCode != 4 {
		t.Fatal(r)
	}
	readConfigOutput(t, dir, 4, "config", "validate")
	readConfigOutput(t, dir, 4, "config", "explain")
}
func TestApprovalCanPinReviewedPolicy(t *testing.T) {
	dir := configRepo(t)
	reviewed := writeChecks(t, dir, 12)
	check := readConfigOutput(t, dir, 0, "config", "validate")
	hash := ledger.Hash(reviewed)
	if check["policy_hash"] != hash {
		t.Fatal("cannot identify reviewed policy")
	}
	current := writeChecks(t, dir, 15)
	denied := readConfigOutput(t, dir, 2, "config", "approve", "--expect", hash, "--accept-execution")
	if !strings.Contains(denied["error"].(string), "changed") {
		t.Fatal("expected a stale review diagnostic")
	}
	for _, args := range [][]string{
		{"config", "approve", "--expect", ledger.Hash(current)},
		{"config", "approve", "--expect", "PRIVATE", "--accept-execution"},
		{"config", "approve", "--expect", hash, "--expect", ledger.Hash(current), "--accept-execution"},
		{"config", "approve", "--accept-execution", "--expect"},
		{"config", "validate", "--expect", hash},
		{"config", "explain", "--expect", hash},
	} {
		readConfigOutput(t, dir, 2, args...)
	}
	if _, err := os.Stat(filepath.Join(dir, ".git", "atlas")); !os.IsNotExist(err) {
		t.Fatal("rejected review created ledger state")
	}
	currentHash := ledger.Hash(current)
	out := readConfigOutput(t, dir, 0, "config", "approve", "--accept-execution", "--expect", currentHash)
	if out["policy_hash"] != currentHash || out["approved"] != true {
		t.Fatal("matching fingerprint was not approved")
	}
	writeChecks(t, dir, 12)
	if readConfigOutput(t, dir, 0, "config", "validate")["approved"] != false {
		t.Fatal("stale fingerprint was approved")
	}
}

func TestConfigExplainWithholdsInvalidFields(t *testing.T) {
	dir := configRepo(t)
	writeChecks(t, dir, 601)
	result := readConfigOutput(t, dir, 2, "config", "explain")
	if result["image_status"] != "not_checked" || result["status"] != "invalid" || result["policy_hash"] != nil {
		t.Fatal(result)
	}
	if _, err := os.Stat(filepath.Join(dir, ".git", "atlas")); !os.IsNotExist(err) {
		t.Fatal("invalid config created local state")
	}
}

func TestExplainRejectsConsentAndAmbiguousFlags(t *testing.T) {
	absent := filepath.Join(t.TempDir(), "not-a-repository")
	for _, tail := range [][]string{
		{"--accept-execution"}, {"--apply"}, {"--target", "refs/heads/atlas/staging"},
		{"--json", "--text"}, {"--text", "--text"}, {"extra"},
	} {
		readConfigOutput(t, absent, 2, append([]string{"config", "explain"}, tail...)...)
	}
}
