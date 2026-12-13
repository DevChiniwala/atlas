package ledger

import (
	"testing"
	"time"
)

func TestPruneProtectsRecoveryAndAuditsDeletes(t *testing.T) {
	s, err := Open(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	critical := []string{"integration.landing", "integration.landed", "integration.reconciled", "verification.completed", "recovery.requested", "recovery.completed", "retention.pruned"}
	for _, kind := range critical {
		if _, err = s.DB.Exec("INSERT INTO events(idempotency_key,type,payload,recorded_at) VALUES(?,?,'{}','2020-01-01T00:00:00Z')", kind, kind); err != nil {
			t.Fatal(err)
		}
	}
	if _, err = s.DB.Exec(`INSERT INTO events(idempotency_key,type,payload,recorded_at)
	VALUES ('old','tool.observed','{}','2020-01-01T00:00:00Z'),
	('boundary','tool.observed','{}','2026-01-01T00:00:00.5Z'),
	('unparseable','tool.observed','{}','invalid');
	INSERT INTO facts VALUES('orphan','symbol','fingerprint','{}')`); err != nil {
		t.Fatal(err)
	}
	cutoff := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	if _, err = s.DB.Exec(`CREATE TRIGGER refuse_retention BEFORE INSERT ON events WHEN NEW.type = 'retention.pruned' BEGIN SELECT RAISE(ABORT, 'audit unavailable'); END`); err != nil {
		t.Fatal(err)
	}
	if deleted, err := s.Prune(cutoff); err == nil || deleted != (PruneResult{}) {
		t.Fatal("missing audit did not abort the transaction")
	}
	if _, err = s.DB.Exec("DROP TRIGGER refuse_retention"); err != nil {
		t.Fatal(err)
	}
	got, err := s.Prune(cutoff)
	if err != nil || got.Events != 1 || got.Facts != 1 {
		t.Fatal("expected one old event and one orphan after rollback", got, err)
	}
	repeated, err := s.Prune(cutoff)
	if err != nil || repeated != (PruneResult{}) {
		t.Fatal("repeated pruning must be a no-op", repeated, err)
	}
	for _, id := range append(critical, "boundary", "unparseable") {
		var n int
		if e := s.DB.QueryRow("SELECT count(*) FROM events WHERE idempotency_key=?", id).Scan(&n); e != nil || n != 1 {
			t.Fatalf("lost %s: %v", id, e)
		}
	}
	var n int
	if e := s.DB.QueryRow(`SELECT count(*) FROM events WHERE type='retention.pruned' AND json_extract(payload,'$.events_deleted')=1`).Scan(&n); e != nil || n != 1 {
		t.Fatalf("expected one committed retention summary, got %d: %v", n, e)
	}
}
