package board

import (
	"database/sql"
	"encoding/json"
	"errors"
	"time"

	"github.com/DevChiniwala/atlas/internal/ledger"
)

type Prepared struct {
	ID           string `json:"id"`
	Plan         Plan   `json:"plan"`
	SchemaHash   string `json:"tool_schema_sha256"`
	Created      string `json:"created_at"`
	Expires      string `json:"expires_at"`
	ApprovalHash string `json:"approval_hash"`
}
type Status struct {
	Prepared Prepared `json:"prepared"`
	State    string   `json:"state"`
	RemoteID int64    `json:"remote_message_id,omitempty"`
	Expired  bool     `json:"expired"`
}

func migrate(s *ledger.Store) error {
	tx, e := s.DB.Begin()
	if e != nil {
		return e
	}
	defer tx.Rollback()
	if _, e = tx.Exec("CREATE TABLE IF NOT EXISTS board_migrations(version INTEGER PRIMARY KEY)"); e != nil {
		return e
	}
	var version int
	if e = tx.QueryRow("SELECT COALESCE(MAX(version),0) FROM board_migrations").Scan(&version); e != nil {
		return e
	}
	if version > 1 {
		return errors.New("board schema is newer than this binary")
	}
	if version == 0 {
		if _, e = tx.Exec(`CREATE TABLE board_publications(id TEXT PRIMARY KEY,payload TEXT NOT NULL,state TEXT NOT NULL,remote_id INTEGER NOT NULL DEFAULT 0,updated_at TEXT NOT NULL); INSERT INTO board_migrations VALUES(1);`); e != nil {
			return e
		}
	}
	return tx.Commit()
}
func event(tx *sql.Tx, id, kind, stamp string, payload any) error {
	b, e := json.Marshal(payload)
	if e != nil {
		return e
	}
	_, e = tx.Exec("INSERT INTO events(idempotency_key,type,payload,recorded_at) VALUES(?,?,?,?)", id, kind, string(b), stamp)
	return e
}
func validate(p Prepared) error {
	check := p
	check.ApprovalHash = ""
	created, e := time.Parse(time.RFC3339Nano, p.Created)
	expires, ee := time.Parse(time.RFC3339Nano, p.Expires)
	if Validate(p.Plan) != nil || !hashPattern.MatchString(p.ID) || !hashPattern.MatchString(p.SchemaHash) || p.ApprovalHash != Hash(check) || e != nil || ee != nil || expires.Sub(created) != 10*time.Minute {
		return errors.New("invalid prepared board notification")
	}
	return nil
}
func Prepare(s *ledger.Store, p Plan, schema string, now time.Time) (Prepared, error) {
	var result Prepared
	if Validate(p) != nil || !hashPattern.MatchString(schema) {
		return result, errors.New("invalid board preparation")
	}
	if e := migrate(s); e != nil {
		return result, e
	}
	result = Prepared{Plan: p, SchemaHash: schema, Created: now.UTC().Format(time.RFC3339Nano), Expires: now.Add(10 * time.Minute).UTC().Format(time.RFC3339Nano)}
	result.ID = Hash(result)
	result.ApprovalHash = Hash(result)
	tx, e := s.DB.Begin()
	if e != nil {
		return Prepared{}, e
	}
	defer tx.Rollback()
	var count int
	if e = tx.QueryRow("SELECT COUNT(*) FROM board_publications").Scan(&count); e != nil {
		return Prepared{}, e
	}
	if count >= 200 {
		return Prepared{}, errors.New("board preparation retention limit reached")
	}
	b, _ := json.Marshal(result)
	if _, e = tx.Exec("INSERT INTO board_publications VALUES(?,?,'PREPARED',0,?)", result.ID, string(b), result.Created); e != nil {
		return Prepared{}, e
	}
	if e = event(tx, "board:prepare:"+result.ID, "board.notification_prepared", result.Created, map[string]string{"id": result.ID, "receipt_id": p.ReceiptID, "receipt_hash": p.ReceiptHash, "payload_sha256": p.PayloadHash, "tool_schema_sha256": schema}); e != nil {
		return Prepared{}, e
	}
	return result, tx.Commit()
}
func Read(s *ledger.Store, id string, now time.Time) (Status, error) {
	var out Status
	if !hashPattern.MatchString(id) {
		return out, errors.New("invalid board notification ID")
	}
	var version int
	if e := s.DB.QueryRow("SELECT COALESCE(MAX(version),0) FROM board_migrations").Scan(&version); e != nil || version != 1 {
		return out, errors.New("board state unavailable or unsupported")
	}
	var raw string
	if e := s.DB.QueryRow("SELECT payload,state,remote_id FROM board_publications WHERE id=?", id).Scan(&raw, &out.State, &out.RemoteID); e != nil {
		return out, errors.New("board notification not found")
	}
	if json.Unmarshal([]byte(raw), &out.Prepared) != nil || out.Prepared.ID != id || validate(out.Prepared) != nil {
		return Status{}, errors.New("board state integrity failure")
	}
	if out.State != "PREPARED" && out.State != "DISPATCHING" && out.State != "ACKNOWLEDGED" && out.State != "OUTCOME_UNKNOWN" && out.State != "NOT_SENT" || out.State == "ACKNOWLEDGED" && (out.RemoteID < 1 || out.RemoteID > 9007199254740991) || out.State != "ACKNOWLEDGED" && out.RemoteID != 0 {
		return Status{}, errors.New("invalid stored board outcome")
	}
	created, _ := time.Parse(time.RFC3339Nano, out.Prepared.Created)
	expires, _ := time.Parse(time.RFC3339Nano, out.Prepared.Expires)
	out.Expired = now.Before(created) || !now.Before(expires)
	return out, nil
}
func Reserve(s *ledger.Store, id, expected string, now time.Time) error {
	status, e := Read(s, id, now)
	if e != nil {
		return e
	}
	if status.Expired || expected != status.Prepared.ApprovalHash || status.State != "PREPARED" {
		return errors.New("board consent expired, changed, or already dispatched")
	}
	tx, e := s.DB.Begin()
	if e != nil {
		return e
	}
	defer tx.Rollback()
	stamp := now.UTC().Format(time.RFC3339Nano)
	res, e := tx.Exec("UPDATE board_publications SET state='DISPATCHING',updated_at=? WHERE id=? AND state='PREPARED'", stamp, id)
	if e != nil {
		return e
	}
	n, e := res.RowsAffected()
	if e != nil || n != 1 {
		return errors.New("board dispatch already reserved")
	}
	if e = event(tx, "board:dispatch:"+id, "board.notification_dispatching", stamp, map[string]string{"id": id, "payload_sha256": status.Prepared.Plan.PayloadHash}); e != nil {
		return e
	}
	return tx.Commit()
}
func Finish(s *ledger.Store, id, state string, remoteID int64, now time.Time) error {
	if state != "ACKNOWLEDGED" && state != "OUTCOME_UNKNOWN" && state != "NOT_SENT" || state == "ACKNOWLEDGED" && (remoteID < 1 || remoteID > 9007199254740991) || state != "ACKNOWLEDGED" && remoteID != 0 {
		return errors.New("invalid board outcome")
	}
	tx, e := s.DB.Begin()
	if e != nil {
		return e
	}
	defer tx.Rollback()
	stamp := now.UTC().Format(time.RFC3339Nano)
	res, e := tx.Exec("UPDATE board_publications SET state=?,remote_id=?,updated_at=? WHERE id=? AND state='DISPATCHING'", state, remoteID, stamp, id)
	if e != nil {
		return e
	}
	n, e := res.RowsAffected()
	if e != nil || n != 1 {
		return errors.New("board dispatch not pending")
	}
	if e = event(tx, "board:finish:"+id, "board.notification_finished", stamp, map[string]any{"id": id, "state": state, "remote_message_id": remoteID}); e != nil {
		return e
	}
	return tx.Commit()
}
func Forget(s *ledger.Store, id string, apply bool, now time.Time) (Status, error) {
	status, e := Read(s, id, now)
	if e != nil {
		return status, e
	}
	if status.State != "PREPARED" && status.State != "ACKNOWLEDGED" && status.State != "NOT_SENT" {
		return status, errors.New("unresolved board dispatch cannot be forgotten")
	}
	if !apply {
		return status, nil
	}
	tx, e := s.DB.Begin()
	if e != nil {
		return Status{}, e
	}
	defer tx.Rollback()
	res, e := tx.Exec("DELETE FROM board_publications WHERE id=? AND state=?", id, status.State)
	if e != nil {
		return Status{}, e
	}
	n, e := res.RowsAffected()
	if e != nil || n != 1 {
		return Status{}, errors.New("board state changed before deletion")
	}
	stamp := now.UTC().Format(time.RFC3339Nano)
	if e = event(tx, "board:forget:"+id, "board.notification_forgotten", stamp, map[string]string{"id": id, "previous_state": status.State}); e != nil {
		return Status{}, e
	}
	var observations int
	if e = tx.QueryRow("SELECT COUNT(*) FROM sqlite_master WHERE name='board_observations'").Scan(&observations); e != nil {
		return Status{}, e
	}
	if observations > 0 {
		var version int
		if e = tx.QueryRow("SELECT MAX(version) FROM board_observation_migrations").Scan(&version); e != nil || version != 1 {
			return Status{}, errors.New("board observation state unsupported; deletion refused")
		}
		if _, e = tx.Exec("DELETE FROM board_observations WHERE publication_id=?", id); e != nil {
			return Status{}, e
		}
	}
	return status, tx.Commit()
}
