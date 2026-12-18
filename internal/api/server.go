package api

import (
	"context"
	"crypto/rand"
	"crypto/subtle"
	"encoding/json"
	"fmt"
	"log/slog"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/graph"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/verification"
)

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
	running       sync.WaitGroup
	stopping      bool
}

// A cancelled verification job still has to remove its container and scratch
// candidate. Shutdown waits this long for that cleanup before the process exits.
const jobCleanupTimeout = 30 * time.Second

func (s *Server) Handler() http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("Content-Security-Policy", "frame-ancestors 'none'; base-uri 'self'; object-src 'none'")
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
					slog.Error("graph query failed")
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
					slog.Error("affected agents query failed")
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
					slog.Error("stale decisions query failed")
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
					slog.Error("coverage query failed")
					http.Error(w, "query failed", 500)
					return
				}
				json.NewEncoder(w).Encode(map[string]any{"coverage": coverage})
				return
			}
			if r.URL.Path == "/api/v1/tasks" {
				items, e := readJSONRows(r.Context(), s.Store.DB, "SELECT json_object('id',id,'title',title,'status',status,'created_at',created_at) FROM tasks ORDER BY created_at DESC LIMIT 200")
				if e != nil {
					slog.Error("tasks query failed")
					http.Error(w, "query failed", 500)
					return
				}
				json.NewEncoder(w).Encode(map[string]any{"tasks": items})
				return
			}
			if r.URL.Path == "/api/v1/agents" {
				claims, e := readJSONRows(r.Context(), s.Store.DB, "SELECT json_object('scope',scope,'agent',agent,'epoch',epoch,'expires_ms',expires_ms,'state',state) FROM claims ORDER BY scope LIMIT 200")
				if e != nil {
					slog.Error("claims query failed")
					http.Error(w, "query failed", 500)
					return
				}
				sess, e := readJSONRows(r.Context(), s.Store.DB, "SELECT json_object('id',id,'agent',agent,'repo',repo,'worktree',worktree,'branch_ref',branch_ref,'base_sha',base_sha,'started_at',started_at,'ended_at',ended_at,'status',status) FROM sessions ORDER BY started_at DESC LIMIT 200")
				if e != nil {
					slog.Error("sessions query failed")
					http.Error(w, "query failed", 500)
					return
				}
				json.NewEncoder(w).Encode(map[string]any{"claims": claims, "sessions": sess})
				return
			}
			if r.URL.Path == "/api/v1/changesets" {
				items, e := readJSONRows(r.Context(), s.Store.DB, "SELECT json_object('id',id,'session_id',session_id,'receipt_id',receipt_id,'base_sha',base_sha,'head_sha',head_sha,'candidate_sha',candidate_sha,'analyzer_version',analyzer_version,'content_fingerprint',content_fingerprint,'created_at',created_at) FROM changesets ORDER BY created_at DESC LIMIT 200")
				if e != nil {
					slog.Error("changesets query failed")
					http.Error(w, "query failed", 500)
					return
				}
				json.NewEncoder(w).Encode(map[string]any{"changesets": items})
				return
			}
			if r.URL.Path == "/api/v1/decisions" {
				items, e := readJSONRows(r.Context(), s.Store.DB, "SELECT json_object('id',id,'receipt_id',receipt_id,'changeset_id',changeset_id,'contract_path',contract_path,'contract_name',contract_name,'contract_signature_hash',contract_signature_hash,'assessment',assessment,'reason',reason,'created_at',created_at,'superseded_by',superseded_by) FROM decisions ORDER BY created_at DESC LIMIT 200")
				if e != nil {
					slog.Error("decisions query failed")
					http.Error(w, "query failed", 500)
					return
				}
				json.NewEncoder(w).Encode(map[string]any{"decisions": items})
				return
			}
			if r.URL.Path == "/api/v1/state" {
				state, err := readState(r.Context(), s.Store.DB)
				if err != nil {
					http.Error(w, "ledger unavailable", http.StatusInternalServerError)
					return
				}
				state["repository"] = s.Repo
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
	address, e := dashboardAddress(os.Getenv("ATLAS_DASHBOARD_PORT"))
	if e != nil {
		return e
	}
	listener, e := net.Listen("tcp", address)
	if e != nil {
		return e
	}
	server := &Server{Repo: r, Store: s, Token: rand.Text(), Host: listener.Addr().String(), Web: filepath.Clean(web), Context: ctx}
	fmt.Printf("Local dashboard: http://%s/dashboard/#token=%s\n", server.Host, server.Token)
	return server.serve(ctx, listener)
}

func (s *Server) serve(ctx context.Context, listener net.Listener) error {
	httpServer := &http.Server{Handler: s.Handler(), ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 10 * time.Second, WriteTimeout: 60 * time.Second, IdleTimeout: 30 * time.Second, MaxHeaderBytes: 16384}
	stopped := make(chan struct{})
	go func() {
		defer close(stopped)
		<-ctx.Done()
		shutdown, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		httpServer.Shutdown(shutdown)
	}()
	e := httpServer.Serve(listener)
	if e != http.ErrServerClosed {
		return e
	}
	// Serve returns as soon as Shutdown starts. Let it finish, then let
	// cancelled jobs clean up before the caller closes the ledger and exits.
	<-stopped
	if !s.waitForJobs(jobCleanupTimeout) {
		fmt.Fprintln(os.Stderr, "Verification cleanup did not finish; atlas recover reports leftover containers and scratch directories.")
	}
	return nil
}

// startJob runs a verification job in the background and tracks it for shutdown.
func (s *Server) startJob(ctx context.Context, job *Job, run func() (verification.Receipt, error)) {
	s.mu.Lock()
	stopping := s.stopping
	if !stopping {
		s.running.Add(1)
	}
	s.mu.Unlock()
	if stopping {
		// A request admitted before shutdown can arrive after the wait began.
		// Its context is already cancelled, so the job ends here at once.
		s.runVerificationJob(ctx, job, run)
		return
	}
	go func() {
		defer s.running.Done()
		s.runVerificationJob(ctx, job, run)
	}()
}

// waitForJobs reports whether every running job finished within the limit.
func (s *Server) waitForJobs(limit time.Duration) bool {
	// No job is tracked after this point, so Add never runs concurrently with Wait.
	s.mu.Lock()
	s.stopping = true
	s.mu.Unlock()
	done := make(chan struct{})
	go func() {
		s.running.Wait()
		close(done)
	}()
	timer := time.NewTimer(limit)
	defer timer.Stop()
	select {
	case <-done:
		return true
	case <-timer.C:
		return false
	}
}
func dashboardAddress(raw string) (string, error) {
	if raw == "" {
		raw = "7431"
	}
	for _, r := range raw {
		if r < '0' || r > '9' {
			return "", fmt.Errorf("ATLAS_DASHBOARD_PORT requires a port number (0 selects an unused port)")
		}
	}
	port, e := strconv.Atoi(raw)
	if e != nil || port < 0 || port > 65535 {
		return "", fmt.Errorf("ATLAS_DASHBOARD_PORT is outside 0..65535")
	}
	return net.JoinHostPort("127.0.0.1", strconv.Itoa(port)), nil
}
