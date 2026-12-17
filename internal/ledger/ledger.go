package ledger

import (
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"errors"
	_ "modernc.org/sqlite"
	"os"
	"path/filepath"
	"time"
)

type Store struct{ DB *sql.DB }

// HashChecked fingerprints the JSON encoding without exposing marshal errors,
// which may contain source data or a custom marshaler's private error text.
func HashChecked(v any) (string, error) {
	b, e := json.Marshal(v)
	if e != nil {
		return "", errors.New("cannot fingerprint value: invalid JSON encoding")
	}
	s := sha256.Sum256(b)
	return hex.EncodeToString(s[:]), nil
}

// Hash preserves existing hashes for JSON-encodable values. An empty result is
// invalid, never a fingerprint. Generic persistence must use HashChecked.
func Hash(v any) string {
	hash, _ := HashChecked(v)
	return hash
}

func ValidHash(hash string) bool {
	if len(hash) != 64 {
		return false
	}
	for _, c := range hash {
		if !(c >= '0' && c <= '9' || c >= 'a' && c <= 'f') {
			return false
		}
	}
	return true
}
func Open(common string) (*Store, error) {
	dir := filepath.Join(common, "atlas")
	if e := os.MkdirAll(dir, 0700); e != nil {
		return nil, e
	}
	db, e := sql.Open("sqlite", filepath.Join(dir, "ledger.sqlite"))
	if e != nil {
		return nil, e
	}
	db.SetMaxOpenConns(1)
	s := &Store{db}
	fail := func(e error) (*Store, error) { db.Close(); return nil, e }
	if _, e = db.Exec("PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;"); e != nil {
		return fail(e)
	}
	var version int
	if e = db.QueryRow("PRAGMA user_version").Scan(&version); e != nil {
		return fail(e)
	}
	if version > 5 {
		return fail(errors.New("ledger schema is newer than this binary"))
	}
	if version == 0 {
		tx, e := db.Begin()
		if e != nil {
			return fail(e)
		}
		_, e = tx.Exec(`CREATE TABLE events(sequence INTEGER PRIMARY KEY AUTOINCREMENT, idempotency_key TEXT NOT NULL UNIQUE, type TEXT NOT NULL, payload TEXT NOT NULL, recorded_at TEXT NOT NULL);
 CREATE TABLE receipts(id TEXT PRIMARY KEY, payload TEXT NOT NULL);
 CREATE TABLE approvals(policy_hash TEXT PRIMARY KEY, approved_at TEXT NOT NULL);
 CREATE TABLE facts(snapshot TEXT NOT NULL, kind TEXT NOT NULL, fingerprint TEXT NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(snapshot,kind,fingerprint));
 PRAGMA user_version=1;`)
		if e != nil {
			tx.Rollback()
			return fail(e)
		}
		if e = tx.Commit(); e != nil {
			return fail(e)
		}
	}
	if version < 2 {
		tx, e := db.Begin()
		if e != nil {
			return fail(e)
		}
		_, e = tx.Exec(`CREATE TABLE tasks(id TEXT PRIMARY KEY,title TEXT NOT NULL,status TEXT NOT NULL,created_at TEXT NOT NULL);
CREATE TABLE intents(id TEXT PRIMARY KEY,task_id TEXT NOT NULL REFERENCES tasks(id),agent TEXT NOT NULL,scope TEXT NOT NULL,operation TEXT NOT NULL,version INTEGER NOT NULL,base_sha TEXT NOT NULL,created_at TEXT NOT NULL);
CREATE TABLE claims(scope TEXT PRIMARY KEY,agent TEXT NOT NULL,epoch INTEGER NOT NULL,expires_ms INTEGER NOT NULL,state TEXT NOT NULL);
CREATE TABLE coordinator_clock(id INTEGER PRIMARY KEY CHECK(id=1),last_ms INTEGER NOT NULL);
INSERT INTO coordinator_clock VALUES(1,0);
PRAGMA user_version=2;`)
		if e != nil {
			tx.Rollback()
			return fail(e)
		}
		if e = tx.Commit(); e != nil {
			return fail(e)
		}
	}
	if version < 3 {
		tx, e := db.Begin()
		if e != nil {
			return fail(e)
		}
		_, e = tx.Exec(`CREATE TABLE sessions(
  id TEXT PRIMARY KEY,
  agent TEXT NOT NULL,
  repo TEXT NOT NULL,
  task_id TEXT REFERENCES tasks(id),
  worktree TEXT NOT NULL,
  branch_ref TEXT NOT NULL,
  base_sha TEXT NOT NULL,
  started_at TEXT NOT NULL,
  ended_at TEXT,
  status TEXT NOT NULL DEFAULT 'active'
);
CREATE TABLE changesets(
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES sessions(id),
  receipt_id TEXT REFERENCES receipts(id),
  base_sha TEXT NOT NULL,
  head_sha TEXT NOT NULL,
  candidate_sha TEXT NOT NULL,
  analyzer_version TEXT NOT NULL,
  content_fingerprint TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE graph_symbols(
  id TEXT PRIMARY KEY,
  changeset_id TEXT NOT NULL REFERENCES changesets(id),
  snapshot TEXT NOT NULL,
  path TEXT NOT NULL,
  qualified_name TEXT NOT NULL,
  kind TEXT NOT NULL,
  signature_hash TEXT NOT NULL,
  source_line INTEGER,
  source_column INTEGER
);
CREATE INDEX idx_graph_symbols_contract ON graph_symbols(path, qualified_name);
CREATE INDEX idx_graph_symbols_changeset ON graph_symbols(changeset_id);
CREATE TABLE graph_edges(
  id TEXT PRIMARY KEY,
  changeset_id TEXT NOT NULL REFERENCES changesets(id),
  from_symbol_id TEXT NOT NULL REFERENCES graph_symbols(id),
  to_symbol_id TEXT NOT NULL REFERENCES graph_symbols(id),
  edge_kind TEXT NOT NULL,
  confidence TEXT NOT NULL
);
CREATE INDEX idx_graph_edges_to ON graph_edges(to_symbol_id);
CREATE TABLE decisions(
  id TEXT PRIMARY KEY,
  receipt_id TEXT NOT NULL REFERENCES receipts(id),
  changeset_id TEXT NOT NULL REFERENCES changesets(id),
  contract_path TEXT NOT NULL,
  contract_name TEXT NOT NULL,
  contract_signature_hash TEXT NOT NULL,
  assessment TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL,
  superseded_by TEXT
);
CREATE INDEX idx_decisions_contract ON decisions(contract_path, contract_name);
CREATE INDEX idx_decisions_receipt ON decisions(receipt_id);
PRAGMA user_version=3;`)
		if e != nil {
			tx.Rollback()
			return fail(e)
		}
		if e = tx.Commit(); e != nil {
			return fail(e)
		}
	}
	if version < 4 {
		tx, e := db.Begin()
		if e != nil {
			return fail(e)
		}
		_, e = tx.Exec(`ALTER TABLE sessions ADD COLUMN observed_sha TEXT NOT NULL DEFAULT '';
ALTER TABLE graph_symbols ADD COLUMN commit_sha TEXT NOT NULL DEFAULT '';
ALTER TABLE graph_symbols ADD COLUMN analyzer_version TEXT NOT NULL DEFAULT '';
ALTER TABLE graph_edges ADD COLUMN source_sha TEXT NOT NULL DEFAULT '';
ALTER TABLE graph_edges ADD COLUMN analyzer_version TEXT NOT NULL DEFAULT '';
CREATE TABLE graph_projections(receipt_id TEXT PRIMARY KEY REFERENCES receipts(id),projected_at TEXT NOT NULL);
PRAGMA user_version=4;`)
		if e != nil {
			tx.Rollback()
			return fail(e)
		}
		if e = tx.Commit(); e != nil {
			return fail(e)
		}
	}
	if version < 5 {
		tx, e := db.Begin()
		if e != nil {
			return fail(e)
		}
		_, e = tx.Exec(`CREATE INDEX IF NOT EXISTS idx_graph_edges_changeset ON graph_edges(changeset_id);
CREATE INDEX IF NOT EXISTS idx_graph_edges_from ON graph_edges(from_symbol_id);
CREATE INDEX IF NOT EXISTS idx_intents_lookup ON intents(task_id, agent, scope, version);
CREATE INDEX IF NOT EXISTS idx_events_prune ON events(type, recorded_at);
CREATE INDEX IF NOT EXISTS idx_sessions_task ON sessions(task_id);
CREATE INDEX IF NOT EXISTS idx_changesets_session ON changesets(session_id);
CREATE INDEX IF NOT EXISTS idx_changesets_receipt ON changesets(receipt_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_decisions_changeset ON decisions(changeset_id);
CREATE INDEX IF NOT EXISTS idx_sessions_lookup ON sessions(repo, branch_ref, observed_sha);
PRAGMA user_version=5;`)
		if e != nil {
			tx.Rollback()
			return fail(e)
		}
		if e = tx.Commit(); e != nil {
			return fail(e)
		}
	}
	return s, nil
}
func (s *Store) Close() { s.DB.Close() }
func (s *Store) Event(key, kind string, payload any) error {
	b, e := json.Marshal(payload)
	if e != nil {
		return e
	}
	if len(b) > 8<<20 {
		return errors.New("event exceeds 8 MiB")
	}
	_, e = s.DB.Exec("INSERT INTO events(idempotency_key,type,payload,recorded_at) VALUES(?,?,?,?) ON CONFLICT(idempotency_key) DO NOTHING", key, kind, string(b), time.Now().UTC().Format(time.RFC3339Nano))
	return e
}
func (s *Store) Approve(hash string) error {
	if !ValidHash(hash) {
		return errors.New("approval requires a lowercase SHA256 fingerprint")
	}
	_, e := s.DB.Exec("INSERT OR IGNORE INTO approvals VALUES(?,?)", hash, time.Now().UTC().Format(time.RFC3339Nano))
	return e
}
func (s *Store) Approved(hash string) bool {
	if !ValidHash(hash) {
		return false
	}
	var n int
	return s.DB.QueryRow("SELECT 1 FROM approvals WHERE policy_hash=?", hash).Scan(&n) == nil
}
func (s *Store) Receipt(id string, v any) error {
	return s.ReceiptWith(id, v, nil)
}

// ReceiptWith atomically records the receipt, event and derived projections.
// The callback must use this transaction, never open another Store transaction.
func (s *Store) ReceiptWith(id string, v any, project func(*sql.Tx) error) error {
	b, e := json.Marshal(v)
	if e != nil {
		return e
	}
	tx, e := s.DB.Begin()
	if e != nil {
		return e
	}
	defer tx.Rollback()
	if _, e = tx.Exec("INSERT INTO receipts VALUES(?,?)", id, string(b)); e != nil {
		return e
	}
	if _, e = tx.Exec("INSERT INTO events(idempotency_key,type,payload,recorded_at) VALUES(?,?,?,?)", id, "verification.completed", string(b), time.Now().UTC().Format(time.RFC3339Nano)); e != nil {
		return e
	}
	if project != nil {
		if e = project(tx); e != nil {
			return e
		}
	}
	return tx.Commit()
}
func (s *Store) ReadReceipt(id string, v any) error {
	var b string
	if e := s.DB.QueryRow("SELECT payload FROM receipts WHERE id=?", id).Scan(&b); e != nil {
		return e
	}
	return json.Unmarshal([]byte(b), v)
}
func (s *Store) Facts(snapshot, kind string, items []json.RawMessage) error {
	tx, e := s.DB.Begin()
	if e != nil {
		return e
	}
	defer tx.Rollback()
	for _, item := range items {
		if !json.Valid(item) {
			return errors.New("fact must contain valid JSON")
		}
		fingerprint, e := HashChecked(item)
		if e != nil {
			return e
		}
		if _, e = tx.Exec("INSERT OR IGNORE INTO facts VALUES(?,?,?,?)", snapshot, kind, fingerprint, string(item)); e != nil {
			return e
		}
	}
	return tx.Commit()
}

type PruneResult struct {
	Events int64 `json:"events_deleted"`
	Facts  int64 `json:"facts_deleted"`
}

func (s *Store) Prune(olderThan time.Time) (PruneResult, error) {
	var r PruneResult
	cutoff := olderThan.UTC().Format(time.RFC3339Nano)
	tx, e := s.DB.Begin()
	if e != nil {
		return r, e
	}
	defer tx.Rollback()
	res, e := tx.Exec("DELETE FROM events WHERE recorded_at < ? AND type NOT IN ('integration.landed','verification.completed','recovery.requested','recovery.completed')", cutoff)
	if e != nil {
		return r, e
	}
	r.Events, _ = res.RowsAffected()
	res, e = tx.Exec(`DELETE FROM facts WHERE snapshot NOT IN (
		SELECT DISTINCT json_extract(payload,'$.report.candidate_tree_oid') FROM receipts
		WHERE json_extract(payload,'$.report.candidate_tree_oid') IS NOT NULL
	) AND snapshot NOT IN (
		SELECT DISTINCT json_extract(payload,'$.report.base_sha') FROM receipts
		WHERE json_extract(payload,'$.report.base_sha') IS NOT NULL
	) AND snapshot NOT IN (
		SELECT DISTINCT inputs.value FROM receipts,
		json_each(receipts.payload,'$.report.input_shas') AS inputs
		WHERE inputs.type = 'text'
	)`)
	if e != nil {
		return PruneResult{}, e
	}
	r.Facts, _ = res.RowsAffected()
	if e = tx.Commit(); e != nil {
		return PruneResult{}, e
	}
	return r, nil
}
