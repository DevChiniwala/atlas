package coordination

import (
	"sync"
	"testing"
	"time"

	"github.com/DevChiniwala/atlas/internal/ledger"
)

// Separate stores behave like separate CLI or hook processes. A transaction
// that reads before it writes cannot wait for the write lock, so each write
// path must take it first and let busy_timeout serialize the writers.
func TestWritesFromSeparateProcessesWaitForTheLock(t *testing.T) {
	dir := t.TempDir()
	seed, err := ledger.Open(dir)
	if err != nil {
		t.Fatal(err)
	}
	shared, err := (Service{Store: seed}).Task("shared")
	if err != nil {
		t.Fatal(err)
	}
	const workers, each = 4, 25
	tasks := make([]string, workers*each)
	for i := range tasks {
		if tasks[i], err = (Service{Store: seed}).Task("task"); err != nil {
			t.Fatal(err)
		}
	}
	seed.Close()
	stores := make([]*ledger.Store, workers)
	for w := range stores {
		if stores[w], err = ledger.Open(dir); err != nil {
			t.Fatal(err)
		}
		defer stores[w].Close()
	}
	var wg sync.WaitGroup
	errs := make(chan error, 2*workers*each)
	for w := 0; w < workers; w++ {
		wg.Add(1)
		go func(w int) {
			defer wg.Done()
			s := Service{Store: stores[w]}
			for i := 0; i < each; i++ {
				_, e := s.Intent(shared, "agent-"+string(rune('a'+w)), "symbol:Shared", "modify", "base")
				errs <- e
				errs <- s.TaskUpdate(tasks[w*each+i], "in_progress")
			}
		}(w)
	}
	wg.Wait()
	close(errs)
	for e := range errs {
		if e != nil {
			t.Fatalf("concurrent coordination write failed: %v", e)
		}
	}
	var intents, started int
	if err = stores[0].DB.QueryRow("SELECT count(*) FROM intents").Scan(&intents); err != nil || intents != workers*each {
		t.Fatalf("intents: %d, %v", intents, err)
	}
	if err = stores[0].DB.QueryRow("SELECT count(*) FROM tasks WHERE status='in_progress'").Scan(&started); err != nil || started != workers*each {
		t.Fatalf("started tasks: %d, %v", started, err)
	}
}

// Work in progress is active work: its intents must still be compared.
func TestIntentRisksIncludeTasksInProgress(t *testing.T) {
	db, err := ledger.Open(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	s := Service{Store: db}
	left, _ := s.Task("provider")
	right, _ := s.Task("consumer")
	for task, agent := range map[string]string{left: "agent-a", right: "agent-b"} {
		if _, err = s.Intent(task, agent, "symbol:AuthResponse", "modify", "base"); err != nil {
			t.Fatal(err)
		}
	}
	count := func() int {
		risks, err := s.Risks()
		if err != nil {
			t.Fatal(err)
		}
		return len(risks)
	}
	if got := count(); got != 1 {
		t.Fatalf("open tasks: %d risks", got)
	}
	for _, task := range []string{left, right} {
		if err = s.TaskUpdate(task, "in_progress"); err != nil {
			t.Fatal(err)
		}
	}
	if got := count(); got != 1 {
		t.Fatalf("tasks in progress: %d risks", got)
	}
	if err = s.TaskUpdate(left, "completed"); err != nil {
		t.Fatal(err)
	}
	if got := count(); got != 0 {
		t.Fatalf("a completed task still contributes: %d risks", got)
	}
}

// A duplicated renew (for example a repeated hook) at the same instant is the
// same state transition, not a failure for the valid holder.
func TestRepeatedRenewAtTheSameInstantIsIdempotent(t *testing.T) {
	db, err := ledger.Open(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	now := time.Unix(5000, 0)
	s := Service{Store: db, Now: func() time.Time { return now }}
	claim, err := s.Lease("acquire", "agent", "symbol:Auth", 0, 30)
	if err != nil {
		t.Fatal(err)
	}
	now = now.Add(time.Second)
	first, err := s.Lease("renew", "agent", "symbol:Auth", claim.Epoch, 30)
	if err != nil {
		t.Fatal(err)
	}
	second, err := s.Lease("renew", "agent", "symbol:Auth", claim.Epoch, 30)
	if err != nil {
		t.Fatalf("repeated renew by the holder failed: %v", err)
	}
	if second != first {
		t.Fatalf("repeated renew changed the claim: %+v != %+v", second, first)
	}
	var renewals int
	if err = db.DB.QueryRow("SELECT count(*) FROM events WHERE type='claim.renew'").Scan(&renewals); err != nil || renewals != 1 {
		t.Fatalf("duplicate renew recorded %d events (%v)", renewals, err)
	}
	// A later renew is a new transition and is recorded.
	now = now.Add(time.Millisecond)
	if _, err = s.Lease("renew", "agent", "symbol:Auth", claim.Epoch, 30); err != nil {
		t.Fatal(err)
	}
	if err = db.DB.QueryRow("SELECT count(*) FROM events WHERE type='claim.renew'").Scan(&renewals); err != nil || renewals != 2 {
		t.Fatalf("later renew: %d events (%v)", renewals, err)
	}
}

func TestIntentSamplesLeaseClockUnderWriteLock(t *testing.T) {
	dir := t.TempDir()
	store, err := ledger.Open(dir)
	if err != nil {
		t.Fatal(err)
	}
	defer store.Close()
	probe, err := ledger.Open(dir)
	if err != nil {
		t.Fatal(err)
	}
	defer probe.Close()
	conn, err := probe.DB.Conn(t.Context())
	if err != nil {
		t.Fatal(err)
	}
	defer conn.Close()
	if _, err := conn.ExecContext(t.Context(), "PRAGMA busy_timeout=0"); err != nil {
		t.Fatal(err)
	}
	s := Service{Store: store}
	task, err := s.Task("contract")
	if err != nil {
		t.Fatal(err)
	}
	var probeErr error
	s.Now = func() time.Time {
		_, probeErr = conn.ExecContext(t.Context(), "UPDATE coordinator_clock SET last_ms=last_ms WHERE id=1")
		return time.Unix(5000, 0)
	}
	if _, err := s.Intent(task, "consumer", "symbol:Auth", "modify", "base"); err != nil {
		t.Fatal(err)
	}
	if probeErr == nil {
		t.Fatal("intent sampled the lease clock before acquiring the write lock")
	}
}
