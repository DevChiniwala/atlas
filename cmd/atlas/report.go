package main

import (
	"encoding/json"
	"fmt"
	"io"
	"strconv"
	"strings"

	"github.com/DevChiniwala/atlas/internal/conflicts"
	"github.com/DevChiniwala/atlas/internal/graph"
	"github.com/DevChiniwala/atlas/internal/verification"
)

// Repository names, compiler diagnostics, check names and historical metadata
// are untrusted. Escape terminal controls, line breaks and bidi formatting.
// Never include raw test logs, execution arguments or historical excerpts.
func singleLine(value string) string {
	n := 0
	for i := range value {
		if n == 200 {
			value = value[:i] + "…"
			break
		}
		n++
	}
	quoted := strconv.Quote(value)
	return quoted[1 : len(quoted)-1]
}

type textEvidence struct {
	Introduced []struct {
		Path, Message      string
		Line, Column, Code int
	}
	Changes []struct {
		Name, Path, Side string
		Line             int
		Consumers        []struct {
			From struct {
				Path, Name string
				Line       int
			}
		}
	}
	Limitations []string
}

func describeSnapshot(w io.Writer, report conflicts.Report) {
	for i, ref := range report.Refs[:min(len(report.Refs), len(report.Heads), 2)] {
		fmt.Fprintf(w, "  %s @ %s\n", singleLine(strings.TrimPrefix(ref, "refs/heads/")), singleLine(report.Heads[i]))
	}
	if report.Base != "" {
		fmt.Fprintln(w, "Base      ", singleLine(report.Base))
	}
	if report.Tree != "" {
		fmt.Fprintln(w, "Candidate ", singleLine(report.Tree))
	}
	if report.Classification == "TEXTUAL_CONFLICT" {
		// merge-tree stage records repeat each path. Show it only once.
		seen := map[string]bool{}
		for line := range strings.SplitSeq(report.Reason, "\n") {
			if line == "" || len(seen) == 4 {
				break
			}
			if _, file, ok := strings.Cut(line, "\t"); ok && !seen[file] {
				fmt.Fprintln(w, "  Git conflict in", singleLine(file))
				seen[file] = true
			}
		}
		if len(seen) == 0 && report.Reason != "" {
			fmt.Fprintln(w, "  Git reported", singleLine(report.Reason))
		}
		return
	}
	if report.Reason != "" {
		fmt.Fprintln(w, "  Analysis detail", singleLine(report.Reason))
	}
	var facts textEvidence
	if len(report.Evidence) == 0 {
		return
	}
	if json.Unmarshal(report.Evidence, &facts) != nil {
		fmt.Fprintln(w, "  Evidence summary unavailable. Inspect the JSON report.")
		return
	}
	for _, d := range facts.Introduced[:min(len(facts.Introduced), 4)] {
		fmt.Fprintf(w, "  %s:%d:%d  TS%d  %s\n", singleLine(d.Path), d.Line, d.Column, d.Code, singleLine(d.Message))
	}
	for _, change := range facts.Changes[:min(len(facts.Changes), 3)] {
		fmt.Fprintf(w, "  %s:%d  %s changed on %s\n", singleLine(change.Path), change.Line, singleLine(change.Name), singleLine(change.Side))
		for _, edge := range change.Consumers[:min(len(change.Consumers), 2)] {
			fmt.Fprintf(w, "    Used by %s at %s:%d\n", singleLine(edge.From.Name), singleLine(edge.From.Path), edge.From.Line)
		}
		if len(change.Consumers) > 2 {
			fmt.Fprintf(w, "    %d more references in JSON\n", len(change.Consumers)-2)
		}
	}
	for _, item := range facts.Limitations[:min(len(facts.Limitations), 3)] {
		fmt.Fprintln(w, "  Analysis limit", singleLine(item))
	}
	if len(facts.Introduced) > 4 || len(facts.Changes) > 3 || len(facts.Limitations) > 3 {
		fmt.Fprintln(w, "  Additional evidence available with --json.")
	}
}

func printPreflight(w io.Writer, r conflicts.Report, enriched map[string]any) {
	fmt.Fprintf(w, "Preflight  %s  ·  Gate  %s\n", singleLine(r.Classification), singleLine(r.Gate))
	describeSnapshot(w, r)
	if stale, ok := enriched["stale_decisions"].([]graph.StaleDecision); ok && len(stale) > 0 {
		fmt.Fprintf(w, "  %d potentially stale decisions in this repository. Review with atlas graph stale.\n", len(stale))
	}
	if context, ok := enriched["historical_context"].(map[string]any); ok {
		fmt.Fprintln(w, "  Historical context (advisory)", singleLine(fmt.Sprint(context["status"])))
	}
	switch r.Classification {
	case "TEXTUAL_CONFLICT":
		fmt.Fprintln(w, "Next  Resolve the Git conflict and repeat preflight on the updated commits.")
	case "CONTRACT_BREAK":
		fmt.Fprintln(w, "Next  Git can combine these commits. Reconcile the changed contract and its callers, then repeat preflight.")
	case "NO_DETECTED_CONFLICT":
		fmt.Fprintln(w, "Next  Review the policy and run atlas verify for these branches. Preflight alone cannot authorize landing.")
	default:
		fmt.Fprintln(w, "Next  Address the analysis limits and repeat preflight. Run atlas doctor --text to inspect local tools.")
	}
}

func printReceipt(w io.Writer, v verification.Receipt) {
	fmt.Fprintf(w, "Verification  %s  ·  Receipt  %s\n", singleLine(v.Verdict), singleLine(v.ID))
	fmt.Fprintf(w, "Static analysis  %s\n", singleLine(v.Report.Classification))
	describeSnapshot(w, v.Report)
	fmt.Fprintln(w, "Target    ", singleLine(v.Target))
	fmt.Fprintln(w, "Policy    ", singleLine(v.PolicyHash))
	for _, check := range v.Checks[:min(len(v.Checks), 16)] {
		fmt.Fprintf(w, "  %s  %s", singleLine(check.Status), singleLine(check.Name))
		if check.Exit >= 0 {
			fmt.Fprintf(w, "  exit %d", check.Exit)
		}
		if check.Truncated {
			fmt.Fprint(w, "  (log truncated)")
		}
		fmt.Fprintln(w)
	}
	if len(v.Checks) == 0 {
		fmt.Fprintln(w, "  No checks recorded.")
	}
	fmt.Fprintln(w, "Reason    ", singleLine(v.Reason))
	switch v.Verdict {
	case "PASS":
		fmt.Fprintln(w, "Next  Review this receipt before explicit staging. Landing rechecks the inputs, target and policy.")
	case "FAIL":
		fmt.Fprintln(w, "Next  Landing is blocked. Correct the conflict or failed check and obtain a new receipt.")
	default:
		fmt.Fprintln(w, "Next  Landing is blocked. Run atlas config explain --text, resolve missing evidence and retry verification.")
	}
}

func printDoctor(w io.Writer, tools []map[string]any, analyzer bool, history string) {
	fmt.Fprintln(w, "ATLAS local tools")
	for _, tool := range tools {
		state := "missing"
		if tool["available"] == true {
			state = "found"
		}
		if tool["name"] == "docker" && tool["available"] == true {
			state = "local Linux engine unavailable"
			if tool["engine_available"] == true {
				state = "local Linux engine reachable"
			}
		}
		fmt.Fprintf(w, "  %-10s %s\n", tool["name"], state)
	}
	if analyzer {
		fmt.Fprintln(w, "  TypeScript analyzer responded.")
	} else {
		fmt.Fprintln(w, "  TypeScript analyzer unavailable. Check Node and the bundled worker.")
	}
	fmt.Fprintln(w, "  OpenCrawl ", singleLine(history))
	fmt.Fprintln(w, "Provider authentication was not tested. Docker is required for verification only.")
	fmt.Fprintln(w, "In your repository, run atlas config explain --text to check verification setup.")
}
