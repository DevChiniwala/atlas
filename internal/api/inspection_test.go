package api

import (
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/verification"
	"net/http/httptest"
	"testing"
)

func TestInspectionReceipts(t *testing.T) {
	db, e := ledger.Open(t.TempDir())
	if e != nil {
		t.Fatal(e)
	}
	defer db.Close()
	s := &Server{Store: db, Repo: gitops.Repository{Root: t.TempDir()}, Host: "127.0.0.1:7431", Token: "test"}
	receipt := verification.Receipt{ID: "example", Verdict: "NOT_VERIFIED"}
	receipt.Hash = receipt.Digest()
	if e := db.Receipt(receipt.ID, receipt); e != nil {
		t.Fatal(e)
	}
	receipt.ID = "corrupt"
	if e := db.Receipt(receipt.ID, receipt); e != nil {
		t.Fatal(e)
	}
	for _, c := range []struct {
		path, token string
		want        int
	}{{"policy", "", 401}, {"branches", "", 401}, {"receipts/example", "", 401}, {"policy", "test", 200}, {"receipts/example", "test", 200}, {"receipts/corrupt", "test", 500}, {"receipts/missing", "test", 404}, {"receipts/bad!", "test", 400}} {
		r := httptest.NewRequest("GET", "http://"+s.Host+"/api/v1/"+c.path, nil)
		r.Header.Set("Authorization", "Bearer "+c.token)
		w := httptest.NewRecorder()
		s.Handler().ServeHTTP(w, r)
		if w.Code != c.want {
			t.Fatalf("%s: got %d want %d", c.path, w.Code, c.want)
		}
	}
}
