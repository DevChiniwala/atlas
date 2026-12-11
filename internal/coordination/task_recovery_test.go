package coordination

import (
	"testing"
	"time"

	"github.com/DevChiniwala/atlas/internal/ledger"
)

func TestTaskRetryAtFixedClockRetainsEachTransition(t *testing.T) {
	store, err := ledger.Open(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { store.Close() })
	svc := Service{Store: store, Now: func() time.Time { return time.Date(2026, 12, 11, 0, 0, 0, 0, time.UTC) }}
	id, err := svc.Task("retry fixture")
	if err != nil {
		t.Fatal(err)
	}
	for _, status := range []string{"in_progress", "failed", "open", "in_progress", "completed"} {
		if err = svc.TaskUpdate(id, status); err != nil {
			t.Fatalf("transition to %s failed: %v", status, err)
		}
	}
	var status string
	if err = store.DB.QueryRow("SELECT status FROM tasks WHERE id=?", id).Scan(&status); err != nil || status != "completed" {
		t.Fatalf("terminal state not retained: %q / %v", status, err)
	}
	var count, distinct int
	if err = store.DB.QueryRow("SELECT count(*), count(DISTINCT idempotency_key) FROM events WHERE type='task.transition'").Scan(&count, &distinct); err != nil || count != 5 || distinct != 5 {
		t.Fatalf("transition lineage incomplete: %d / %d / %v", count, distinct, err)
	}
	if err = svc.TaskUpdate(id, "open"); err == nil {
		t.Fatal("terminal state reopened")
	}
	if err = store.DB.QueryRow("SELECT count(*) FROM events WHERE type='task.transition'").Scan(&count); err != nil || count != 5 {
		t.Fatalf("rejected transition appended an event: %d / %v", count, err)
	}
}

func TestTaskUpdateRollsBackWhenEventCannotPersist(t *testing.T) {
	store, err := ledger.Open(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { store.Close() })
	svc := Service{Store: store}
	id, err := svc.Task("rollback fixture")
	if err != nil {
		t.Fatal(err)
	}
	if _, err = store.DB.Exec("CREATE TRIGGER reject_task_event BEFORE INSERT ON events WHEN NEW.type='task.transition' BEGIN SELECT RAISE(ABORT, 'fixture event unavailable'); END;"); err != nil {
		t.Fatal(err)
	}
	if err = svc.TaskUpdate(id, "completed"); err == nil {
		t.Fatal("event persistence failure was accepted")
	}
	var status string
	var count int
	if err = store.DB.QueryRow("SELECT status FROM tasks WHERE id=?", id).Scan(&status); err != nil || status != "open" {
		t.Fatalf("failed event committed task state: %q / %v", status, err)
	}
	if err = store.DB.QueryRow("SELECT count(*) FROM events WHERE type='task.transition'").Scan(&count); err != nil || count != 0 {
		t.Fatalf("failed transaction retained an event: %d / %v", count, err)
	}
	if _, err = store.DB.Exec("DROP TRIGGER reject_task_event"); err != nil {
		t.Fatal(err)
	}
	if err = svc.TaskUpdate(id, "completed"); err != nil {
		t.Fatalf("valid control failed: %v", err)
	}
}
