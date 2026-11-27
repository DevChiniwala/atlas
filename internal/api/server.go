package api

import (
	"context"
	"crypto/rand"
	"crypto/subtle"
	"encoding/json"
	"fmt"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/graph"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"net"
	"net/http"
	"path/filepath"
	"regexp"
	"strings"
	"sync"
	"time"
)

var branchPattern = regexp.MustCompile(`^[A-Za-z0-9][A-Za-z0-9_./-]{0,255}$`)

type Server struct {
	Repo          gitops.Repository
	Store         *ledger.Store
	Token         string
	Host          string
	Web           string
	Context       context.Context
	mu            sync.Mutex
	jobs          map[string]*Job
	requestWindow time.Time
	requestCount  int
}

func (s *Server) Handler() http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Referrer-Policy", "no-referrer")
		w.Header().Set("Cache-Control", "no-store")
		if r.Host != s.Host {
			http.Error(w, "invalid host", 403)
			return
		}
		origin := r.Header.Get("Origin")
		if origin != "" && origin != "http://"+s.Host {
			http.Error(w, "origin denied", 403)
			return
		}
		if strings.HasPrefix(r.URL.Path, "/api/") {
			w.Header().Set("Content-Type", "application/json")
			if r.URL.Path == "/api/v1/health" && r.Method == "GET" {
				json.NewEncoder(w).Encode(map[string]string{"status": "ok", "version": "1"})
				return
			}
			token := strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")
			if subtle.ConstantTimeCompare([]byte(token), []byte(s.Token)) != 1 {
				http.Error(w, "unauthorized", 401)
				return
			}
			s.mu.Lock()
			if time.Since(s.requestWindow) >= time.Minute {
				s.requestWindow = time.Now()
				s.requestCount = 0
			}
			s.requestCount++
			limited := s.requestCount > 120
			s.mu.Unlock()
			if limited {
				w.Header().Set("Retry-After", "60")
				http.Error(w, "local API rate limit", http.StatusTooManyRequests)
				return
			}
			if s.jobsHandler(w, r) {
				return
			}
			if r.Method != "GET" {
				http.Error(w, "method not allowed", 405)
				return
			}
			if s.inspectionHandler(w, r) {
				return
			}
			if r.URL.Path == "/api/v1/graph" {
				svc := graph.Service{Store: s.Store}
				view, e := svc.FullGraph()
				if e != nil {
					http.Error(w, "graph unavailable", 500)
					return
				}
				json.NewEncoder(w).Encode(view)
				return
			}
			if r.URL.Path == "/api/v1/graph/affected" {
				path := r.URL.Query().Get("path")
				name := r.URL.Query().Get("name")
				if path == "" || name == "" {
					http.Error(w, `{"error":"path and name query params required"}`, 400)
					return
				}
				svc := graph.Service{Store: s.Store}
				affected, e := svc.AffectedAgents(path, name)
				if e != nil {
					http.Error(w, "query failed", 500)
					return
				}
				json.NewEncoder(w).Encode(map[string]any{"affected": affected})
				return
			}
			if r.URL.Path == "/api/v1/graph/stale" {
				svc := graph.Service{Store: s.Store}
				stale, e := svc.StaleDecisions()
				if e != nil {
					http.Error(w, "query failed", 500)
					return
				}
				json.NewEncoder(w).Encode(map[string]any{"stale_decisions": stale})
				return
			}
			if r.URL.Path == "/api/v1/graph/coverage" {
				path := r.URL.Query().Get("path")
				name := r.URL.Query().Get("name")
				if path == "" || name == "" {
					http.Error(w, `{"error":"path and name query params required"}`, 400)
					return
				}
				svc := graph.Service{Store: s.Store}
				coverage, e := svc.ReceiptCoverage(path, name)
				if e != nil {
					http.Error(w, "query failed", 500)
					return
				}
				json.NewEncoder(w).Encode(map[string]any{"coverage": coverage})
				return
			}
			if r.URL.Path == "/api/v1/tasks" {
				rows, e := s.Store.DB.QueryContext(r.Context(), "SELECT json_object('id',id,'title',title,'status',status,'created_at',created_at) FROM tasks ORDER BY created_at DESC LIMIT 200")
				if e != nil {
					http.Error(w, "query failed", 500)
					return
				}
				items := []json.RawMessage{}
				for rows.Next() {
					var raw string
					if e := rows.Scan(&raw); e != nil {
						continue
					}
					items = append(items, json.RawMessage(raw))
				}
				rows.Close()
				if e := rows.Err(); e != nil {
					http.Error(w, "query failed", 500)
					return
				}
				json.NewEncoder(w).Encode(map[string]any{"tasks": items})
				return
			}
			if r.URL.Path == "/api/v1/agents" {
				rows, e := s.Store.DB.QueryContext(r.Context(), "SELECT json_object('scope',scope,'agent',agent,'epoch',epoch,'expires_ms',expires_ms,'state',state) FROM claims ORDER BY scope LIMIT 200")
				if e != nil {
					http.Error(w, "query failed", 500)
					return
				}
				claims := []json.RawMessage{}
				for rows.Next() {
					var raw string
					if e := rows.Scan(&raw); e != nil {
						continue
					}
					claims = append(claims, json.RawMessage(raw))
				}
				rows.Close()
				if e := rows.Err(); e != nil {
					http.Error(w, "query failed", 500)
					return
				}
				sessions, e := s.Store.DB.QueryContext(r.Context(), "SELECT json_object('id',id,'agent',agent,'repo',repo,'worktree',worktree,'branch_ref',branch_ref,'base_sha',base_sha,'started_at',started_at,'ended_at',ended_at,'status',status) FROM sessions ORDER BY started_at DESC LIMIT 200")
				if e != nil {
					http.Error(w, "query failed", 500)
					return
				}
				sess := []json.RawMessage{}
				for sessions.Next() {
					var raw string
					if e := sessions.Scan(&raw); e != nil {
						continue
					}
					sess = append(sess, json.RawMessage(raw))
				}
				sessions.Close()
				if e := sessions.Err(); e != nil {
					http.Error(w, "query failed", 500)
					return
				}
				json.NewEncoder(w).Encode(map[string]any{"claims": claims, "sessions": sess})
				return
			}
			if r.URL.Path == "/api/v1/changesets" {
				rows, e := s.Store.DB.QueryContext(r.Context(), "SELECT json_object('id',id,'session_id',session_id,'receipt_id',receipt_id,'base_sha',base_sha,'head_sha',head_sha,'candidate_sha',candidate_sha,'analyzer_version',analyzer_version,'content_fingerprint',content_fingerprint,'created_at',created_at) FROM changesets ORDER BY created_at DESC LIMIT 200")
				if e != nil {
					http.Error(w, "query failed", 500)
					return
				}
				items := []json.RawMessage{}
				for rows.Next() {
					var raw string
					if e := rows.Scan(&raw); e != nil {
						continue
					}
					items = append(items, json.RawMessage(raw))
				}
				rows.Close()
				if e := rows.Err(); e != nil {
					http.Error(w, "query failed", 500)
					return
				}
				json.NewEncoder(w).Encode(map[string]any{"changesets": items})
				return
			}
			if r.URL.Path == "/api/v1/decisions" {
				rows, e := s.Store.DB.QueryContext(r.Context(), "SELECT json_object('id',id,'receipt_id',receipt_id,'changeset_id',changeset_id,'contract_path',contract_path,'contract_name',contract_name,'contract_signature_hash',contract_signature_hash,'assessment',assessment,'reason',reason,'created_at',created_at,'superseded_by',superseded_by) FROM decisions ORDER BY created_at DESC LIMIT 200")
				if e != nil {
					http.Error(w, "query failed", 500)
					return
				}
				items := []json.RawMessage{}
				for rows.Next() {
					var raw string
					if e := rows.Scan(&raw); e != nil {
						continue
					}
					items = append(items, json.RawMessage(raw))
				}
				rows.Close()
				if e := rows.Err(); e != nil {
					http.Error(w, "query failed", 500)
					return
				}
				json.NewEncoder(w).Encode(map[string]any{"decisions": items})
				return
			}
			if r.URL.Path == "/api/v1/state" {
				state := map[string]any{"repository": s.Repo, "mode": "live", "tasks": []any{}, "claims": []any{}, "events": []any{}, "receipts": []any{}, "graph": []any{}}
				queries := map[string]string{"tasks": "SELECT json_object('id',id,'title',title,'status',status) FROM tasks ORDER BY created_at DESC LIMIT 100", "claims": "SELECT json_object('scope',scope,'agent',agent,'epoch',epoch,'expires_ms',expires_ms,'state',state) FROM claims ORDER BY scope LIMIT 100", "events": "SELECT json_object('sequence',sequence,'type',type,'recorded_at',recorded_at,'payload',json(payload)) FROM events ORDER BY sequence DESC LIMIT 100", "receipts": "SELECT payload FROM receipts ORDER BY rowid DESC LIMIT 30", "graph": "SELECT json_object('snapshot',snapshot,'kind',kind,'fact',json(payload)) FROM facts ORDER BY snapshot,kind,fingerprint LIMIT 500"}
				for k, q := range queries {
					rows, e := s.Store.DB.QueryContext(r.Context(), q)
					if e != nil {
						http.Error(w, "ledger unavailable", 500)
						return
					}
					items := []json.RawMessage{}
					for rows.Next() {
						var raw string
						if e = rows.Scan(&raw); e != nil {
							break
						}
						items = append(items, json.RawMessage(raw))
					}
					iterationErr := rows.Err()
					rows.Close()
					if e != nil || iterationErr != nil {
						http.Error(w, "ledger read failed", 500)
						return
					}
					state[k] = items
				}
				json.NewEncoder(w).Encode(state)
				return
			}
			http.NotFound(w, r)
			return
		}
		http.FileServer(http.Dir(s.Web)).ServeHTTP(w, r)
	})
}
func Serve(ctx context.Context, r gitops.Repository, s *ledger.Store, web string) error {
	listener, e := net.Listen("tcp", "127.0.0.1:7431")
	if e != nil {
		return e
	}
	server := &Server{Repo: r, Store: s, Token: rand.Text(), Host: listener.Addr().String(), Web: filepath.Clean(web), Context: ctx}
	fmt.Printf("Local dashboard: http://%s/dashboard/#token=%s\n", server.Host, server.Token)
	httpServer := &http.Server{Handler: server.Handler(), ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 10 * time.Second, WriteTimeout: 60 * time.Second, IdleTimeout: 30 * time.Second, MaxHeaderBytes: 16384}
	go func() {
		<-ctx.Done()
		shutdown, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		httpServer.Shutdown(shutdown)
	}()
	e = httpServer.Serve(listener)
	if e == http.ErrServerClosed {
		return nil
	}
	return e
}
