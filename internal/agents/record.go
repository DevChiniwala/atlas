package agents

import (
	"context"
	"encoding/json"
	"errors"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"os"
	"strings"
)

// Record stores only normalized metadata. Git supplies the worktree/ref/commit;
// provider text cannot choose repository identities or authorize integration.
func Record(ctx context.Context, store *ledger.Store, event Event) error {
	repo, e := gitops.Discover(ctx, event.Worktree)
	if e != nil {
		return errors.New("provider worktree is not an available Git repository")
	}
	if ledger.Hash(repo.Common) != event.Repo {
		return errors.New("provider repository identity mismatch")
	}
	head, e := gitops.Run(ctx, repo.Root, nil, "rev-parse", "--verify", "HEAD^{commit}")
	if e != nil {
		return errors.New("provider worktree has no immutable commit")
	}
	sha := strings.TrimSpace(string(head))
	if !gitops.IsOID(sha) {
		return errors.New("invalid provider commit")
	}
	branch, _ := gitops.Run(ctx, repo.Root, nil, "symbolic-ref", "-q", "HEAD")
	event.Worktree = repo.Root
	task := os.Getenv("ATLAS_TASK_ID")
	if len(task) > 256 || strings.ContainsAny(task, "\r\n\x00") {
		return errors.New("invalid explicit task association")
	}
	id := ledger.Hash([]string{event.Provider, event.Repo, event.Session})
	data, e := json.Marshal(event)
	if e != nil {
		return e
	}
	tx, e := store.DB.Begin()
	if e != nil {
		return e
	}
	defer tx.Rollback()
	res, e := tx.Exec("INSERT INTO events(idempotency_key,type,payload,recorded_at) VALUES(?,?,?,?) ON CONFLICT(idempotency_key) DO NOTHING", event.ID, event.Type, string(data), event.Timestamp)
	if e != nil {
		return e
	}
	n, e := res.RowsAffected()
	if e != nil {
		return e
	}
	if n == 0 {
		return tx.Commit()
	}
	var taskValue any
	if task != "" {
		var found string
		if e = tx.QueryRow("SELECT id FROM tasks WHERE id=?", task).Scan(&found); e != nil {
			return errors.New("explicit task association does not exist")
		}
		taskValue = task
	}
	_, e = tx.Exec(`INSERT INTO sessions(id,agent,repo,task_id,worktree,branch_ref,base_sha,started_at,status,observed_sha) VALUES(?,?,?,?,?,?,?,?,?,?)
 ON CONFLICT(id) DO UPDATE SET worktree=excluded.worktree,branch_ref=excluded.branch_ref,observed_sha=excluded.observed_sha,
 task_id=COALESCE(excluded.task_id,sessions.task_id),status='active',ended_at=NULL`, id, event.Provider, event.Repo, taskValue, repo.Root, strings.TrimSpace(string(branch)), sha, event.Timestamp, "active", sha)
	if e != nil {
		return e
	}
	return tx.Commit()
}

// A controlled Codex subprocess ending is a known process boundary. A Claude
// Stop or Codex turn.completed event alone is only a turn boundary.
func endCodex(store *ledger.Store, repo, session, status string) error {
	_, e := store.DB.Exec("UPDATE sessions SET status=?,ended_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?", status, ledger.Hash([]string{"codex", repo, session}))
	return e
}
