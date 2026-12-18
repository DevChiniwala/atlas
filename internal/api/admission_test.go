package api

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/verification"
)

// Exercise the interval between the 202 response and the background job.
// Advance a real Git ref synchronously, without a scheduling or sleep race.
type admissionWriter struct {
	*httptest.ResponseRecorder
	onAccepted func(Job)
}

func (w *admissionWriter) Write(body []byte) (int, error) {
	n, err := w.ResponseRecorder.Write(body)
	if w.Code == http.StatusAccepted && w.onAccepted != nil {
		var accepted Job
		if e := json.Unmarshal(w.Body.Bytes(), &accepted); e != nil {
			return n, e
		}
		f := w.onAccepted
		w.onAccepted = nil
		f(accepted)
	}
	return n, err
}

func TestVerificationAdmission(t *testing.T) {
	for _, tc := range []string{
		"left", "right", "policy", "policy-removed", "missing-at-admission", "removed",
		"unchanged", "policy-reformatted", "cancel", "restart", "duplicate", "shutdown",
	} {
		t.Run(tc, func(t *testing.T) {
			root := t.TempDir()
			serverContext, cancel := context.WithCancel(t.Context())
			defer cancel()
			git := func(input string, args ...string) string {
				t.Helper()
				b, err := gitops.Run(t.Context(), root, []byte(input), args...)
				if err != nil {
					t.Fatalf("Git %s: %v", args[0], err)
				}
				return strings.TrimSpace(string(b))
			}
			git("", "init", "-b", "fixture")
			commit := func(content, parent string) string {
				t.Helper()
				blob := git(content+"\n", "hash-object", "-w", "--stdin")
				tree := git("100644 blob "+blob+"\tfixture.ts\n", "mktree")
				args := []string{"-c", "user.name=ATLAS fixture", "-c", "user.email=test@atlas.invalid", "commit-tree", tree, "-m", content}
				if parent != "" {
					args = append(args, "-p", parent)
				}
				return git("", args...)
			}
			// The two tips always conflict textually. Even on a regression the control
			// cannot start Docker. A same-content child only changes commit identity.
			base := commit("base", "")
			left, right := commit("left", base), commit("right", base)
			const a, b = "refs/heads/agent/a", "refs/heads/agent/b"
			if tc != "missing-at-admission" {
				git("", "update-ref", a, left)
			}
			git("", "update-ref", b, right)
			repo, err := gitops.Discover(t.Context(), root)
			if err != nil {
				t.Fatal(err)
			}
			db, err := ledger.Open(repo.Common)
			if err != nil {
				t.Fatal(err)
			}
			defer db.Close()
			s := &Server{Repo: repo, Store: db, Token: "test", Host: "127.0.0.1:7431", Context: serverContext}
			if err := os.Mkdir(filepath.Join(root, ".atlas"), 0700); err != nil {
				t.Fatal(err)
			}
			policy := verification.Policy{Version: 1, Image: "sha256:" + strings.Repeat("b", 64), Checks: []verification.Check{{Name: "fixture", Argv: []string{"/bin/false"}, Timeout: 10}}}
			writePolicy := func() {
				t.Helper()
				raw, err := json.Marshal(policy)
				if err != nil {
					t.Fatal(err)
				}
				if err := os.WriteFile(filepath.Join(root, ".atlas", "config.json"), raw, 0600); err != nil {
					t.Fatal(err)
				}
				if err := db.Approve(ledger.Hash(policy)); err != nil {
					t.Fatal(err)
				}
			}
			writePolicy()
			const pair = `{"left":"agent/a","right":"agent/b","approved":true}`
			request := func(method, route, body string, w http.ResponseWriter) {
				r := httptest.NewRequest(method, "http://"+s.Host+"/api/v1/"+route, bytes.NewBufferString(body))
				r.Header.Set("Authorization", "Bearer test")
				r.Header.Set("Content-Type", "application/json")
				s.Handler().ServeHTTP(w, r)
			}
			var id, refs string
			w := &admissionWriter{httptest.NewRecorder(), func(j Job) {
				if j.State != "running" || j.ID == "" {
					t.Fatal("expected a running job")
				}
				id = j.ID
				switch tc {
				case "left":
					git("", "update-ref", a, commit("left", left), left)
				case "right":
					git("", "update-ref", b, commit("right", right), right)
				case "policy":
					policy.Checks[0].Timeout++
					writePolicy() // Even a separately approved policy needs its own review.
				case "policy-removed":
					if err := os.Remove(filepath.Join(root, ".atlas", "config.json")); err != nil {
						t.Fatal(err)
					}
				case "policy-reformatted":
					raw, err := json.MarshalIndent(policy, "", "  ")
					if err != nil {
						t.Fatal(err)
					}
					if err = os.WriteFile(filepath.Join(root, ".atlas", "config.json"), raw, 0600); err != nil {
						t.Fatal(err)
					}
				case "restart":
					cancel()
				case "shutdown":
					cancel()
					if s.waitForJobs(time.Millisecond) {
						t.Fatal("shutdown ignored an admitted job before its worker started")
					}
					out := httptest.NewRecorder()
					request("POST", "verify", pair, out)
					if out.Code != http.StatusServiceUnavailable {
						t.Fatalf("verification admission remained open during shutdown: %d", out.Code)
					}
				case "missing-at-admission":
					git("", "update-ref", a, left)
				case "removed":
					git("", "update-ref", "-d", b, right)
				case "cancel":
					out := httptest.NewRecorder()
					request("POST", "jobs/"+id+"/cancel", "", out)
					if out.Code != 202 {
						t.Fatal("cancellation failed")
					}
				case "duplicate":
					out := httptest.NewRecorder()
					request("POST", "verify", pair, out)
					if out.Code != 429 {
						t.Fatal("concurrent submission was not refused")
					}
				}
				refs = git("", "show-ref")
			}}
			request("POST", "verify", pair, w)
			if w.Code != 202 || id == "" {
				t.Fatalf("expected job acknowledgement, status %d", w.Code)
			}
			deadline := time.Now().Add(20 * time.Second)
			for {
				s.mu.Lock()
				state := s.jobs[id].State
				s.mu.Unlock()
				if state != "running" {
					break
				}
				if time.Now().After(deadline) {
					t.Fatal("verification did not settle")
				}
				time.Sleep(5 * time.Millisecond)
			}
			out := httptest.NewRecorder()
			request("GET", "jobs/"+id, "", out)
			var actual Job
			if out.Code != 200 || json.Unmarshal(out.Body.Bytes(), &actual) != nil || actual.ID != id {
				t.Fatal("cannot inspect completed job")
			}
			if refs != git("", "show-ref") {
				t.Fatal("worker changed a Git reference")
			}
			var rows int
			if err := db.DB.QueryRow("SELECT count(*) FROM receipts").Scan(&rows); err != nil {
				t.Fatal(err)
			}
			switch tc {
			case "unchanged", "policy-reformatted", "duplicate":
				if actual.State != "completed" || actual.Receipt == nil || actual.Receipt.Verdict != "FAIL" || actual.Receipt.Report.Classification != "TEXTUAL_CONFLICT" || rows != 1 {
					t.Fatalf("expected one genuine textual conflict, got %q with %d receipts", actual.State, rows)
				}
				r := actual.Receipt
				if len(r.Report.Heads) != 2 || r.Report.Heads[0] != left || r.Report.Heads[1] != right || r.PolicyHash != ledger.Hash(policy) || !r.Intact(r.ID) {
					t.Fatal("receipt does not match the admitted selection")
				}
			case "cancel", "restart", "shutdown":
				if actual.State != "cancelled" || actual.Receipt != nil || rows != 0 {
					t.Fatalf("cancellation state %q, receipts %d", actual.State, rows)
				}
				if tc == "shutdown" && !s.waitForJobs(time.Second) {
					t.Fatal("cancelled admission did not settle")
				}
				if tc == "restart" {
					s = &Server{Repo: repo, Store: db, Host: s.Host, Token: "test"}
					restarted := httptest.NewRecorder()
					request("GET", "jobs/"+id, "", restarted)
					if restarted.Code != 404 {
						t.Fatal("a restarted server restored an ephemeral job")
					}
				}
			default:
				if actual.State != "failed" || actual.Receipt != nil || rows != 0 {
					t.Fatalf("stale selection finished as %q with %d stored results", actual.State, rows)
				}
				if !strings.Contains(actual.Error, "review again") || strings.Contains(actual.Error, root) {
					t.Fatal("missing or unsafe failure diagnostic")
				}
			}
		})
	}
}
