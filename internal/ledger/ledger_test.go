package ledger

import (
	"encoding/json"
	"testing"
	"time"
)

func TestDurabilityAndIdempotency(t *testing.T) {
	dir := t.TempDir()
	s, e := Open(dir)
	if e != nil {
		t.Fatal(e)
	}
	for range 2 {
		if e = s.Event("same", "test", map[string]string{"ok": "yes"}); e != nil {
			t.Fatal(e)
		}
	}
	var n int
	s.DB.QueryRow("SELECT count(*) FROM events").Scan(&n)
	if n != 1 {
		t.Fatal(n)
	}
	policyHash := Hash("durability-test-policy")
	if e = s.Approve(policyHash); e != nil {
		t.Fatal(e)
	}
	if e = s.Receipt("receipt", map[string]string{"gate": "NOT_VERIFIED"}); e != nil {
		t.Fatal(e)
	}
	s.Close()
	s, e = Open(dir)
	if e != nil {
		t.Fatal(e)
	}
	defer s.Close()
	var v map[string]string
	if e = s.ReadReceipt("receipt", &v); e != nil || v["gate"] != "NOT_VERIFIED" {
		t.Fatal(e, v)
	}
	if !s.Approved(policyHash) {
		t.Fatal("approval lost")
	}
	if e = s.Facts("sha", "symbol", []json.RawMessage{json.RawMessage(`{"name":"A"}`)}); e != nil {
		t.Fatal(e)
	}
}

func TestPrune(t *testing.T) {
	dir := t.TempDir()
	s, e := Open(dir)
	if e != nil {
		t.Fatal(e)
	}
	defer s.Close()

	old := time.Now().UTC().Add(-48 * time.Hour).Format(time.RFC3339Nano)
	recent := time.Now().UTC().Format(time.RFC3339Nano)

	s.DB.Exec("INSERT INTO events(idempotency_key,type,payload,recorded_at) VALUES(?,?,?,?)", "old-prunable", "test.noise", "{}", old)
	s.DB.Exec("INSERT INTO events(idempotency_key,type,payload,recorded_at) VALUES(?,?,?,?)", "old-critical", "verification.completed", "{}", old)
	s.DB.Exec("INSERT INTO events(idempotency_key,type,payload,recorded_at) VALUES(?,?,?,?)", "old-landed", "integration.landed", "{}", old)
	s.DB.Exec("INSERT INTO events(idempotency_key,type,payload,recorded_at) VALUES(?,?,?,?)", "recent-noise", "test.noise", "{}", recent)

	s.DB.Exec("INSERT INTO facts VALUES(?,?,?,?)", "orphan-snap", "symbol", "fp1", `{"name":"X"}`)
	s.DB.Exec("INSERT INTO receipts VALUES(?,?)", "r1", `{"report":{"candidate_tree_oid":"kept-snap"}}`)
	s.DB.Exec("INSERT INTO facts VALUES(?,?,?,?)", "kept-snap", "symbol", "fp2", `{"name":"Y"}`)

	cutoff := time.Now().UTC().Add(-24 * time.Hour)
	result, e := s.Prune(cutoff)
	if e != nil {
		t.Fatal(e)
	}
	if result.Events != 1 {
		t.Fatalf("expected 1 prunable event deleted, got %d", result.Events)
	}

	var count int
	if err := s.DB.QueryRow("SELECT count(*) FROM events WHERE type != 'retention.pruned'").Scan(&count); err != nil {
		t.Fatal(err)
	}
	if count != 3 {
		t.Fatalf("expected 3 surviving events, got %d", count)
	}

	if result.Facts != 1 {
		t.Fatalf("expected 1 orphan fact deleted, got %d", result.Facts)
	}
	s.DB.QueryRow("SELECT count(*) FROM facts").Scan(&count)
	if count != 1 {
		t.Fatalf("expected 1 surviving fact, got %d", count)
	}
}

func TestV3MigrationKeepsHistoryAndUnknownProvenance(t *testing.T) {
	dir := t.TempDir()
	s, e := Open(dir)
	if e != nil {
		t.Fatal(e)
	}
	if e = s.Receipt("old", map[string]string{"verdict": "NOT_VERIFIED"}); e != nil {
		t.Fatal(e)
	}
	if _, e = s.DB.Exec(`DROP TABLE graph_projections;
 DROP INDEX idx_sessions_lookup;
 ALTER TABLE sessions DROP COLUMN observed_sha;
 ALTER TABLE graph_symbols DROP COLUMN commit_sha;
 ALTER TABLE graph_symbols DROP COLUMN analyzer_version;
 ALTER TABLE graph_edges DROP COLUMN source_sha;
 ALTER TABLE graph_edges DROP COLUMN analyzer_version;
 INSERT INTO sessions VALUES('s','agent','repo',NULL,'work','branch','base','2025-01-01',NULL,'active');
 INSERT INTO changesets VALUES('c','s','old','base','head','candidate','legacy','key','2025-01-01');
 INSERT INTO graph_symbols VALUES('a','c','left','a.ts','A','type','hash',2,4);
 INSERT INTO graph_symbols VALUES('b','c','right','b.ts','B','type','hash',3,5);
 INSERT INTO graph_edges VALUES('edge','c','a','b','reference','compiler-bound');
 PRAGMA user_version=3;`); e != nil {
		t.Fatal(e)
	}
	s.Close()
	s, e = Open(dir)
	if e != nil {
		t.Fatal(e)
	}
	defer s.Close()
	var old map[string]string
	if e = s.ReadReceipt("old", &old); e != nil || old["verdict"] != "NOT_VERIFIED" {
		t.Fatal("history lost", e)
	}
	var version int
	s.DB.QueryRow("PRAGMA user_version").Scan(&version)
	if version != currentSchema {
		t.Fatal(version)
	}
	var n int
	err := s.DB.QueryRow(`SELECT count(*) FROM sessions s
 JOIN changesets c ON c.session_id=s.id JOIN graph_edges e ON e.changeset_id=c.id
 JOIN graph_symbols a ON a.id=e.from_symbol_id JOIN graph_symbols b ON b.id=e.to_symbol_id
 WHERE c.receipt_id='old' AND e.id='edge' AND a.qualified_name='A' AND b.qualified_name='B'
 AND a.source_line=2 AND b.source_column=5 AND s.observed_sha=''
 AND a.commit_sha='' AND b.commit_sha='' AND a.analyzer_version='' AND b.analyzer_version=''
 AND e.source_sha='' AND e.analyzer_version=''`).Scan(&n)
	if err != nil || n != 1 {
		t.Fatal("provenance changed or invented during migration", n, err)
	}
}
