package coordination

import (
	"github.com/DevChiniwala/atlas/internal/ledger"
	"testing"
)

func TestIntentRisksUseLatestVersionAndDistinctAgents(t *testing.T) {
	db, err := ledger.Open(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	s := Service{Store: db}
	a, _ := s.Task("provider")
	b, _ := s.Task("consumer")
	if _, err = s.Intent(a, "agent-a", "symbol:AuthResponse", "modify", "base"); err != nil {
		t.Fatal(err)
	}
	latest, err := s.Intent(a, "agent-a", "symbol:AuthResponse", "replace", "base")
	if err != nil {
		t.Fatal(err)
	}
	if _, err = s.Intent(b, "agent-b", "symbol:AuthResponse", "modify", "other-base"); err != nil {
		t.Fatal(err)
	}
	risks, err := s.Risks()
	if err != nil || len(risks) != 1 {
		t.Fatalf("%+v %v", risks, err)
	}
	if risks[0].LeftID != latest || risks[0].Classification != "POTENTIAL_SEMANTIC_CONFLICT" {
		t.Fatalf("%+v", risks)
	}
}
func TestScopeMatching(t *testing.T) {
	for _, tc := range []struct {
		a, b string
		want bool
	}{{"file:src/", "file:src/auth.ts", true}, {"file:src/", "file:src2/auth.ts", false}, {"symbol:A", "symbol:B", false}, {"api:/auth", "api:/auth", true}, {"file:auth.ts", "symbol:auth", false}} {
		if scopesOverlap(tc.a, tc.b) != tc.want {
			t.Fatalf("%+v", tc)
		}
	}
}
