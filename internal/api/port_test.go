package api

import "testing"

func TestDashboardPortRemainsLoopback(t *testing.T) {
	for _, raw := range []string{"0.0.0.0:7431", "-1", "65536", "+80", " 7431", "example.com", "\n"} {
		if _, e := dashboardAddress(raw); e == nil {
			t.Fatalf("accepted %q", raw)
		}
	}
	for raw, want := range map[string]string{"": "127.0.0.1:7431", "0": "127.0.0.1:0", "7432": "127.0.0.1:7432"} {
		got, e := dashboardAddress(raw)
		if e != nil || got != want {
			t.Fatal(got, e)
		}
	}
}
