package api

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/verification"
)

func TestVerificationWorkerPanicRecovery(t *testing.T) {
	s := &Server{Host: "127.0.0.1:7431", Token: "local", jobs: map[string]*Job{}}
	ctx, cancel := context.WithCancel(context.Background())
	job := &Job{ID: "failed-worker", State: "running", cancel: cancel}
	s.jobs[job.ID] = job
	done := make(chan struct{})
	go func() {
		defer close(done)
		s.runVerificationJob(ctx, job, func() (verification.Receipt, error) {
			panic("private-panic-canary")
		})
	}()
	select {
	case <-done:
	case <-time.After(3 * time.Second):
		t.Fatal("worker panic cleanup blocked")
	}
	if job.State != "failed" || job.Receipt != nil || ctx.Err() == nil || job.Error == "" {
		t.Fatal("panic was not a failed, cancelled-context job without a receipt", job.State)
	}
	r := httptest.NewRequest("GET", "http://"+s.Host+"/api/v1/jobs/"+job.ID, nil)
	r.Header.Set("Authorization", "Bearer local")
	w := httptest.NewRecorder()
	s.Handler().ServeHTTP(w, r)
	if w.Code != 200 || strings.Contains(w.Body.String(), "canary") || strings.Contains(w.Body.String(), `"receipt"`) {
		t.Fatal("failed job leaked a panic/receipt or blocked HTTP", w.Code, w.Body.String())
	}
	// This is a worker-lifecycle stub, not proof of successful execution. No
	// receipt is persisted, accepted or available to the landing engine.
	nextCtx, nextCancel := context.WithCancel(context.Background())
	next := &Job{State: "running", cancel: nextCancel}
	s.runVerificationJob(nextCtx, next, func() (verification.Receipt, error) {
		return verification.Receipt{Verdict: "NOT_VERIFIED"}, nil
	})
	if next.State != "completed" || next.Receipt == nil || next.Receipt.Verdict != "NOT_VERIFIED" {
		t.Fatal("next worker could not complete after panic")
	}
}

func TestVerificationWorkerFailureAndCancellation(t *testing.T) {
	for _, kind := range []string{"error", "cancelled-result", "cancelled-panic", "deadline"} {
		t.Run(kind, func(t *testing.T) {
			ctx, cancel := context.WithCancel(context.Background())
			if kind == "deadline" {
				cancel()
				ctx, cancel = context.WithDeadline(context.Background(), time.Now().Add(-time.Second))
			}
			defer cancel()
			job := &Job{State: "running", cancel: cancel}
			s := &Server{}
			s.runVerificationJob(ctx, job, func() (verification.Receipt, error) {
				if kind == "error" {
					return verification.Receipt{}, errors.New("private-worker-canary")
				}
				cancel()
				if kind == "cancelled-panic" {
					panic("private-worker-canary")
				}
				// Even a returned success-shaped value must not be exposed after
				// cancellation. This is only an unpersisted lifecycle stub.
				return verification.Receipt{Verdict: "PASS"}, nil
			})
			want := "cancelled"
			if kind == "error" {
				want = "failed"
			}
			if job.State != want || job.Receipt != nil || strings.Contains(job.Error, "canary") || ctx.Err() == nil {
				t.Fatal("failure/cancellation exposed an incomplete result", job.State)
			}
		})
	}
}

func TestJSONRowsRefusePartialResults(t *testing.T) {
	for _, kind := range []string{"scan", "iteration", "malformed"} {
		t.Run(kind, func(t *testing.T) {
			db, e := sql.Open("sqlite", ":memory:")
			if e != nil {
				t.Fatal(e)
			}
			defer db.Close()
			db.SetMaxOpenConns(1)
			if _, e = db.Exec("CREATE TABLE sample(value)"); e != nil {
				t.Fatal(e)
			}
			var bad any = "private-row-canary"
			if kind == "scan" {
				bad = nil
			}
			if _, e = db.Exec("INSERT INTO sample(value) VALUES(?),(?)", `{"ok":true}`, bad); e != nil {
				t.Fatal(e)
			}
			query := "SELECT value FROM sample ORDER BY rowid"
			if kind == "iteration" {
				query = "SELECT json(value) FROM sample ORDER BY rowid"
				// Prove this fails after a readable first row. A query that failed
				// immediately would not exercise the missing Rows.Err protection.
				rows, e := db.Query(query)
				if e != nil || !rows.Next() {
					t.Fatal("invalid iteration-error fixture", e)
				}
				var first string
				if e = rows.Scan(&first); e != nil || first != `{"ok":true}` {
					t.Fatal("first row not readable", e)
				}
				if rows.Next() || rows.Err() == nil {
					t.Fatal("second row did not fail during iteration")
				}
				rows.Close()
			}
			items, e := readJSONRows(context.Background(), db, query)
			if e == nil || items != nil {
				t.Fatal("partial read accepted", items, e)
			}
			// With one connection, this also detects missing Rows.Close cleanup.
			ctx, cancel := context.WithTimeout(context.Background(), time.Second)
			defer cancel()
			items, e = readJSONRows(ctx, db, `SELECT '{"ok":true}'`)
			if e != nil || len(items) != 1 || string(items[0]) != `{"ok":true}` {
				t.Fatal("connection not reusable after read failure", e)
			}
			items, e = readJSONRows(ctx, db, "SELECT value FROM sample WHERE 0")
			if e != nil || items == nil || len(items) != 0 {
				t.Fatal("empty response changed from array to null", e)
			}
		})
	}
}

func TestAPIReadFailureDoesNotPublishPartialData(t *testing.T) {
	store, e := ledger.Open(t.TempDir())
	if e != nil {
		t.Fatal(e)
	}
	defer store.Close()
	if _, e = store.DB.Exec("INSERT INTO tasks VALUES('good','visible-task-canary','open','2026-12-03'); INSERT INTO receipts VALUES('bad','private-receipt-canary')"); e != nil {
		t.Fatal(e)
	}
	s := &Server{Store: store, Host: "127.0.0.1:7431", Token: "local"}
	r := httptest.NewRequest("GET", "http://"+s.Host+"/api/v1/state", nil)
	r.Header.Set("Authorization", "Bearer local")
	w := httptest.NewRecorder()
	s.Handler().ServeHTTP(w, r)
	if w.Code != 500 || strings.Contains(w.Body.String(), "canary") || strings.Contains(w.Body.String(), `"tasks"`) {
		t.Fatal("malformed receipt produced a partial response", w.Code, w.Body.String())
	}
	if _, e = store.DB.Exec("INSERT INTO tasks VALUES('bad',?,'open','2026-12-02')", []byte("private-task-canary")); e != nil {
		t.Fatal(e)
	}
	r = httptest.NewRequest("GET", "http://"+s.Host+"/api/v1/tasks", nil)
	r.Header.Set("Authorization", "Bearer local")
	w = httptest.NewRecorder()
	s.Handler().ServeHTTP(w, r)
	if w.Code != 500 || strings.Contains(w.Body.String(), "canary") {
		t.Fatal("query error returned partial tasks", w.Code, w.Body.String())
	}
}

func TestResourceResponseArraysPreserved(t *testing.T) {
	store, e := ledger.Open(t.TempDir())
	if e != nil {
		t.Fatal(e)
	}
	defer store.Close()
	s := &Server{Store: store, Host: "127.0.0.1:7431", Token: "local"}
	for route, keys := range map[string][]string{"tasks": {"tasks"}, "agents": {"claims", "sessions"}, "changesets": {"changesets"}, "decisions": {"decisions"}} {
		r := httptest.NewRequest("GET", "http://"+s.Host+"/api/v1/"+route, nil)
		r.Header.Set("Authorization", "Bearer local")
		w := httptest.NewRecorder()
		s.Handler().ServeHTTP(w, r)
		var body map[string]json.RawMessage
		if w.Code != 200 || json.Unmarshal(w.Body.Bytes(), &body) != nil || len(body) != len(keys) {
			t.Fatal("response shape changed", route, w.Code, w.Body.String())
		}
		for _, key := range keys {
			if string(body[key]) != "[]" {
				t.Fatal("empty list changed", route, key, string(body[key]))
			}
		}
	}
}
