// Package receipt shares the stored evidence format between the verifier and
// graph queries. Keep JSON field order and omission rules stable across builds.
package receipt

import (
	"github.com/DevChiniwala/atlas/internal/conflicts"
	"github.com/DevChiniwala/atlas/internal/ledger"
)

type CheckResult struct {
	Name      string   `json:"name"`
	Argv      []string `json:"argv"`
	Status    string   `json:"status"`
	Exit      int      `json:"exit_code"`
	Duration  int64    `json:"duration_ms"`
	Log       string   `json:"log"`
	Truncated bool     `json:"truncated"`
}
type Receipt struct {
	ID               string           `json:"id"`
	Report           conflicts.Report `json:"report"`
	Target           string           `json:"target_ref"`
	Old              string           `json:"target_old_sha"`
	PolicyHash       string           `json:"policy_hash"`
	Image            string           `json:"executor_image_digest"`
	Checks           []CheckResult    `json:"checks"`
	Verdict          string           `json:"verdict"`
	Reason           string           `json:"reason"`
	Created          string           `json:"created_at"`
	Hash             string           `json:"receipt_hash"`
	ExecutionProfile string           `json:"execution_profile,omitempty"`
	ManifestHash     string           `json:"input_manifest_hash,omitempty"`
}

func (r Receipt) Digest() string { r.Hash = ""; return ledger.Hash(r) }

// Intact checks the storage key and content fingerprint together. It does not
// authenticate the writer or authorize landing. Land rechecks those preconditions
// that depend on the current policy, repository and references.
func (r Receipt) Intact(id string) bool {
	return id != "" && r.ID == id && ledger.ValidHash(r.Hash) && r.Digest() == r.Hash
}
