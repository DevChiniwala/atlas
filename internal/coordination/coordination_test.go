package coordination

import (
	"github.com/DevChiniwala/atlas/internal/ledger"
	"testing"
	"time"
)

func TestLeaseFencingAndRollback(t *testing.T) {
	db, e := ledger.Open(t.TempDir())
	if e != nil {
		t.Fatal(e)
	}
	defer db.Close()
	now := time.Unix(1000, 0)
	s := Service{db, func() time.Time { return now }}
	a, e := s.Lease("acquire", "a", "symbol:Auth", 0, 2)
	if e != nil {
		t.Fatal(e)
	}
	if _, e = s.Lease("acquire", "b", "symbol:Auth", 0, 2); e == nil {
		t.Fatal("double holder")
	}
	now = now.Add(3 * time.Second)
	b, e := s.Lease("acquire", "b", "symbol:Auth", 0, 2)
	if e != nil || b.Epoch <= a.Epoch {
		t.Fatal(e, b)
	}
	if _, e = s.Lease("renew", "a", "symbol:Auth", a.Epoch, 2); e == nil {
		t.Fatal("stale holder renewed")
	}
	now = now.Add(-time.Second)
	if _, e = s.Lease("renew", "b", "symbol:Auth", b.Epoch, 2); e == nil {
		t.Fatal("clock rollback accepted")
	}
	now = now.Add(2 * time.Second)
	if _, e = s.Lease("renew", "b", "symbol:Auth", b.Epoch, 2); e == nil {
		t.Fatal("fenced epoch revived")
	}
}
func TestIntentVersion(t *testing.T) {
	db, e := ledger.Open(t.TempDir())
	if e != nil {
		t.Fatal(e)
	}
	defer db.Close()
	s := Service{Store: db}
	id, e := s.Task("Update auth")
	if e != nil {
		t.Fatal(e)
	}
	for range 2 {
		if _, e = s.Intent(id, "a", "symbol:Auth", "modify", "sha"); e != nil {
			t.Fatal(e)
		}
	}
	var v int
	db.DB.QueryRow("SELECT max(version) FROM intents").Scan(&v)
	if v != 2 {
		t.Fatal(v)
	}
}
