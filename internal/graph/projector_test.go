package graph

import (
	"database/sql"
	"encoding/json"
	"errors"
	"github.com/DevChiniwala/atlas/internal/conflicts"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/receipt"
	"testing"
)

func projectFixture(t *testing.T, s *ledger.Store, id, verdict string, evidence json.RawMessage) {
	t.Helper()
	input := VerificationInput{ID: id, Verdict: verdict, Created: "2026-11-26T00:00:00Z", Reason: "fixture outcome", Report: conflicts.Report{Repository: gitops.Repository{Common: "fixture-repo"}, Base: "base", Heads: []string{"left", "right"}, Refs: []string{"refs/heads/left", "refs/heads/right"}, Tree: "tree", Classification: "NO_DETECTED_CONFLICT", Evidence: evidence}}
	stored := receipt.Receipt{ID: id, Report: input.Report, Verdict: verdict, Reason: input.Reason, Created: input.Created}
	stored.Hash = stored.Digest()
	if e := s.ReceiptWith(id, stored, func(tx *sql.Tx) error { return ProjectVerification(tx, input) }); e != nil {
		t.Fatal(e)
	}
}
func TestProjectionAtomicAndTruthful(t *testing.T) {
	s := openTestStore(t)
	if e := s.ReceiptWith("rollback", map[string]string{"id": "rollback"}, func(tx *sql.Tx) error {
		_, e := tx.Exec("INSERT INTO tasks VALUES('rollback','x','open','now')")
		if e != nil {
			return e
		}
		return errors.New("projection failure")
	}); e == nil {
		t.Fatal("projection failure ignored")
	}
	for _, table := range []string{"receipts", "events", "tasks"} {
		var n int
		if e := s.DB.QueryRow("SELECT COUNT(*) FROM " + table).Scan(&n); e != nil || n != 0 {
			t.Fatalf("partial %s persisted: %d %v", table, n, e)
		}
	}
	projectFixture(t, s, "missing", "NOT_VERIFIED", testEvidence())
	var n int
	s.DB.QueryRow("SELECT COUNT(*) FROM decisions WHERE assessment='COMPATIBLE'").Scan(&n)
	if n != 0 {
		t.Fatal("incomplete verification declared compatible")
	}
	svc := Service{Store: s}
	coverage, e := svc.ReceiptCoverage("src/auth.ts", "AuthResponse")
	if e != nil || len(coverage) != 0 {
		t.Fatal("incomplete receipt shown as verification coverage")
	}
	projectFixture(t, s, "accepted", "PASS", testEvidence())
	coverage, e = svc.ReceiptCoverage("src/auth.ts", "AuthResponse")
	if e != nil || len(coverage) != 1 || coverage[0].ReceiptID != "accepted" {
		t.Fatalf("passing coverage missing: %+v %v", coverage, e)
	}
	var path, name, hash string
	if e := s.DB.QueryRow("SELECT contract_path,contract_name,contract_signature_hash FROM decisions WHERE contract_name='AuthResponse'").Scan(&path, &name, &hash); e != nil || path != "src/auth.ts" || hash != "def456" {
		t.Fatalf("wrong contract provenance: %s %s %v", path, hash, e)
	}
	var version, sha string
	if e := s.DB.QueryRow("SELECT commit_sha,analyzer_version FROM graph_symbols WHERE snapshot='candidate' LIMIT 1").Scan(&sha, &version); e != nil || sha != "tree" {
		t.Fatalf("missing snapshot: %s %v", sha, e)
	}
	// A newer observed contract invalidates older decisions, retaining their rows.
	var evidence map[string]any
	json.Unmarshal(testEvidence(), &evidence)
	states := evidence["states"].(map[string]any)
	candidate := states["candidate"].(map[string]any)
	symbols := candidate["symbols"].([]any)
	symbols[0].(map[string]any)["signature_hash"] = "new-signature"
	b, _ := json.Marshal(evidence)
	projectFixture(t, s, "updated", "FAIL", b)
	stale, e := (&Service{Store: s}).StaleDecisions()
	if e != nil || len(stale) == 0 {
		t.Fatalf("staleness not projected: %v", e)
	}
}
func TestExactEnclosingSymbolAttribution(t *testing.T) {
	s := openTestStore(t)
	svc := Service{Store: s}
	s.DB.Exec("INSERT INTO tasks VALUES('t','task','open','now')")
	session, e := svc.CreateSession("claude", "repo", "t", "tree", "refs/heads/work", "base")
	if e != nil {
		t.Fatal(e)
	}
	evidence := json.RawMessage(`{"states":{"head":{"symbols":[{"name":"first","symbol_key":"first","path":"consumer.ts","signature_hash":"1"},{"name":"second","symbol_key":"second","path":"consumer.ts","signature_hash":"2"},{"name":"Contract","symbol_key":"target","path":"auth.ts","signature_hash":"3"}],"dependencies":[{"from":{"path":"consumer.ts","symbol_key":"second","line":8},"to":{"name":"Contract","path":"auth.ts","symbol_key":"target"},"kind":"reference","confidence":"compiler-bound"}]}}}`)
	_, e = svc.PopulateFromVerification(PopulateInput{SessionID: session, HeadSHAs: []string{"head"}, AnalyzerVersion: "atlas-ts/2", Evidence: evidence})
	if e != nil {
		t.Fatal(e)
	}
	var from, sha string
	e = s.DB.QueryRow("SELECT gs.qualified_name,ge.source_sha FROM graph_edges ge JOIN graph_symbols gs ON gs.id=ge.from_symbol_id").Scan(&from, &sha)
	if e != nil || from != "second" || sha != "head" {
		t.Fatalf("wrong enclosing symbol: %s %s %v", from, sha, e)
	}
}

func TestObservedBranchProjectionAndReplay(t *testing.T) {
	s := openTestStore(t)
	_, e := s.DB.Exec("INSERT INTO sessions(id,agent,repo,worktree,branch_ref,base_sha,started_at,status,observed_sha) VALUES('provider','claude',?,'worktree','refs/heads/right','base','now','active','right')", ledger.Hash("fixture-repo"))
	if e != nil {
		t.Fatal(e)
	}
	projectFixture(t, s, "observed", "NOT_VERIFIED", testEvidence())
	svc := Service{Store: s}
	affected, e := svc.AffectedAgents("src/auth.ts", "AuthResponse")
	if e != nil || len(affected) != 1 || affected[0].SessionID != "provider" {
		t.Fatalf("provider dependency not connected: %+v %v", affected, e)
	}
	var before int
	s.DB.QueryRow("SELECT COUNT(*) FROM graph_symbols").Scan(&before)
	tx, e := s.DB.Begin()
	if e != nil {
		t.Fatal(e)
	}
	if e = ProjectVerification(tx, VerificationInput{ID: "observed"}); e != nil {
		tx.Rollback()
		t.Fatal(e)
	}
	if e = tx.Commit(); e != nil {
		t.Fatal(e)
	}
	var after int
	s.DB.QueryRow("SELECT COUNT(*) FROM graph_symbols").Scan(&after)
	if before != after {
		t.Fatal("replay duplicated graph")
	}
	s.DB.Exec("UPDATE sessions SET observed_sha='new-head' WHERE id='provider'")
	affected, e = svc.AffectedAgents("src/auth.ts", "AuthResponse")
	if e != nil || len(affected) != 0 {
		t.Fatal("stale branch graph treated as current")
	}
}

func TestUnselectedContractIsNotReportedRemoved(t *testing.T) {
	s := openTestStore(t)
	projectFixture(t, s, "original", "PASS", testEvidence())
	var evidence map[string]any
	if e := json.Unmarshal(testEvidence(), &evidence); e != nil {
		t.Fatal(e)
	}
	candidate := evidence["states"].(map[string]any)["candidate"].(map[string]any)
	symbols := candidate["symbols"].([]any)
	candidate["symbols"] = symbols[1:]
	candidate["configuration"] = map[string]any{"unselected_typescript_files": []string{"src/auth.ts"}}
	b, _ := json.Marshal(evidence)
	projectFixture(t, s, "narrowed", "NOT_VERIFIED", b)
	stale, e := (&Service{Store: s}).StaleDecisions()
	if e != nil {
		t.Fatal(e)
	}
	for _, d := range stale {
		if d.ContractPath == "src/auth.ts" {
			t.Fatal("unselected contract falsely marked removed")
		}
	}
}

func TestUnknownAnalysisCannotEstablishContractDeletion(t *testing.T) {
	s := openTestStore(t)
	projectFixture(t, s, "original", "PASS", testEvidence())
	var evidence map[string]any
	if e := json.Unmarshal(testEvidence(), &evidence); e != nil {
		t.Fatal(e)
	}
	candidate := evidence["states"].(map[string]any)["candidate"].(map[string]any)
	candidate["symbols"] = []any{}
	b, _ := json.Marshal(evidence)
	input := VerificationInput{ID: "incomplete", Verdict: "NOT_VERIFIED", Created: "2026-11-27T00:00:00Z", Report: conflicts.Report{Classification: "UNKNOWN", Evidence: b}}
	if e := s.ReceiptWith(input.ID, map[string]string{"verdict": "NOT_VERIFIED"}, func(tx *sql.Tx) error { return ProjectVerification(tx, input) }); e != nil {
		t.Fatal(e)
	}
	stale, e := (&Service{Store: s}).StaleDecisions()
	if e != nil || len(stale) != 0 {
		t.Fatalf("incomplete analysis inferred deletion: %+v %v", stale, e)
	}
}
