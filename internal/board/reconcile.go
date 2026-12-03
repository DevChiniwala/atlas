package board

import (
	"encoding/json"
	"errors"
	"time"

	"github.com/DevChiniwala/atlas/internal/history"
	"github.com/DevChiniwala/atlas/internal/ledger"
)

// ReadPreview authorizes a bounded read, never a post or a delivery transition.
type ReadArgs struct {
	Workspace string   `json:"workspace"`
	IDs       []int64  `json:"ids,omitempty"`
	Channels  []string `json:"channels,omitempty"`
	From      []string `json:"from,omitempty"`
	Limit     int      `json:"limit,omitempty"`
	Order     string   `json:"order,omitempty"`
	Select    []string `json:"select"`
}
type ReadPreview struct {
	Schema      string   `json:"schema_version"`
	Publication string   `json:"publication_id"`
	PlanHash    string   `json:"plan_hash"`
	PayloadHash string   `json:"payload_sha256"`
	Connection  string   `json:"connection_fingerprint"`
	State       string   `json:"delivery_state"`
	Tool        string   `json:"tool_name"`
	Arguments   ReadArgs `json:"arguments"`
	Hash        string   `json:"preview_hash"`
}

func ReconciliationPreview(s Status, messageID int64) (ReadPreview, error) {
	var p ReadPreview
	if validate(s.Prepared) != nil || messageID < 0 || messageID > 9007199254740991 || s.State != "OUTCOME_UNKNOWN" && s.State != "DISPATCHING" && s.State != "ACKNOWLEDGED" {
		return p, errors.New("reconciliation requires a dispatched notification and a valid message ID")
	}
	plan := s.Prepared.Plan
	p = ReadPreview{Schema: "1", Publication: s.Prepared.ID, PlanHash: plan.Hash, PayloadHash: plan.PayloadHash, Connection: plan.Connection, State: s.State, Tool: "board_list", Arguments: ReadArgs{Workspace: plan.Arguments.Workspace, Channels: []string{plan.Arguments.Posts[0].Channel}, From: []string{plan.Arguments.Agent}, Limit: 20, Order: "newest", Select: []string{"id", "from", "channel", "text"}}}
	if messageID > 0 {
		p.Tool = "board_read"
		p.Arguments = ReadArgs{Workspace: plan.Arguments.Workspace, IDs: []int64{messageID}, Select: []string{"id", "from", "channel", "text"}}
	}
	p.Hash = Hash(p)
	return p, nil
}

type Observation struct {
	Schema      string      `json:"schema_version"`
	ID          string      `json:"id"`
	Preview     ReadPreview `json:"preview"`
	Status      string      `json:"status"`
	MatchingIDs []int64     `json:"matching_message_ids"`
	Scanned     int         `json:"scanned_count"`
	Partial     bool        `json:"partial"`
	SchemaHash  string      `json:"tool_schema_sha256,omitempty"`
	Recorded    string      `json:"recorded_at"`
	Trust       string      `json:"trust_level"`
}

func (o Observation) valid() bool {
	raw, e := json.Marshal(o)
	if e != nil || history.Redact(string(raw)) != string(raw) {
		return false
	}
	p := o.Preview
	p.Hash = ""
	if o.Schema != "1" || o.Trust != "untrusted" || !hashPattern.MatchString(o.ID) || o.Preview.Hash != Hash(p) || !hashPattern.MatchString(o.Preview.Hash) || o.Scanned < 0 || o.Scanned > 20 || len(o.MatchingIDs) > o.Scanned {
		return false
	}
	if _, e := time.Parse(time.RFC3339Nano, o.Recorded); e != nil {
		return false
	}
	switch o.Status {
	case "MATCH_OBSERVED":
		if len(o.MatchingIDs) != 1 {
			return false
		}
	case "AMBIGUOUS":
		if len(o.MatchingIDs) < 2 {
			return false
		}
	case "NO_MATCH_OBSERVED", "UNAVAILABLE":
		if len(o.MatchingIDs) != 0 {
			return false
		}
	default:
		return false
	}
	if o.Status != "UNAVAILABLE" && !hashPattern.MatchString(o.SchemaHash) || o.Status == "UNAVAILABLE" && (o.SchemaHash != "" || o.Scanned != 0 || !o.Partial) {
		return false
	}
	if o.Status != "UNAVAILABLE" && o.Partial != (o.Preview.Tool == "board_list") {
		return false
	}
	if o.Status != "UNAVAILABLE" && o.Preview.Tool == "board_read" && o.Scanned != 1 {
		return false
	}
	for i, id := range o.MatchingIDs {
		if id < 1 || id > 9007199254740991 || i > 0 && o.MatchingIDs[i-1] >= id {
			return false
		}
		if o.Preview.Tool == "board_read" && (len(o.Preview.Arguments.IDs) != 1 || id != o.Preview.Arguments.IDs[0]) {
			return false
		}
	}
	check := o
	check.ID = ""
	return o.ID == Hash(check)
}
func observationMigration(s *ledger.Store) error {
	tx, e := s.DB.Begin()
	if e != nil {
		return e
	}
	defer tx.Rollback()
	if _, e = tx.Exec("CREATE TABLE IF NOT EXISTS board_observation_migrations(version INTEGER PRIMARY KEY)"); e != nil {
		return e
	}
	var version int
	if e = tx.QueryRow("SELECT COALESCE(MAX(version),0) FROM board_observation_migrations").Scan(&version); e != nil {
		return e
	}
	if version > 1 {
		return errors.New("board observation schema is newer than this binary")
	}
	if version == 0 {
		if _, e = tx.Exec(`CREATE TABLE board_observations(id TEXT PRIMARY KEY,publication_id TEXT NOT NULL,payload TEXT NOT NULL,recorded_at TEXT NOT NULL); CREATE INDEX board_observation_publication ON board_observations(publication_id,recorded_at,id); INSERT INTO board_observation_migrations VALUES(1);`); e != nil {
			return e
		}
	}
	return tx.Commit()
}

// Observe retains only sanitized metadata. It cannot update delivery state.
func Observe(s *ledger.Store, p ReadPreview, result string, ids []int64, scanned int, partial bool, schema string, now time.Time) (Observation, error) {
	o := Observation{Schema: "1", Preview: p, Status: result, MatchingIDs: ids, Scanned: scanned, Partial: partial, SchemaHash: schema, Recorded: now.UTC().Format("2006-01-02T15:04:05.000000000Z"), Trust: "untrusted"}
	if ids == nil {
		o.MatchingIDs = []int64{}
	}
	o.ID = Hash(o)
	if !o.valid() {
		return Observation{}, errors.New("invalid board observation")
	}
	status, e := Read(s, p.Publication, now)
	if e != nil {
		return Observation{}, e
	}
	var message int64
	if len(p.Arguments.IDs) == 1 {
		message = p.Arguments.IDs[0]
	}
	current, e := ReconciliationPreview(status, message)
	if e != nil || current.Hash != p.Hash {
		return Observation{}, errors.New("board state changed during read")
	}
	if e = observationMigration(s); e != nil {
		return Observation{}, e
	}
	tx, e := s.DB.Begin()
	if e != nil {
		return Observation{}, e
	}
	defer tx.Rollback()
	var raw, state string
	if e = tx.QueryRow("SELECT payload,state FROM board_publications WHERE id=?", p.Publication).Scan(&raw, &state); e != nil || state != p.State || raw == "" {
		return Observation{}, errors.New("board state changed before observation")
	}
	var stored Prepared
	if json.Unmarshal([]byte(raw), &stored) != nil || Hash(stored) != Hash(status.Prepared) {
		return Observation{}, errors.New("board plan changed before observation")
	}
	b, _ := json.Marshal(o)
	if _, e = tx.Exec("INSERT OR IGNORE INTO board_observations VALUES(?,?,?,?)", o.ID, p.Publication, string(b), o.Recorded); e != nil {
		return Observation{}, e
	}
	if _, e = tx.Exec("INSERT OR IGNORE INTO events(idempotency_key,type,payload,recorded_at) VALUES(?,?,?,?)", "board:observation:"+o.ID, "board.notification_observed", string(b), o.Recorded); e != nil {
		return Observation{}, e
	}
	if _, e = tx.Exec("DELETE FROM board_observations WHERE publication_id=? AND id NOT IN (SELECT id FROM board_observations WHERE publication_id=? ORDER BY recorded_at DESC,id DESC LIMIT 20)", p.Publication, p.Publication); e != nil {
		return Observation{}, e
	}
	return o, tx.Commit()
}
func Observations(s *ledger.Store, id string, now time.Time) ([]Observation, error) {
	out := []Observation{}
	if _, e := Read(s, id, now); e != nil {
		return out, e
	}
	var count int
	if e := s.DB.QueryRow("SELECT COUNT(*) FROM sqlite_master WHERE name='board_observation_migrations'").Scan(&count); e != nil {
		return out, e
	}
	if count == 0 {
		return out, nil
	}
	var version int
	if e := s.DB.QueryRow("SELECT MAX(version) FROM board_observation_migrations").Scan(&version); e != nil || version != 1 {
		return out, errors.New("board observation state unsupported")
	}
	rows, e := s.DB.Query("SELECT payload FROM board_observations WHERE publication_id=? ORDER BY recorded_at DESC,id DESC LIMIT 20", id)
	if e != nil {
		return out, e
	}
	defer rows.Close()
	for rows.Next() {
		var raw string
		var o Observation
		if e = rows.Scan(&raw); e != nil {
			return nil, e
		}
		if json.Unmarshal([]byte(raw), &o) != nil || !o.valid() || o.Preview.Publication != id {
			return nil, errors.New("board observation integrity failure")
		}
		out = append(out, o)
	}
	return out, rows.Err()
}
