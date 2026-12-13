package main

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"os"

	"github.com/DevChiniwala/atlas/internal/conflicts"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/graph"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/verification"
)

func preflightCommand(ctx context.Context, c *gitops.Candidate, s *ledger.Store, contextTask string, asText bool) int {
	report, e := conflicts.Preflight(ctx, c)
	if e != nil {
		return failure(e, 4)
	}
	enriched := map[string]any{
		"schema_version":     report.Schema,
		"repository":         report.Repository,
		"refs":               report.Refs,
		"input_shas":         report.Heads,
		"base_sha":           report.Base,
		"candidate_tree_oid": report.Tree,
		"classification":     report.Classification,
		"gate":               report.Gate,
		"evidence":           report.Evidence,
		"reason":             report.Reason,
	}
	if s != nil {
		svc := graph.Service{Store: s}
		if contextTask != "" {
			enriched["historical_context"] = cachedContext(s, contextTask, append([]string{report.Base}, report.Heads...))
		}
		if stale, se := svc.StaleDecisions(); se == nil && len(stale) > 0 {
			enriched["stale_decisions"] = stale
		}
	}
	if contextTask != "" && enriched["historical_context"] == nil {
		enriched["historical_context"] = map[string]any{"status": "UNAVAILABLE", "authority": "untrusted_support_only", "network_used": false}
	}
	if asText {
		printPreflight(os.Stdout, report, enriched)
	} else {
		output(enriched)
	}
	switch report.Classification {
	case "CONTRACT_BREAK", "TEXTUAL_CONFLICT":
		return 1
	case "UNKNOWN":
		return 3
	default:
		return 0
	}
}

func verifyCommand(ctx context.Context, c *gitops.Candidate, r gitops.Repository, s *ledger.Store, target string, asText bool) int {
	p, e := verification.Load(r.Root)
	if e != nil {
		return failure(e, 2)
	}
	v, e := verification.Verify(ctx, c, p, s, target)
	if e != nil {
		return failure(e, 4)
	}
	if asText {
		printReceipt(os.Stdout, v)
	} else {
		output(v)
	}
	switch v.Verdict {
	case "PASS":
		return 0
	case "FAIL":
		return 1
	default:
		return 3
	}
}

func receiptCommand(r gitops.Repository, pos []string, asText bool) int {
	if len(pos) != 3 || pos[1] != "show" {
		return failure(fmt.Errorf("usage: receipt show ID"), 2)
	}
	s, err := ledger.OpenReadOnly(r.Common)
	if errors.Is(err, os.ErrNotExist) {
		return failure(errors.New("receipt not found"), 2)
	}
	if err != nil {
		return failure(errors.New("receipt ledger unavailable"), 4)
	}
	defer s.Close()
	var v verification.Receipt
	err = s.ReadReceipt(pos[2], &v)
	if errors.Is(err, sql.ErrNoRows) {
		return failure(errors.New("receipt not found"), 2)
	}
	if err != nil || !v.Intact(pos[2]) {
		return failure(errors.New("receipt integrity unavailable"), 4)
	}
	if asText {
		printReceipt(os.Stdout, v)
	} else {
		output(v)
	}
	return 0
}

func landCommand(ctx context.Context, r gitops.Repository, s *ledger.Store, receipt, target string) int {
	p, e := verification.Load(r.Root)
	if e != nil {
		return failure(e, 2)
	}
	commit, e := verification.Land(ctx, r, p, s, receipt, target)
	if e != nil {
		return failure(e, 1)
	}
	output(map[string]string{"commit": commit, "target": target})
	return 0
}
