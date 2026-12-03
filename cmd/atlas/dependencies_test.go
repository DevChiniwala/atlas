package main

import (
	"context"
	"encoding/json"
	"os"
	"os/exec"
	"path/filepath"
	"testing"

	"github.com/DevChiniwala/atlas/internal/dependencies"
)

func TestDependencyImportCLIContract(t *testing.T) {
	repo := t.TempDir()
	if e := exec.Command("git", "init", repo).Run(); e != nil {
		t.Fatal(e)
	}
	put := func(name, text string) {
		t.Helper()
		file := filepath.Join(repo, name)
		if e := os.MkdirAll(filepath.Dir(file), 0755); e != nil {
			t.Fatal(e)
		}
		if e := os.WriteFile(file, []byte(text), 0644); e != nil {
			t.Fatal(e)
		}
	}
	put("installed/types/package.json", `{"name":"types","version":"1.0.0","license":"Apache-2.0","types":"index.d.ts"}`)
	put("installed/types/index.d.ts", "export type Contract=string;")
	put("installed/types/LICENSE", "Original synthetic test fixture, not a third-party license audit.")
	plan := dependencies.Plan{Schema: "1", SourceRoot: "installed", Destination: "vendor/atlas-deps/test", Packages: []dependencies.Selection{{Name: "types", Declarations: []string{"index.d.ts"}}}}
	raw, _ := json.Marshal(plan)
	put("plan.json", string(raw))
	expected, e := dependencies.Import(context.Background(), repo, plan, false, "")
	if e != nil {
		t.Fatal(e)
	}
	for _, args := range [][]string{{"deps"}, {"deps", "import"}, {"deps", "import", "missing.json"}, {"deps", "import", "plan.json", "--apply"}, {"deps", "import", "plan.json", "--expect", expected.BundleSHA256}, {"deps", "import", "plan.json", "--other", "x"}} {
		if code := run(append([]string{"--repo", repo}, args...)); code != 2 {
			t.Fatalf("%v: got %d", args, code)
		}
	}
	if code := run([]string{"--repo", repo, "deps", "import", "plan.json"}); code != 0 {
		t.Fatal(code)
	}
	if _, e := os.Stat(filepath.Join(repo, "vendor")); !os.IsNotExist(e) {
		t.Fatal("CLI preview wrote bundle")
	}
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	if code := importDependencies(ctx, repo, []string{"import", "plan.json", "--expect", expected.BundleSHA256}, true); code != 4 {
		t.Fatalf("cancelled execution got %d", code)
	}
	if code := run([]string{"--repo", repo, "deps", "import", "plan.json", "--apply", "--expect", expected.BundleSHA256}); code != 0 {
		t.Fatal(code)
	}
	if _, e := os.Stat(filepath.Join(repo, "vendor/atlas-deps/test/snapshot/import.json")); e != nil {
		t.Fatal(e)
	}
	if _, e := os.Stat(filepath.Join(repo, ".atlas")); !os.IsNotExist(e) {
		t.Fatal("implicit config/ledger created")
	}
	if code := run([]string{"--repo", repo, "deps", "import", "plan.json", "--apply", "--expect", expected.BundleSHA256}); code != 2 {
		t.Fatal("overwrote bundle")
	}
}
