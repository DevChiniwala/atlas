package ledger

import (
	"database/sql"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// Freeze the original schema statements from 799c53e independently of the
// current writer. A schema-4 database with a lower version number alone
// cannot exercise an upgrade that adds tables.
const initialLedger = `CREATE TABLE events(sequence INTEGER PRIMARY KEY AUTOINCREMENT, idempotency_key TEXT NOT NULL UNIQUE, type TEXT NOT NULL, payload TEXT NOT NULL, recorded_at TEXT NOT NULL);
 CREATE TABLE receipts(id TEXT PRIMARY KEY, payload TEXT NOT NULL);
 CREATE TABLE approvals(policy_hash TEXT PRIMARY KEY, approved_at TEXT NOT NULL);
 CREATE TABLE facts(snapshot TEXT NOT NULL, kind TEXT NOT NULL, fingerprint TEXT NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(snapshot,kind,fingerprint));
 PRAGMA user_version=1;`
const coordinationLedger = `CREATE TABLE tasks(id TEXT PRIMARY KEY,title TEXT NOT NULL,status TEXT NOT NULL,created_at TEXT NOT NULL);
CREATE TABLE intents(id TEXT PRIMARY KEY,task_id TEXT NOT NULL REFERENCES tasks(id),agent TEXT NOT NULL,scope TEXT NOT NULL,operation TEXT NOT NULL,version INTEGER NOT NULL,base_sha TEXT NOT NULL,created_at TEXT NOT NULL);
CREATE TABLE claims(scope TEXT PRIMARY KEY,agent TEXT NOT NULL,epoch INTEGER NOT NULL,expires_ms INTEGER NOT NULL,state TEXT NOT NULL);
CREATE TABLE coordinator_clock(id INTEGER PRIMARY KEY CHECK(id=1),last_ms INTEGER NOT NULL);
INSERT INTO coordinator_clock VALUES(1,0);
PRAGMA user_version=2;`

func oldDatabase(t *testing.T, file string) *sql.DB {
	t.Helper()
	db, err := sql.Open("sqlite", file)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { db.Close() })
	return db
}
func TestLegacyLedgerContinuity(t *testing.T) {
	for _, version := range []int{1, 2} {
		t.Run(fmt.Sprintf("v%d", version), func(t *testing.T) {
			common := t.TempDir()
			dir := filepath.Join(common, "atlas")
			if err := os.Mkdir(dir, 0700); err != nil {
				t.Fatal(err)
			}
			file := filepath.Join(dir, "ledger.sqlite")
			db := oldDatabase(t, file)
			schema := initialLedger
			if version == 2 {
				schema += coordinationLedger + `
   INSERT INTO tasks VALUES('task','history','active','2025-01-01');
   INSERT INTO claims VALUES('file:a.ts','A',9,1000,'expired');
   UPDATE coordinator_clock SET last_ms=1234;
   -- Force the v3 writer to fail after it has already started creating tables.
   CREATE VIEW graph_symbols AS SELECT 1;`
			}
			if _, err := db.Exec(schema + `
    INSERT INTO events VALUES(7,'seed','integration.landed','{}','2025-01-01');
    INSERT INTO receipts VALUES('receipt','{"verdict":"NOT_VERIFIED"}');
    INSERT INTO facts VALUES('head','symbol','key','{}');`); err != nil {
				t.Fatal(err)
			}
			fingerprint := strings.Repeat("b", 64)
			if _, err := db.Exec("INSERT INTO approvals VALUES(?,?)", fingerprint, "2025-01-01"); err != nil {
				t.Fatal(err)
			}
			if err := db.Close(); err != nil {
				t.Fatal(err)
			}
			for _, open := range []func(string) (*Store, error){OpenReadOnly, OpenForPrune} {
				if s, err := open(common); err == nil {
					s.Close()
					t.Fatal("diagnostic or cleanup opened a legacy database")
				}
			}
			if version == 2 {
				if s, err := Open(common); err == nil {
					s.Close()
					t.Fatal("unexpectedly accepted conflicting v3 schema")
				}
				damaged := oldDatabase(t, file)
				var v, partial int
				if err := damaged.QueryRow("PRAGMA user_version").Scan(&v); err != nil || v != 2 {
					t.Fatal("failed step advanced the version", v, err)
				}
				if err := damaged.QueryRow("SELECT count(*) FROM sqlite_master WHERE name IN ('sessions','changesets')").Scan(&partial); err != nil || partial != 0 {
					t.Fatal("partial schema escaped rollback", partial, err)
				}
				if _, err := damaged.Exec("DROP VIEW graph_symbols"); err != nil {
					t.Fatal(err)
				}
				if err := damaged.Close(); err != nil {
					t.Fatal(err)
				}
			}
			s, err := Open(common)
			if err != nil {
				t.Fatal(err)
			}
			defer s.Close()
			var v int
			if err := s.DB.QueryRow("PRAGMA user_version").Scan(&v); err != nil || v != currentSchema {
				t.Fatal("schema", v, err)
			}
			if !s.Approved(fingerprint) {
				t.Fatal("lost prior approval")
			}
			if err := s.Event("seed", "other", nil); err != nil {
				t.Fatal(err)
			}
			if err := s.Event("next", "tool.observed", nil); err != nil {
				t.Fatal(err)
			}
			for _, q := range []string{
				"SELECT count(*) FROM events WHERE sequence=7 AND type='integration.landed' AND idempotency_key='seed'",
				"SELECT count(*) FROM events WHERE sequence>7 AND idempotency_key='next'",
				"SELECT count(*) FROM receipts WHERE id='receipt' AND json_extract(payload,'$.verdict')='NOT_VERIFIED'",
				"SELECT count(*) FROM facts WHERE snapshot='head' AND fingerprint='key'",
				"SELECT count(*) FROM sqlite_master WHERE name='graph_projections'",
			} {
				var n int
				if err = s.DB.QueryRow(q).Scan(&n); err != nil || n != 1 {
					t.Fatal(q, n, err)
				}
			}
			if version == 2 {
				var title string
				var epoch, clock int
				if err := s.DB.QueryRow("SELECT title,epoch,last_ms FROM tasks,claims,coordinator_clock WHERE tasks.id='task' AND scope='file:a.ts'").Scan(&title, &epoch, &clock); err != nil || title != "history" || epoch != 9 || clock != 1234 {
					t.Fatal("lost task or claim fencing", err)
				}
			}
			var status string
			if err := s.DB.QueryRow("PRAGMA integrity_check").Scan(&status); err != nil || status != "ok" {
				t.Fatal("integrity", status, err)
			}
		})
	}
}
