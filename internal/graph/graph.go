package graph

import (
	"crypto/rand"
	"database/sql"
	"encoding/json"
	"errors"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"sort"
	"time"
)

type Service struct {
	Store *ledger.Store
}

type Session struct {
	ID        string `json:"id"`
	Agent     string `json:"agent"`
	Repo      string `json:"repo"`
	TaskID    string `json:"task_id,omitempty"`
	Worktree  string `json:"worktree"`
	BranchRef string `json:"branch_ref"`
	BaseSHA   string `json:"base_sha"`
	StartedAt string `json:"started_at"`
	EndedAt   string `json:"ended_at,omitempty"`
	Status    string `json:"status"`
}

type Changeset struct {
	ID                 string `json:"id"`
	SessionID          string `json:"session_id"`
	ReceiptID          string `json:"receipt_id,omitempty"`
	BaseSHA            string `json:"base_sha"`
	HeadSHA            string `json:"head_sha"`
	CandidateSHA       string `json:"candidate_sha"`
	AnalyzerVersion    string `json:"analyzer_version"`
	ContentFingerprint string `json:"content_fingerprint"`
	CreatedAt          string `json:"created_at"`
}

type Symbol struct {
	ID            string `json:"id"`
	ChangesetID   string `json:"changeset_id"`
	Snapshot      string `json:"snapshot"`
	Path          string `json:"path"`
	QualifiedName string `json:"qualified_name"`
	Kind          string `json:"kind"`
	SignatureHash string `json:"signature_hash"`
	SourceLine    int    `json:"source_line,omitempty"`
	SourceColumn  int    `json:"source_column,omitempty"`
}

type Edge struct {
	ID           string `json:"id"`
	ChangesetID  string `json:"changeset_id"`
	FromSymbolID string `json:"from_symbol_id"`
	ToSymbolID   string `json:"to_symbol_id"`
	EdgeKind     string `json:"edge_kind"`
	Confidence   string `json:"confidence"`
}

type Decision struct {
	ID                    string `json:"id"`
	ReceiptID             string `json:"receipt_id"`
	ChangesetID           string `json:"changeset_id"`
	ContractPath          string `json:"contract_path"`
	ContractName          string `json:"contract_name"`
	ContractSignatureHash string `json:"contract_signature_hash"`
	Assessment            string `json:"assessment"`
	Reason                string `json:"reason"`
	CreatedAt             string `json:"created_at"`
	SupersededBy          string `json:"superseded_by,omitempty"`
}

type AffectedSession struct {
	SessionID string   `json:"session_id"`
	Agent     string   `json:"agent"`
	BranchRef string   `json:"branch_ref"`
	Symbols   []string `json:"symbols"`
}

type StaleDecision struct {
	DecisionID       string `json:"decision_id"`
	ReceiptID        string `json:"receipt_id"`
	ContractPath     string `json:"contract_path"`
	ContractName     string `json:"contract_name"`
	OldSignatureHash string `json:"old_signature_hash"`
	Assessment       string `json:"assessment"`
	Reason           string `json:"reason"`
}

type CoverageReceipt struct {
	ReceiptID   string `json:"receipt_id"`
	ChangesetID string `json:"changeset_id"`
	SymbolCount int    `json:"symbol_count"`
	EdgeCount   int    `json:"edge_count"`
}

type AnalyzerSymbol struct {
	Name          string         `json:"name"`
	Path          string         `json:"path"`
	Line          int            `json:"line"`
	Column        int            `json:"column"`
	Signature     map[string]any `json:"signature"`
	SignatureHash string         `json:"signature_hash"`
}

type AnalyzerDependency struct {
	From struct {
		Path   string `json:"path"`
		Line   int    `json:"line"`
		Column int    `json:"column"`
	} `json:"from"`
	To struct {
		Name   string `json:"name"`
		Path   string `json:"path"`
		Line   int    `json:"line"`
		Column int    `json:"column"`
	} `json:"to"`
	Kind       string `json:"kind"`
	Confidence string `json:"confidence"`
}

type PopulateInput struct {
	ReceiptID       string
	SessionID       string
	BaseSHA         string
	HeadSHAs        []string
	CandidateSHA    string
	AnalyzerVersion string
	Evidence        json.RawMessage
}

func (svc *Service) CreateSession(agent, repo, taskID, worktree, branchRef, baseSHA string) (string, error) {
	id := rand.Text()
	now := time.Now().UTC().Format(time.RFC3339Nano)
	_, e := svc.Store.DB.Exec(
		"INSERT INTO sessions(id,agent,repo,task_id,worktree,branch_ref,base_sha,started_at,status) VALUES(?,?,?,?,?,?,?,?,?)",
		id, agent, repo, taskID, worktree, branchRef, baseSHA, now, "active",
	)
	return id, e
}

func (svc *Service) EndSession(id, status string) error {
	now := time.Now().UTC().Format(time.RFC3339Nano)
	res, e := svc.Store.DB.Exec(
		"UPDATE sessions SET ended_at=?, status=? WHERE id=? AND status='active'",
		now, status, id,
	)
	if e != nil {
		return e
	}
	n, _ := res.RowsAffected()
	if n == 0 {
		return errors.New("session not found or already ended")
	}
	return nil
}

func (svc *Service) PopulateFromVerification(input PopulateInput) (string, error) {
	var graph struct {
		States map[string]struct {
			Symbols      []json.RawMessage `json:"symbols"`
			Dependencies []json.RawMessage `json:"dependencies"`
		} `json:"states"`
	}
	if len(input.Evidence) == 0 {
		return "", errors.New("no evidence to populate")
	}
	if e := json.Unmarshal(input.Evidence, &graph); e != nil {
		return "", e
	}

	tx, e := svc.Store.DB.Begin()
	if e != nil {
		return "", e
	}
	defer tx.Rollback()

	changesetID := rand.Text()
	now := time.Now().UTC().Format(time.RFC3339Nano)

	candidateState := graph.States["candidate"]
	fingerprint := ledger.Hash(candidateState)

	var existing string
	err := tx.QueryRow(
		"SELECT id FROM changesets WHERE session_id=? AND content_fingerprint=?",
		input.SessionID, fingerprint,
	).Scan(&existing)
	if err == nil {
		return existing, tx.Commit()
	}

	headSHA := ""
	if len(input.HeadSHAs) > 0 {
		headSHA = input.HeadSHAs[0]
	}

	_, e = tx.Exec(
		"INSERT INTO changesets(id,session_id,receipt_id,base_sha,head_sha,candidate_sha,analyzer_version,content_fingerprint,created_at) VALUES(?,?,?,?,?,?,?,?,?)",
		changesetID, input.SessionID, input.ReceiptID, input.BaseSHA, headSHA, input.CandidateSHA, input.AnalyzerVersion, fingerprint, now,
	)
	if e != nil {
		return "", e
	}

	symbolIDs := map[string]string{}

	for snapshotName, state := range graph.States {
		for _, raw := range state.Symbols {
			var sym AnalyzerSymbol
			if e := json.Unmarshal(raw, &sym); e != nil {
				continue
			}
			symID := rand.Text()
			key := snapshotName + ":" + sym.Path + ":" + sym.Name + ":" + sym.SignatureHash
			symbolIDs[key] = symID

			kind := "export"
			if sig, ok := sym.Signature["type"]; ok {
				if s, ok := sig.(string); ok {
					kind = s
				}
			}
			_, e = tx.Exec(
				"INSERT INTO graph_symbols(id,changeset_id,snapshot,path,qualified_name,kind,signature_hash,source_line,source_column) VALUES(?,?,?,?,?,?,?,?,?)",
				symID, changesetID, snapshotName, sym.Path, sym.Name, kind, sym.SignatureHash, sym.Line, sym.Column,
			)
			if e != nil {
				return "", e
			}
		}
	}

	sortedSymbolKeys := make([]string, 0, len(symbolIDs))
	for k := range symbolIDs {
		sortedSymbolKeys = append(sortedSymbolKeys, k)
	}
	sort.Strings(sortedSymbolKeys)

	for snapshotName, state := range graph.States {
		for _, raw := range state.Dependencies {
			var dep AnalyzerDependency
			if e := json.Unmarshal(raw, &dep); e != nil {
				continue
			}
			fromKey := ""
			toKey := ""
			for _, k := range sortedSymbolKeys {
				if fromKey == "" && matchesSymbolKey(k, snapshotName, dep.From.Path, "") {
					fromKey = k
				}
				if toKey == "" && matchesSymbolKey(k, snapshotName, dep.To.Path, dep.To.Name) {
					toKey = k
				}
			}
			if fromKey == "" || toKey == "" || symbolIDs[fromKey] == "" || symbolIDs[toKey] == "" {
				continue
			}
			edgeID := rand.Text()
			_, e = tx.Exec(
				"INSERT INTO graph_edges(id,changeset_id,from_symbol_id,to_symbol_id,edge_kind,confidence) VALUES(?,?,?,?,?,?)",
				edgeID, changesetID, symbolIDs[fromKey], symbolIDs[toKey], dep.Kind, dep.Confidence,
			)
			if e != nil {
				return "", e
			}
		}
	}

	return changesetID, tx.Commit()
}

func matchesSymbolKey(key, snapshot, path, name string) bool {
	parts := splitKey(key)
	if len(parts) < 3 {
		return false
	}
	if parts[0] != snapshot || parts[1] != path {
		return false
	}
	if name != "" && parts[2] != name {
		return false
	}
	return true
}

func splitKey(key string) []string {
	result := make([]string, 0, 4)
	start := 0
	count := 0
	for i := 0; i < len(key) && count < 3; i++ {
		if key[i] == ':' {
			result = append(result, key[start:i])
			start = i + 1
			count++
		}
	}
	if start <= len(key) {
		result = append(result, key[start:])
	}
	return result
}

func (svc *Service) RecordDecision(receiptID, changesetID, contractPath, contractName, signatureHash, assessment, reason string) (string, error) {
	id := rand.Text()
	now := time.Now().UTC().Format(time.RFC3339Nano)
	_, e := svc.Store.DB.Exec(
		"INSERT INTO decisions(id,receipt_id,changeset_id,contract_path,contract_name,contract_signature_hash,assessment,reason,created_at) VALUES(?,?,?,?,?,?,?,?,?)",
		id, receiptID, changesetID, contractPath, contractName, signatureHash, assessment, reason, now,
	)
	return id, e
}

func (svc *Service) SupersedeDecisions(contractPath, contractName, newSignatureHash string) (int, error) {
	res, e := svc.Store.DB.Exec(
		`UPDATE decisions SET superseded_by='SIGNATURE_CHANGED'
		 WHERE contract_path=? AND contract_name=? AND contract_signature_hash!=? AND superseded_by IS NULL`,
		contractPath, contractName, newSignatureHash,
	)
	if e != nil {
		return 0, e
	}
	n, _ := res.RowsAffected()
	return int(n), nil
}

func (svc *Service) AffectedAgents(contractPath, contractName string) ([]AffectedSession, error) {
	rows, e := svc.Store.DB.Query(`
		SELECT DISTINCT s.id, s.agent, s.branch_ref, gs_dep.qualified_name
		FROM sessions s
		JOIN changesets cs ON cs.session_id = s.id
		JOIN graph_edges ge ON ge.changeset_id = cs.id
		JOIN graph_symbols gs_dep ON gs_dep.id = ge.from_symbol_id
		JOIN graph_symbols gs_target ON gs_target.id = ge.to_symbol_id
		WHERE gs_target.path = ? AND gs_target.qualified_name = ?
		  AND s.status = 'active'
		ORDER BY s.id, gs_dep.qualified_name`,
		contractPath, contractName,
	)
	if e != nil {
		return nil, e
	}
	defer rows.Close()

	sessionMap := map[string]*AffectedSession{}
	var order []string
	for rows.Next() {
		var sid, agent, branch, symName string
		if e := rows.Scan(&sid, &agent, &branch, &symName); e != nil {
			return nil, e
		}
		if _, ok := sessionMap[sid]; !ok {
			sessionMap[sid] = &AffectedSession{
				SessionID: sid,
				Agent:     agent,
				BranchRef: branch,
			}
			order = append(order, sid)
		}
		sessionMap[sid].Symbols = append(sessionMap[sid].Symbols, symName)
	}

	result := make([]AffectedSession, 0, len(order))
	for _, sid := range order {
		result = append(result, *sessionMap[sid])
	}
	return result, rows.Err()
}

func (svc *Service) StaleDecisions() ([]StaleDecision, error) {
	rows, e := svc.Store.DB.Query(`
		SELECT d.id, d.receipt_id, d.contract_path, d.contract_name, d.contract_signature_hash, d.assessment, d.reason
		FROM decisions d
		WHERE d.superseded_by IS NOT NULL AND d.superseded_by != ''`)
	if e != nil {
		return nil, e
	}
	defer rows.Close()

	var result []StaleDecision
	for rows.Next() {
		var sd StaleDecision
		if e := rows.Scan(&sd.DecisionID, &sd.ReceiptID, &sd.ContractPath, &sd.ContractName, &sd.OldSignatureHash, &sd.Assessment, &sd.Reason); e != nil {
			return nil, e
		}
		result = append(result, sd)
	}
	return result, rows.Err()
}

func (svc *Service) ReceiptCoverage(symbolPath, symbolName string) ([]CoverageReceipt, error) {
	rows, e := svc.Store.DB.Query(`
		SELECT cs.receipt_id, cs.id,
			(SELECT COUNT(*) FROM graph_symbols gs2 WHERE gs2.changeset_id = cs.id),
			(SELECT COUNT(*) FROM graph_edges ge2 WHERE ge2.changeset_id = cs.id)
		FROM changesets cs
		WHERE cs.id IN (
			SELECT DISTINCT gs.changeset_id FROM graph_symbols gs
			WHERE gs.path = ? AND gs.qualified_name = ?
		) AND cs.receipt_id IS NOT NULL AND cs.receipt_id != ''
		ORDER BY cs.created_at DESC`,
		symbolPath, symbolName,
	)
	if e != nil {
		return nil, e
	}
	defer rows.Close()

	var result []CoverageReceipt
	for rows.Next() {
		var cr CoverageReceipt
		var receiptID sql.NullString
		if e := rows.Scan(&receiptID, &cr.ChangesetID, &cr.SymbolCount, &cr.EdgeCount); e != nil {
			return nil, e
		}
		if receiptID.Valid {
			cr.ReceiptID = receiptID.String
		}
		result = append(result, cr)
	}
	return result, rows.Err()
}

type GraphView struct {
	Sessions   []Session       `json:"sessions"`
	Changesets []Changeset     `json:"changesets"`
	Symbols    []Symbol        `json:"symbols"`
	Edges      []Edge          `json:"edges"`
	Decisions  []Decision      `json:"decisions"`
	Stale      []StaleDecision `json:"stale_decisions"`
}

func (svc *Service) FullGraph() (GraphView, error) {
	var v GraphView

	rows, e := svc.Store.DB.Query("SELECT id,agent,repo,COALESCE(task_id,''),worktree,branch_ref,base_sha,started_at,COALESCE(ended_at,''),status FROM sessions ORDER BY started_at")
	if e != nil {
		return v, e
	}
	defer rows.Close()
	for rows.Next() {
		var s Session
		if e := rows.Scan(&s.ID, &s.Agent, &s.Repo, &s.TaskID, &s.Worktree, &s.BranchRef, &s.BaseSHA, &s.StartedAt, &s.EndedAt, &s.Status); e != nil {
			return v, e
		}
		v.Sessions = append(v.Sessions, s)
	}
	if e = rows.Err(); e != nil {
		return v, e
	}

	rows2, e := svc.Store.DB.Query("SELECT id,session_id,COALESCE(receipt_id,''),base_sha,head_sha,candidate_sha,analyzer_version,content_fingerprint,created_at FROM changesets ORDER BY created_at")
	if e != nil {
		return v, e
	}
	defer rows2.Close()
	for rows2.Next() {
		var cs Changeset
		if e := rows2.Scan(&cs.ID, &cs.SessionID, &cs.ReceiptID, &cs.BaseSHA, &cs.HeadSHA, &cs.CandidateSHA, &cs.AnalyzerVersion, &cs.ContentFingerprint, &cs.CreatedAt); e != nil {
			return v, e
		}
		v.Changesets = append(v.Changesets, cs)
	}
	if e = rows2.Err(); e != nil {
		return v, e
	}

	rows3, e := svc.Store.DB.Query("SELECT id,changeset_id,snapshot,path,qualified_name,kind,signature_hash,COALESCE(source_line,0),COALESCE(source_column,0) FROM graph_symbols ORDER BY path,qualified_name")
	if e != nil {
		return v, e
	}
	defer rows3.Close()
	for rows3.Next() {
		var sym Symbol
		if e := rows3.Scan(&sym.ID, &sym.ChangesetID, &sym.Snapshot, &sym.Path, &sym.QualifiedName, &sym.Kind, &sym.SignatureHash, &sym.SourceLine, &sym.SourceColumn); e != nil {
			return v, e
		}
		v.Symbols = append(v.Symbols, sym)
	}
	if e = rows3.Err(); e != nil {
		return v, e
	}

	rows4, e := svc.Store.DB.Query("SELECT id,changeset_id,from_symbol_id,to_symbol_id,edge_kind,confidence FROM graph_edges")
	if e != nil {
		return v, e
	}
	defer rows4.Close()
	for rows4.Next() {
		var edge Edge
		if e := rows4.Scan(&edge.ID, &edge.ChangesetID, &edge.FromSymbolID, &edge.ToSymbolID, &edge.EdgeKind, &edge.Confidence); e != nil {
			return v, e
		}
		v.Edges = append(v.Edges, edge)
	}
	if e = rows4.Err(); e != nil {
		return v, e
	}

	rows5, e := svc.Store.DB.Query("SELECT id,receipt_id,changeset_id,contract_path,contract_name,contract_signature_hash,assessment,reason,created_at,COALESCE(superseded_by,'') FROM decisions ORDER BY created_at")
	if e != nil {
		return v, e
	}
	defer rows5.Close()
	for rows5.Next() {
		var d Decision
		if e := rows5.Scan(&d.ID, &d.ReceiptID, &d.ChangesetID, &d.ContractPath, &d.ContractName, &d.ContractSignatureHash, &d.Assessment, &d.Reason, &d.CreatedAt, &d.SupersededBy); e != nil {
			return v, e
		}
		v.Decisions = append(v.Decisions, d)
	}
	if e = rows5.Err(); e != nil {
		return v, e
	}

	v.Stale, e = svc.StaleDecisions()
	return v, e
}
