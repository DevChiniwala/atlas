package main

import (
	"fmt"
	"strings"

	"github.com/DevChiniwala/atlas/internal/graph"
	"github.com/DevChiniwala/atlas/internal/ledger"
)

func inspectCommand(s *ledger.Store, pos []string) int {
	branch := ""
	for i, a := range pos[1:] {
		if a == "--branch" && i+2 <= len(pos[1:]) {
			branch = pos[i+2]
		}
	}
	if branch == "" && len(pos) > 1 {
		branch = pos[1]
	}
	if branch == "" {
		return failure(fmt.Errorf("usage: inspect --branch NAME"), 2)
	}
	svc := graph.Service{Store: s}
	view, e := svc.FullGraph()
	if e != nil {
		return failure(e, 4)
	}
	var matchedSessions []graph.Session
	for _, sess := range view.Sessions {
		if strings.HasSuffix(sess.BranchRef, "/"+branch) || sess.BranchRef == branch {
			matchedSessions = append(matchedSessions, sess)
		}
	}
	sessionIDs := map[string]bool{}
	for _, s := range matchedSessions {
		sessionIDs[s.ID] = true
	}
	var matchedChangesets []graph.Changeset
	changesetIDs := map[string]bool{}
	for _, cs := range view.Changesets {
		if sessionIDs[cs.SessionID] {
			matchedChangesets = append(matchedChangesets, cs)
			changesetIDs[cs.ID] = true
		}
	}
	var matchedSymbols []graph.Symbol
	for _, sym := range view.Symbols {
		if changesetIDs[sym.ChangesetID] {
			matchedSymbols = append(matchedSymbols, sym)
		}
	}
	var matchedEdges []graph.Edge
	for _, edge := range view.Edges {
		if changesetIDs[edge.ChangesetID] {
			matchedEdges = append(matchedEdges, edge)
		}
	}
	var matchedDecisions []graph.Decision
	for _, d := range view.Decisions {
		if changesetIDs[d.ChangesetID] {
			matchedDecisions = append(matchedDecisions, d)
		}
	}
	output(map[string]any{
		"branch":     branch,
		"sessions":   matchedSessions,
		"changesets": matchedChangesets,
		"symbols":    matchedSymbols,
		"edges":      matchedEdges,
		"decisions":  matchedDecisions,
	})
	return 0
}
