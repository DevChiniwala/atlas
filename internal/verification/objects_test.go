package verification

import (
	"os"
	"path/filepath"
	"sync"
	"testing"
)

func TestObjectInstallationConcurrentAndComplete(t *testing.T) {
	dir := t.TempDir()
	dest := filepath.Join(dir, "object")
	data := []byte("immutable compressed object bytes")
	var wg sync.WaitGroup
	for i := 0; i < 8; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			if err := installObject(dest, data); err != nil {
				t.Error(err)
			}
		}()
	}
	wg.Wait()
	got, err := os.ReadFile(dest)
	if err != nil || string(got) != string(data) {
		t.Fatalf("incomplete object: %q %v", got, err)
	}
	files, err := os.ReadDir(dir)
	if err != nil || len(files) != 1 {
		t.Fatalf("temporary object leak: %v %v", files, err)
	}
}
