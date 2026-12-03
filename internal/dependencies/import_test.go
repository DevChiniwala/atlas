package dependencies

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"testing"
)

func write(t *testing.T, root, file, text string) {
	t.Helper()
	name := filepath.Join(root, filepath.FromSlash(file))
	if e := os.MkdirAll(filepath.Dir(name), 0755); e != nil {
		t.Fatal(e)
	}
	if e := os.WriteFile(name, []byte(text), 0644); e != nil {
		t.Fatal(e)
	}
}

func TestImportPathRejectsDeviceAliases(t *testing.T) {
	for _, name := range []string{"COM¹.d.ts", "LPT².json", "dir/COM³.d.ts", "CONIN$.d.ts", "CONOUT$.json", "NUL .d.ts", "COM¹ .d.ts", "COM0.d.ts", "LPT0.json"} {
		if validPath(name) {
			t.Errorf("dependency import accepted device-like name %q", name)
		}
	}
	for _, name := range []string{"COM10.d.ts", "COM¹x.d.ts", "src/type¹.d.ts", "类型.d.ts"} {
		if !validPath(name) {
			t.Errorf("dependency import rejected supported name %q", name)
		}
	}
}
func fixture(t *testing.T) (string, Plan) {
	t.Helper()
	repo := t.TempDir()
	write(t, repo, "installed/@fixture/types/package.json", `{"name":"@fixture/types","version":"1.0.0","license":"MIT","types":"index.d.ts","scripts":{"postinstall":"DO_NOT_EXECUTE"}}`)
	write(t, repo, "installed/@fixture/types/index.d.ts", "export interface AuthResponse {userId:string}\n")
	write(t, repo, "installed/@fixture/types/LICENSE", "Copyright Fixture\nPermission is hereby granted, fixture text only.\n")
	write(t, repo, "installed/@fixture/types/NOTICE", "Original fixture attribution\n")
	write(t, repo, "installed/@fixture/types/index.js", "throw new Error('DO_NOT_EXECUTE');")
	write(t, repo, "installed/@fixture/types/.env", "PRIVATE_SENTINEL")
	return repo, Plan{Schema: "1", SourceRoot: "installed", Destination: "vendor/atlas-deps/fixture", Packages: []Selection{{Name: "@fixture/types", Declarations: []string{"index.d.ts"}}}}
}
func preview(t *testing.T, repo string, p Plan) Report {
	t.Helper()
	r, e := Import(context.Background(), repo, p, false, "")
	if e != nil {
		t.Fatal(e)
	}
	return r
}
func TestPreviewApplyPreservesNoticesAndPinsBytes(t *testing.T) {
	repo, p := fixture(t)
	first := preview(t, repo, p)
	again := preview(t, repo, p)
	if first.BundleSHA256 != again.BundleSHA256 || first.Applied || len(first.Files) != 4 {
		t.Fatalf("nondeterministic preview: %+v", first)
	}
	if _, e := os.Stat(filepath.Join(repo, "vendor")); !os.IsNotExist(e) {
		t.Fatal("preview wrote files")
	}
	b, _ := json.Marshal(first)
	if strings.Contains(string(b), repo) || strings.Contains(string(b), "PRIVATE_SENTINEL") || strings.Contains(string(b), "DO_NOT_EXECUTE") {
		t.Fatal("preview captured source paths/content")
	}
	got, e := Import(context.Background(), repo, p, true, first.BundleSHA256)
	if e != nil || !got.Applied || !got.CommitNeeded {
		t.Fatal(got, e)
	}
	for _, f := range first.Files {
		data, e := os.ReadFile(filepath.Join(repo, p.Destination, "snapshot", filepath.FromSlash(f.Path)))
		if e != nil || hash(data) != f.SHA256 {
			t.Fatal(f, e)
		}
	}
	for _, f := range []string{"index.js", ".env"} {
		if _, e := os.Stat(filepath.Join(repo, p.Destination, "snapshot/node_modules/@fixture/types", f)); !os.IsNotExist(e) {
			t.Fatal("copied unselected executable/secret")
		}
	}
	if _, e = Import(context.Background(), repo, p, true, first.BundleSHA256); e == nil {
		t.Fatal("overwrote existing bundle")
	}
	data, _ := os.ReadFile(filepath.Join(repo, p.Destination, "snapshot/import.json"))
	var manifest Manifest
	if json.Unmarshal(data, &manifest) != nil {
		t.Fatal("missing provenance")
	}
	encoded, _ := json.Marshal(manifest)
	if hash(encoded) != first.BundleSHA256 {
		t.Fatal("provenance not hash-bound")
	}
}
func TestApplyRejectsChangedInputsAndMissingExpectation(t *testing.T) {
	repo, p := fixture(t)
	r := preview(t, repo, p)
	for _, expected := range []string{"", strings.Repeat("0", 64)} {
		if _, e := Import(context.Background(), repo, p, true, expected); e == nil {
			t.Fatal("missing/wrong expectation accepted")
		}
	}
	write(t, repo, "installed/@fixture/types/NOTICE", "changed attribution")
	if _, e := Import(context.Background(), repo, p, true, r.BundleSHA256); e == nil {
		t.Fatal("changed notice accepted")
	}
	if _, e := os.Stat(filepath.Join(repo, "vendor")); !os.IsNotExist(e) {
		t.Fatal("rejected import wrote destination")
	}
}
func TestRejectsMalformedPlansAndUnsafeSelections(t *testing.T) {
	for _, raw := range []string{`{"schema_version":"1","schema_version":"1"}`, `{} {}`, `{"unknown":true}`, strings.Repeat(" ", 65537)} {
		if _, e := Decode([]byte(raw)); e == nil {
			t.Fatal("malformed plan accepted")
		}
	}
	for _, file := range []string{"../escape.d.ts", "/absolute.d.ts", "x\\file.d.ts", "a:secret.d.ts", ".env.d.ts", "CON.d.ts", "x/../y.d.ts", "x/node_modules/y.d.ts", "index.js", "nul.d.ts", "x./f.d.ts", "x/\n.d.ts"} {
		t.Run(file, func(t *testing.T) {
			repo, p := fixture(t)
			p.Packages[0].Declarations = []string{file}
			if _, e := Import(context.Background(), repo, p, false, ""); e == nil {
				t.Fatal("unsafe file accepted")
			}
		})
	}
	for _, dest := range []string{"../escape", "node_modules/pkg", "vendor/atlas-deps/CON", "vendor/atlas-deps/x/y", ".git/atlas"} {
		repo, p := fixture(t)
		p.Destination = dest
		if _, e := Import(context.Background(), repo, p, false, ""); e == nil {
			t.Fatal("unsafe destination accepted")
		}
	}
}
func TestRejectsMissingLicensesInvalidIdentityAndBudgets(t *testing.T) {
	cases := []struct {
		name   string
		mutate func(*testing.T, string, *Plan)
	}{
		{"missing license", func(t *testing.T, r string, p *Plan) { os.Remove(filepath.Join(r, "installed/@fixture/types/LICENSE")) }},
		{"empty notice", func(t *testing.T, r string, p *Plan) { write(t, r, "installed/@fixture/types/NOTICE", " ") }},
		{"executable notice", func(t *testing.T, r string, p *Plan) {
			write(t, r, "installed/@fixture/types/LICENSE.js", "throw Error('do not import');")
		}},
		{"identity", func(t *testing.T, r string, p *Plan) {
			write(t, r, "installed/@fixture/types/package.json", `{"name":"other","version":"1.0.0","license":"MIT"}`)
		}},
		{"unlicensed", func(t *testing.T, r string, p *Plan) {
			write(t, r, "installed/@fixture/types/package.json", `{"name":"@fixture/types","version":"1.0.0","license":"UNLICENSED"}`)
		}},
		{"duplicate JSON", func(t *testing.T, r string, p *Plan) {
			write(t, r, "installed/@fixture/types/package.json", `{"name":"@fixture/types","name":"@fixture/types","version":"1.0.0","license":"MIT"}`)
		}},
		{"manifest budget", func(t *testing.T, r string, p *Plan) {
			write(t, r, "installed/@fixture/types/package.json", strings.Repeat(" ", 65537))
		}},
		{"file budget", func(t *testing.T, r string, p *Plan) {
			write(t, r, "installed/@fixture/types/index.d.ts", strings.Repeat("x", MaxFileBytes+1))
		}},
		{"invalid UTF8", func(t *testing.T, r string, p *Plan) {
			write(t, r, "installed/@fixture/types/index.d.ts", string([]byte{255}))
		}},
		{"nul text", func(t *testing.T, r string, p *Plan) { write(t, r, "installed/@fixture/types/index.d.ts", "x\x00") }},
		{"duplicate selection", func(t *testing.T, r string, p *Plan) {
			p.Packages[0].Declarations = append(p.Packages[0].Declarations, "index.d.ts")
		}},
		{"duplicate package", func(t *testing.T, r string, p *Plan) { p.Packages = append(p.Packages, p.Packages[0]) }},
		{"case collision", func(t *testing.T, r string, p *Plan) {
			write(t, r, "installed/@fixture/types/Index.d.ts", "x")
			p.Packages[0].Declarations = append(p.Packages[0].Declarations, "Index.d.ts")
		}},
		{"package budget", func(t *testing.T, r string, p *Plan) { p.Packages = make([]Selection, 33) }},
		{"total bytes", func(t *testing.T, r string, p *Plan) {
			for i := range 9 {
				file := string(rune('a'+i)) + ".d.ts"
				write(t, r, "installed/@fixture/types/"+file, strings.Repeat("x", MaxFileBytes))
				p.Packages[0].Declarations = append(p.Packages[0].Declarations, file)
			}
		}},
		{"invalid config", func(t *testing.T, r string, p *Plan) {
			write(t, r, "installed/@fixture/types/base.json", "// comments not supported in import\n{}")
			p.Packages[0].Configs = []string{"base.json"}
		}},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			repo, p := fixture(t)
			c.mutate(t, repo, &p)
			if _, e := Import(context.Background(), repo, p, false, ""); e == nil {
				t.Fatal("invalid input accepted")
			}
			if _, e := os.Stat(filepath.Join(repo, "vendor")); !os.IsNotExist(e) {
				t.Fatal("rejection mutated repo")
			}
		})
	}
}
func TestConcurrentImportsOnlyOnePublishes(t *testing.T) {
	repo, p := fixture(t)
	r := preview(t, repo, p)
	var wg sync.WaitGroup
	errors := make(chan error, 2)
	for range 2 {
		wg.Add(1)
		go func() {
			defer wg.Done()
			_, e := Import(context.Background(), repo, p, true, r.BundleSHA256)
			errors <- e
		}()
	}
	wg.Wait()
	close(errors)
	passed := 0
	for e := range errors {
		if e == nil {
			passed++
		}
	}
	if passed != 1 {
		t.Fatalf("%d simultaneous imports published", passed)
	}
	if _, e := os.Stat(filepath.Join(repo, p.Destination, "snapshot/import.json")); e != nil {
		t.Fatal("winner was damaged", e)
	}
}
func TestCancellationAndExternalNoticeSelection(t *testing.T) {
	repo, p := fixture(t)
	os.Remove(filepath.Join(repo, "installed/@fixture/types/LICENSE"))
	write(t, repo, "installed/@fixture/types/legal/LICENSE-MIT.txt", "nested attribution")
	p.Packages[0].LicenseFiles = []string{"legal/LICENSE-MIT.txt"}
	r := preview(t, repo, p)
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	if _, e := Import(ctx, repo, p, true, r.BundleSHA256); e == nil {
		t.Fatal("cancelled import applied")
	}
	if _, e := Import(context.Background(), repo, p, true, r.BundleSHA256); e != nil {
		t.Fatal(e)
	}
}

type cancelDuringWrite struct {
	context.Context
	cancel context.CancelFunc
	calls  int
}

func (c *cancelDuringWrite) Err() error {
	c.calls++
	if c.calls == 5 {
		c.cancel()
	}
	return c.Context.Err()
}

func TestCancelledPartialWriteIsUnpublishedAndRecoverable(t *testing.T) {
	repo, p := fixture(t)
	r := preview(t, repo, p)
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	if _, e := Import(&cancelDuringWrite{Context: ctx, cancel: cancel}, repo, p, true, r.BundleSHA256); e == nil {
		t.Fatal("cancelled partial write published")
	}
	if _, e := os.Stat(filepath.Join(repo, p.Destination)); !os.IsNotExist(e) {
		t.Fatal("cancelled stage/reservation left behind")
	}
	if _, e := Import(context.Background(), repo, p, true, r.BundleSHA256); e != nil {
		t.Fatal("cleanup prevented retry", e)
	}
}

func TestFileCountBudgetAndUnicodePaths(t *testing.T) {
	repo, p := fixture(t)
	newSource := "installed space café"
	if e := os.Rename(filepath.Join(repo, p.SourceRoot), filepath.Join(repo, newSource)); e != nil {
		t.Fatal(e)
	}
	p.SourceRoot = newSource
	p.Destination = "vendor/atlas-deps/reviewed café"
	preview(t, repo, p)
	for i := range MaxFiles {
		file := fmt.Sprintf("d/%x.d.ts", i)
		write(t, repo, newSource+"/@fixture/types/"+file, "export {};")
		p.Packages[0].Declarations = append(p.Packages[0].Declarations, file)
	}
	if _, e := Import(context.Background(), repo, p, false, ""); e == nil {
		t.Fatal("file count budget not enforced")
	}
}
