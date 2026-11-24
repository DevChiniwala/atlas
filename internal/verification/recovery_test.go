package verification

import (
	"context"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"testing"
)

func TestRecoveryOnlyReconcilesMatchingTarget(t *testing.T) {
	r, git := fixture(t)
	s, err := ledger.Open(r.Common)
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	a := LandingAttempt{Receipt: "interrupted-fixture", Commit: git("rev-parse", "left"), Target: "refs/heads/atlas/staging", Old: git("rev-parse", "main")}
	if err = s.Event("attempt", "integration.landing", a); err != nil {
		t.Fatal(err)
	}
	git("update-ref", a.Target, a.Old)
	results, err := Recover(context.Background(), r, s, true)
	if err != nil || len(results) != 1 || results[0].Recorded {
		t.Fatalf("%+v %v", results, err)
	}
	if git("rev-parse", a.Target) != a.Old {
		t.Fatal("recovery moved target")
	}
	git("update-ref", a.Target, a.Commit)
	results, err = Recover(context.Background(), r, s, false)
	if err != nil || len(results) != 1 || results[0].Recorded || results[0].State != "TARGET_MATCHES_RECORDED_COMMIT" {
		t.Fatalf("%+v %v", results, err)
	}
	results, err = Recover(context.Background(), r, s, true)
	if err != nil || len(results) != 1 || !results[0].Recorded {
		t.Fatalf("%+v %v", results, err)
	}
	results, err = Recover(context.Background(), r, s, true)
	if err != nil || len(results) != 0 {
		t.Fatalf("not idempotent: %+v %v", results, err)
	}
	if git("rev-parse", a.Target) != a.Commit {
		t.Fatal("recovery moved target")
	}
}
