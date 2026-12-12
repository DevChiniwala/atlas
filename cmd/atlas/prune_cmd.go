package main

import (
	"errors"
	"fmt"
	"os"
	"strconv"
	"time"

	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/ledger"
)

const pruneUsage = "prune [--older-than DAYS] [--dry-run | --apply]"

func pruneCommand(r gitops.Repository, args []string, apply bool) int {
	days := 30
	dry, seenDays := false, false
	for len(args) > 0 {
		switch args[0] {
		case "--dry-run":
			if apply || dry {
				return failure(errors.New(pruneUsage), 2)
			}
			dry = true
		case "--older-than":
			if seenDays || len(args) < 2 {
				return failure(errors.New(pruneUsage), 2)
			}
			n, err := strconv.ParseUint(args[1], 10, 31)
			if err != nil || n == 0 {
				return failure(errors.New("--older-than requires a positive integer (days)"), 2)
			}
			seenDays, days = true, int(n)
			args = args[1:]
		default:
			return failure(errors.New(pruneUsage), 2)
		}
		args = args[1:]
	}
	cutoff := time.Now().UTC().AddDate(0, 0, -days).Truncate(time.Second)
	if cutoff.Year() < 1 {
		return failure(errors.New("retention cutoff is outside the supported calendar"), 2)
	}

	var eligible ledger.PrunePreview
	var deleted ledger.PruneResult
	// A retention request in a fresh repository must not bootstrap a ledger.
	open := ledger.OpenReadOnly
	if apply {
		open = ledger.OpenForPrune
	}
	s, err := open(r.Common)
	if err == nil {
		defer s.Close()
		if apply {
			deleted, err = s.Prune(cutoff)
			eligible = ledger.PrunePreview{Events: deleted.Events, Facts: deleted.Facts}
		} else {
			eligible, err = s.PreviewPrune(cutoff)
		}
		if err != nil {
			return failure(fmt.Errorf("retention unavailable: %w", err), 4)
		}
	} else if !errors.Is(err, os.ErrNotExist) {
		return failure(err, 4)
	}
	result := map[string]any{
		"schema_version": "1", "applied": apply, "eligible": eligible, "pruned": deleted,
		"older_than_days": days, "cutoff": cutoff.Format(time.RFC3339),
		"scope": "The age limit applies to noncritical events. Unreferenced facts have no age threshold.",
	}
	if !apply {
		result["next_step"] = fmt.Sprintf("To delete eligible records, rerun prune --older-than %d --apply against the same repository.", days)
	}
	output(result)
	return 0
}
