package ledger

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"errors"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"time"

	"modernc.org/sqlite"
	sqlite3 "modernc.org/sqlite/lib"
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

const currentSchema = 5

// Schema 5 adds indexes only, so schema 4 supports the same read and prune queries.
const oldestCompatibleSchema = 4

func Open(common string) (*Store, error) {
	return openLedger(common, "rwc")
}

// OpenReadOnly never creates a database or migrates schema. A WAL reader
// may still need SQLite's shared memory and WAL sidecars.
func OpenReadOnly(common string) (*Store, error) {
	return openLedger(common, "ro")
}

// OpenForPrune opens only an existing compatible database and never migrates it.
func OpenForPrune(common string) (*Store, error) {
	return openLedger(common, "rw")
}

func openLedger(common, mode string) (*Store, error) {
	dir, err := filepath.Abs(filepath.Join(common, "atlas"))
	if err != nil {
		return nil, err
	}
	if mode == "rwc" {
		if err := os.MkdirAll(dir, 0700); err != nil {
			return nil, err
		}
	}
	info, err := os.Lstat(dir)
	if err != nil {
		return nil, err
	}
	if !info.IsDir() || info.Mode()&os.ModeSymlink != 0 {
		return nil, errors.New("invalid local state directory")
	}
	file := filepath.Join(dir, "ledger.sqlite")
	info, err = os.Lstat(file)
	if err == nil && !info.Mode().IsRegular() {
		return nil, errors.New("invalid ledger file")
	}
	if err != nil && (mode != "rwc" || !errors.Is(err, os.ErrNotExist)) {
		return nil, err
	}

	// Escape ?, # and % in real repository paths before adding SQLite options.
	name := filepath.ToSlash(file)
	if !strings.HasPrefix(name, "/") {
		name = "/" + name
	}
	// Apply connection-local settings whenever database/sql opens a connection.
	options := url.Values{"mode": {mode}, "_pragma": {"busy_timeout=5000", "foreign_keys=ON"}}
	uri := url.URL{Scheme: "file", Path: name, RawQuery: options.Encode()}
	db, e := sql.Open("sqlite", uri.String())
	if e != nil {
		return nil, e
	}
	db.SetMaxOpenConns(1)
	s := &Store{db}
	fail := func(e error) (*Store, error) { db.Close(); return nil, e }
	var version int
	if e = db.QueryRow("PRAGMA user_version").Scan(&version); e != nil {
		return fail(e)
	}
	if version > currentSchema {
		return fail(errors.New("ledger schema is newer than this binary"))
	}
	if mode != "rwc" {
		if version < oldestCompatibleSchema {
			return fail(errors.New("ledger schema needs migration before use"))
		}
		return s, nil
	}
	if e = enableWAL(db); e != nil {
		return fail(e)
	}
	if version == 0 {
		if e = migrate(db, 1, `CREATE TABLE events(sequence INTEGER PRIMARY KEY AUTOINCREMENT, idempotency_key TEXT NOT NULL UNIQUE, type TEXT NOT NULL, payload TEXT NOT NULL, recorded_at TEXT NOT NULL);
 CREATE TABLE receipts(id TEXT PRIMARY KEY, payload TEXT NOT NULL);
 CREATE TABLE approvals(policy_hash TEXT PRIMARY KEY, approved_at TEXT NOT NULL);
 CREATE TABLE facts(snapshot TEXT NOT NULL, kind TEXT NOT NULL, fingerprint TEXT NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(snapshot,kind,fingerprint));
 PRAGMA user_version=1;`); e != nil {
			return fail(e)
		}
	}
	if version < 2 {
		if e = migrate(db, 2, `CREATE TABLE tasks(id TEXT PRIMARY KEY,title TEXT NOT NULL,status TEXT NOT NULL,created_at TEXT NOT NULL);
CREATE TABLE intents(id TEXT PRIMARY KEY,task_id TEXT NOT NULL REFERENCES tasks(id),agent TEXT NOT NULL,scope TEXT NOT NULL,operation TEXT NOT NULL,version INTEGER NOT NULL,base_sha TEXT NOT NULL,created_at TEXT NOT NULL);
CREATE TABLE claims(scope TEXT PRIMARY KEY,agent TEXT NOT NULL,epoch INTEGER NOT NULL,expires_ms INTEGER NOT NULL,state TEXT NOT NULL);
CREATE TABLE coordinator_clock(id INTEGER PRIMARY KEY CHECK(id=1),last_ms INTEGER NOT NULL);
INSERT INTO coordinator_clock VALUES(1,0);
PRAGMA user_version=2;`); e != nil {
			return fail(e)
		}
	}
	if version < 3 {
		if e = migrate(db, 3, `CREATE TABLE sessions(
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
PRAGMA user_version=3;`); e != nil {
			return fail(e)
		}
	}
	if version < 4 {
		if e = migrate(db, 4, `ALTER TABLE sessions ADD COLUMN observed_sha TEXT NOT NULL DEFAULT '';
ALTER TABLE graph_symbols ADD COLUMN commit_sha TEXT NOT NULL DEFAULT '';
ALTER TABLE graph_symbols ADD COLUMN analyzer_version TEXT NOT NULL DEFAULT '';
ALTER TABLE graph_edges ADD COLUMN source_sha TEXT NOT NULL DEFAULT '';
ALTER TABLE graph_edges ADD COLUMN analyzer_version TEXT NOT NULL DEFAULT '';
CREATE TABLE graph_projections(receipt_id TEXT PRIMARY KEY REFERENCES receipts(id),projected_at TEXT NOT NULL);
PRAGMA user_version=4;`); e != nil {
			return fail(e)
		}
	}
	if version < 5 {
		if e = migrate(db, 5, `CREATE INDEX IF NOT EXISTS idx_graph_edges_changeset ON graph_edges(changeset_id);
CREATE INDEX IF NOT EXISTS idx_graph_edges_from ON graph_edges(from_symbol_id);
CREATE INDEX IF NOT EXISTS idx_intents_lookup ON intents(task_id, agent, scope, version);
CREATE INDEX IF NOT EXISTS idx_events_prune ON events(type, recorded_at);
CREATE INDEX IF NOT EXISTS idx_sessions_task ON sessions(task_id);
CREATE INDEX IF NOT EXISTS idx_changesets_session ON changesets(session_id);
CREATE INDEX IF NOT EXISTS idx_changesets_receipt ON changesets(receipt_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_decisions_changeset ON decisions(changeset_id);
CREATE INDEX IF NOT EXISTS idx_sessions_lookup ON sessions(repo, branch_ref, observed_sha);
PRAGMA user_version=5;`); e != nil {
			return fail(e)
		}
	}
	return s, nil
}

// Switching a new database to WAL needs exclusive access, which busy_timeout
// does not wait for. Retry briefly while another process opens the ledger.
func enableWAL(db *sql.DB) error {
	deadline := time.Now().Add(5 * time.Second)
	for {
		_, e := db.Exec("PRAGMA journal_mode=WAL")
		if e == nil || !busy(e) || time.Now().After(deadline) {
			return e
		}
		time.Sleep(20 * time.Millisecond)
	}
}

func busy(e error) bool {
	var se *sqlite.Error
	return errors.As(e, &se) && se.Code()&0xff == sqlite3.SQLITE_BUSY
}

// migrate applies one schema step under the write lock and re-reads the
// version there, so a process that loses a race with a concurrent open skips
// a step that was already applied. BEGIN IMMEDIATE waits under busy_timeout.
func migrate(db *sql.DB, target int, statements string) error {
	ctx := context.Background()
	conn, e := db.Conn(ctx)
	if e != nil {
		return e
	}
	defer conn.Close()
	if _, e = conn.ExecContext(ctx, "BEGIN IMMEDIATE"); e != nil {
		return e
	}
	var version int
	if e = conn.QueryRowContext(ctx, "PRAGMA user_version").Scan(&version); e == nil && version < target {
		_, e = conn.ExecContext(ctx, statements)
	}
	if e == nil {
		_, e = conn.ExecContext(ctx, "COMMIT")
	}
	if e != nil {
		conn.ExecContext(ctx, "ROLLBACK")
	}
	return e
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

// LookupApproval distinguishes an absent approval from an unreadable ledger.
func (s *Store) LookupApproval(hash string) (bool, error) {
	if !ValidHash(hash) {
		return false, errors.New("invalid policy fingerprint")
	}
	var n int
	err := s.DB.QueryRow("SELECT 1 FROM approvals WHERE policy_hash=?", hash).Scan(&n)
	if errors.Is(err, sql.ErrNoRows) {
		return false, nil
	}
	return err == nil, err
}
func (s *Store) Approved(hash string) bool {
	approved, err := s.LookupApproval(hash)
	return err == nil && approved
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

// These are the same predicates for preview and apply. Receipt inputs and the
// landing journal are necessary even after an interrupted verification or ref update.
const eligibleEvents = `unixepoch(recorded_at) < ?
 AND type NOT IN ('integration.landing','integration.landed','integration.reconciled',
                  'verification.completed','recovery.requested','recovery.completed','retention.pruned')`

const orphanFacts = `snapshot NOT IN (
		SELECT DISTINCT json_extract(payload,'$.report.candidate_tree_oid') FROM receipts
		WHERE json_extract(payload,'$.report.candidate_tree_oid') IS NOT NULL
	) AND snapshot NOT IN (
		SELECT DISTINCT json_extract(payload,'$.report.base_sha') FROM receipts
		WHERE json_extract(payload,'$.report.base_sha') IS NOT NULL
	) AND snapshot NOT IN (
		SELECT DISTINCT inputs.value FROM receipts,
		json_each(receipts.payload,'$.report.input_shas') AS inputs
		WHERE inputs.type = 'text'
	)`

type PrunePreview struct {
	Events int64 `json:"events"`
	Facts  int64 `json:"unreferenced_facts"`
}

// PreviewPrune counts both sets in a single read snapshot without issuing a DELETE.
func (s *Store) PreviewPrune(olderThan time.Time) (PrunePreview, error) {
	var p PrunePreview
	err := s.DB.QueryRow(`SELECT
	 (SELECT count(*) FROM events WHERE `+eligibleEvents+`),
	 (SELECT count(*) FROM facts WHERE `+orphanFacts+`)`, olderThan.Unix()).Scan(&p.Events, &p.Facts)
	if err != nil {
		return PrunePreview{}, err
	}
	return p, nil
}

func (s *Store) Prune(olderThan time.Time) (PruneResult, error) {
	var r PruneResult
	tx, err := s.DB.Begin()
	if err != nil {
		return r, err
	}
	defer tx.Rollback()
	res, err := tx.Exec("DELETE FROM events WHERE "+eligibleEvents, olderThan.Unix())
	if err != nil {
		return PruneResult{}, err
	}
	if r.Events, err = res.RowsAffected(); err != nil {
		return PruneResult{}, err
	}
	res, err = tx.Exec("DELETE FROM facts WHERE " + orphanFacts)
	if err != nil {
		return PruneResult{}, err
	}
	if r.Facts, err = res.RowsAffected(); err != nil {
		return PruneResult{}, err
	}
	if r.Events != 0 || r.Facts != 0 {
		payload, err := json.Marshal(struct {
			Cutoff string `json:"cutoff"`
			PruneResult
		}{olderThan.UTC().Truncate(time.Second).Format(time.RFC3339), r})
		if err != nil {
			return PruneResult{}, err
		}
		if _, err = tx.Exec("INSERT INTO events(idempotency_key,type,payload,recorded_at) VALUES(?,?,?,?)",
			"prune:"+rand.Text(), "retention.pruned", string(payload), time.Now().UTC().Format(time.RFC3339Nano)); err != nil {
			return PruneResult{}, err
		}
	}
	if err = tx.Commit(); err != nil {
		return PruneResult{}, err
	}
	return r, nil
}
