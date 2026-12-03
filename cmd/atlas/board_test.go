package main

import (
	"context"
	"errors"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/DevChiniwala/atlas/internal/board"
	"github.com/DevChiniwala/atlas/internal/conflicts"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/verification"
)

func boardFixture(t *testing.T) (gitops.Repository, *ledger.Store, string) {
	t.Helper()
	r, s, p := contextFixture(t)
	if e := os.Mkdir(filepath.Join(r.Root, ".atlas"), 0700); e != nil {
		t.Fatal(e)
	}
	if e := os.WriteFile(filepath.Join(r.Root, ".atlas/config.json"), []byte(`{"version":1,"checks":[]}`), 0600); e != nil {
		t.Fatal(e)
	}
	git := func(args ...string) string {
		t.Helper()
		b, e := gitops.Run(context.Background(), r.Root, nil, args...)
		if e != nil {
			t.Fatal(e)
		}
		return strings.TrimSpace(string(b))
	}
	git("branch", "agent/a")
	git("branch", "agent/b")
	policy, e := verification.Load(r.Root)
	if e != nil {
		t.Fatal(e)
	}
	// Unit metadata fixture only; real execution is checked by separate demos.
	receipt := verification.Receipt{ID: "unit-board", Report: conflicts.Report{Schema: "1", Repository: r, Refs: []string{"refs/heads/agent/a", "refs/heads/agent/b"}, Heads: []string{p.Snapshot, p.Snapshot}, Base: p.Snapshot, Tree: git("rev-parse", "HEAD^{tree}"), Classification: "UNKNOWN", Gate: "NOT_VERIFIED"}, PolicyHash: ledger.Hash(policy), Verdict: "NOT_VERIFIED"}
	receipt.Hash = receipt.Digest()
	if e = s.Receipt(receipt.ID, receipt); e != nil {
		t.Fatal(e)
	}
	return r, s, receipt.ID
}
func TestBoardConsentDispatchAndUncertainOutcome(t *testing.T) {
	r, s, receipt := boardFixture(t)
	schema := strings.Repeat("a", 64)
	calls := 0
	probe := func(_ context.Context, q boardRequest) (boardResponse, error) {
		calls++
		if q.Operation == "inspect" {
			return boardResponse{Schema: "1", Status: "DISCOVERED", SchemaHash: schema, PayloadHash: board.Hash(q.Payload)}, nil
		}
		return boardResponse{}, errors.New("remote_timeout_private")
	}
	p, code, e := prepareBoard(context.Background(), r, s, receipt, "workspace-fixture", "integration", "atlas-fixture", probe)
	if e != nil || code != 0 || calls != 1 {
		t.Fatal(p, code, e)
	}
	for _, test := range []struct {
		accepted bool
		hash     string
	}{{false, p.ApprovalHash}, {true, "wrong"}} {
		if _, code, e := publishBoard(context.Background(), r, s, p.ID, test.hash, test.accepted, probe); e == nil || code != 2 {
			t.Fatal("consent bypass", code, e)
		}
	}
	if calls != 1 {
		t.Fatal("network before consent")
	}
	status, code, e := publishBoard(context.Background(), r, s, p.ID, p.ApprovalHash, true, probe)
	if e != nil || code != 3 || status.State != "OUTCOME_UNKNOWN" || calls != 3 {
		t.Fatal(status, code, e)
	}
	if _, code, e = publishBoard(context.Background(), r, s, p.ID, p.ApprovalHash, true, probe); e == nil || code != 1 || calls != 3 {
		t.Fatal("ambiguous publish retried", code, e)
	}
}
func TestBoardSchemaDriftAndSourceRacesPreventDispatch(t *testing.T) {
	for _, change := range []string{"schema", "source"} {
		t.Run(change, func(t *testing.T) {
			r, s, receipt := boardFixture(t)
			plan, _, e := board.Build(context.Background(), r, s, receipt, "workspace-fixture", "integration", "atlas-fixture")
			if e != nil {
				t.Fatal(e)
			}
			p, e := board.Prepare(s, plan, strings.Repeat("a", 64), time.Now())
			if e != nil {
				t.Fatal(e)
			}
			writes := 0
			probe := func(_ context.Context, q boardRequest) (boardResponse, error) {
				if q.Operation == "publish" {
					writes++
				}
				hash := p.SchemaHash
				if change == "schema" {
					hash = strings.Repeat("b", 64)
				} else {
					if _, e := gitops.Run(context.Background(), r.Root, nil, "-c", "user.name=Fixture", "-c", "user.email=fixture@atlas.invalid", "commit", "--allow-empty", "-m", "advance"); e != nil {
						t.Fatal(e)
					}
					head, e := gitops.Run(context.Background(), r.Root, nil, "rev-parse", "HEAD")
					if e != nil {
						t.Fatal(e)
					}
					if _, e = gitops.Run(context.Background(), r.Root, nil, "update-ref", "refs/heads/agent/a", strings.TrimSpace(string(head))); e != nil {
						t.Fatal(e)
					}
				}
				return boardResponse{Schema: "1", Status: "DISCOVERED", SchemaHash: hash, PayloadHash: plan.PayloadHash}, nil
			}
			if _, _, e = publishBoard(context.Background(), r, s, p.ID, p.ApprovalHash, true, probe); e == nil || writes != 0 {
				t.Fatal("changed evidence dispatched")
			}
			status, e := board.Read(s, p.ID, time.Now())
			if e != nil || status.State != "PREPARED" {
				t.Fatal("failed precondition reserved dispatch", status, e)
			}
		})
	}
}
