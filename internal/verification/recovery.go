package verification

import (
	"context"
	"encoding/json"
	"fmt"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"strings"
)

type LandingAttempt struct {
	Receipt string `json:"receipt"`
	Commit  string `json:"commit"`
	Target  string `json:"target"`
	Old     string `json:"expected_old"`
}
type RecoveryResult struct {
	LandingAttempt
	State    string `json:"state"`
	Recorded bool   `json:"recorded"`
}

// Recover reconciles evidence only. It never updates a Git ref or removes files.
func Recover(ctx context.Context, r gitops.Repository, s *ledger.Store, apply bool) ([]RecoveryResult, error) {
	rows, err := s.DB.Query(`SELECT payload FROM events e WHERE type='integration.landing'
 AND NOT EXISTS(SELECT 1 FROM events done WHERE done.type IN ('integration.landed','integration.reconciled')
 AND json_extract(done.payload,'$.receipt')=json_extract(e.payload,'$.receipt')
 AND json_extract(done.payload,'$.commit')=json_extract(e.payload,'$.commit'))
 ORDER BY sequence LIMIT 101`)
	if err != nil {
		return nil, err
	}
	attempts := []LandingAttempt{}
	for rows.Next() {
		var raw string
		if err = rows.Scan(&raw); err != nil {
			rows.Close()
			return nil, err
		}
		var a LandingAttempt
		if err = json.Unmarshal([]byte(raw), &a); err != nil {
			rows.Close()
			return nil, err
		}
		attempts = append(attempts, a)
	}
	err = rows.Err()
	rows.Close()
	if err != nil {
		return nil, err
	}
	if len(attempts) > 100 {
		return nil, fmt.Errorf("more than 100 unresolved attempts; inspect ledger before recovery")
	}
	out := []RecoveryResult{}
	for _, a := range attempts {
		item := RecoveryResult{LandingAttempt: a, State: "UNRESOLVED_TARGET_MOVED"}
		if !gitops.IsOID(a.Commit) || !strings.HasPrefix(a.Target, "refs/heads/atlas/") {
			return nil, fmt.Errorf("invalid persisted landing attempt")
		}
		if _, err = gitops.Run(ctx, r.Root, nil, "check-ref-format", a.Target); err != nil {
			return nil, err
		}
		b, readErr := gitops.Run(ctx, r.Root, nil, "rev-parse", "--verify", "--end-of-options", a.Target+"^{commit}")
		if readErr == nil && strings.TrimSpace(string(b)) == a.Commit {
			item.State = "TARGET_MATCHES_RECORDED_COMMIT"
			if apply {
				// This establishes current state, not proof that the interrupted CAS succeeded.
				if err = s.Event("reconcile:"+a.Receipt+":"+a.Commit, "integration.reconciled", a); err != nil {
					return nil, err
				}
				item.Recorded = true
			}
		}
		out = append(out, item)
	}
	return out, nil
}
