package coordination

import (
	"crypto/rand"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"strings"
	"time"
)

var ErrClaimLookupUnavailable = errors.New("claim lookup unavailable; intent was not published")

var ErrTaskUpdateRejected = errors.New("task update rejected")

type Service struct {
	Store *ledger.Store
	Now   func() time.Time
}

// lockForWrite must be a transaction's first statement. Taking the write lock
// first lets busy_timeout queue concurrent writers; a transaction that reads
// first fails at once with SQLITE_BUSY when another process commits before it
// writes.
func lockForWrite(tx *sql.Tx) error {
	_, e := tx.Exec("UPDATE coordinator_clock SET last_ms=last_ms WHERE id=1")
	return e
}

type Claim struct {
	Scope   string `json:"scope"`
	Agent   string `json:"agent"`
	Epoch   int64  `json:"epoch"`
	Expires int64  `json:"expires_ms"`
	State   string `json:"state"`
}

func (s Service) now() time.Time {
	if s.Now != nil {
		return s.Now()
	}
	return time.Now()
}
func valid(s string) bool { return len(s) > 0 && len(s) <= 256 && !strings.ContainsAny(s, "\x00\r\n") }
func (s Service) Task(title string) (string, error) {
	if !valid(title) {
		return "", errors.New("title must contain 1–256 characters")
	}
	now := s.now().UTC().Format(time.RFC3339Nano)
	id := rand.Text()
	_, e := s.Store.DB.Exec("INSERT INTO tasks VALUES(?,?,?,?)", id, title, "open", now)
	return id, e
}

var validTransitions = map[string][]string{
	"open":        {"in_progress", "completed", "failed"},
	"in_progress": {"completed", "failed", "open"},
	"completed":   {},
	"failed":      {"open"},
}

func (s Service) TaskUpdate(id, status string) error {
	if !valid(id) || !valid(status) {
		return fmt.Errorf("%w: task id and status required", ErrTaskUpdateRejected)
	}
	if _, ok := validTransitions[status]; !ok {
		return fmt.Errorf("%w: status must be open, in_progress, completed, or failed", ErrTaskUpdateRejected)
	}
	tx, e := s.Store.DB.Begin()
	if e != nil {
		return e
	}
	defer tx.Rollback()
	if e = lockForWrite(tx); e != nil {
		return e
	}
	var current string
	if e = tx.QueryRow("SELECT status FROM tasks WHERE id=?", id).Scan(&current); e != nil {
		if errors.Is(e, sql.ErrNoRows) {
			return fmt.Errorf("%w: task not found", ErrTaskUpdateRejected)
		}
		return e
	}
	targets, known := validTransitions[current]
	if !known {
		return errors.New("stored task state unavailable")
	}
	ok := false
	for _, t := range targets {
		if t == status {
			ok = true
			break
		}
	}
	if !ok {
		return fmt.Errorf("%w: cannot transition task from %s to %s", ErrTaskUpdateRejected, current, status)
	}
	now := s.now().UTC().Format(time.RFC3339Nano)
	if _, e = tx.Exec("UPDATE tasks SET status=? WHERE id=?", status, id); e != nil {
		return e
	}
	payload, _ := json.Marshal(map[string]string{"task_id": id, "from": current, "to": status})
	_, e = tx.Exec("INSERT INTO events(idempotency_key,type,payload,recorded_at) VALUES(?,?,?,?)",
		"task.transition:"+rand.Text(), "task.transition", string(payload), now)
	if e != nil {
		return e
	}
	return tx.Commit()
}

func (s Service) Intent(task, agent, scope, operation, base string) (string, error) {
	if !valid(agent) || !valid(scope) {
		return "", errors.New("agent and scope required")
	}
	switch operation {
	case "add", "modify", "remove", "replace":
	default:
		return "", errors.New("operation must be add, modify, remove or replace")
	}
	instant := s.now()
	now := instant.UTC().Format(time.RFC3339Nano)
	nowMs := instant.UnixMilli()
	id := rand.Text()
	tx, e := s.Store.DB.Begin()
	if e != nil {
		return "", e
	}
	defer tx.Rollback()
	if e = lockForWrite(tx); e != nil {
		return "", e
	}
	var claim Claim
	claimErr := tx.QueryRow("SELECT scope,agent,epoch,expires_ms,state FROM claims WHERE scope=?", scope).Scan(&claim.Scope, &claim.Agent, &claim.Epoch, &claim.Expires, &claim.State)
	if claimErr != nil && !errors.Is(claimErr, sql.ErrNoRows) {
		return "", ErrClaimLookupUnavailable
	}
	if claimErr == nil && claim.State == "active" && claim.Expires > nowMs && claim.Agent != agent {
		return "", fmt.Errorf("scope %q held by %s; acquire or wait for lease expiry before publishing intent", scope, claim.Agent)
	}
	_, e = tx.Exec("INSERT INTO intents SELECT ?,?,?,?,?,COALESCE(MAX(version),0)+1,?,? FROM intents WHERE task_id=? AND agent=? AND scope=?", id, task, agent, scope, operation, base, now, task, agent, scope)
	if e != nil {
		return "", e
	}
	return id, tx.Commit()
}
func (s Service) Lease(action, agent, scope string, epoch int64, ttl int) (Claim, error) {
	c := Claim{Agent: agent, Scope: scope}
	if !valid(agent) || !valid(scope) || ttl < 1 || ttl > 3600 {
		return c, errors.New("agent/scope and TTL 1–3600 required")
	}
	tx, e := s.Store.DB.Begin()
	if e != nil {
		return c, e
	}
	defer tx.Rollback()
	// The first write serializes competing holders before sampling the clock.
	if e = lockForWrite(tx); e != nil {
		return c, e
	}
	instant := s.now()
	now := instant.UnixMilli()
	var last int64
	if e = tx.QueryRow("SELECT last_ms FROM coordinator_clock WHERE id=1").Scan(&last); e != nil {
		return c, e
	}
	if now < last {
		_, e = tx.Exec("UPDATE claims SET state='expired',epoch=epoch+1 WHERE state='active'")
		if e != nil {
			return c, e
		}
		if e = tx.Commit(); e != nil {
			return c, e
		}
		return c, errors.New("clock moved backwards; active claims fenced, retry after clock recovery")
	}
	if _, e = tx.Exec("UPDATE coordinator_clock SET last_ms=? WHERE id=1", now); e != nil {
		return c, e
	}
	var old Claim
	e = tx.QueryRow("SELECT scope,agent,epoch,expires_ms,state FROM claims WHERE scope=?", scope).Scan(&old.Scope, &old.Agent, &old.Epoch, &old.Expires, &old.State)
	if e != nil && e != sql.ErrNoRows {
		return c, e
	}
	switch action {
	case "acquire":
		if e == nil && old.State == "active" && old.Expires > now {
			return c, fmt.Errorf("scope held by %s at epoch %d", old.Agent, old.Epoch)
		}
		c.Epoch = old.Epoch + 1
		c.State = "active"
		c.Expires = now + int64(ttl)*1000
	case "renew", "release":
		if e != nil || old.Agent != agent || old.Epoch != epoch || old.State != "active" || old.Expires <= now {
			return c, errors.New("stale, expired or non-owner claim")
		}
		c = old
		if action == "renew" {
			c.Expires = now + int64(ttl)*1000
		} else {
			c.State = "released"
		}
	default:
		return c, errors.New("unknown lease action")
	}
	_, e = tx.Exec("INSERT INTO claims VALUES(?,?,?,?,?) ON CONFLICT(scope) DO UPDATE SET agent=excluded.agent,epoch=excluded.epoch,expires_ms=excluded.expires_ms,state=excluded.state", c.Scope, c.Agent, c.Epoch, c.Expires, c.State)
	if e != nil {
		return c, e
	}
	payload, _ := json.Marshal(c)
	// The key hashes the resulting claim and instant, so a repeat of the same
	// transition (a duplicated renew) is recorded once rather than failing.
	_, e = tx.Exec("INSERT INTO events(idempotency_key,type,payload,recorded_at) VALUES(?,?,?,?) ON CONFLICT(idempotency_key) DO NOTHING", ledger.Hash([]string{action, string(payload), fmt.Sprint(now)}), "claim."+action, string(payload), instant.UTC().Format(time.RFC3339Nano))
	if e != nil {
		return c, e
	}
	return c, tx.Commit()
}
