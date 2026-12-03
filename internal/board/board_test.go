package board

import (
	"context"
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/DevChiniwala/atlas/internal/conflicts"
	"github.com/DevChiniwala/atlas/internal/connections"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/verification"
)

func fixture(t *testing.T) (gitops.Repository, *ledger.Store, Plan) {
	t.Helper()
	dir := t.TempDir()
	ctx := context.Background()
	git := func(args ...string) string {
		t.Helper()
		b, e := gitops.Run(ctx, dir, nil, args...)
		if e != nil {
			t.Fatal(e)
		}
		return strings.TrimSpace(string(b))
	}
	git("init", "-b", "main")
	if e := os.WriteFile(filepath.Join(dir, "auth.ts"), []byte("export {}"), 0644); e != nil {
		t.Fatal(e)
	}
	git("add", ".")
	git("-c", "user.name=Fixture", "-c", "user.email=fixture@atlas.invalid", "commit", "-m", "base")
	git("branch", "agent/a")
	git("branch", "agent/b")
	r, e := gitops.Discover(ctx, dir)
	if e != nil {
		t.Fatal(e)
	}
	s, e := ledger.Open(r.Common)
	if e != nil {
		t.Fatal(e)
	}
	t.Cleanup(s.Close)
	if e = os.Mkdir(filepath.Join(dir, ".atlas"), 0700); e != nil {
		t.Fatal(e)
	}
	if e = os.WriteFile(filepath.Join(dir, ".atlas/config.json"), []byte(`{"version":1,"checks":[]}`), 0600); e != nil {
		t.Fatal(e)
	}
	policy, e := verification.Load(dir)
	if e != nil {
		t.Fatal(e)
	}
	head, tree := git("rev-parse", "HEAD"), git("rev-parse", "HEAD^{tree}")
	// Synthetic metadata-only unit fixture. This is never execution evidence.
	receipt := verification.Receipt{ID: "unit-receipt", Report: conflicts.Report{Schema: "1", Repository: r, Refs: []string{"refs/heads/agent/a", "refs/heads/agent/b"}, Heads: []string{head, head}, Base: head, Tree: tree, Classification: "UNKNOWN", Gate: "NOT_VERIFIED"}, PolicyHash: ledger.Hash(policy), Verdict: "NOT_VERIFIED", Reason: "synthetic metadata fixture; no checks executed", Created: time.Now().UTC().Format(time.RFC3339Nano)}
	receipt.Hash = receipt.Digest()
	if e = s.Receipt(receipt.ID, receipt); e != nil {
		t.Fatal(e)
	}
	if e = connections.Save(r.Common, "https://example.com/mcp"); e != nil {
		t.Fatal(e)
	}
	p, _, e := Build(ctx, r, s, receipt.ID, "workspace-fixture", "integration", "atlas-fixture")
	if e != nil {
		t.Fatal(e)
	}
	return r, s, p
}
func TestMetadataOnlyPlanAndChangedInputs(t *testing.T) {
	r, s, p := fixture(t)
	if Validate(p) != nil || len(p.Arguments.Posts) != 1 || p.Arguments.Posts[0].Follow || len(p.Arguments.Posts[0].Mentions) != 0 || !strings.Contains(p.Arguments.Posts[0].Text, "NOT_VERIFIED") {
		t.Fatal(p)
	}
	if strings.Contains(p.Arguments.Posts[0].Text, "synthetic metadata") || strings.Contains(p.Arguments.Posts[0].Text, "auth.ts") {
		t.Fatal("shared reason/source contents")
	}
	for _, channel := range []string{"opencrawl", "OPencrawl", "private channel", "../escape"} {
		if _, _, e := Build(context.Background(), r, s, p.ReceiptID, "workspace-fixture", channel, "atlas-fixture"); e == nil {
			t.Fatal("unsupported destination accepted", channel)
		}
	}
	if e := os.WriteFile(filepath.Join(r.Root, ".atlas/config.json"), []byte(`{"version":1,"checks":[{"name":"changed"}]}`), 0600); e != nil {
		t.Fatal(e)
	}
	if _, _, e := Build(context.Background(), r, s, p.ReceiptID, "workspace-fixture", "integration", "atlas-fixture"); e == nil {
		t.Fatal("changed policy accepted")
	}
}
func TestPreparationReservationAndAmbiguousOutcome(t *testing.T) {
	_, s, p := fixture(t)
	now := time.Now().UTC()
	prepared, e := Prepare(s, p, strings.Repeat("a", 64), now)
	if e != nil {
		t.Fatal(e)
	}
	if e = Reserve(s, prepared.ID, "wrong", now); e == nil {
		t.Fatal("wrong hash accepted")
	}
	if e = Reserve(s, prepared.ID, prepared.ApprovalHash, now.Add(11*time.Minute)); e == nil {
		t.Fatal("expired consent accepted")
	}
	if e = Reserve(s, prepared.ID, prepared.ApprovalHash, now.Add(-time.Second)); e == nil {
		t.Fatal("clock reversal accepted")
	}
	var wg sync.WaitGroup
	out := make(chan error, 2)
	for range 2 {
		wg.Add(1)
		go func() { defer wg.Done(); out <- Reserve(s, prepared.ID, prepared.ApprovalHash, now) }()
	}
	wg.Wait()
	close(out)
	accepted := 0
	for e := range out {
		if e == nil {
			accepted++
		}
	}
	if accepted != 1 {
		t.Fatalf("%d dispatchers reserved", accepted)
	}
	if _, e = Forget(s, prepared.ID, true, now); e == nil {
		t.Fatal("pending dispatch deleted")
	}
	if e = Finish(s, prepared.ID, "OUTCOME_UNKNOWN", 0, now); e != nil {
		t.Fatal(e)
	}
	if e = Reserve(s, prepared.ID, prepared.ApprovalHash, now); e == nil {
		t.Fatal("ambiguous dispatch retried")
	}
	if _, e = Forget(s, prepared.ID, true, now); e == nil {
		t.Fatal("ambiguous evidence deleted")
	}
}
func TestEventTransactionsAndExplicitDeletion(t *testing.T) {
	_, s, p := fixture(t)
	now := time.Now()
	prepared, e := Prepare(s, p, strings.Repeat("b", 64), now)
	if e != nil {
		t.Fatal(e)
	}
	if _, e = s.DB.Exec("CREATE TRIGGER fail_board_dispatch BEFORE INSERT ON events WHEN NEW.type='board.notification_dispatching' BEGIN SELECT RAISE(ABORT,'forced board event failure'); END;"); e != nil {
		t.Fatal(e)
	}
	if e = Reserve(s, prepared.ID, prepared.ApprovalHash, now); e == nil || !strings.Contains(e.Error(), "forced board event failure") {
		t.Fatal("event failure ignored", e)
	}
	status, e := Read(s, prepared.ID, now)
	if e != nil || status.State != "PREPARED" {
		t.Fatal("partial reservation committed", status, e)
	}
	if _, e = s.DB.Exec("DROP TRIGGER fail_board_dispatch"); e != nil {
		t.Fatal(e)
	}
	if e = Reserve(s, prepared.ID, prepared.ApprovalHash, now); e != nil {
		t.Fatal(e)
	}
	if _, e = s.DB.Exec("CREATE TRIGGER fail_board_finish BEFORE INSERT ON events WHEN NEW.type='board.notification_finished' BEGIN SELECT RAISE(ABORT,'forced board finish failure'); END;"); e != nil {
		t.Fatal(e)
	}
	if e = Finish(s, prepared.ID, "ACKNOWLEDGED", 12, now); e == nil || !strings.Contains(e.Error(), "forced board finish failure") {
		t.Fatal("outcome event failure ignored", e)
	}
	status, e = Read(s, prepared.ID, now)
	if e != nil || status.State != "DISPATCHING" || status.RemoteID != 0 {
		t.Fatal("false acknowledgment persisted", status, e)
	}
	if _, e = s.DB.Exec("DROP TRIGGER fail_board_finish"); e != nil {
		t.Fatal(e)
	}
	if e = Finish(s, prepared.ID, "ACKNOWLEDGED", 12, now); e != nil {
		t.Fatal(e)
	}
	if _, e = Forget(s, prepared.ID, false, now); e != nil {
		t.Fatal(e)
	}
	if _, e = Read(s, prepared.ID, now); e != nil {
		t.Fatal("dry run deleted state")
	}
	if _, e = Forget(s, prepared.ID, true, now); e != nil {
		t.Fatal(e)
	}
	if _, e = Read(s, prepared.ID, now); e == nil {
		t.Fatal("explicit deletion did not remove state")
	}
}
func TestSchemaRollbackAndIntegrity(t *testing.T) {
	_, s, p := fixture(t)
	if _, e := s.DB.Exec("CREATE TABLE board_publications(fake TEXT)"); e != nil {
		t.Fatal(e)
	}
	if _, e := Prepare(s, p, strings.Repeat("a", 64), time.Now()); e == nil {
		t.Fatal("migration collision accepted")
	}
	var count int
	s.DB.QueryRow("SELECT COUNT(*) FROM sqlite_master WHERE name='board_migrations'").Scan(&count)
	if count != 0 {
		t.Fatal("partial migration persisted")
	}
	_, s, p = fixture(t)
	prepared, e := Prepare(s, p, strings.Repeat("a", 64), time.Now())
	if e != nil {
		t.Fatal(e)
	}
	if _, e = s.DB.Exec("INSERT INTO board_migrations VALUES(2)"); e != nil {
		t.Fatal(e)
	}
	if _, e = Read(s, prepared.ID, time.Now()); e == nil {
		t.Fatal("future schema read")
	}
	if _, e = Prepare(s, p, strings.Repeat("a", 64), time.Now()); e == nil {
		t.Fatal("future schema modified")
	}
	p.Arguments.Posts[0].Text = "forged"
	if Validate(p) == nil {
		t.Fatal("changed payload accepted")
	}
	if Hash(make(chan int)) != "" {
		t.Fatal("marshal error produced a valid fingerprint")
	}
	r, s, p := fixture(t)
	var receipt verification.Receipt
	if e := s.ReadReceipt(p.ReceiptID, &receipt); e != nil {
		t.Fatal(e)
	}
	receipt.Verdict = "PASS"
	receipt.Hash = receipt.Digest()
	raw, _ := json.Marshal(receipt)
	if _, e := s.DB.Exec("UPDATE receipts SET payload=? WHERE id=?", string(raw), receipt.ID); e != nil {
		t.Fatal(e)
	}
	if _, _, e := Build(context.Background(), r, s, receipt.ID, "workspace-fixture", "integration", "atlas-fixture"); e == nil {
		t.Fatal("inconsistent synthetic PASS advertised")
	}
	_, s, p = fixture(t)
	prepared, e = Prepare(s, p, strings.Repeat("a", 64), time.Now())
	if e != nil {
		t.Fatal(e)
	}
	if _, e = s.DB.Exec("UPDATE board_publications SET state='PASS' WHERE id=?", prepared.ID); e != nil {
		t.Fatal(e)
	}
	if _, e = Read(s, prepared.ID, time.Now()); e == nil {
		t.Fatal("corrupt outcome accepted")
	}
}
