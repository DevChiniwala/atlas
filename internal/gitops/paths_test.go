package gitops

import "testing"

func TestPortablePathBoundaries(t *testing.T) {
	for _, p := range []string{"../escape", "a/../../escape", "/absolute", "C:stream", "a\\b", ".git/config", "a/.GIT/config", "NUL", "aux.txt", "COM1.ts", "a/trailing.", "a/trailing ", "a/question?", "a/new\nline"} {
		if ValidPath(p) {
			t.Errorf("accepted %q", p)
		}
	}
	for _, p := range []string{"src/你好.ts", "space directory/file.ts", "a/b.ts", "community.ts"} {
		if !ValidPath(p) {
			t.Errorf("rejected %q", p)
		}
	}
}
