// Package gitops reads immutable objects and constructs candidates in private storage.
package gitops

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"github.com/DevChiniwala/atlas/internal/scratch"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"
	"time"
	"unicode/utf8"
)

var oidPattern = regexp.MustCompile(`^[0-9a-f]{40}([0-9a-f]{24})?$`)
var windowsDevicePattern = regexp.MustCompile(`^(COM|LPT)[1-9¹²³]$`)

func IsOID(s string) bool { return oidPattern.MatchString(s) }

type Repository struct {
	Root   string `json:"root"`
	Common string `json:"git_common_dir"`
}
type Candidate struct {
	Repo     Repository
	Dir      string
	Base     string
	Heads    []string
	Refs     []string
	Tree     string
	Textual  bool
	Messages string
}
type capped struct {
	buffer   bytes.Buffer
	overflow bool
}

func (b *capped) Len() int       { return b.buffer.Len() }
func (b *capped) String() string { return b.buffer.String() }
func (b *capped) Bytes() []byte  { return b.buffer.Bytes() }

func (b *capped) Write(p []byte) (int, error) {
	n := len(p)
	if b.Len()+n > 32<<20 {
		b.overflow = true
		return n, nil
	}
	_, e := b.buffer.Write(p)
	return n, e
}
func Env() []string {
	out := []string{}
	for _, v := range os.Environ() {
		k, _, _ := strings.Cut(v, "=")
		k = strings.ToUpper(k)
		if !strings.HasPrefix(k, "GIT_") && k != "NODE_OPTIONS" && k != "NODE_PATH" {
			out = append(out, v)
		}
	}
	return append(out, "GIT_CONFIG_NOSYSTEM=1", "GIT_CONFIG_GLOBAL="+os.DevNull, "GIT_NO_REPLACE_OBJECTS=1", "GIT_NO_LAZY_FETCH=1", "GIT_TERMINAL_PROMPT=0", "GIT_ATTR_NOSYSTEM=1", "GIT_OPTIONAL_LOCKS=0")
}
func Run(ctx context.Context, dir string, input []byte, args ...string) ([]byte, error) {
	ctx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()
	prefix := []string{"-C", dir, "--no-pager", "-c", "core.hooksPath=" + os.DevNull, "-c", "core.fsmonitor=false", "-c", "core.attributesFile=" + os.DevNull, "-c", "commit.gpgSign=false", "-c", "protocol.allow=never"}
	c := exec.CommandContext(ctx, "git", append(prefix, args...)...)
	c.Env = Env()
	c.Stdin = bytes.NewReader(input)
	var out, errout capped
	c.Stdout = &out
	c.Stderr = &errout
	e := c.Run()
	if out.overflow || errout.overflow {
		return nil, errors.New("Git output exceeds 32 MiB limit")
	}
	if e != nil {
		return out.Bytes(), fmt.Errorf("git %s: %w: %s", args[0], e, errout.String())
	}
	return out.Bytes(), nil
}
func Discover(ctx context.Context, path string) (Repository, error) {
	var r Repository
	b, e := Run(ctx, path, nil, "rev-parse", "--show-toplevel")
	if e != nil {
		return r, e
	}
	r.Root = strings.TrimSpace(string(b))
	b, e = Run(ctx, r.Root, nil, "rev-parse", "--path-format=absolute", "--git-common-dir")
	if e != nil {
		return r, e
	}
	r.Common = strings.TrimSpace(string(b))
	r.Common, e = filepath.EvalSymlinks(r.Common)
	return r, e
}
func Ref(ctx context.Context, r Repository, name string) (string, string, error) {
	if !strings.HasPrefix(name, "refs/heads/") {
		name = "refs/heads/" + name
	}
	if _, e := Run(ctx, r.Root, nil, "check-ref-format", name); e != nil {
		return "", "", e
	}
	b, e := Run(ctx, r.Root, nil, "rev-parse", "--verify", "--end-of-options", name+"^{commit}")
	s := strings.TrimSpace(string(b))
	if e == nil && !IsOID(s) {
		e = errors.New("invalid commit OID")
	}
	return name, s, e
}
func Prepare(ctx context.Context, r Repository, left, right string) (c *Candidate, err error) {
	c = &Candidate{Repo: r}
	for _, name := range []string{left, right} {
		ref, head, e := Ref(ctx, r, name)
		if e != nil {
			return nil, e
		}
		c.Refs = append(c.Refs, ref)
		c.Heads = append(c.Heads, head)
	}
	if c.Refs[0] == c.Refs[1] {
		return nil, errors.New("two distinct branches are required")
	}
	c.Dir, err = scratch.Create("candidate", r.Common)
	if err != nil {
		return nil, err
	}
	defer func() {
		if err != nil {
			c.Close()
		}
	}()
	format, e := Run(ctx, r.Root, nil, "rev-parse", "--show-object-format")
	if e != nil {
		return c, e
	}
	if _, err = Run(ctx, c.Dir, nil, "init", "--bare", "--object-format="+strings.TrimSpace(string(format))); err != nil {
		return c, err
	}
	objects := filepath.ToSlash(filepath.Join(r.Common, "objects"))
	if strings.ContainsAny(objects, "\r\n") {
		return c, errors.New("unsupported object path")
	}
	if err = os.WriteFile(filepath.Join(c.Dir, "objects", "info", "alternates"), []byte(objects+"\n"), 0600); err != nil {
		return c, err
	}
	b, e := Run(ctx, c.Dir, nil, "merge-base", "--all", c.Heads[0], c.Heads[1])
	if e != nil {
		return c, e
	}
	bases := strings.Fields(string(b))
	if len(bases) != 1 {
		return c, errors.New("multiple merge bases unsupported")
	}
	c.Base = bases[0]
	b, e = Run(ctx, c.Dir, nil, "merge-tree", "--write-tree", "-z", c.Heads[0], c.Heads[1])
	if e != nil {
		var exit *exec.ExitError
		if !errors.As(e, &exit) || exit.ExitCode() != 1 {
			return c, e
		}
		c.Textual = true
	}
	parts := bytes.SplitN(b, []byte{0}, 2)
	c.Tree = strings.TrimSpace(string(parts[0]))
	if !IsOID(c.Tree) {
		return c, errors.New("invalid merge-tree output")
	}
	if len(parts) > 1 {
		c.Messages = strings.ReplaceAll(string(parts[1]), "\x00", "\n")
	}
	return c, nil
}
func (c *Candidate) Close() {
	if c != nil && c.Dir != "" {
		os.RemoveAll(c.Dir)
	}
}
func (c *Candidate) Snapshot(ctx context.Context, oid string) (map[string]string, error) {
	entries, err := c.Entries(ctx, oid)
	if err != nil {
		return nil, err
	}
	files := map[string]string{}
	for _, e := range entries {
		if !utf8.Valid(e.Data) && (strings.HasSuffix(e.Path, ".ts") || strings.HasSuffix(e.Path, ".tsx") || strings.HasSuffix(e.Path, ".mts") || strings.HasSuffix(e.Path, ".cts") || strings.HasSuffix(e.Path, ".json")) {
			return nil, fmt.Errorf("unsupported non-UTF-8 analysis input: %s", e.Path)
		}
		files[e.Path] = string(e.Data)
	}
	return files, nil
}

type Entry struct {
	Path string
	OID  string
	Mode string
	Data []byte
}

func (c *Candidate) Entries(ctx context.Context, oid string) ([]Entry, error) {
	if !IsOID(oid) {
		return nil, errors.New("invalid snapshot OID")
	}
	b, e := Run(ctx, c.Dir, nil, "ls-tree", "-rz", "--full-tree", oid)
	if e != nil {
		return nil, e
	}
	files := []Entry{}
	total := 0
	for _, entry := range bytes.Split(b, []byte{0}) {
		if len(entry) == 0 {
			continue
		}
		meta, path, ok := strings.Cut(string(entry), "\t")
		f := strings.Fields(meta)
		if !ok || len(f) != 3 {
			return nil, errors.New("invalid tree entry")
		}
		if f[0] != "100644" && f[0] != "100755" {
			return nil, fmt.Errorf("unsupported symlink/submodule: %s", path)
		}
		if !ValidPath(path) {
			return nil, fmt.Errorf("unsupported path: %s", path)
		}
		v, e := Run(ctx, c.Dir, nil, "cat-file", "blob", f[2])
		if e != nil {
			return nil, e
		}
		total += len(v)
		if total > 32<<20 || len(files) >= 10000 {
			return nil, errors.New("snapshot exceeds analysis budget")
		}
		files = append(files, Entry{path, f[2], f[0], v})
	}
	return files, nil
}
func ValidPath(p string) bool {
	if p == "" || !utf8.ValidString(p) || strings.ContainsAny(p, "\\:\x00") || strings.HasPrefix(p, "/") {
		return false
	}
	for _, s := range strings.Split(p, "/") {
		if s == ".." || s == "." || s == "" || strings.EqualFold(s, ".git") {
			return false
		}
		// Reject names that alias different paths or devices on Windows, on every OS.
		if strings.ContainsAny(s, "<>\"|?*\r\n") || strings.HasSuffix(s, ".") || strings.HasSuffix(s, " ") {
			return false
		}
		for _, c := range s {
			if c < 32 || c == 127 {
				return false
			}
		}
		stem := strings.ToUpper(strings.TrimRight(strings.SplitN(s, ".", 2)[0], " "))
		if stem == "CON" || stem == "PRN" || stem == "AUX" || stem == "NUL" || stem == "CONIN$" || stem == "CONOUT$" || windowsDevicePattern.MatchString(stem) {
			return false
		}
	}
	return true
}
