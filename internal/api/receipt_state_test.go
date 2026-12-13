package api

import (
	"encoding/json"
	"fmt"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/verification"
)

func TestStateAndDetailRequireIntactReceipts(t *testing.T) {
	for _, problem := range []string{"alias", "changed", "missing-hash"} {
		t.Run(problem, func(t *testing.T) {
			store, err := ledger.Open(t.TempDir())
			if err != nil {
				t.Fatal(err)
			}
			defer store.Close()
			s := &Server{Store: store, Host: "127.0.0.1:7431", Token: "local"}
			read := func(path string, want int) string {
				t.Helper()
				r := httptest.NewRequest("GET", "http://"+s.Host+"/api/v1/"+path, nil)
				r.Header.Set("Authorization", "Bearer local")
				w := httptest.NewRecorder()
				s.Handler().ServeHTTP(w, r)
				if w.Code != want || (want != 200 && (strings.Contains(w.Body.String(), "canary") || strings.Contains(w.Body.String(), "\"receipts\""))) {
					t.Errorf("unexpected or partial %s response, status %d (expected %d)", path, w.Code, want)
				}
				return w.Body.String()
			}
			var state struct{ Receipts []verification.Receipt }
			if err = json.Unmarshal([]byte(read("state", 200)), &state); err != nil || state.Receipts == nil || len(state.Receipts) != 0 {
				t.Fatal("empty state must have a receipt array")
			}
			valid := verification.Receipt{ID: "good", Verdict: "NOT_VERIFIED", Reason: "no runtime", Checks: []verification.CheckResult{}}
			valid.Hash = valid.Digest()
			if err = store.Receipt(valid.ID, valid); err != nil {
				t.Fatal(err)
			}
			if err = json.Unmarshal([]byte(read("state", 200)), &state); err != nil || len(state.Receipts) != 1 || state.Receipts[0].Digest() != valid.Hash {
				t.Fatal("intact evidence was lost")
			}
			damaged := valid
			damaged.ID = "bad"
			damaged.Reason = "private-receipt-canary"
			if problem == "alias" {
				damaged.ID = "different"
			}
			damaged.Hash = damaged.Digest()
			if problem == "changed" {
				damaged.Verdict = "PASS"
			}
			if problem == "missing-hash" {
				damaged.Hash = ""
			}
			if err = store.Receipt("bad", damaged); err != nil {
				t.Fatal(err)
			}
			read("receipts/bad", 500)
			read("state", 500)
			read("receipts/good", 200)
		})
	}
}

func TestStateKeepsNewestThirtyReceiptsInOrder(t *testing.T) {
	store, err := ledger.Open(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	defer store.Close()
	for i := 0; i < 32; i++ {
		r := verification.Receipt{ID: fmt.Sprintf("recent-%02d", i), Verdict: "FAIL", Checks: []verification.CheckResult{}}
		r.Hash = r.Digest()
		if err = store.Receipt(r.ID, r); err != nil {
			t.Fatal(err)
		}
	}
	s := &Server{Store: store, Host: "127.0.0.1:7431", Token: "local"}
	r := httptest.NewRequest("GET", "http://"+s.Host+"/api/v1/state", nil)
	r.Header.Set("Authorization", "Bearer local")
	w := httptest.NewRecorder()
	s.Handler().ServeHTTP(w, r)
	var state struct{ Receipts []verification.Receipt }
	if w.Code != 200 || json.Unmarshal(w.Body.Bytes(), &state) != nil || len(state.Receipts) != 30 {
		t.Fatal("receipt window changed")
	}
	for i, receipt := range state.Receipts {
		if receipt.ID != fmt.Sprintf("recent-%02d", 31-i) || receipt.Hash != receipt.Digest() {
			t.Fatal("wrong receipt order or contents", i)
		}
	}
}
