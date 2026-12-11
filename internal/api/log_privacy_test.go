package api

import (
	"bytes"
	"log/slog"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/DevChiniwala/atlas/internal/ledger"
)

func TestFailedQueryLogsExcludeRequestValues(t *testing.T) {
	store, err := ledger.Open(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	store.Close()
	var logs bytes.Buffer
	previous := slog.Default()
	slog.SetDefault(slog.New(slog.NewJSONHandler(&logs, nil)))
	t.Cleanup(func() { slog.SetDefault(previous) })
	server := &Server{Store: store, Token: "local-fixture", Host: "127.0.0.1:7431"}
	request := httptest.NewRequest("GET", "http://127.0.0.1:7431/api/v1/graph/affected?path=private-query-marker&name=private-query-marker", nil)
	request.Header.Set("Authorization", "Bearer local-fixture")
	response := httptest.NewRecorder()
	server.Handler().ServeHTTP(response, request)
	if response.Code != 500 {
		t.Fatalf("closed-store control returned %d", response.Code)
	}
	if logs.Len() == 0 {
		t.Fatal("query failure was not logged")
	}
	if strings.Contains(logs.String(), "private-query-marker") || strings.Contains(logs.String(), "local-fixture") {
		t.Fatal("request values leaked into failure log")
	}
}
