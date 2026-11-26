package api

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/verification"
	"net/http"
	"os"
	"regexp"
	"strings"
	"time"
)

var receiptID = regexp.MustCompile(`^[A-Za-z0-9_-]{1,128}$`)

func (s *Server) inspectionHandler(w http.ResponseWriter, r *http.Request) bool {
	switch {
	case r.URL.Path == "/api/v1/branches":
		ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
		defer cancel()
		raw, e := gitops.Run(ctx, s.Repo.Root, nil, "for-each-ref", "--sort=refname", "--count=501", "--format=%(refname)%09%(objectname)", "refs/heads/")
		if e != nil {
			http.Error(w, "branches unavailable", 500)
			return true
		}
		branches := []map[string]string{}
		truncated := false
		for _, line := range strings.Split(strings.TrimSpace(string(raw)), "\n") {
			if line == "" {
				continue
			}
			parts := strings.SplitN(line, "\t", 2)
			if len(parts) != 2 {
				http.Error(w, "invalid branch output", 500)
				return true
			}
			if len(branches) == 500 {
				truncated = true
				break
			}
			branches = append(branches, map[string]string{"ref": parts[0], "sha": parts[1]})
		}
		json.NewEncoder(w).Encode(map[string]any{"branches": branches, "truncated": truncated})
	case r.URL.Path == "/api/v1/policy":
		p, e := verification.Load(s.Repo.Root)
		if errors.Is(e, os.ErrNotExist) {
			json.NewEncoder(w).Encode(map[string]any{"status": "missing", "approved": false})
			return true
		}
		if e != nil || p.Validate() != nil {
			json.NewEncoder(w).Encode(map[string]any{"status": "invalid", "approved": false})
			return true
		}
		checks := []map[string]int{}
		for i, c := range p.Checks {
			checks = append(checks, map[string]int{"index": i, "timeout_seconds": c.Timeout, "argument_count": len(c.Argv)})
		}
		hash := ledger.Hash(p)
		json.NewEncoder(w).Encode(map[string]any{"status": "valid", "approved": s.Store.Approved(hash), "policy_hash": hash, "version": p.Version, "image": p.Image, "checks": checks, "commands_redacted": true})
	case strings.HasPrefix(r.URL.Path, "/api/v1/receipts/"):
		id := strings.TrimPrefix(r.URL.Path, "/api/v1/receipts/")
		if !receiptID.MatchString(id) {
			http.Error(w, "invalid receipt id", 400)
			return true
		}
		var receipt verification.Receipt
		e := s.Store.ReadReceipt(id, &receipt)
		if errors.Is(e, sql.ErrNoRows) {
			http.Error(w, "receipt not found", 404)
			return true
		}
		if e != nil || receipt.ID != id || receipt.Hash == "" || receipt.Digest() != receipt.Hash {
			http.Error(w, "receipt integrity unavailable", 500)
			return true
		}
		json.NewEncoder(w).Encode(receipt)
	default:
		return false
	}
	return true
}
