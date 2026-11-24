package ledger

import (
	"encoding/json"
	"testing"
)

func TestDurabilityAndIdempotency(t *testing.T) {
	dir := t.TempDir()
	s, e := Open(dir)
	if e != nil {
		t.Fatal(e)
	}
	for range 2 {
		if e = s.Event("same", "test", map[string]string{"ok": "yes"}); e != nil {
			t.Fatal(e)
		}
	}
	var n int
	s.DB.QueryRow("SELECT count(*) FROM events").Scan(&n)
	if n != 1 {
		t.Fatal(n)
	}
	if e = s.Approve("abc"); e != nil {
		t.Fatal(e)
	}
	if e = s.Receipt("receipt", map[string]string{"gate": "NOT_VERIFIED"}); e != nil {
		t.Fatal(e)
	}
	s.Close()
	s, e = Open(dir)
	if e != nil {
		t.Fatal(e)
	}
	defer s.Close()
	var v map[string]string
	if e = s.ReadReceipt("receipt", &v); e != nil || v["gate"] != "NOT_VERIFIED" {
		t.Fatal(e, v)
	}
	if !s.Approved("abc") {
		t.Fatal("approval lost")
	}
	if e = s.Facts("sha", "symbol", []json.RawMessage{json.RawMessage(`{"name":"A"}`)}); e != nil {
		t.Fatal(e)
	}
}
