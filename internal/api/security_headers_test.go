package api

import (
	"net/http/httptest"
	"strings"
	"testing"
)

func TestEmbeddingProtectionOnEveryResponse(t *testing.T) {
	s := &Server{Token: "test", Host: "127.0.0.1:7431", Web: t.TempDir()}
	for _, path := range []string{"/", "/dashboard/", "/api/v1/health", "/api/v1/state"} {
		r := httptest.NewRequest("GET", "http://"+s.Host+path, nil)
		w := httptest.NewRecorder()
		s.Handler().ServeHTTP(w, r)
		if w.Header().Get("X-Frame-Options") != "DENY" || !strings.Contains(w.Header().Get("Content-Security-Policy"), "frame-ancestors 'none'") {
			t.Fatalf("%s missing frame restriction", path)
		}
	}
	r := httptest.NewRequest("GET", "http://evil.invalid/", nil)
	w := httptest.NewRecorder()
	s.Handler().ServeHTTP(w, r)
	if w.Code != 403 || w.Header().Get("X-Frame-Options") != "DENY" {
		t.Fatal("host denial lost security headers")
	}
}
