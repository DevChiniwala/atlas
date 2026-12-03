package history

import (
	"database/sql"
	"encoding/json"
	"errors"
	"time"

	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/ledger"
)

// Component migrations are numbered independently of the core ledger's
// user_version. This additive projection does not alter existing tables.
func migrate(s *ledger.Store) error {
	tx, e := s.DB.Begin()
	if e != nil {
		return e
	}
	defer tx.Rollback()
	if _, e = tx.Exec(`CREATE TABLE IF NOT EXISTS context_migrations(version INTEGER PRIMARY KEY);`); e != nil {
		return e
	}
	var version int
	if e = tx.QueryRow("SELECT COALESCE(MAX(version),0) FROM context_migrations").Scan(&version); e != nil {
		return e
	}
	if version > 1 {
		return errors.New("context schema is newer than this binary")
	}
	if version == 0 {
		_, e = tx.Exec(`CREATE TABLE context_runs(id TEXT PRIMARY KEY,task_id TEXT NOT NULL REFERENCES tasks(id),captured_at TEXT NOT NULL,payload TEXT NOT NULL);
CREATE INDEX context_runs_task ON context_runs(task_id,captured_at,id);
CREATE TABLE context_evidence(run_id TEXT NOT NULL REFERENCES context_runs(id) ON DELETE CASCADE,ordinal INTEGER NOT NULL,remote_id TEXT NOT NULL,source_type TEXT NOT NULL,excerpt TEXT NOT NULL,content_hash TEXT NOT NULL,source_time TEXT NOT NULL,remote_version TEXT NOT NULL,PRIMARY KEY(run_id,ordinal));
INSERT INTO context_migrations VALUES(1);`)
		if e != nil {
			return e
		}
	}
	return tx.Commit()
}
func checkVersion(s *ledger.Store) error {
	var version int
	if e := s.DB.QueryRow("SELECT COALESCE(MAX(version),0) FROM context_migrations").Scan(&version); e != nil || version != 1 {
		return errors.New("unsupported context schema")
	}
	return nil
}
func Save(s *ledger.Store, p Preview, r Response, now time.Time) (Run, error) {
	var run Run
	query, err := ScopeQuery(p.Scope)
	check := p
	check.Hash = ""
	check.SharingApproved = false
	if err != nil || query != p.Query || p.Hash != fingerprint(check) || !hashPattern.MatchString(p.Connection) || !gitops.IsOID(p.Snapshot) {
		return run, errors.New("invalid context preview")
	}
	if e := taskExists(s, p.Task); e != nil {
		return run, e
	}
	if e := migrate(s); e != nil {
		return run, e
	}
	// Validate again at the persistence boundary, not merely in the subprocess.
	raw, _ := json.Marshal(r)
	r, e := Decode(raw)
	if e != nil {
		return run, e
	}
	run = Run{Preview: p, Response: r, CapturedAt: now.UTC().Format(time.RFC3339Nano), StaleReasons: []string{}}
	run.Preview.SharingApproved = true
	run.ID = fingerprint(run)
	tx, e := s.DB.Begin()
	if e != nil {
		return Run{}, e
	}
	defer tx.Rollback()
	var count int
	if e = tx.QueryRow("SELECT COUNT(*) FROM context_runs WHERE task_id=?", p.Task).Scan(&count); e != nil {
		return Run{}, e
	}
	var existing string
	e = tx.QueryRow("SELECT payload FROM context_runs WHERE id=?", run.ID).Scan(&existing)
	if e == nil {
		return run, nil
	}
	if e != sql.ErrNoRows {
		return Run{}, e
	}
	if count >= 50 {
		return Run{}, errors.New("context retention limit reached; review and explicitly forget task context")
	}
	metadata := run
	metadata.Response.Evidence = []Evidence{}
	payload, _ := json.Marshal(metadata)
	if _, e = tx.Exec("INSERT INTO context_runs VALUES(?,?,?,?)", run.ID, p.Task, run.CapturedAt, string(payload)); e != nil {
		return Run{}, e
	}
	for i, item := range r.Evidence {
		if _, e = tx.Exec("INSERT INTO context_evidence VALUES(?,?,?,?,?,?,?,?)", run.ID, i, item.RemoteID, item.Source, item.Excerpt, item.Hash, item.SourceTime, item.RemoteVersion); e != nil {
			return Run{}, e
		}
	}
	event, _ := json.Marshal(map[string]any{"schema_version": "1", "run_id": run.ID, "task_id": p.Task, "snapshot_sha": p.Snapshot, "status": r.Status, "evidence_count": len(r.Evidence)})
	if _, e = tx.Exec("INSERT INTO events(idempotency_key,type,payload,recorded_at) VALUES(?,?,?,?)", "context:"+run.ID, "history.context_retrieved", string(event), run.CapturedAt); e != nil {
		return Run{}, e
	}
	if e = tx.Commit(); e != nil {
		return Run{}, e
	}
	return run, nil
}
func List(s *ledger.Store, task string, snapshots []string, now time.Time) ([]Run, error) {
	result := []Run{}
	if e := taskExists(s, task); e != nil {
		return result, e
	}
	var found int
	if e := s.DB.QueryRow("SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='context_runs'").Scan(&found); e != nil {
		return result, e
	}
	if found == 0 {
		return result, nil
	}
	if e := checkVersion(s); e != nil {
		return nil, e
	}
	rows, e := s.DB.Query("SELECT payload FROM context_runs WHERE task_id=? ORDER BY captured_at DESC,id LIMIT 50", task)
	if e != nil {
		return result, e
	}
	for rows.Next() {
		var raw string
		var r Run
		if e = rows.Scan(&raw); e != nil {
			rows.Close()
			return nil, e
		}
		if json.Unmarshal([]byte(raw), &r) != nil {
			rows.Close()
			return nil, errors.New("invalid stored context")
		}
		result = append(result, r)
	}
	e = rows.Err()
	rows.Close()
	if e != nil {
		return nil, e
	}
	for i := range result {
		r := &result[i]
		items, e := s.DB.Query("SELECT remote_id,source_type,excerpt,content_hash,source_time,remote_version FROM context_evidence WHERE run_id=? ORDER BY ordinal", r.ID)
		if e != nil {
			return nil, e
		}
		for items.Next() {
			item := Evidence{Trust: "untrusted"}
			if e = items.Scan(&item.RemoteID, &item.Source, &item.Excerpt, &item.Hash, &item.SourceTime, &item.RemoteVersion); e != nil {
				items.Close()
				return nil, e
			}
			item.SourceURI = "opencrawl:" + item.RemoteID
			r.Response.Evidence = append(r.Response.Evidence, item)
		}
		e = items.Err()
		items.Close()
		if e != nil {
			return nil, e
		}
		matched := false
		for _, sha := range snapshots {
			if sha == r.Preview.Snapshot {
				matched = true
			}
		}
		if !matched {
			r.StaleReasons = append(r.StaleReasons, "different_snapshot")
		}
		captured, e := time.Parse(time.RFC3339Nano, r.CapturedAt)
		if e != nil || now.Sub(captured) > 24*time.Hour || now.Before(captured) {
			r.StaleReasons = append(r.StaleReasons, "expired_or_clock_changed")
		}
		r.Stale = len(r.StaleReasons) > 0
	}
	return result, nil
}
func Forget(s *ledger.Store, task string, apply bool) (int64, error) {
	if e := taskExists(s, task); e != nil {
		return 0, e
	}
	var found int
	if e := s.DB.QueryRow("SELECT COUNT(*) FROM sqlite_master WHERE name='context_runs'").Scan(&found); e != nil {
		return 0, e
	}
	if found == 0 {
		return 0, nil
	}
	if e := checkVersion(s); e != nil {
		return 0, e
	}
	tx, e := s.DB.Begin()
	if e != nil {
		return 0, e
	}
	defer tx.Rollback()
	var count int64
	if e = tx.QueryRow("SELECT COUNT(*) FROM context_runs WHERE task_id=?", task).Scan(&count); e != nil || !apply {
		return count, e
	}
	if _, e = tx.Exec("DELETE FROM context_runs WHERE task_id=?", task); e != nil {
		return 0, e
	}
	payload, _ := json.Marshal(map[string]any{"task_id": task, "runs_deleted": count})
	stamp := time.Now().UTC().Format(time.RFC3339Nano)
	if _, e = tx.Exec("INSERT INTO events(idempotency_key,type,payload,recorded_at) VALUES(?,?,?,?)", "forget:"+fingerprint([]string{task, stamp}), "history.context_forgotten", string(payload), stamp); e != nil {
		return 0, e
	}
	return count, tx.Commit()
}
