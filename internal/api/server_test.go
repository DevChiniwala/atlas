package api

import (
	"github.com/DevChiniwala/atlas/internal/ledger"
	"net/http/httptest"
	"testing"
	"time"
)

func TestLocalAuthorization(t *testing.T) {
	db, e := ledger.Open(t.TempDir())
	if e != nil {
		t.Fatal(e)
	}
	defer db.Close()
	s := &Server{Store: db, Token: "secret", Host: "127.0.0.1:7431", Web: t.TempDir()}
	for _, c := range []struct {
		host, origin, token, method string
		want                        int
	}{{"evil.test", "", "secret", "GET", 403}, {s.Host, "https://evil.test", "secret", "GET", 403}, {s.Host, "", "", "GET", 401}, {s.Host, "", "secret", "POST", 405}, {s.Host, "", "secret", "GET", 200}} {
		r := httptest.NewRequest(c.method, "http://"+c.host+"/api/v1/state", nil)
		r.Header.Set("Origin", c.origin)
		r.Header.Set("Authorization", "Bearer "+c.token)
		w := httptest.NewRecorder()
		s.Handler().ServeHTTP(w, r)
		if w.Code != c.want {
			t.Fatalf("%+v got %d: %s", c, w.Code, w.Body.String())
		}
	}
}

func TestResourceScopedRoutes(t *testing.T) {
	db, e := ledger.Open(t.TempDir())
	if e != nil {
		t.Fatal(e)
	}
	defer db.Close()
	s := &Server{Store: db, Token: "secret", Host: "127.0.0.1:7431", Web: t.TempDir()}
	for _, path := range []string{"/api/v1/tasks", "/api/v1/agents", "/api/v1/changesets", "/api/v1/decisions"} {
		r := httptest.NewRequest("GET", "http://"+s.Host+path, nil)
		r.Header.Set("Authorization", "Bearer secret")
		w := httptest.NewRecorder()
		s.Handler().ServeHTTP(w, r)
		if w.Code != 200 {
			t.Fatalf("%s returned %d: %s", path, w.Code, w.Body.String())
		}
		if w.Header().Get("Content-Type") != "application/json" {
			t.Fatalf("%s missing json content type", path)
		}
	}
}

func TestLocalRateLimit(t *testing.T) {
	s := &Server{Token: "secret", Host: "127.0.0.1:7431", requestWindow: time.Now(), requestCount: 120}
	r := httptest.NewRequest("GET", "http://"+s.Host+"/api/v1/state", nil)
	r.Header.Set("Authorization", "Bearer secret")
	w := httptest.NewRecorder()
	s.Handler().ServeHTTP(w, r)
	if w.Code != 429 || w.Header().Get("Retry-After") == "" {
		t.Fatalf("rate limit missing: %d", w.Code)
	}
}
