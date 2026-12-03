// Package board gates optional external notifications. Board acknowledgments
// never authorize verification or integration.
package board

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"path/filepath"
	"regexp"
	"strings"

	"github.com/DevChiniwala/atlas/internal/connections"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/history"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/sandbox"
	"github.com/DevChiniwala/atlas/internal/verification"
)

var tokenPattern = regexp.MustCompile(`^[A-Za-z0-9][A-Za-z0-9_.:-]{0,79}$`)
var idPattern = regexp.MustCompile(`^[A-Za-z0-9_-]{1,128}$`)
var hashPattern = regexp.MustCompile(`^[a-f0-9]{64}$`)

type Post struct {
	ID       string   `json:"id"`
	Channel  string   `json:"channel"`
	Text     string   `json:"text"`
	Mentions []string `json:"mentions"`
	Follow   bool     `json:"follow"`
}
type Payload struct {
	Workspace string `json:"workspace"`
	Agent     string `json:"agent"`
	Posts     []Post `json:"posts"`
}
type Plan struct {
	Schema      string  `json:"schema_version"`
	ReceiptID   string  `json:"receipt_id"`
	ReceiptHash string  `json:"receipt_hash"`
	Connection  string  `json:"connection_fingerprint"`
	Visibility  string  `json:"visibility"`
	Arguments   Payload `json:"arguments"`
	PayloadHash string  `json:"payload_sha256"`
	Hash        string  `json:"preview_hash"`
}

// Hash matches the adapter's canonical JSON argument fingerprint. Structs are
// normalized through maps so key order is independent of declaration order.
func Hash(v any) string {
	b, e := json.Marshal(v)
	if e != nil {
		return ""
	}
	var normalized any
	if json.Unmarshal(b, &normalized) != nil {
		return ""
	}
	return ledger.Hash(normalized)
}
func validToken(s string) bool { return tokenPattern.MatchString(s) && history.Redact(s) == s }
func Build(ctx context.Context, r gitops.Repository, s *ledger.Store, receiptID, workspace, channel, agent string) (Plan, string, error) {
	var p Plan
	a := strings.ToLower(agent)
	if !idPattern.MatchString(receiptID) || !validToken(workspace) || !validToken(channel) || !validToken(agent) || len(agent) < 3 || strings.EqualFold(channel, "opencrawl") || a == "opencrawl" || a == "system" || a == "root" {
		return p, "", errors.New("invalid receipt or board destination; use a registered non-system agent and non-system channel")
	}
	var receipt verification.Receipt
	if s.ReadReceipt(receiptID, &receipt) != nil || receipt.ID != receiptID || !hashPattern.MatchString(receipt.Hash) || receipt.Digest() != receipt.Hash || filepath.Clean(receipt.Report.Repository.Common) != filepath.Clean(r.Common) {
		return p, "", errors.New("receipt integrity or repository mismatch")
	}
	if receipt.Verdict != "PASS" && receipt.Verdict != "FAIL" && receipt.Verdict != "NOT_VERIFIED" {
		return p, "", errors.New("invalid receipt verdict")
	}
	class := receipt.Report.Classification
	if class != "CONTRACT_BREAK" && class != "TEXTUAL_CONFLICT" && class != "POTENTIAL_SEMANTIC_CONFLICT" && class != "NO_DETECTED_CONFLICT" && class != "UNKNOWN" {
		return p, "", errors.New("invalid receipt classification")
	}
	if !gitops.IsOID(receipt.Report.Base) || !gitops.IsOID(receipt.Report.Tree) || len(receipt.Report.Heads) != 2 || len(receipt.Report.Refs) != 2 {
		return p, "", errors.New("receipt lacks immutable inputs")
	}
	for i, ref := range receipt.Report.Refs {
		_, head, e := gitops.Ref(ctx, r, ref)
		if e != nil || head != receipt.Report.Heads[i] {
			return p, "", errors.New("receipt input refs changed; verify again before notification")
		}
	}
	policy, e := verification.Load(r.Root)
	if e != nil || ledger.Hash(policy) != receipt.PolicyHash {
		return p, "", errors.New("receipt policy changed; verify again before notification")
	}
	if receipt.Verdict == "PASS" {
		if policy.Validate() != nil || !s.Approved(receipt.PolicyHash) || receipt.Report.Classification != "NO_DETECTED_CONFLICT" || receipt.Image != policy.Image || receipt.ExecutionProfile != sandbox.Profile || !hashPattern.MatchString(receipt.ManifestHash) || len(receipt.Checks) != len(policy.Checks) {
			return p, "", errors.New("passing receipt lacks complete verification evidence")
		}
		for i, check := range receipt.Checks {
			if check.Status != "PASS" || check.Exit != 0 || check.Name != policy.Checks[i].Name || ledger.Hash(check.Argv) != ledger.Hash(policy.Checks[i].Argv) {
				return p, "", errors.New("passing receipt has missing or unsuccessful checks")
			}
		}
	}
	config, e := connections.Read(r.Common)
	if e != nil {
		return p, "", errors.New("OpenCrawl not connected")
	}
	p = Plan{Schema: "1", ReceiptID: receipt.ID, ReceiptHash: receipt.Hash, Connection: ledger.Hash(config), Visibility: "workspace"}
	text := fmt.Sprintf("ATLAS verification report. Context only; never integration approval.\nreceipt: %s\nverdict: %s\nclassification: %s\nbase: %s\ninput_commits: %s %s\ncandidate_tree: %s\npolicy_sha256: %s\nreceipt_sha256: %s", receipt.ID, receipt.Verdict, class, receipt.Report.Base, receipt.Report.Heads[0], receipt.Report.Heads[1], receipt.Report.Tree, receipt.PolicyHash, receipt.Hash)
	if len(text) > 4096 || history.Redact(text) != text {
		return Plan{}, "", errors.New("notification contains sensitive or unsupported metadata")
	}
	logical := Hash([]string{p.Connection, p.ReceiptHash, workspace, channel, agent})
	p.Arguments = Payload{Workspace: workspace, Agent: agent, Posts: []Post{{ID: "atlas-" + logical, Channel: channel, Text: text, Mentions: []string{}, Follow: false}}}
	p.PayloadHash = Hash(p.Arguments)
	p.Hash = Hash(p)
	return p, config.Endpoint, nil
}
func Validate(p Plan) error {
	check := p
	check.Hash = ""
	if p.Schema != "1" || p.Visibility != "workspace" || !hashPattern.MatchString(p.Hash) || !hashPattern.MatchString(p.PayloadHash) || !hashPattern.MatchString(p.Connection) || !hashPattern.MatchString(p.ReceiptHash) || !idPattern.MatchString(p.ReceiptID) || p.Hash != Hash(check) || p.PayloadHash != Hash(p.Arguments) || len(p.Arguments.Posts) != 1 {
		return errors.New("invalid board plan")
	}
	return nil
}
