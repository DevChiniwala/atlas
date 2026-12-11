package main

import (
	"context"
	"fmt"

	"github.com/DevChiniwala/atlas/internal/graph"
	"github.com/DevChiniwala/atlas/internal/ledger"
)

func graphCommand(_ context.Context, s *ledger.Store, pos []string) int {
	svc := graph.Service{Store: s}
	if len(pos) == 1 {
		view, e := svc.FullGraph()
		if e != nil {
			return failure(e, 4)
		}
		output(view)
		return 0
	}
	switch pos[1] {
	case "affected":
		if len(pos) != 4 {
			return failure(fmt.Errorf("usage: graph affected PATH NAME"), 2)
		}
		affected, e := svc.AffectedAgents(pos[2], pos[3])
		if e != nil {
			return failure(e, 4)
		}
		output(map[string]any{"affected": affected})
		if len(affected) > 0 {
			return 1
		}
		return 0
	case "stale":
		stale, e := svc.StaleDecisions()
		if e != nil {
			return failure(e, 4)
		}
		output(map[string]any{"stale_decisions": stale})
		if len(stale) > 0 {
			return 1
		}
		return 0
	case "coverage":
		if len(pos) != 4 {
			return failure(fmt.Errorf("usage: graph coverage PATH NAME"), 2)
		}
		coverage, e := svc.ReceiptCoverage(pos[2], pos[3])
		if e != nil {
			return failure(e, 4)
		}
		output(map[string]any{"coverage": coverage})
		return 0
	default:
		return failure(fmt.Errorf("usage: graph [affected PATH NAME | stale | coverage PATH NAME]"), 2)
	}
}
