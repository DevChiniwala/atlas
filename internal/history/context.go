// Package history stores opt-in, task-bound, untrusted supporting context.
// No verification or landing code consults these records for authorization.
package history

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"io"
	"os"
	"path"
	"regexp"
	"strings"
	"time"

	"github.com/DevChiniwala/atlas/internal/connections"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/ledger"
)

var idPattern = regexp.MustCompile(`^[A-Za-z0-9_-]{1,128}$`)
var symbolPattern = regexp.MustCompile(`^[A-Za-z_$][A-Za-z0-9_$.]{0,95}$`)
var pathPattern = regexp.MustCompile(`^[A-Za-z0-9_@ /.-]{1,160}$`)
var hashPattern = regexp.MustCompile(`^[a-f0-9]{64}$`)
var remotePattern = regexp.MustCompile(`^(sessions|memories|connectors):[A-Za-z0-9_:-]{1,256}$`)
var labeledSecret = regexp.MustCompile(`(?i)(bearer\s+|(?:token|password|secret|api[_-]?key)\s*[:=]\s*)[^\s"'<>]+`)
var knownSecret = regexp.MustCompile(`\b(?:gh[pousr]_[A-Za-z0-9_]{16,}|github_pat_[A-Za-z0-9_]{16,}|AKIA[A-Z0-9]{16}|sk-[A-Za-z0-9_-]{16,})\b`)
var privateKey = regexp.MustCompile(`(?s)-----BEGIN [^-]*PRIVATE KEY-----.*?(?:-----END [^-]*PRIVATE KEY-----|$)`)
var credentialURL = regexp.MustCompile(`https?://[^/\s@]+@[^\s]+`)

func digest(b []byte) string   { h := sha256.Sum256(b); return hex.EncodeToString(h[:]) }
func fingerprint(v any) string { b, _ := json.Marshal(v); return digest(b) }
func Redact(s string) string {
	if token := os.Getenv("ATLAS_OPENCRAWL_TOKEN"); token != "" {
		s = strings.ReplaceAll(s, token, "[REDACTED]")
	}
	s = labeledSecret.ReplaceAllString(s, "${1}[REDACTED]")
	s = privateKey.ReplaceAllString(s, "[REDACTED]")
	s = credentialURL.ReplaceAllString(s, "[REDACTED_URL]")
	return knownSecret.ReplaceAllString(s, "[REDACTED]")
}

type Preview struct {
	Schema          string `json:"schema_version"`
	Task            string `json:"task_id"`
	Scope           string `json:"scope"`
	Snapshot        string `json:"snapshot_sha"`
	Connection      string `json:"connection_fingerprint"`
	Query           string `json:"outbound_query"`
	Hash            string `json:"preview_hash"`
	SharingApproved bool   `json:"sharing_approved"`
}
type Evidence struct {
	RemoteID      string `json:"remote_id"`
	SourceURI     string `json:"source_uri"`
	Source        string `json:"source_type"`
	Excerpt       string `json:"redacted_excerpt"`
	Hash          string `json:"content_sha256"`
	SourceTime    string `json:"source_timestamp"`
	RemoteVersion string `json:"remote_version"`
	Trust         string `json:"trust_level"`
}
type Response struct {
	Schema         string     `json:"schema_version"`
	Status         string     `json:"status"`
	Reason         string     `json:"reason"`
	Evidence       []Evidence `json:"evidence"`
	Privacy        string     `json:"privacy_status,omitempty"`
	SessionPrivacy string     `json:"current_session_status,omitempty"`
	Tool           string     `json:"tool,omitempty"`
	SchemaHash     string     `json:"tool_schema_sha256,omitempty"`
	ServerVersion  string     `json:"server_version,omitempty"`
	AdapterVersion string     `json:"adapter_version,omitempty"`
	FetchedAt      string     `json:"fetched_at,omitempty"`
}
type Run struct {
	ID           string   `json:"id"`
	Preview      Preview  `json:"request"`
	Response     Response `json:"response"`
	CapturedAt   string   `json:"captured_at"`
	Stale        bool     `json:"potentially_stale"`
	StaleReasons []string `json:"stale_reasons"`
}

func ScopeQuery(scope string) (string, error) {
	kind, value, ok := strings.Cut(scope, ":")
	if !ok || (kind != "file" && kind != "symbol") {
		return "", errors.New("scope must be file:PATH or symbol:PATH#NAME")
	}
	file, name, hasSymbol := strings.Cut(value, "#")
	if kind == "symbol" && (!hasSymbol || !symbolPattern.MatchString(name)) || kind == "file" && hasSymbol {
		return "", errors.New("invalid symbol scope")
	}
	if !pathPattern.MatchString(file) || path.Clean(file) != file || strings.HasPrefix(file, "/") {
		return "", errors.New("invalid scope path")
	}
	for _, part := range strings.Split(file, "/") {
		if part == "" || strings.HasPrefix(part, ".") || strings.TrimSpace(part) != part {
			return "", errors.New("scope cannot contain private or escaping path components")
		}
	}
	if !(strings.HasSuffix(file, ".ts") || strings.HasSuffix(file, ".tsx") || strings.HasSuffix(file, ".mts") || strings.HasSuffix(file, ".cts")) {
		return "", errors.New("scope must identify a TypeScript path")
	}
	query := strings.TrimSpace(file + " " + name)
	if len(query) > 256 || Redact(query) != query {
		return "", errors.New("scope is too long or contains sensitive tokens")
	}
	return query, nil
}
func taskExists(s *ledger.Store, task string) error {
	if !idPattern.MatchString(task) {
		return errors.New("invalid task ID")
	}
	var id string
	if s.DB.QueryRow("SELECT id FROM tasks WHERE id=?", task).Scan(&id) != nil {
		return errors.New("task not found")
	}
	return nil
}
func Prepare(ctx context.Context, r gitops.Repository, s *ledger.Store, task, scope string) (Preview, string, error) {
	p := Preview{Schema: "1", Task: task, Scope: scope}
	if e := taskExists(s, task); e != nil {
		return p, "", e
	}
	query, e := ScopeQuery(scope)
	if e != nil {
		return p, "", e
	}
	p.Query = query
	head, e := gitops.Run(ctx, r.Root, nil, "rev-parse", "--verify", "HEAD^{commit}")
	if e != nil {
		return p, "", errors.New("committed HEAD required")
	}
	p.Snapshot = strings.TrimSpace(string(head))
	if !gitops.IsOID(p.Snapshot) {
		return p, "", errors.New("invalid HEAD")
	}
	_, value, _ := strings.Cut(scope, ":")
	file, _, _ := strings.Cut(value, "#")
	entry, e := gitops.Run(ctx, r.Root, nil, "ls-tree", "-z", p.Snapshot, "--", file)
	if e != nil || !(strings.HasPrefix(string(entry), "100644 blob ") || strings.HasPrefix(string(entry), "100755 blob ")) {
		return p, "", errors.New("scope must name a committed regular file")
	}
	config, e := connections.Read(r.Common)
	if e != nil {
		return p, "", errors.New("OpenCrawl not connected; explicit discovery required")
	}
	if token := os.Getenv("ATLAS_OPENCRAWL_TOKEN"); token != "" && strings.Contains(config.Endpoint, token) {
		return p, "", errors.New("credential-bearing endpoint refused")
	}
	p.Connection = fingerprint(config)
	p.Hash = fingerprint(p)
	return p, config.Endpoint, nil
}

func Decode(raw []byte) (Response, error) {
	var r Response
	if len(raw) > 65536 {
		return r, errors.New("context response exceeds 64 KiB")
	}
	d := json.NewDecoder(strings.NewReader(string(raw)))
	d.DisallowUnknownFields()
	if d.Decode(&r) != nil || r.Schema != "1" || len(r.Evidence) > 5 {
		return r, errors.New("invalid context response")
	}
	var trailing any
	if d.Decode(&trailing) != io.EOF {
		return r, errors.New("context response must contain one JSON document")
	}
	if r.Status != "AVAILABLE" && r.Status != "PARTIAL" && r.Status != "UNAVAILABLE" {
		return r, errors.New("invalid context status")
	}
	if len(r.Reason) > 64 || len(r.Privacy) > 64 || len(r.ServerVersion) > 128 || len(r.AdapterVersion) > 128 {
		return r, errors.New("oversized context metadata")
	}
	r.Reason = Redact(r.Reason)
	r.Privacy = Redact(r.Privacy)
	if r.Privacy != "" && r.Privacy != "server_reports_tool_outputs_excluded" && r.Privacy != "server_defaults_unconfirmed" {
		return r, errors.New("invalid privacy metadata")
	}
	if r.SessionPrivacy != "" && r.SessionPrivacy != "excluded" && r.SessionPrivacy != "included" && r.SessionPrivacy != "unavailable" && r.SessionPrivacy != "unconfirmed" {
		return r, errors.New("invalid current-session metadata")
	}
	if r.Status == "UNAVAILABLE" {
		if len(r.Evidence) > 0 {
			return r, errors.New("unavailable context cannot contain evidence")
		}
		return guardMetadata(r)
	}
	if (r.Tool != "opencrawl_search_v1" && r.Tool != "opencrawl_search" && r.Tool != "search") || !hashPattern.MatchString(r.SchemaHash) || r.AdapterVersion != "atlas-context/1 mcp-sdk/1.32.2" {
		return r, errors.New("invalid context provenance")
	}
	if _, e := time.Parse(time.RFC3339Nano, r.FetchedAt); e != nil {
		return r, errors.New("invalid capture timestamp")
	}
	seen := map[string]bool{}
	for i, item := range r.Evidence {
		if !remotePattern.MatchString(item.RemoteID) || Redact(item.RemoteID) != item.RemoteID || seen[item.RemoteID] || len(item.Excerpt) > 4096 || strings.ContainsRune(item.Excerpt, 0) || item.Trust != "untrusted" {
			return r, errors.New("invalid evidence")
		}
		seen[item.RemoteID] = true
		if !strings.HasPrefix(item.RemoteID, item.Source+":") || item.Source != "sessions" && item.Source != "memories" && item.Source != "connectors" {
			return r, errors.New("invalid evidence source")
		}
		if item.SourceTime != "" {
			if _, e := time.Parse(time.RFC3339Nano, item.SourceTime); e != nil {
				return r, errors.New("invalid source time")
			}
		}
		if item.RemoteVersion != "" && !hashPattern.MatchString(item.RemoteVersion) {
			return r, errors.New("invalid remote version")
		}
		item.Excerpt = Redact(item.Excerpt)
		item.SourceURI = "opencrawl:" + item.RemoteID
		item.Hash = digest([]byte(item.Excerpt))
		r.Evidence[i] = item
	}
	return guardMetadata(r)
}
func guardMetadata(r Response) (Response, error) {
	r.ServerVersion = Redact(r.ServerVersion)
	if token := os.Getenv("ATLAS_OPENCRAWL_TOKEN"); token != "" {
		normalized, _ := json.Marshal(r)
		if strings.Contains(string(normalized), token) {
			return Response{}, errors.New("credential-bearing context metadata refused")
		}
	}
	return r, nil
}
