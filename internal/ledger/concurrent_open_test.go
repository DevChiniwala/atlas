package ledger

import (
	"os"
	"path/filepath"
	"sync"
	"testing"
)

// Hooks, the dashboard and CLI commands can open a new or older ledger at the
// same moment. Every open must succeed and each migration must apply once.
func TestConcurrentOpensMigrateOnce(t *testing.T) {
	openAll := func(t *testing.T, common string) {
		t.Helper()
		const openers = 4
		start := make(chan struct{})
		errs := make(chan error, openers)
		var wg sync.WaitGroup
		for i := 0; i < openers; i++ {
			wg.Add(1)
			go func() {
				defer wg.Done()
				<-start
				s, err := Open(common)
				if err == nil {
					s.Close()
				}
				errs <- err
			}()
		}
		close(start)
		wg.Wait()
		close(errs)
		for err := range errs {
			if err != nil {
				t.Fatalf("concurrent open failed: %v", err)
			}
		}
		s, err := OpenReadOnly(common)
		if err != nil {
			t.Fatalf("ledger not left at the current schema: %v", err)
		}
		s.Close()
	}
	t.Run("new", func(t *testing.T) {
		for round := 0; round < 10; round++ {
			openAll(t, t.TempDir())
		}
	})
	t.Run("upgrade", func(t *testing.T) {
		for round := 0; round < 5; round++ {
			common := t.TempDir()
			dir := filepath.Join(common, "atlas")
			if err := os.Mkdir(dir, 0700); err != nil {
				t.Fatal(err)
			}
			db := oldDatabase(t, filepath.Join(dir, "ledger.sqlite"))
			if _, err := db.Exec(initialLedger + `INSERT INTO events VALUES(7,'seed','integration.landed','{}','2025-01-01');`); err != nil {
				t.Fatal(err)
			}
			if err := db.Close(); err != nil {
				t.Fatal(err)
			}
			openAll(t, common)
			s, err := OpenReadOnly(common)
			if err != nil {
				t.Fatal(err)
			}
			var seeded int
			err = s.DB.QueryRow("SELECT count(*) FROM events WHERE idempotency_key='seed'").Scan(&seeded)
			s.Close()
			if err != nil || seeded != 1 {
				t.Fatalf("upgrade lost history: %d, %v", seeded, err)
			}
		}
	})
}

func TestLedgerSettingsSurviveConnectionReplacement(t *testing.T) {
	s, err := Open(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	s.DB.SetMaxIdleConns(0)
	for pragma, want := range map[string]int{"busy_timeout": 5000, "foreign_keys": 1} {
		var actual int
		if err := s.DB.QueryRow("PRAGMA " + pragma).Scan(&actual); err != nil || actual != want {
			t.Fatalf("%s = %d, want %d (%v)", pragma, actual, want, err)
		}
	}
}
