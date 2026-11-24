package main

import "testing"

func TestUsage(t *testing.T) {
	if got := run(nil); got != 2 {
		t.Fatalf("got %d", got)
	}
}
func TestUnknown(t *testing.T) {
	if got := run([]string{"land"}); got != 2 {
		t.Fatalf("unimplemented landing must refuse: %d", got)
	}
}
func TestVersion(t *testing.T) {
	if got := run([]string{"version"}); got != 0 {
		t.Fatalf("got %d", got)
	}
}
