package graph

import (
	"encoding/json"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/receipt"
	"os"
	"path/filepath"
	"testing"
)

func openTestStore(t *testing.T) *ledger.Store {
	t.Helper()
	dir := t.TempDir()
	common := filepath.Join(dir, "git-common")
	if err := os.MkdirAll(filepath.Join(common, "atlas"), 0700); err != nil {
		t.Fatal(err)
	}
	s, err := ledger.Open(common)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { s.Close() })
	return s
}

func TestEmptyGraphCollectionsMarshalAsArrays(t *testing.T) {
	svc := &Service{Store: openTestStore(t)}
	view, err := svc.FullGraph()
	if err != nil {
		t.Fatal(err)
	}
	encoded, err := json.Marshal(view)
	if err != nil {
		t.Fatal(err)
	}
	var fields map[string]json.RawMessage
	if err := json.Unmarshal(encoded, &fields); err != nil {
		t.Fatal(err)
	}
	for _, name := range []string{"sessions", "changesets", "symbols", "edges", "decisions", "stale_decisions"} {
		if got := string(fields[name]); got != "[]" {
			t.Errorf("empty graph %s = %q, want []", name, got)
		}
	}

	stale, err := svc.StaleDecisions()
	if err != nil {
		t.Fatal(err)
	}
	coverage, err := svc.ReceiptCoverage("src/auth.ts", "AuthResponse")
	if err != nil {
		t.Fatal(err)
	}
	for name, rows := range map[string]any{"stale decisions": stale, "receipt coverage": coverage} {
		encoded, err := json.Marshal(rows)
		if err != nil {
			t.Fatal(err)
		}
		if got := string(encoded); got != "[]" {
			t.Errorf("empty %s = %q, want []", name, got)
		}
	}
}

func testEvidence() json.RawMessage {
	return json.RawMessage(`{
		"states": {
			"base": {
				"symbols": [
					{"name": "AuthResponse", "path": "src/auth.ts", "line": 5, "column": 1, "signature": {"type": "interface", "properties": ["userId"]}, "signature_hash": "abc123"}
				],
				"dependencies": []
			},
			"left": {
				"symbols": [
					{"name": "AuthResponse", "path": "src/auth.ts", "line": 5, "column": 1, "signature": {"type": "interface", "properties": ["subjectId"]}, "signature_hash": "def456"}
				],
				"dependencies": []
			},
			"right": {
				"symbols": [
					{"name": "AuthResponse", "path": "src/auth.ts", "line": 5, "column": 1, "signature": {"type": "interface", "properties": ["userId"]}, "signature_hash": "abc123"},
					{"name": "LoginPage", "path": "src/login.ts", "line": 1, "column": 1, "signature": {"type": "function"}, "signature_hash": "ghi789"}
				],
				"dependencies": [
					{"from": {"path": "src/login.ts", "line": 10, "column": 5}, "to": {"name": "AuthResponse", "path": "src/auth.ts", "line": 5, "column": 1}, "kind": "reference", "confidence": "compiler-bound"}
				]
			},
			"candidate": {
				"symbols": [
					{"name": "AuthResponse", "path": "src/auth.ts", "line": 5, "column": 1, "signature": {"type": "interface", "properties": ["subjectId"]}, "signature_hash": "def456"},
					{"name": "LoginPage", "path": "src/login.ts", "line": 1, "column": 1, "signature": {"type": "function"}, "signature_hash": "ghi789"}
				],
				"dependencies": [
					{"from": {"path": "src/login.ts", "line": 10, "column": 5}, "to": {"name": "AuthResponse", "path": "src/auth.ts", "line": 5, "column": 1}, "kind": "reference", "confidence": "compiler-bound"}
				]
			}
		}
	}`)
}

func seedReceipt(t *testing.T, s *ledger.Store, id string) {
	t.Helper()
	stored := receipt.Receipt{ID: id, Verdict: "PASS"}
	stored.Hash = stored.Digest()
	if err := s.Receipt(id, stored); err != nil {
		t.Fatal(err)
	}
}

func TestMigrationV3TablesExist(t *testing.T) {
	s := openTestStore(t)
	tables := []string{"sessions", "changesets", "graph_symbols", "graph_edges", "decisions"}
	for _, table := range tables {
		var name string
		err := s.DB.QueryRow("SELECT name FROM sqlite_master WHERE type='table' AND name=?", table).Scan(&name)
		if err != nil {
			t.Fatalf("table %s not found: %v", table, err)
		}
	}
}

func TestMigrationV3PreservesExistingData(t *testing.T) {
	s := openTestStore(t)
	if err := s.Event("test-key", "test.type", map[string]string{"hello": "world"}); err != nil {
		t.Fatal(err)
	}
	var count int
	if err := s.DB.QueryRow("SELECT COUNT(*) FROM events WHERE idempotency_key='test-key'").Scan(&count); err != nil {
		t.Fatal(err)
	}
	if count != 1 {
		t.Fatalf("expected 1 event, got %d", count)
	}
	var version int
	if err := s.DB.QueryRow("PRAGMA user_version").Scan(&version); err != nil {
		t.Fatal(err)
	}
	if version != 4 {
		t.Fatalf("expected schema version 4, got %d", version)
	}
}

func TestCreateSessionAndEnd(t *testing.T) {
	s := openTestStore(t)
	svc := Service{Store: s}
	_, err := svc.Store.DB.Exec("INSERT INTO tasks(id,title,status,created_at) VALUES('t1','test','open','2026-01-01T00:00:00Z')")
	if err != nil {
		t.Fatal(err)
	}
	id, err := svc.CreateSession("claude", "repo-hash", "t1", "/tmp/wt", "refs/heads/feat", "aaa111")
	if err != nil {
		t.Fatal(err)
	}
	if id == "" {
		t.Fatal("empty session id")
	}
	var status string
	if err := s.DB.QueryRow("SELECT status FROM sessions WHERE id=?", id).Scan(&status); err != nil {
		t.Fatal(err)
	}
	if status != "active" {
		t.Fatalf("expected active, got %s", status)
	}
	if err := svc.EndSession(id, "completed"); err != nil {
		t.Fatal(err)
	}
	if err := s.DB.QueryRow("SELECT status FROM sessions WHERE id=?", id).Scan(&status); err != nil {
		t.Fatal(err)
	}
	if status != "completed" {
		t.Fatalf("expected completed, got %s", status)
	}
}

func TestPopulateFromVerification(t *testing.T) {
	s := openTestStore(t)
	svc := Service{Store: s}
	_, _ = svc.Store.DB.Exec("INSERT INTO tasks(id,title,status,created_at) VALUES('t1','test','open','2026-01-01T00:00:00Z')")
	sessionID, _ := svc.CreateSession("claude", "repo-hash", "t1", "/tmp/wt", "refs/heads/feat", "aaa111")
	seedReceipt(t, s, "receipt-1")

	csID, err := svc.PopulateFromVerification(PopulateInput{
		ReceiptID:       "receipt-1",
		SessionID:       sessionID,
		BaseSHA:         "aaa111",
		HeadSHAs:        []string{"bbb222", "ccc333"},
		CandidateSHA:    "ddd444",
		AnalyzerVersion: "ts-6.0.3",
		Evidence:        testEvidence(),
	})
	if err != nil {
		t.Fatal(err)
	}
	if csID == "" {
		t.Fatal("empty changeset id")
	}

	var symCount int
	if err := s.DB.QueryRow("SELECT COUNT(*) FROM graph_symbols WHERE changeset_id=?", csID).Scan(&symCount); err != nil {
		t.Fatal(err)
	}
	if symCount == 0 {
		t.Fatal("no symbols populated")
	}

	var edgeCount int
	if err := s.DB.QueryRow("SELECT COUNT(*) FROM graph_edges WHERE changeset_id=?", csID).Scan(&edgeCount); err != nil {
		t.Fatal(err)
	}
	if edgeCount == 0 {
		t.Fatal("no edges populated")
	}
}

func TestPopulateIdempotency(t *testing.T) {
	s := openTestStore(t)
	svc := Service{Store: s}
	_, _ = svc.Store.DB.Exec("INSERT INTO tasks(id,title,status,created_at) VALUES('t1','test','open','2026-01-01T00:00:00Z')")
	sessionID, _ := svc.CreateSession("claude", "repo-hash", "t1", "/tmp/wt", "refs/heads/feat", "aaa111")
	seedReceipt(t, s, "receipt-1")

	input := PopulateInput{
		ReceiptID:       "receipt-1",
		SessionID:       sessionID,
		BaseSHA:         "aaa111",
		HeadSHAs:        []string{"bbb222"},
		CandidateSHA:    "ddd444",
		AnalyzerVersion: "ts-6.0.3",
		Evidence:        testEvidence(),
	}
	id1, err := svc.PopulateFromVerification(input)
	if err != nil {
		t.Fatal(err)
	}
	id2, err := svc.PopulateFromVerification(input)
	if err != nil {
		t.Fatal(err)
	}
	if id1 != id2 {
		t.Fatalf("expected same changeset id on duplicate, got %s and %s", id1, id2)
	}
	var count int
	s.DB.QueryRow("SELECT COUNT(*) FROM changesets WHERE session_id=?", sessionID).Scan(&count)
	if count != 1 {
		t.Fatalf("expected 1 changeset, got %d", count)
	}
}

func TestAffectedAgents(t *testing.T) {
	s := openTestStore(t)
	svc := Service{Store: s}
	_, _ = svc.Store.DB.Exec("INSERT INTO tasks(id,title,status,created_at) VALUES('t1','test','open','2026-01-01T00:00:00Z')")
	sessionID, _ := svc.CreateSession("codex", "repo-hash", "t1", "/tmp/wt", "refs/heads/login-feat", "aaa111")
	seedReceipt(t, s, "receipt-1")

	_, err := svc.PopulateFromVerification(PopulateInput{
		ReceiptID:       "receipt-1",
		SessionID:       sessionID,
		BaseSHA:         "aaa111",
		HeadSHAs:        []string{"bbb222"},
		CandidateSHA:    "ddd444",
		AnalyzerVersion: "ts-6.0.3",
		Evidence:        testEvidence(),
	})
	if err != nil {
		t.Fatal(err)
	}

	affected, err := svc.AffectedAgents("src/auth.ts", "AuthResponse")
	if err != nil {
		t.Fatal(err)
	}
	if len(affected) == 0 {
		t.Fatal("expected affected sessions for AuthResponse dependency")
	}
	if affected[0].Agent != "codex" {
		t.Fatalf("expected codex agent, got %s", affected[0].Agent)
	}
}

func TestDisconnectedAgents(t *testing.T) {
	s := openTestStore(t)
	svc := Service{Store: s}
	_, _ = svc.Store.DB.Exec("INSERT INTO tasks(id,title,status,created_at) VALUES('t1','test','open','2026-01-01T00:00:00Z')")
	sessionID, _ := svc.CreateSession("claude", "repo-hash", "t1", "/tmp/wt", "refs/heads/unrelated", "aaa111")
	seedReceipt(t, s, "receipt-1")

	_, err := svc.PopulateFromVerification(PopulateInput{
		ReceiptID:       "receipt-1",
		SessionID:       sessionID,
		BaseSHA:         "aaa111",
		HeadSHAs:        []string{"bbb222"},
		CandidateSHA:    "ddd444",
		AnalyzerVersion: "ts-6.0.3",
		Evidence:        testEvidence(),
	})
	if err != nil {
		t.Fatal(err)
	}

	affected, err := svc.AffectedAgents("src/unrelated.ts", "SomeOtherType")
	if err != nil {
		t.Fatal(err)
	}
	if len(affected) != 0 {
		t.Fatalf("expected no affected sessions for unrelated contract, got %d", len(affected))
	}
}

func TestRecordAndSupersede(t *testing.T) {
	s := openTestStore(t)
	svc := Service{Store: s}
	_, _ = svc.Store.DB.Exec("INSERT INTO tasks(id,title,status,created_at) VALUES('t1','test','open','2026-01-01T00:00:00Z')")
	sessionID, _ := svc.CreateSession("claude", "repo-hash", "t1", "/tmp/wt", "refs/heads/feat", "aaa111")
	seedReceipt(t, s, "receipt-1")

	csID, _ := svc.PopulateFromVerification(PopulateInput{
		ReceiptID:       "receipt-1",
		SessionID:       sessionID,
		BaseSHA:         "aaa111",
		HeadSHAs:        []string{"bbb222"},
		CandidateSHA:    "ddd444",
		AnalyzerVersion: "ts-6.0.3",
		Evidence:        testEvidence(),
	})

	decID, err := svc.RecordDecision("receipt-1", csID, "src/auth.ts", "AuthResponse", "abc123", "COMPATIBLE", "signature unchanged")
	if err != nil {
		t.Fatal(err)
	}
	if decID == "" {
		t.Fatal("empty decision id")
	}

	n, err := svc.SupersedeDecisions("src/auth.ts", "AuthResponse", "new-hash-999")
	if err != nil {
		t.Fatal(err)
	}
	if n != 1 {
		t.Fatalf("expected 1 superseded decision, got %d", n)
	}

	stale, err := svc.StaleDecisions()
	if err != nil {
		t.Fatal(err)
	}
	if len(stale) != 1 {
		t.Fatalf("expected 1 stale decision, got %d", len(stale))
	}
	if stale[0].ContractName != "AuthResponse" {
		t.Fatalf("expected AuthResponse, got %s", stale[0].ContractName)
	}
}

func TestCompatibleEvolution(t *testing.T) {
	s := openTestStore(t)
	svc := Service{Store: s}
	_, _ = svc.Store.DB.Exec("INSERT INTO tasks(id,title,status,created_at) VALUES('t1','test','open','2026-01-01T00:00:00Z')")
	sessionID, _ := svc.CreateSession("claude", "repo-hash", "t1", "/tmp/wt", "refs/heads/feat", "aaa111")
	seedReceipt(t, s, "receipt-1")

	csID, _ := svc.PopulateFromVerification(PopulateInput{
		ReceiptID:       "receipt-1",
		SessionID:       sessionID,
		BaseSHA:         "aaa111",
		HeadSHAs:        []string{"bbb222"},
		CandidateSHA:    "ddd444",
		AnalyzerVersion: "ts-6.0.3",
		Evidence:        testEvidence(),
	})

	_, _ = svc.RecordDecision("receipt-1", csID, "src/auth.ts", "AuthResponse", "abc123", "COMPATIBLE", "no change")

	n, err := svc.SupersedeDecisions("src/auth.ts", "AuthResponse", "abc123")
	if err != nil {
		t.Fatal(err)
	}
	if n != 0 {
		t.Fatalf("compatible evolution should not supersede decisions with same hash, got %d", n)
	}

	stale, _ := svc.StaleDecisions()
	if len(stale) != 0 {
		t.Fatalf("expected no stale decisions for compatible evolution, got %d", len(stale))
	}
}

func TestReceiptCoverage(t *testing.T) {
	s := openTestStore(t)
	svc := Service{Store: s}
	_, _ = svc.Store.DB.Exec("INSERT INTO tasks(id,title,status,created_at) VALUES('t1','test','open','2026-01-01T00:00:00Z')")
	sessionID, _ := svc.CreateSession("claude", "repo-hash", "t1", "/tmp/wt", "refs/heads/feat", "aaa111")
	seedReceipt(t, s, "receipt-1")

	_, err := svc.PopulateFromVerification(PopulateInput{
		ReceiptID:       "receipt-1",
		SessionID:       sessionID,
		BaseSHA:         "aaa111",
		HeadSHAs:        []string{"bbb222"},
		CandidateSHA:    "ddd444",
		AnalyzerVersion: "ts-6.0.3",
		Evidence:        testEvidence(),
	})
	if err != nil {
		t.Fatal(err)
	}

	coverage, err := svc.ReceiptCoverage("src/auth.ts", "AuthResponse")
	if err != nil {
		t.Fatal(err)
	}
	if len(coverage) != 1 {
		t.Fatalf("expected 1 coverage receipt, got %d", len(coverage))
	}
	if coverage[0].ReceiptID != "receipt-1" {
		t.Fatalf("expected receipt-1, got %s", coverage[0].ReceiptID)
	}
	if coverage[0].SymbolCount == 0 {
		t.Fatal("expected non-zero symbol count in coverage")
	}
	// A valid-looking verdict must not turn an altered receipt into coverage.
	if _, err := s.DB.Exec("UPDATE receipts SET payload=json_set(payload, '$.reason', 'changed') WHERE id='receipt-1'"); err != nil {
		t.Fatal(err)
	}
	if records, err := svc.ReceiptCoverage("src/auth.ts", "AuthResponse"); err == nil || len(records) != 0 {
		t.Fatal("damaged receipt still presented as passing coverage")
	}
}

func TestMissingEvidence(t *testing.T) {
	s := openTestStore(t)
	svc := Service{Store: s}
	_, err := svc.PopulateFromVerification(PopulateInput{
		SessionID: "nonexistent",
		Evidence:  nil,
	})
	if err == nil {
		t.Fatal("expected error for missing evidence")
	}
}

func TestFullGraph(t *testing.T) {
	s := openTestStore(t)
	svc := Service{Store: s}
	_, _ = svc.Store.DB.Exec("INSERT INTO tasks(id,title,status,created_at) VALUES('t1','test','open','2026-01-01T00:00:00Z')")
	sessionID, _ := svc.CreateSession("claude", "repo-hash", "t1", "/tmp/wt", "refs/heads/feat", "aaa111")
	seedReceipt(t, s, "receipt-1")

	_, _ = svc.PopulateFromVerification(PopulateInput{
		ReceiptID:       "receipt-1",
		SessionID:       sessionID,
		BaseSHA:         "aaa111",
		HeadSHAs:        []string{"bbb222"},
		CandidateSHA:    "ddd444",
		AnalyzerVersion: "ts-6.0.3",
		Evidence:        testEvidence(),
	})

	view, err := svc.FullGraph()
	if err != nil {
		t.Fatal(err)
	}
	if len(view.Sessions) != 1 {
		t.Fatalf("expected 1 session, got %d", len(view.Sessions))
	}
	if len(view.Changesets) != 1 {
		t.Fatalf("expected 1 changeset, got %d", len(view.Changesets))
	}
	if len(view.Symbols) == 0 {
		t.Fatal("expected symbols in graph view")
	}
}
