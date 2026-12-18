package ledger

import (
	"database/sql"
	"path/filepath"
	"strings"
	"testing"
)

func TestV4IndexMigrationIsAtomicAndKeepsLedger(t *testing.T) {
	common := t.TempDir()
	file := filepath.Join(common, "atlas", "ledger.sqlite")
	store, err := Open(common)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(store.Close)

	const seeded = "unchanged-receipt"
	if err := store.Receipt(seeded, map[string]string{"verdict": "NOT_VERIFIED"}); err != nil {
		t.Fatal(err)
	}
	if err := store.Event("v4-evidence", "verification.ended", nil); err != nil {
		t.Fatal(err)
	}
	fingerprint := strings.Repeat("f", 64)
	if err := store.Approve(fingerprint); err != nil {
		t.Fatal(err)
	}
	indexes := []string{
		"idx_graph_edges_changeset", "idx_graph_edges_from", "idx_intents_lookup", "idx_events_prune",
		"idx_sessions_task", "idx_changesets_session", "idx_changesets_receipt", "idx_tasks_status",
		"idx_decisions_changeset", "idx_sessions_lookup",
	}

	// v5 only adds indexes. Removing those indexes reconstructs the v4 layout.
	for _, name := range indexes {
		if _, err := store.DB.Exec("DROP INDEX " + name); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := store.DB.Exec("PRAGMA user_version=4"); err != nil {
		t.Fatal(err)
	}

	backup := filepath.Join(t.TempDir(), "v4-backup.sqlite")
	if _, err := store.DB.Exec("VACUUM INTO ?", backup); err != nil {
		t.Fatal(err)
	}
	// Make the final index fail after earlier DDL has run.
	if _, err := store.DB.Exec("ALTER TABLE sessions RENAME COLUMN observed_sha TO missing_observed_sha"); err != nil {
		t.Fatal(err)
	}
	store.Close()
	if broken, err := Open(common); err == nil {
		broken.Close()
		t.Fatal("v5 migration accepted a missing observed_sha column")
	}

	check := func(db *sql.DB, schema, indexCount int) {
		t.Helper()
		var want int
		if err := db.QueryRow("PRAGMA user_version").Scan(&want); err != nil || want != schema {
			t.Fatalf("schema = %d, want %d: %v", want, schema, err)
		}
		for _, name := range indexes {
			var count int
			if err := db.QueryRow("SELECT count(*) FROM sqlite_master WHERE type='index' AND name=?", name).Scan(&count); err != nil || count != indexCount {
				t.Fatalf("index %s count = %d, want %d: %v", name, count, indexCount, err)
			}
		}
		var verdict string
		if err := db.QueryRow("SELECT json_extract(payload,'$.verdict') FROM receipts WHERE id=?", seeded).Scan(&verdict); err != nil || verdict != "NOT_VERIFIED" {
			t.Fatalf("receipt changed: %q %v", verdict, err)
		}
		for _, query := range []string{
			"SELECT count(*) FROM events WHERE idempotency_key='v4-evidence'",
			"SELECT count(*) FROM approvals WHERE policy_hash='" + fingerprint + "'",
		} {
			var count int
			if err := db.QueryRow(query).Scan(&count); err != nil || count != 1 {
				t.Fatalf("v4 ledger data changed: count=%d, err=%v", count, err)
			}
		}
	}

	before := oldDatabase(t, file)
	check(before, 4, 0)
	if _, err := before.Exec("ALTER TABLE sessions RENAME COLUMN missing_observed_sha TO observed_sha"); err != nil {
		t.Fatal(err)
	}
	if err := before.Close(); err != nil {
		t.Fatal(err)
	}

	for _, open := range []func(string) (*Store, error){OpenReadOnly, OpenForPrune} {
		compatible, err := open(common)
		if err != nil {
			t.Fatal(err)
		}
		check(compatible.DB, 4, 0)
		compatible.Close()
	}

	migrated, err := Open(common)
	if err != nil {
		t.Fatal(err)
	}
	defer migrated.Close()
	check(migrated.DB, 5, 1)

	saved := oldDatabase(t, backup)
	check(saved, 4, 0)
}
