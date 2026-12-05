package gitops

import (
	"context"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func TestCandidateIgnoresCustomMergeDrivers(t *testing.T) {
	// Git invokes the current test executable as a harmless driver. No shell
	// script, Node installation or third-party executable is needed by the probe.
	const probe = "ATLAS_TEST_GIT_DRIVER_PROBE"
	if os.Getenv(probe) == "1" {
		if len(os.Args) < 2 || os.WriteFile(os.Args[len(os.Args)-1], []byte("called"), 0600) != nil {
			os.Exit(1)
		}
		os.Exit(0)
	}
	executable, err := os.Executable()
	if err != nil {
		t.Fatal(err)
	}
	// Git interprets merge.*.driver with its shell on every supported platform.
	quote := func(value string) string {
		return "'" + strings.ReplaceAll(filepath.ToSlash(value), "'", "'\\''") + "'"
	}
	for _, source := range []string{"repository", "global", "environment"} {
		t.Run(source, func(t *testing.T) {
			root := t.TempDir()
			repo := filepath.Join(root, "repository with spaces Ω")
			probeDir := filepath.Join(root, "driver's space Ω")
			for _, dir := range []string{repo, probeDir} {
				if err := os.Mkdir(dir, 0700); err != nil {
					t.Fatal(err)
				}
			}
			marker := filepath.Join(probeDir, "called")
			// The flag is local to this test and inherited only by its children.
			t.Setenv(probe, "1")
			run := func(overrides []string, args ...string) string {
				t.Helper()
				ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
				defer cancel()
				cmd := exec.CommandContext(ctx, "git", append([]string{"-C", repo, "-c", "commit.gpgSign=false"}, args...)...)
				cmd.Env = append(Env(), "GIT_AUTHOR_NAME=Fixture", "GIT_AUTHOR_EMAIL=fixture@atlas.invalid", "GIT_COMMITTER_NAME=Fixture", "GIT_COMMITTER_EMAIL=fixture@atlas.invalid")
				cmd.Env = append(cmd.Env, overrides...)
				output, err := cmd.CombinedOutput()
				if err != nil {
					t.Fatalf("fixture git %s: %v: %s", args[0], err, output)
				}
				return strings.TrimSpace(string(output))
			}
			git := func(args ...string) string { return run(nil, args...) }
			write := func(name, value string) {
				t.Helper()
				if err := os.WriteFile(filepath.Join(repo, name), []byte(value), 0600); err != nil {
					t.Fatal(err)
				}
			}
			git("init", "-b", "main")
			write(".gitattributes", "contract.ts merge=atlas_probe\n")
			write("contract.ts", "export const value = 'base';\n")
			git("add", ".")
			git("commit", "-m", "base")
			git("checkout", "-b", "left")
			write("contract.ts", "export const value = 'left';\n")
			git("commit", "-am", "left")
			git("checkout", "-b", "right", "main")
			write("contract.ts", "export const value = 'right';\n")
			git("commit", "-am", "right")
			write("untracked.txt", "keep me\n")

			driver := quote(executable) + " " + quote("-test.run=^TestCandidateIgnoresCustomMergeDrivers$") + " -- " + quote(marker)
			var controlEnv []string
			switch source {
			case "repository":
				git("config", "merge.atlas_probe.driver", driver)
			case "global":
				config := filepath.Join(root, "global.gitconfig")
				git("config", "--file", config, "merge.atlas_probe.driver", driver)
				t.Setenv("GIT_CONFIG_GLOBAL", config)
				controlEnv = []string{"GIT_CONFIG_GLOBAL=" + config}
			case "environment":
				controlEnv = []string{"GIT_CONFIG_COUNT=1", "GIT_CONFIG_KEY_0=merge.atlas_probe.driver", "GIT_CONFIG_VALUE_0=" + driver}
				for _, value := range controlEnv {
					key, value, _ := strings.Cut(value, "=")
					t.Setenv(key, value)
				}
			}
			head, status := git("rev-parse", "HEAD"), git("status", "--porcelain=v1")
			r, err := Discover(context.Background(), repo)
			if err != nil {
				t.Fatal(err)
			}
			candidate, err := Prepare(context.Background(), r, "left", "right")
			if err != nil {
				t.Fatal(err)
			}
			defer candidate.Close()
			if !candidate.Textual {
				t.Fatal("isolated candidate hid the textual conflict")
			}
			if _, err := os.Stat(marker); !os.IsNotExist(err) {
				t.Fatalf("ATLAS invoked a custom merge driver: %v", err)
			}
			if git("rev-parse", "HEAD") != head || git("status", "--porcelain=v1") != status {
				t.Fatal("ATLAS changed the active checkout")
			}
			// A real native-Git merge must invoke this same probe and report a
			// clean result. Otherwise a broken fixture could falsely pass above.
			run(controlEnv, "merge-tree", "--write-tree", "left", "right")
			if value, err := os.ReadFile(marker); err != nil || string(value) != "called" {
				t.Fatalf("native Git positive control did not invoke the driver: %v", err)
			}
		})
	}
}
