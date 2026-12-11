package main

import (
	"context"
	"encoding/json"
	"io"
	"os"
	"strings"
	"testing"

	"github.com/DevChiniwala/atlas/internal/coordination"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/ledger"
)

func taskCommandOutput(t *testing.T, store *ledger.Store, id, status string) (int, string) {
	t.Helper()
	reader, writer, err := os.Pipe()
	if err != nil {
		t.Fatal(err)
	}
	previous := os.Stdout
	var code int
	func() {
		os.Stdout = writer
		defer func() { os.Stdout = previous; writer.Close() }()
		code = coordinate(context.Background(), gitops.Repository{}, store, []string{"task", "update", id, status})
	}()
	defer reader.Close()
	raw, err := io.ReadAll(reader)
	if err != nil {
		t.Fatal(err)
	}
	return code, string(raw)
}

func TestTaskCommandDistinguishesRejectedAndUnavailable(t *testing.T) {
	store, err := ledger.Open(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	code, raw := taskCommandOutput(t, store, "private-id-marker", "completed")
	if code != 2 || strings.Contains(raw, "private-id-marker") {
		t.Fatalf("invalid task did not return private usage failure: code=%d", code)
	}
	store.Close()
	code, raw = taskCommandOutput(t, store, "fixture-id", "completed")
	var response struct {
		Code int `json:"exit_code"`
	}
	if err = json.Unmarshal([]byte(raw), &response); err != nil || code != 4 || response.Code != 4 {
		t.Fatalf("unavailable store did not return execution failure: %d / %d / %v", code, response.Code, err)
	}
}

func TestTaskCommandUpdatesOnlyAdvisoryState(t *testing.T) {
	store, err := ledger.Open(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { store.Close() })
	id, err := (coordination.Service{Store: store}).Task("CLI transition fixture")
	if err != nil {
		t.Fatal(err)
	}
	code, raw := taskCommandOutput(t, store, id, "completed")
	var response struct {
		ID     string `json:"id"`
		Status string `json:"status"`
	}
	if err = json.Unmarshal([]byte(raw), &response); err != nil || code != 0 || response.ID != id || response.Status != "completed" {
		t.Fatalf("valid update response failed: %d / %v", code, err)
	}
	var count int
	if err = store.DB.QueryRow("SELECT count(*) FROM receipts").Scan(&count); err != nil || count != 0 {
		t.Fatalf("task completion granted verification: %d / %v", count, err)
	}
}
