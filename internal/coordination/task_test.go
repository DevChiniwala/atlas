package coordination

import (
	"github.com/DevChiniwala/atlas/internal/ledger"
	"testing"
)

func TestTaskStateTransitions(t *testing.T) {
	db, e := ledger.Open(t.TempDir())
	if e != nil {
		t.Fatal(e)
	}
	defer db.Close()
	s := Service{Store: db}

	id, e := s.Task("test task")
	if e != nil {
		t.Fatal(e)
	}

	// open -> in_progress
	if e = s.TaskUpdate(id, "in_progress"); e != nil {
		t.Fatal("open -> in_progress should succeed:", e)
	}

	// in_progress -> completed
	if e = s.TaskUpdate(id, "completed"); e != nil {
		t.Fatal("in_progress -> completed should succeed:", e)
	}

	// completed is terminal — cannot go to in_progress
	if e = s.TaskUpdate(id, "in_progress"); e == nil {
		t.Fatal("completed -> in_progress should fail")
	}
}

func TestTaskStateTransitionFailed(t *testing.T) {
	db, e := ledger.Open(t.TempDir())
	if e != nil {
		t.Fatal(e)
	}
	defer db.Close()
	s := Service{Store: db}

	id, e := s.Task("failing task")
	if e != nil {
		t.Fatal(e)
	}

	// open -> failed
	if e = s.TaskUpdate(id, "failed"); e != nil {
		t.Fatal("open -> failed should succeed:", e)
	}

	// failed -> open (retry)
	if e = s.TaskUpdate(id, "open"); e != nil {
		t.Fatal("failed -> open should succeed:", e)
	}
}

func TestTaskUpdateNotFound(t *testing.T) {
	db, e := ledger.Open(t.TempDir())
	if e != nil {
		t.Fatal(e)
	}
	defer db.Close()
	s := Service{Store: db}

	if e = s.TaskUpdate("nonexistent", "completed"); e == nil {
		t.Fatal("update nonexistent task should fail")
	}
}

func TestTaskInvalidTransition(t *testing.T) {
	db, e := ledger.Open(t.TempDir())
	if e != nil {
		t.Fatal(e)
	}
	defer db.Close()
	s := Service{Store: db}

	id, e := s.Task("guarded task")
	if e != nil {
		t.Fatal(e)
	}

	// open -> completed directly
	if e = s.TaskUpdate(id, "completed"); e != nil {
		t.Fatal("open -> completed should succeed:", e)
	}

	// completed -> failed not allowed
	if e = s.TaskUpdate(id, "failed"); e == nil {
		t.Fatal("completed -> failed should be forbidden")
	}
}
