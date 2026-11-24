package gitops

import (
	"io"
	"strings"
	"testing"
)

func TestCopyCannotBypassGitLimit(t *testing.T) {
	var b capped
	_, err := io.Copy(&b, struct{ io.Reader }{strings.NewReader(strings.Repeat("x", 33<<20))})
	if err != nil || !b.overflow || b.Len() > 32<<20 {
		t.Fatalf("overflow=%v len=%d err=%v", b.overflow, b.Len(), err)
	}
}
