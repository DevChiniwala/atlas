package conflicts

import (
	"io"
	"strings"
	"testing"
)

func TestCopyCannotBypassAnalyzerLimit(t *testing.T) {
	var b limited
	_, err := io.Copy(&b, struct{ io.Reader }{strings.NewReader(strings.Repeat("x", 9<<20))})
	if err != nil || !b.overflow || b.Len() > 8<<20 {
		t.Fatalf("overflow=%v len=%d err=%v", b.overflow, b.Len(), err)
	}
}
