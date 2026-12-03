package ledger_test

import (
	"encoding/json"
	"errors"
	"math"
	"strings"
	"testing"
	"time"

	"github.com/DevChiniwala/atlas/internal/conflicts"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/verification"
)

func TestPruneRetainsCurrentReceiptInputs(t *testing.T) {
	s, e := ledger.Open(t.TempDir())
	if e != nil {
		t.Fatal(e)
	}
	defer s.Close()
	base, left, right, tree, orphan := strings.Repeat("a", 40), strings.Repeat("b", 40), strings.Repeat("c", 40), strings.Repeat("d", 40), strings.Repeat("e", 40)
	// Real current report field names, explicitly NOT_VERIFIED metadata. This
	// retention fixture is neither accepted execution proof nor a landing permit.
	r := verification.Receipt{ID: "retention-only", Verdict: "NOT_VERIFIED", Report: conflicts.Report{Schema: "1", Base: base, Heads: []string{left, right}, Tree: tree}}
	if e = s.Receipt(r.ID, r); e != nil {
		t.Fatal(e)
	}
	for _, oid := range []string{base, left, right, tree, orphan} {
		if e = s.Facts(oid, "symbol", []json.RawMessage{json.RawMessage(`{"name":"Auth"}`)}); e != nil {
			t.Fatal(e)
		}
	}
	result, e := s.Prune(time.Now().Add(time.Hour))
	if e != nil {
		t.Fatal(e)
	}
	for _, oid := range []string{base, left, right, tree} {
		var count int
		if e = s.DB.QueryRow("SELECT count(*) FROM facts WHERE snapshot=?", oid).Scan(&count); e != nil || count != 1 {
			t.Fatalf("referenced snapshot lost: %s count=%d err=%v", oid, count, e)
		}
	}
	if result.Facts != 1 {
		t.Fatalf("only orphan should be removed, got %d", result.Facts)
	}
	var retained verification.Receipt
	if e = s.ReadReceipt(r.ID, &retained); e != nil || retained.Verdict != "NOT_VERIFIED" {
		t.Fatal("receipt modified", e)
	}
}

func TestHashDoesNotIssueFingerprintForUnsupportedValues(t *testing.T) {
	cycle := map[string]any{}
	cycle["self"] = cycle
	for name, value := range map[string]any{"channel": make(chan int), "function": func() {}, "nan": math.NaN(), "raw": json.RawMessage(`{invalid`), "cycle": cycle, "marshaler": privateMarshalError{}} {
		t.Run(name, func(t *testing.T) {
			if got := ledger.Hash(value); got != "" {
				t.Fatalf("invalid value received a usable digest: %s", got)
			}
			got, e := ledger.HashChecked(value)
			if got != "" || e == nil || e.Error() != "cannot fingerprint value: invalid JSON encoding" {
				t.Fatal("expected private error and no digest")
			}
		})
	}
}

type privateMarshalError struct{}

func (privateMarshalError) MarshalJSON() ([]byte, error) {
	return nil, errors.New("private-marshaler-content")
}

func TestValidJSONHashCompatibility(t *testing.T) {
	for _, tc := range []struct {
		value any
		want  string
	}{
		{nil, "74234e98afe7498fb5daf1f36ac2d78acc339464f950703b8c019892f982b90b"},
		{json.RawMessage(` { } `), "44136fa355b3678a1146ad16f7e8649e94fb4fc21fe77e8310c060f61caaff8a"},
		{map[string]string{}, "44136fa355b3678a1146ad16f7e8649e94fb4fc21fe77e8310c060f61caaff8a"},
	} {
		got, e := ledger.HashChecked(tc.value)
		if e != nil || got != tc.want || ledger.Hash(tc.value) != tc.want || !ledger.ValidHash(got) {
			t.Fatal("valid JSON fingerprint changed", got, e)
		}
	}
}

func TestMalformedFactsRollBackWholeBatch(t *testing.T) {
	s, e := ledger.Open(t.TempDir())
	if e != nil {
		t.Fatal(e)
	}
	defer s.Close()
	for _, malformed := range []json.RawMessage{json.RawMessage(`private-invalid-json`), nil, json.RawMessage(` `)} {
		e = s.Facts("snapshot", "symbol", []json.RawMessage{json.RawMessage(`{"ok":true}`), malformed})
		if e == nil || strings.Contains(e.Error(), "private-invalid-json") {
			t.Fatal("malformed fact accepted or private data exposed")
		}
		var count int
		if e = s.DB.QueryRow("SELECT count(*) FROM facts").Scan(&count); e != nil || count != 0 {
			t.Fatal("partial batch persisted", count, e)
		}
	}
}

func TestInvalidApprovalCannotAuthorize(t *testing.T) {
	s, e := ledger.Open(t.TempDir())
	if e != nil {
		t.Fatal(e)
	}
	defer s.Close()
	for _, value := range []string{"", "abc", strings.Repeat("A", 64), strings.Repeat("g", 64), strings.Repeat("a", 63), strings.Repeat("a", 65)} {
		if e = s.Approve(value); e == nil {
			t.Fatal("invalid approval accepted")
		}
		// Even an old or manually corrupted row cannot authorize an empty hash.
		if _, e = s.DB.Exec("INSERT OR IGNORE INTO approvals VALUES(?,?)", value, "fixture"); e != nil {
			t.Fatal(e)
		}
		if s.Approved(value) {
			t.Fatal("invalid stored fingerprint authorized")
		}
	}
}

func TestPruneNullInputsDoNotRetainOrphans(t *testing.T) {
	s, e := ledger.Open(t.TempDir())
	if e != nil {
		t.Fatal(e)
	}
	defer s.Close()
	// Old receipts may lack input_shas, while malformed metadata can contain
	// nulls. Neither case may poison NOT IN and disable orphan cleanup.
	for id, payload := range map[string]json.RawMessage{
		"old":   json.RawMessage(`{"report":{"base_sha":"old-base","candidate_tree_oid":"old-tree"}}`),
		"mixed": json.RawMessage(`{"report":{"input_shas":[null,"kept-input",42,{},[]]}}`),
	} {
		if e = s.Receipt(id, payload); e != nil {
			t.Fatal(e)
		}
	}
	for _, snapshot := range []string{"old-base", "old-tree", "kept-input", "orphan", "42"} {
		if e = s.Facts(snapshot, "symbol", []json.RawMessage{json.RawMessage(`{}`)}); e != nil {
			t.Fatal(e)
		}
	}
	r, e := s.Prune(time.Now().Add(time.Hour))
	if e != nil || r.Facts != 2 || r.Events != 0 {
		t.Fatal("unexpected retention result", r, e)
	}
	var count int
	if e = s.DB.QueryRow("SELECT count(*) FROM facts WHERE snapshot IN ('old-base','old-tree','kept-input')").Scan(&count); e != nil || count != 3 {
		t.Fatal("referenced facts changed", count, e)
	}
}

func TestPruneMalformedReceiptRollsBack(t *testing.T) {
	s, e := ledger.Open(t.TempDir())
	if e != nil {
		t.Fatal(e)
	}
	defer s.Close()
	if e = s.Event("noise", "noise", map[string]bool{"fixture": true}); e != nil {
		t.Fatal(e)
	}
	if e = s.Facts("orphan", "symbol", []json.RawMessage{json.RawMessage(`{}`)}); e != nil {
		t.Fatal(e)
	}
	// Simulate legacy/corrupt storage; the public writer rejects invalid JSON.
	if _, e = s.DB.Exec("INSERT INTO receipts VALUES(?,?)", "corrupt", "{invalid"); e != nil {
		t.Fatal(e)
	}
	r, e := s.Prune(time.Now().Add(time.Hour))
	if e == nil || r != (ledger.PruneResult{}) {
		t.Fatal("corrupt receipt must abort without reporting deletions", r, e)
	}
	for _, table := range []string{"events", "facts", "receipts"} {
		var count int
		if e = s.DB.QueryRow("SELECT count(*) FROM " + table).Scan(&count); e != nil || count != 1 {
			t.Fatal("rollback lost rows", table, count, e)
		}
	}
}
