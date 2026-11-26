package graph

import (
	"database/sql"
	"encoding/json"
	"errors"
	"github.com/DevChiniwala/atlas/internal/conflicts"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"sort"
	"time"
)

type analyzerState struct {
	Symbols       []AnalyzerSymbol     `json:"symbols"`
	Scopes        []AnalyzerSymbol     `json:"scopes"`
	Dependencies  []AnalyzerDependency `json:"dependencies"`
	Configuration *struct {
		Unselected []string `json:"unselected_typescript_files"`
	} `json:"configuration,omitempty"`
}
type analyzerEvidence struct {
	Version string                   `json:"analyzer_version"`
	States  map[string]analyzerState `json:"states"`
}

func symbolKey(s AnalyzerSymbol) string {
	if s.Key != "" {
		return s.Key
	}
	return ledger.Hash([]any{s.Path, s.Name, s.Line, s.Column})
}
func snapshotOID(input PopulateInput, name string) string {
	switch name {
	case "base":
		return input.BaseSHA
	case "candidate":
		return input.CandidateSHA
	case "right":
		if len(input.HeadSHAs) > 1 {
			return input.HeadSHAs[1]
		}
	}
	if len(input.HeadSHAs) > 0 {
		return input.HeadSHAs[0]
	}
	return ""
}
func populateTx(tx *sql.Tx, input PopulateInput) (string, error) {
	if len(input.Evidence) == 0 {
		return "", errors.New("no evidence to populate")
	}
	var evidence analyzerEvidence
	if e := json.Unmarshal(input.Evidence, &evidence); e != nil {
		return "", e
	}
	fingerprint := ledger.Hash([]any{input.BaseSHA, input.HeadSHAs, input.CandidateSHA, input.AnalyzerVersion, evidence.States})
	id := ledger.Hash([]string{input.SessionID, input.ReceiptID, fingerprint})
	var exists string
	e := tx.QueryRow("SELECT id FROM changesets WHERE id=?", id).Scan(&exists)
	if e == nil {
		return exists, nil
	}
	if e != sql.ErrNoRows {
		return "", e
	}
	head := ""
	if len(input.HeadSHAs) > 0 {
		head = input.HeadSHAs[0]
	}
	var receipt any
	if input.ReceiptID != "" {
		receipt = input.ReceiptID
	}
	if _, e = tx.Exec("INSERT INTO changesets(id,session_id,receipt_id,base_sha,head_sha,candidate_sha,analyzer_version,content_fingerprint,created_at) VALUES(?,?,?,?,?,?,?,?,?)", id, input.SessionID, receipt, input.BaseSHA, head, input.CandidateSHA, input.AnalyzerVersion, fingerprint, time.Now().UTC().Format(time.RFC3339Nano)); e != nil {
		return "", e
	}
	names := []string{}
	for name := range evidence.States {
		names = append(names, name)
	}
	sort.Strings(names)
	for _, name := range names {
		state := evidence.States[name]
		oid := snapshotOID(input, name)
		symbols := map[string]AnalyzerSymbol{}
		for _, s := range state.Scopes {
			symbols[symbolKey(s)] = s
		}
		for _, s := range state.Symbols {
			symbols[symbolKey(s)] = s
		}
		// Legacy references lack an enclosing declaration. Represent module scope,
		// never guess an arbitrary exported function in that file.
		for _, d := range state.Dependencies {
			if d.From.Key == "" {
				s := AnalyzerSymbol{Name: "<module>", Path: d.From.Path, SignatureHash: "unknown"}
				symbols[symbolKey(s)] = s
			}
		}
		keys := []string{}
		for key := range symbols {
			keys = append(keys, key)
		}
		sort.Strings(keys)
		ids := map[string]string{}
		for _, key := range keys {
			s := symbols[key]
			symID := ledger.Hash([]string{id, name, oid, key})
			ids[key] = symID
			qualified := s.QualifiedName
			if qualified == "" {
				qualified = s.Name
			}
			kind, _ := s.Signature["type"].(string)
			if kind == "" {
				kind = "scope"
			}
			if _, e = tx.Exec("INSERT INTO graph_symbols(id,changeset_id,snapshot,path,qualified_name,kind,signature_hash,source_line,source_column,commit_sha,analyzer_version) VALUES(?,?,?,?,?,?,?,?,?,?,?)", symID, id, name, s.Path, qualified, kind, s.SignatureHash, s.Line, s.Column, oid, input.AnalyzerVersion); e != nil {
				return "", e
			}
		}
		for _, d := range state.Dependencies {
			from := d.From.Key
			if from == "" {
				from = symbolKey(AnalyzerSymbol{Name: "<module>", Path: d.From.Path})
			}
			to := d.To.Key
			if to == "" {
				matches := []string{}
				for _, key := range keys {
					s := symbols[key]
					if s.Path == d.To.Path && s.Name == d.To.Name {
						matches = append(matches, key)
					}
				}
				if len(matches) == 1 {
					to = matches[0]
				}
			}
			if ids[from] == "" || ids[to] == "" {
				continue
			}
			confidence := d.Confidence
			if d.From.Key == "" {
				confidence = "legacy-module-scope"
			}
			edgeID := ledger.Hash([]any{id, name, from, to, d.Kind, d.From.Line, d.From.Column})
			if _, e = tx.Exec("INSERT OR IGNORE INTO graph_edges(id,changeset_id,from_symbol_id,to_symbol_id,edge_kind,confidence,source_sha,analyzer_version) VALUES(?,?,?,?,?,?,?,?)", edgeID, id, ids[from], ids[to], d.Kind, confidence, oid, input.AnalyzerVersion); e != nil {
				return "", e
			}
		}
	}
	return id, nil
}

type VerificationInput struct {
	ID      string
	Report  conflicts.Report
	Verdict string
	Reason  string
	Created string
}

// ProjectVerification is called within the same transaction that saves the receipt.
// CLI, API jobs and MCP all use this path. No projection failure is discarded.
func ProjectVerification(tx *sql.Tx, input VerificationInput) error {
	var existing string
	e := tx.QueryRow("SELECT receipt_id FROM graph_projections WHERE receipt_id=?", input.ID).Scan(&existing)
	if e == nil {
		return nil
	}
	if e != sql.ErrNoRows {
		return e
	}
	var evidence analyzerEvidence
	if len(input.Report.Evidence) > 0 {
		if e = json.Unmarshal(input.Report.Evidence, &evidence); e != nil {
			return e
		}
	}
	task := "verify:" + input.ID
	session := "verification:" + input.ID
	if _, e = tx.Exec("INSERT INTO tasks(id,title,status,created_at) VALUES(?,?,?,?)", task, "Verify immutable candidate "+input.Report.Tree, "completed", input.Created); e != nil {
		return e
	}
	if _, e = tx.Exec("INSERT INTO sessions(id,agent,repo,task_id,worktree,branch_ref,base_sha,started_at,ended_at,status,observed_sha) VALUES(?,?,?,?,?,?,?,?,?,?,?)", session, "atlas-verify", ledger.Hash(input.Report.Repository.Common), task, "", "", input.Report.Base, input.Created, input.Created, "completed", input.Report.Tree); e != nil {
		return e
	}
	if len(evidence.States) > 0 {
		populate := PopulateInput{ReceiptID: input.ID, SessionID: session, BaseSHA: input.Report.Base, HeadSHAs: input.Report.Heads, CandidateSHA: input.Report.Tree, AnalyzerVersion: evidence.Version, Evidence: input.Report.Evidence}
		cs, e := populateTx(tx, populate)
		if e != nil {
			return e
		}
		names := []string{}
		for name := range evidence.States {
			names = append(names, name)
		}
		sort.Strings(names)
		for _, name := range names {
			state := evidence.States[name]
			oid := snapshotOID(populate, name)
			for _, kind := range []string{"symbol", "dependency"} {
				var items any = state.Symbols
				if kind == "dependency" {
					items = state.Dependencies
				}
				b, _ := json.Marshal(items)
				var raws []json.RawMessage
				if e = json.Unmarshal(b, &raws); e != nil {
					return e
				}
				for _, raw := range raws {
					if _, e = tx.Exec("INSERT OR IGNORE INTO facts VALUES(?,?,?,?)", oid, kind, ledger.Hash(raw), string(raw)); e != nil {
						return e
					}
				}
			}
		}
		// Only exact observed branch commits get projected onto real provider sessions.
		for i, name := range []string{"left", "right"} {
			if i >= len(input.Report.Refs) || i >= len(input.Report.Heads) {
				continue
			}
			rows, e := tx.Query("SELECT id FROM sessions WHERE agent!='atlas-verify' AND status='active' AND repo=? AND branch_ref=? AND observed_sha=?", ledger.Hash(input.Report.Repository.Common), input.Report.Refs[i], input.Report.Heads[i])
			if e != nil {
				return e
			}
			ids := []string{}
			for rows.Next() {
				var id string
				if e = rows.Scan(&id); e != nil {
					rows.Close()
					return e
				}
				ids = append(ids, id)
			}
			e = rows.Err()
			rows.Close()
			if e != nil {
				return e
			}
			branchEvidence, _ := json.Marshal(analyzerEvidence{Version: evidence.Version, States: map[string]analyzerState{"head": evidence.States[name]}})
			for _, id := range ids {
				_, e = populateTx(tx, PopulateInput{ReceiptID: input.ID, SessionID: id, BaseSHA: input.Report.Base, HeadSHAs: []string{input.Report.Heads[i]}, AnalyzerVersion: evidence.Version, Evidence: branchEvidence})
				if e != nil {
					return e
				}
			}
		}
		assessment := "UNKNOWN"
		if input.Verdict == "PASS" && input.Report.Classification == "NO_DETECTED_CONFLICT" {
			assessment = "COMPATIBLE"
		} else if input.Verdict == "FAIL" {
			assessment = "INCOMPATIBLE"
		}
		candidate := map[string]AnalyzerSymbol{}
		unselected := map[string]bool{}
		if config := evidence.States["candidate"].Configuration; config != nil {
			for _, path := range config.Unselected {
				unselected[path] = true
			}
		}
		for _, s := range evidence.States["candidate"].Symbols {
			candidate[s.Path+"\x00"+s.Name] = s
		}
		for _, s := range evidence.States["base"].Symbols {
			if _, ok := candidate[s.Path+"\x00"+s.Name]; !ok && !unselected[s.Path] && input.Report.Classification != "UNKNOWN" {
				if _, e = tx.Exec("UPDATE decisions SET superseded_by=? WHERE contract_path=? AND contract_name=? AND superseded_by IS NULL", "REMOVED:"+input.Report.Tree, s.Path, s.Name); e != nil {
					return e
				}
			}
		}
		for _, s := range evidence.States["candidate"].Symbols {
			if _, e = tx.Exec("UPDATE decisions SET superseded_by=? WHERE contract_path=? AND contract_name=? AND contract_signature_hash!=? AND superseded_by IS NULL", "SIGNATURE_CHANGED:"+input.Report.Tree, s.Path, s.Name, s.SignatureHash); e != nil {
				return e
			}
			id := ledger.Hash([]string{input.ID, s.Path, s.Name, s.SignatureHash})
			if _, e = tx.Exec("INSERT OR IGNORE INTO decisions(id,receipt_id,changeset_id,contract_path,contract_name,contract_signature_hash,assessment,reason,created_at) VALUES(?,?,?,?,?,?,?,?,?)", id, input.ID, cs, s.Path, s.Name, s.SignatureHash, assessment, input.Reason, input.Created); e != nil {
				return e
			}
		}
	}
	_, e = tx.Exec("INSERT INTO graph_projections VALUES(?,?)", input.ID, time.Now().UTC().Format(time.RFC3339Nano))
	return e
}
