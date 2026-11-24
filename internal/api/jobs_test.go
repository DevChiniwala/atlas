package api

import (
	"context"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestVerificationRequestBoundaries(t *testing.T) {
	db, err := ledger.Open(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	s := &Server{Store: db, Token: "secret", Host: "127.0.0.1:7431"}
	for _, tc := range []struct {
		name, body, token string
		want              int
	}{
		{"unauthenticated", `{"left":"a","right":"b","approved":true}`, "", 401},
		{"no consent", `{"left":"a","right":"b"}`, "secret", 403},
		{"argument injection", `{"left":"--repo","right":"b","approved":true}`, "secret", 400},
		{"unknown field", `{"left":"a","right":"b","command":"sh"}`, "secret", 400},
		{"trailing JSON", `{"left":"a","right":"b"} {}`, "secret", 400},
		{"oversized", `{"left":"` + strings.Repeat("a", 5000) + `"}`, "secret", 400},
		{"missing policy", `{"left":"a","right":"b","approved":true}`, "secret", 422},
	} {
		t.Run(tc.name, func(t *testing.T) {
			r := httptest.NewRequest("POST", "http://"+s.Host+"/api/v1/verify", strings.NewReader(tc.body))
			r.Header.Set("Content-Type", "application/json")
			r.Header.Set("Authorization", "Bearer "+tc.token)
			w := httptest.NewRecorder()
			s.Handler().ServeHTTP(w, r)
			if w.Code != tc.want {
				t.Fatalf("got %d: %s", w.Code, w.Body.String())
			}
			if len(s.jobs) != 0 {
				t.Fatal("rejected request started a job")
			}
		})
	}
}

func TestCancellationRequiresAuthorization(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	s := &Server{Token: "secret", Host: "127.0.0.1:7431", jobs: map[string]*Job{"job": {ID: "job", State: "running", cancel: cancel}}}
	for _, token := range []string{"", "secret"} {
		r := httptest.NewRequest("POST", "http://"+s.Host+"/api/v1/jobs/job/cancel", nil)
		r.Header.Set("Authorization", "Bearer "+token)
		w := httptest.NewRecorder()
		s.Handler().ServeHTTP(w, r)
		if token == "" {
			if w.Code != 401 || ctx.Err() != nil {
				t.Fatal("unauthorized cancellation")
			}
		} else if w.Code != 202 || ctx.Err() == nil {
			t.Fatal("authorized cancellation failed")
		}
	}
}
