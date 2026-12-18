package api

import (
	"context"
	"crypto/rand"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"regexp"
	"slices"
	"strings"
	"time"

	"github.com/DevChiniwala/atlas/internal/conflicts"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/verification"
)

var branchPattern = regexp.MustCompile(`^[A-Za-z0-9][A-Za-z0-9_./-]{0,255}$`)

// Report only a fixed recovery instruction. Git and policy errors can contain
// repository paths and raw values, which must not enter the job response.
var errSelectionChanged = errors.New("reviewed inputs unavailable")

// Capture input identities before acknowledging a job. A later ref lookup
// must never select a different tip, even when its tree has the same bytes.
func admissionHeads(ctx context.Context, repo gitops.Repository, left, right string) ([2]string, error) {
	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	var heads [2]string
	for i, name := range [2]string{left, right} {
		_, oid, err := gitops.Ref(ctx, repo, name)
		if err != nil {
			return [2]string{}, errSelectionChanged
		}
		heads[i] = oid
	}
	return heads, ctx.Err()
}

type Job struct {
	ID      string                `json:"id"`
	State   string                `json:"state"`
	Receipt *verification.Receipt `json:"receipt,omitempty"`
	Error   string                `json:"error,omitempty"`
	cancel  context.CancelFunc
}

func (s *Server) jobsHandler(w http.ResponseWriter, r *http.Request) bool {
	if strings.HasPrefix(r.URL.Path, "/api/v1/jobs/") {
		id := strings.TrimPrefix(r.URL.Path, "/api/v1/jobs/")
		cancel := strings.HasSuffix(id, "/cancel")
		id = strings.TrimSuffix(id, "/cancel")
		s.mu.Lock()
		defer s.mu.Unlock()
		job := s.jobs[id]
		if job == nil {
			http.NotFound(w, r)
			return true
		}
		if cancel && r.Method == "POST" {
			if job.State == "running" {
				job.cancel()
			}
			w.WriteHeader(202)
		} else if r.Method != "GET" {
			http.Error(w, "method not allowed", 405)
			return true
		}
		json.NewEncoder(w).Encode(job)
		return true
	}
	if r.URL.Path != "/api/v1/preflight" && r.URL.Path != "/api/v1/verify" {
		return false
	}
	if r.Method != "POST" {
		http.Error(w, "POST required", 405)
		return true
	}
	if !strings.HasPrefix(r.Header.Get("Content-Type"), "application/json") {
		http.Error(w, "JSON required", 415)
		return true
	}
	var request struct {
		Left     string `json:"left"`
		Right    string `json:"right"`
		Approved bool   `json:"approved"`
	}
	decoder := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096))
	decoder.DisallowUnknownFields()
	if e := decoder.Decode(&request); e != nil {
		http.Error(w, "invalid JSON", 400)
		return true
	}
	var extra any
	if decoder.Decode(&extra) != io.EOF {
		http.Error(w, "extra JSON", 400)
		return true
	}
	if !branchPattern.MatchString(request.Left) || !branchPattern.MatchString(request.Right) {
		http.Error(w, "invalid branches", 400)
		return true
	}
	if r.URL.Path == "/api/v1/preflight" {
		ctx, cancel := context.WithTimeout(r.Context(), 45*time.Second)
		defer cancel()
		c, e := gitops.Prepare(ctx, s.Repo, request.Left, request.Right)
		if e != nil {
			http.Error(w, "candidate unavailable", 422)
			return true
		}
		defer c.Close()
		report, e := conflicts.Preflight(ctx, c)
		if e != nil {
			http.Error(w, "analysis failed", 500)
			return true
		}
		json.NewEncoder(w).Encode(report)
		return true
	}
	if !request.Approved {
		http.Error(w, "explicit execution approval required", 403)
		return true
	}
	p, e := verification.Load(s.Repo.Root)
	if e != nil || p.Validate() != nil || !s.Store.Approved(ledger.Hash(p)) {
		http.Error(w, "valid approved policy required", 422)
		return true
	}
	s.mu.Lock()
	if s.stopping || (s.Context != nil && s.Context.Err() != nil) {
		s.mu.Unlock()
		http.Error(w, "dashboard is shutting down", http.StatusServiceUnavailable)
		return true
	}
	if s.jobs == nil {
		s.jobs = map[string]*Job{}
	}
	for _, j := range s.jobs {
		if j.State == "running" {
			s.mu.Unlock()
			http.Error(w, "verification already running", 429)
			return true
		}
	}
	if len(s.jobs) >= 64 {
		for id, j := range s.jobs {
			if j.State != "running" {
				delete(s.jobs, id)
			}
		}
	}
	parent := s.Context
	if parent == nil {
		parent = context.Background()
	}
	ctx, cancel := context.WithTimeout(parent, 3*time.Hour)
	job := &Job{ID: rand.Text(), State: "running", cancel: cancel}
	s.jobs[job.ID] = job
	s.running.Add(1)
	response := *job
	s.mu.Unlock()

	// Track the reservation before capturing inputs or acknowledging it. A
	// shutdown during either step still has to wait for this job to settle.
	var heads [2]string
	admissionErr := errSelectionChanged
	defer s.startJob(ctx, job, func() (verification.Receipt, error) {
		if admissionErr != nil || ctx.Err() != nil {
			return verification.Receipt{}, errSelectionChanged
		}
		c, e := gitops.Prepare(ctx, s.Repo, request.Left, request.Right)
		if e != nil {
			return verification.Receipt{}, errSelectionChanged
		}
		defer c.Close()
		// Prepare resolved both names again. Only the immutable candidate and
		// policy captured at admission can reach the verifier. An approved
		// replacement policy is still a different selection.
		current, err := verification.Load(s.Repo.Root)
		if err != nil || ledger.Hash(current) != ledger.Hash(p) || !slices.Equal(c.Heads, heads[:]) {
			return verification.Receipt{}, errSelectionChanged
		}
		return verification.Verify(ctx, c, p, s.Store, "refs/heads/atlas/staging")
	})
	heads, admissionErr = admissionHeads(r.Context(), s.Repo, request.Left, request.Right)
	w.WriteHeader(http.StatusAccepted)
	json.NewEncoder(w).Encode(response)
	return true
}

func (s *Server) runVerificationJob(ctx context.Context, job *Job, run func() (verification.Receipt, error)) {
	defer func() {
		if recover() != nil {
			s.mu.Lock()
			job.State = "failed"
			job.Error = "verification unavailable; inspect CLI diagnostics"
			job.Receipt = nil
			if ctx.Err() != nil {
				job.State = "cancelled"
			}
			s.mu.Unlock()
		}
		// Sample cancellation before this cleanup, so a worker panic remains a
		// failed job rather than being mistaken for our own context cancellation.
		job.cancel()
	}()
	receipt, e := run()
	s.mu.Lock()
	defer s.mu.Unlock()
	job.Receipt = nil
	job.Error = ""
	if ctx.Err() != nil {
		job.State = "cancelled"
		return
	}
	if e != nil {
		job.State = "failed"
		job.Error = "verification unavailable; inspect CLI diagnostics"
		if errors.Is(e, errSelectionChanged) {
			job.Error = "Verification inputs changed or are unavailable. Refresh both branches and the policy, then review again."
		}
		return
	}
	job.State = "completed"
	job.Receipt = &receipt
}
