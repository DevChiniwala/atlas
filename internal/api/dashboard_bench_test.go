package api

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/DevChiniwala/atlas/internal/conflicts"
	"github.com/DevChiniwala/atlas/internal/graph"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/verification"
)

// BenchmarkDashboardReads uses the actual receipt transaction and HTTP handler.
// Synthetic failed checks model stored data only. There is no container execution,
// socket transfer, compression or browser rendering in the timed section.
func BenchmarkDashboardReads(b *testing.B) {
	for _, size := range []int{1, 100} {
		b.Run(fmt.Sprintf("receipts-%d", size), func(b *testing.B) {
			store, err := ledger.Open(b.TempDir())
			if err != nil {
				b.Fatal(err)
			}
			defer store.Close()
			for i := 0; i < size; i++ {
				seedDashboardRecord(b, store, i)
			}
			for _, route := range []string{"state", "graph"} {
				b.Run(route, func(b *testing.B) {
					req := httptest.NewRequest("GET", "http://127.0.0.1:7431/api/v1/"+route, nil)
					req.Header.Set("Authorization", "Bearer local")
					var response *httptest.ResponseRecorder
					b.ReportAllocs()
					for b.Loop() {
						srv := &Server{Host: req.Host, Token: "local", Store: store}
						response = httptest.NewRecorder()
						srv.Handler().ServeHTTP(response, req)
						if response.Code != 200 {
							b.Fatalf("unexpected HTTP status %d", response.Code)
						}
					}
					var data struct {
						Receipts []json.RawMessage
						Events   []json.RawMessage
						Sessions []json.RawMessage
						Symbols  []json.RawMessage
						Edges    []json.RawMessage
					}
					if err := json.Unmarshal(response.Body.Bytes(), &data); err != nil {
						b.Fatal(err)
					}
					if route == "state" && (len(data.Receipts) != min(size, 30) || len(data.Events) != size) {
						b.Fatal("unexpected dashboard window")
					}
					if route == "graph" && (len(data.Sessions) != size || len(data.Symbols) != size*2 || len(data.Edges) != size) {
						b.Fatal("incomplete graph projection")
					}
					b.ReportMetric(float64(response.Body.Len()), "bytes/response")
				})
			}
		})
	}
}

func seedDashboardRecord(b *testing.B, store *ledger.Store, i int) {
	b.Helper()
	evidence := json.RawMessage(`{"analyzer_version":"synthetic","states":{"candidate":{"symbols":[{"symbol_key":"response","name":"AuthResponse","path":"auth.ts","signature_hash":"v1"},{"symbol_key":"caller","name":"LoginPage","path":"consumer.ts","signature_hash":"v1"}],"dependencies":[{"from":{"symbol_key":"caller","path":"consumer.ts"},"to":{"symbol_key":"response","path":"auth.ts"},"kind":"reference","confidence":"compiler-bound"}]}}}`)
	r := verification.Receipt{
		ID:      fmt.Sprintf("fixture-%03d", i),
		Verdict: "FAIL", Reason: "synthetic failed check",
		Created: time.Unix(int64(i), 0).UTC().Format(time.RFC3339Nano),
		Report:  conflicts.Report{Schema: "1", Refs: []string{"refs/heads/a", "refs/heads/b"}, Heads: []string{strings.Repeat("a", 40), strings.Repeat("b", 40)}, Base: strings.Repeat("c", 40), Tree: fmt.Sprintf("%040x", i+1), Classification: "NO_DETECTED_CONFLICT", Gate: "NOT_VERIFIED", Evidence: evidence},
		Checks:  []verification.CheckResult{{Name: "synthetic", Status: "FAIL", Exit: 1, Log: strings.Repeat("x", 16*1024)}},
	}
	r.Hash = r.Digest()
	if err := store.ReceiptWith(r.ID, r, func(tx *sql.Tx) error {
		return graph.ProjectVerification(tx, graph.VerificationInput{ID: r.ID, Report: r.Report, Verdict: r.Verdict, Reason: r.Reason, Created: r.Created})
	}); err != nil {
		b.Fatal(err)
	}
}
