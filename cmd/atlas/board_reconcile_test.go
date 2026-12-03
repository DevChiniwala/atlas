package main

import (
	"context"
	"errors"
	"github.com/DevChiniwala/atlas/internal/board"
	"github.com/DevChiniwala/atlas/internal/connections"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"strings"
	"testing"
	"time"
)

func TestBoardReadConsentAndHistoricalInputs(t *testing.T) {
	r, s, receipt := boardFixture(t)
	plan, _, e := board.Build(context.Background(), r, s, receipt, "workspace-fixture", "integration", "atlas-fixture")
	if e != nil {
		t.Fatal(e)
	}
	now := time.Now()
	p, e := board.Prepare(s, plan, strings.Repeat("a", 64), now)
	if e != nil {
		t.Fatal(e)
	}
	board.Reserve(s, p.ID, p.ApprovalHash, now)
	board.Finish(s, p.ID, "OUTCOME_UNKNOWN", 0, now)
	status, _ := board.Read(s, p.ID, now)
	preview, _ := board.ReconciliationPreview(status, 0)
	calls := 0
	probe := func(_ context.Context, q boardReadRequest) (boardReadResponse, error) {
		calls++
		if !q.Accept || q.Preview.Hash != preview.Hash {
			t.Fatal("wrong read query")
		}
		return boardReadResponse{Schema: "1", Status: "MATCH_OBSERVED", IDs: []int64{17}, Scanned: 1, Partial: true, SchemaHash: strings.Repeat("b", 64)}, nil
	}
	if _, code, e := reconcileBoard(context.Background(), r, s, p.ID, 0, "", false, probe); e != nil || code != 0 || calls != 0 {
		t.Fatal("preview network", code, e)
	}
	if _, code, e := reconcileBoard(context.Background(), r, s, p.ID, 0, "wrong", true, probe); e == nil || code != 2 || calls != 0 {
		t.Fatal("consent bypass", code, e)
	}
	// Historical receipt delivery can be read after its branch/policy changes.
	s.DB.Exec("DELETE FROM receipts WHERE id=?", receipt)
	if _, code, e := reconcileBoard(context.Background(), r, s, p.ID, 0, preview.Hash, true, probe); e != nil || code != 0 || calls != 1 {
		t.Fatal(code, e)
	}
	current, _ := board.Read(s, p.ID, now)
	if current.State != "OUTCOME_UNKNOWN" || current.RemoteID != 0 {
		t.Fatal("match altered delivery fence")
	}
}
func TestBoardReadFailuresAndConnectionRaces(t *testing.T) {
	for _, change := range []string{"connection", "state", "timeout"} {
		t.Run(change, func(t *testing.T) {
			r, s, receipt := boardFixture(t)
			plan, _, e := board.Build(context.Background(), r, s, receipt, "workspace-fixture", "integration", "atlas-fixture")
			if e != nil {
				t.Fatal(e)
			}
			now := time.Now()
			p, _ := board.Prepare(s, plan, strings.Repeat("a", 64), now)
			board.Reserve(s, p.ID, p.ApprovalHash, now)
			status, _ := board.Read(s, p.ID, now)
			preview, _ := board.ReconciliationPreview(status, 0)
			probe := func(context.Context, boardReadRequest) (boardReadResponse, error) {
				switch change {
				case "connection":
					if e := connections.Save(r.Common, "http://127.0.0.1:44556/mcp"); e != nil {
						t.Fatal(e)
					}
				case "state":
					board.Finish(s, p.ID, "OUTCOME_UNKNOWN", 0, now)
				}
				return boardReadResponse{}, errors.New("private remote failure")
			}
			_, code, e := reconcileBoard(context.Background(), r, s, p.ID, 0, preview.Hash, true, probe)
			if change == "timeout" {
				if e != nil || code != 3 {
					t.Fatal(code, e)
				}
				out, _ := board.Observations(s, p.ID, now)
				if len(out) != 1 || out[0].Status != "UNAVAILABLE" {
					t.Fatal("failure evidence absent")
				}
			} else {
				if e == nil {
					t.Fatal("changed read retained")
				}
				var count int
				s.DB.QueryRow("SELECT COUNT(*) FROM sqlite_master WHERE name='board_observations'").Scan(&count)
				if count != 0 {
					t.Fatal("raced observation persisted")
				}
			}
			if change == "connection" {
				config, _ := connections.Read(r.Common)
				if ledger.Hash(config) == preview.Connection {
					t.Fatal("connection unchanged")
				}
			}
		})
	}
}
