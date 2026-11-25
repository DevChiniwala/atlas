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
	if e = s.Approve("abc"); e != nil {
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
	if !s.Approved("abc") {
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
	s.DB.QueryRow("SELECT count(*) FROM events").Scan(&count)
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
