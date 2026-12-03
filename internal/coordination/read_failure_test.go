package coordination

import (
	"errors"
	"strings"
	"testing"
	"time"

	"github.com/DevChiniwala/atlas/internal/ledger"
)

func TestIntentClaimReadFailuresDoNotPublish(t *testing.T) {
	for _, fault := range []string{"missing-table", "invalid-expiry"} {
		t.Run(fault, func(t *testing.T) {
			store, err := ledger.Open(t.TempDir())
			if err != nil {
				t.Fatal(err)
			}
			defer store.Close()
			s := Service{Store: store, Now: func() time.Time { return time.Unix(1000, 0) }}
			task, err := s.Task("Claim read recovery")
			if err != nil {
				t.Fatal(err)
			}
			// No claim is a supported positive case, distinct from a read failure.
			first, err := s.Intent(task, "agent", "symbol:Auth", "modify", "base")
			if err != nil {
				t.Fatal(err)
			}
			var claimsDDL string
			if err = store.DB.QueryRow("SELECT sql FROM sqlite_master WHERE name='claims'").Scan(&claimsDDL); err != nil {
				t.Fatal(err)
			}
			if fault == "missing-table" {
				_, err = store.DB.Exec("DROP TABLE claims")
			} else {
				_, err = store.DB.Exec("INSERT INTO claims VALUES(?,?,?,?,?)", "symbol:Auth", "other", 1, "private-expiry-canary", "active")
			}
			if err != nil {
				t.Fatal(err)
			}
			id, err := s.Intent(task, "agent", "symbol:Auth", "modify", "base")
			if err == nil || id != "" {
				t.Fatal("claim read failure allowed intent publication")
			}
			if !errors.Is(err, ErrClaimLookupUnavailable) {
				t.Fatal("claim read failure lost its error classification")
			}
			if strings.Contains(err.Error(), "canary") {
				t.Fatal("database content escaped in the failure message")
			}
			var count, version int
			if err = store.DB.QueryRow("SELECT count(*),max(version) FROM intents").Scan(&count, &version); err != nil || count != 1 || version != 1 {
				t.Fatal("failed publication changed history", count, version, err)
			}
			var retained string
			if err = store.DB.QueryRow("SELECT id FROM intents").Scan(&retained); err != nil || retained != first {
				t.Fatal("original intent changed", err)
			}
			if fault == "missing-table" {
				_, err = store.DB.Exec(claimsDDL)
			} else {
				_, err = store.DB.Exec("DELETE FROM claims")
			}
			if err != nil {
				t.Fatal(err)
			}
			if _, err = s.Intent(task, "agent", "symbol:Auth", "modify", "base"); err != nil {
				t.Fatal("could not publish after storage recovery", err)
			}
			if err = store.DB.QueryRow("SELECT count(*),max(version) FROM intents").Scan(&count, &version); err != nil || count != 2 || version != 2 {
				t.Fatal("recovered publication history incorrect", count, version, err)
			}
		})
	}
}
