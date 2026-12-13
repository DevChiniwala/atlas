package main

import (
	"encoding/json"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"

	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/verification"
)

func TestReceiptDisplayRequiresIntactEvidence(t *testing.T) {
	root := t.TempDir()
	if err := exec.Command("git", "init", "-q", root).Run(); err != nil {
		t.Fatal(err)
	}
	common := filepath.Join(root, ".git")
	run := func(id string, text bool) (int, string) {
		args := []string{"--repo", root, "receipt", "show", id}
		if text {
			args = append(args, "--text")
		}
		return commandOutput(t, args...)
	}
	if code, _ := run("unknown", false); code != 2 {
		t.Errorf("unknown receipt returned %d", code)
	}
	if _, err := os.Stat(filepath.Join(common, "atlas")); !os.IsNotExist(err) {
		t.Error("a receipt lookup initialized a fresh ledger")
	}
	store, err := ledger.Open(common)
	if err != nil {
		t.Fatal(err)
	}
	defer store.Close()
	valid := verification.Receipt{ID: "valid", Verdict: "NOT_VERIFIED", Reason: "no runtime", Checks: []verification.CheckResult{}}
	valid.Hash = valid.Digest()
	changed := valid
	changed.ID = "changed"
	changed.Hash = changed.Digest()
	changed.Reason = "untrusted-receipt-canary"
	changed.Verdict = "PASS"
	for key, r := range map[string]verification.Receipt{"valid": valid, "alias": valid, "changed": changed} {
		if err = store.Receipt(key, r); err != nil {
			t.Fatal(err)
		}
	}
	if _, err = store.DB.Exec("INSERT INTO receipts VALUES('malformed','private-invalid-json')"); err != nil {
		t.Fatal(err)
	}
	for _, short := range []bool{false, true} {
		if code, out := run("valid", short); code != 0 || !strings.Contains(out, "NOT_VERIFIED") {
			t.Errorf("valid historical receipt not displayed, code %d", code)
		}
		if code, _ := run("absent", short); code != 2 {
			t.Errorf("missing row returned %d", code)
		}
		for _, id := range []string{"changed", "alias", "malformed"} {
			code, out := run(id, short)
			var message struct {
				Error string
				Exit  int `json:"exit_code"`
			}
			if code != 4 || json.Unmarshal([]byte(out), &message) != nil || message.Exit != 4 || message.Error == "" || strings.Contains(out, "canary") || strings.Contains(out, "PASS") || strings.Contains(out, "private-invalid") {
				t.Errorf("receipt %s (text %t) should give a private execution error, got code %d", id, short, code)
			}
		}
	}
}
