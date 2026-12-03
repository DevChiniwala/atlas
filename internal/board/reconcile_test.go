package board

import (
	"strings"
	"testing"
	"time"
)

func dispatched(t *testing.T) (Status, func(string, []int64, int, bool, string, time.Time) (Observation, error), func() []Observation) {
	t.Helper()
	_, s, plan := fixture(t)
	now := time.Now()
	p, e := Prepare(s, plan, strings.Repeat("a", 64), now)
	if e != nil {
		t.Fatal(e)
	}
	if e = Reserve(s, p.ID, p.ApprovalHash, now); e != nil {
		t.Fatal(e)
	}
	if e = Finish(s, p.ID, "OUTCOME_UNKNOWN", 0, now); e != nil {
		t.Fatal(e)
	}
	status, e := Read(s, p.ID, now)
	if e != nil {
		t.Fatal(e)
	}
	preview, e := ReconciliationPreview(status, 0)
	if e != nil {
		t.Fatal(e)
	}
	save := func(result string, ids []int64, scanned int, partial bool, schema string, stamp time.Time) (Observation, error) {
		return Observe(s, preview, result, ids, scanned, partial, schema, stamp)
	}
	list := func() []Observation {
		out, e := Observations(s, p.ID, time.Now())
		if e != nil {
			t.Fatal(e)
		}
		current, e := Read(s, p.ID, time.Now())
		if e != nil || current.State != "OUTCOME_UNKNOWN" || current.RemoteID != 0 {
			t.Fatal("observation changed dispatch state", current, e)
		}
		return out
	}
	return status, save, list
}
func TestReadObservationsRetainDeliveryFenceAndBoundedHistory(t *testing.T) {
	_, save, list := dispatched(t)
	now := time.Now()
	if len(list()) != 0 {
		t.Fatal("new history nonempty")
	}
	first, e := save("MATCH_OBSERVED", []int64{17}, 1, true, strings.Repeat("b", 64), now)
	if e != nil {
		t.Fatal(e)
	}
	again, e := save("MATCH_OBSERVED", []int64{17}, 1, true, strings.Repeat("b", 64), now)
	if e != nil || again.ID != first.ID || len(list()) != 1 {
		t.Fatal("replay not idempotent", e)
	}
	for i := 1; i <= 22; i++ {
		if _, e = save("NO_MATCH_OBSERVED", nil, 0, true, strings.Repeat("b", 64), now.Add(time.Duration(i)*time.Second)); e != nil {
			t.Fatal(e)
		}
	}
	if len(list()) != 20 {
		t.Fatal("retention not bounded")
	}
}
func TestObservationTransactionsAndSchemaRollback(t *testing.T) {
	_, s, plan := fixture(t)
	now := time.Now()
	p, e := Prepare(s, plan, strings.Repeat("a", 64), now)
	if e != nil {
		t.Fatal(e)
	}
	if e = Reserve(s, p.ID, p.ApprovalHash, now); e != nil {
		t.Fatal(e)
	}
	status, _ := Read(s, p.ID, now)
	preview, _ := ReconciliationPreview(status, 0)
	if _, e = s.DB.Exec("CREATE TABLE board_observations(fake TEXT)"); e != nil {
		t.Fatal(e)
	}
	if _, e = Observe(s, preview, "UNAVAILABLE", nil, 0, true, "", now); e == nil {
		t.Fatal("migration collision accepted")
	}
	var count int
	s.DB.QueryRow("SELECT COUNT(*) FROM sqlite_master WHERE name='board_observation_migrations'").Scan(&count)
	if count != 0 {
		t.Fatal("migration did not roll back")
	}
	s.DB.Exec("DROP TABLE board_observations")
	if e = observationMigration(s); e != nil {
		t.Fatal(e)
	}
	s.DB.Exec("CREATE TRIGGER fail_board_read_event BEFORE INSERT ON events WHEN NEW.type='board.notification_observed' BEGIN SELECT RAISE(ABORT,'forced event failure'); END")
	if _, e = Observe(s, preview, "UNAVAILABLE", nil, 0, true, "", now); e == nil {
		t.Fatal("event failure ignored")
	}
	s.DB.QueryRow("SELECT COUNT(*) FROM board_observations").Scan(&count)
	if count != 0 {
		t.Fatal("partial observation committed")
	}
	s.DB.Exec("DROP TRIGGER fail_board_read_event")
	if _, e = Observe(s, preview, "UNAVAILABLE", nil, 0, true, "", now); e != nil {
		t.Fatal(e)
	}
	if e = Finish(s, p.ID, "OUTCOME_UNKNOWN", 0, now); e != nil {
		t.Fatal(e)
	}
	if _, e = Observe(s, preview, "UNAVAILABLE", nil, 0, true, "", now.Add(time.Second)); e == nil {
		t.Fatal("changed delivery state accepted")
	}
	if _, e = s.DB.Exec("INSERT INTO board_observation_migrations VALUES(2)"); e != nil {
		t.Fatal(e)
	}
	if _, e = Observations(s, p.ID, now); e == nil {
		t.Fatal("future schema read")
	}
}
func TestObservationIntegrityAndExplicitCleanup(t *testing.T) {
	status, save, list := dispatched(t)
	now := time.Now()
	for _, ids := range [][]int64{{0}, {17, 17}, {19, 18}} {
		if _, e := save("MATCH_OBSERVED", ids, len(ids), true, strings.Repeat("b", 64), now); e == nil {
			t.Fatal("invalid IDs accepted")
		}
	}
	if _, e := save("PASS", nil, 0, true, "", now); e == nil {
		t.Fatal("gate state accepted")
	}
	if _, e := ReconciliationPreview(status, 9007199254740992); e == nil {
		t.Fatal("unsafe ID accepted")
	}
	status.State = "PREPARED"
	if _, e := ReconciliationPreview(status, 0); e == nil {
		t.Fatal("undispatched read accepted")
	}
	if len(list()) != 0 {
		t.Fatal("invalid result retained")
	}
	_, s, plan := fixture(t)
	p, e := Prepare(s, plan, strings.Repeat("a", 64), now)
	if e != nil {
		t.Fatal(e)
	}
	Reserve(s, p.ID, p.ApprovalHash, now)
	Finish(s, p.ID, "ACKNOWLEDGED", 17, now)
	ack, _ := Read(s, p.ID, now)
	preview, _ := ReconciliationPreview(ack, 17)
	if _, e = Observe(s, preview, "MATCH_OBSERVED", []int64{17}, 1, false, strings.Repeat("b", 64), now); e != nil {
		t.Fatal(e)
	}
	if _, e = Forget(s, p.ID, false, now); e != nil {
		t.Fatal(e)
	}
	out, _ := Observations(s, p.ID, now)
	if len(out) != 1 {
		t.Fatal("dry-run deleted observations")
	}
	if _, e = s.DB.Exec("INSERT INTO board_observation_migrations VALUES(2)"); e != nil {
		t.Fatal(e)
	}
	if _, e = Forget(s, p.ID, true, now); e == nil {
		t.Fatal("future observation schema deleted")
	}
	if _, e = Read(s, p.ID, now); e != nil {
		t.Fatal("failed deletion changed publication", e)
	}
	if _, e = s.DB.Exec("DELETE FROM board_observation_migrations WHERE version=2"); e != nil {
		t.Fatal(e)
	}
	if _, e = Forget(s, p.ID, true, now); e != nil {
		t.Fatal(e)
	}
	var count int
	s.DB.QueryRow("SELECT COUNT(*) FROM board_observations").Scan(&count)
	if count != 0 {
		t.Fatal("orphan observations retained")
	}
	s.DB.QueryRow("SELECT COUNT(*) FROM events WHERE type='board.notification_observed'").Scan(&count)
	if count != 1 {
		t.Fatal("audit lineage erased")
	}
}

func TestObservationCredentialsCorruptionAndChronologicalOrdering(t *testing.T) {
	_, s, plan := fixture(t)
	now := time.Date(2026, 11, 28, 0, 0, 0, 0, time.UTC)
	p, e := Prepare(s, plan, strings.Repeat("a", 64), now)
	if e != nil {
		t.Fatal(e)
	}
	Reserve(s, p.ID, p.ApprovalHash, now)
	Finish(s, p.ID, "OUTCOME_UNKNOWN", 0, now)
	status, _ := Read(s, p.ID, now)
	preview, _ := ReconciliationPreview(status, 0)
	token := strings.Repeat("b", 64)
	t.Setenv("ATLAS_OPENCRAWL_TOKEN", token)
	if _, e = Observe(s, preview, "MATCH_OBSERVED", []int64{17}, 1, true, token, now); e == nil {
		t.Fatal("known credential persisted")
	}
	t.Setenv("ATLAS_OPENCRAWL_TOKEN", "")
	for _, stamp := range []time.Time{now, now.Add(time.Millisecond)} {
		if _, e = Observe(s, preview, "MATCH_OBSERVED", []int64{17}, 1, true, strings.Repeat("c", 64), stamp); e != nil {
			t.Fatal(e)
		}
	}
	out, e := Observations(s, p.ID, now)
	if e != nil || len(out) != 2 || out[0].Recorded != "2026-11-28T00:00:00.001000000Z" {
		t.Fatal("timestamp order wrong", out, e)
	}
	if _, e = s.DB.Exec("UPDATE board_observations SET payload='{}' WHERE id=?", out[0].ID); e != nil {
		t.Fatal(e)
	}
	if _, e = Observations(s, p.ID, now); e == nil {
		t.Fatal("corrupt observation accepted")
	}
}
