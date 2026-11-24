package verification

import (
	"strconv"
	"testing"
)

func TestContainerOwnershipAndExpiry(t *testing.T) {
	now := int64(1000)
	for _, tc := range []struct {
		owner, managed, expiry string
		want                   bool
	}{{"ours", "1", "999", true}, {"ours", "1", "1001", false}, {"other", "1", "999", false}, {"ours", "0", "999", false}, {"ours", "1", "invalid", false}, {"ours", "1", strconv.FormatInt(0, 10), false}} {
		got := expiredOwner(map[string]string{"io.atlas.repository": tc.owner, "io.atlas.managed": tc.managed, "io.atlas.expires": tc.expiry}, "ours", now)
		if got != tc.want {
			t.Fatalf("%+v got %v", tc, got)
		}
	}
}
