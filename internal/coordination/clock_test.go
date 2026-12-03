package coordination

import (
	"testing"
	"time"

	"github.com/DevChiniwala/atlas/internal/ledger"
)

func TestIntentUsesOneClockSnapshotAtLeaseBoundary(t *testing.T) {
	store, e := ledger.Open(t.TempDir())
	if e != nil {
		t.Fatal(e)
	}
	defer store.Close()
	instant := time.Unix(2000, 123456789).UTC()
	s := Service{Store: store, Now: func() time.Time { return instant }}
	task, e := s.Task("Clock boundary")
	if e != nil {
		t.Fatal(e)
	}
	if _, e = s.Lease("acquire", "holder", "symbol:Auth", 0, 1); e != nil {
		t.Fatal(e)
	}
	calls := 0
	s.Now = func() time.Time {
		calls++
		if calls == 1 {
			return instant
		}
		return instant.Add(2 * time.Second)
	}
	if _, e = s.Intent(task, "other", "symbol:Auth", "modify", "base"); e == nil {
		t.Fatal("second clock sample bypassed a lease active at publication time")
	}
	if calls != 1 {
		t.Fatalf("publication used %d instants", calls)
	}
	var count int
	if e = store.DB.QueryRow("SELECT count(*) FROM intents").Scan(&count); e != nil || count != 0 {
		t.Fatal("blocked intent persisted", count, e)
	}
	calls = 0
	if _, e = s.Intent(task, "holder", "symbol:Auth", "modify", "base"); e != nil {
		t.Fatal(e)
	}
	var created string
	if e = store.DB.QueryRow("SELECT created_at FROM intents").Scan(&created); e != nil {
		t.Fatal(e)
	}
	if calls != 1 || created != instant.Format(time.RFC3339Nano) {
		t.Fatal("intent timestamp inconsistent", calls, created)
	}
}

func TestLeaseEventUsesFencedClockSnapshot(t *testing.T) {
	store, e := ledger.Open(t.TempDir())
	if e != nil {
		t.Fatal(e)
	}
	defer store.Close()
	instant := time.Unix(3000, 987654321).UTC()
	calls := 0
	s := Service{Store: store, Now: func() time.Time { calls++; return instant.Add(time.Duration(calls-1) * time.Hour) }}
	claim, e := s.Lease("acquire", "agent", "file:auth.ts", 0, 30)
	if e != nil {
		t.Fatal(e)
	}
	var recorded string
	if e = store.DB.QueryRow("SELECT recorded_at FROM events WHERE type='claim.acquire'").Scan(&recorded); e != nil {
		t.Fatal(e)
	}
	if calls != 1 || recorded != instant.Format(time.RFC3339Nano) || claim.Expires != instant.UnixMilli()+30000 {
		t.Fatal("lease and event used different instants", calls, recorded, claim.Expires)
	}
}
