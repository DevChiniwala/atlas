// Package dependencies creates explicit, bounded, reviewable type/config bundles.
// It never installs packages, executes scripts, or changes Git/configuration.
package dependencies

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"io"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"unicode/utf8"
)

const MaxBytes = 8 << 20
const MaxFiles = 4096
const MaxFileBytes = 1 << 20

type Selection struct {
	Name         string   `json:"name"`
	Declarations []string `json:"declarations"`
	Configs      []string `json:"configs"`
	LicenseFiles []string `json:"license_files"`
}
type Plan struct {
	Schema      string      `json:"schema_version"`
	SourceRoot  string      `json:"source_root"`
	Destination string      `json:"destination"`
	Packages    []Selection `json:"packages"`
}
type File struct {
	Path   string `json:"path"`
	Bytes  int    `json:"bytes"`
	SHA256 string `json:"sha256"`
}
type Package struct {
	Name    string `json:"name"`
	Version string `json:"version"`
	License string `json:"declared_license"`
}
type Manifest struct {
	Schema      string    `json:"schema_version"`
	Destination string    `json:"destination"`
	Packages    []Package `json:"packages"`
	Files       []File    `json:"files"`
}
type Report struct {
	Manifest
	BundleSHA256 string `json:"bundle_sha256"`
	Applied      bool   `json:"applied"`
	CommitNeeded bool   `json:"commit_required"`
}

var namePattern = regexp.MustCompile(`^(?:@[a-z0-9][a-z0-9._-]*/)?[a-z0-9][a-z0-9._-]*$`)
var versionPattern = regexp.MustCompile(`^[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$`)
var hashPattern = regexp.MustCompile(`^[0-9a-f]{64}$`)
var windowsDevicePattern = regexp.MustCompile(`^(COM|LPT)[0-9¹²³]$`)

func hash(b []byte) string   { s := sha256.Sum256(b); return hex.EncodeToString(s[:]) }
func invalid(s string) error { return errors.New("dependency import: " + s) }

type ExecutionError struct{ Reason string }

func (e *ExecutionError) Error() string { return "dependency import: " + e.Reason }
func execution(s string) error          { return &ExecutionError{Reason: s} }

// Portable names also avoid case-fold collisions and Windows streams/devices.
func validPath(s string) bool {
	if s == "" || len(s) > 512 || !utf8.ValidString(s) || path.Clean(s) != s || strings.HasPrefix(s, "/") || strings.ContainsAny(s, "\\:\x00\r\n\t") {
		return false
	}
	parts := strings.Split(s, "/")
	if len(parts) > 32 {
		return false
	}
	for _, p := range parts {
		if p == "" || strings.HasPrefix(p, ".") || strings.HasSuffix(p, ".") || strings.HasSuffix(p, " ") || strings.ContainsAny(p, "<>\"|?*") {
			return false
		}
		for _, c := range p {
			if c < 32 || c == 127 {
				return false
			}
		}
		base := strings.ToUpper(strings.TrimRight(strings.SplitN(p, ".", 2)[0], " "))
		if base == "CON" || base == "PRN" || base == "AUX" || base == "NUL" || base == "CONIN$" || base == "CONOUT$" || windowsDevicePattern.MatchString(base) {
			return false
		}
	}
	return true
}

// Reject duplicate keys as well as trailing documents; previews must have one
// interpretation across Go, JSON schema validators and human review tools.
func uniqueJSON(b []byte) bool {
	d := json.NewDecoder(bytes.NewReader(b))
	var value func() bool
	value = func() bool {
		t, e := d.Token()
		if e != nil {
			return false
		}
		switch t {
		case json.Delim('{'):
			keys := map[string]bool{}
			for d.More() {
				k, e := d.Token()
				name, ok := k.(string)
				if e != nil || !ok || keys[name] {
					return false
				}
				keys[name] = true
				if !value() {
					return false
				}
			}
			end, e := d.Token()
			return e == nil && end == json.Delim('}')
		case json.Delim('['):
			for d.More() {
				if !value() {
					return false
				}
			}
			end, e := d.Token()
			return e == nil && end == json.Delim(']')
		}
		return true
	}
	if !value() {
		return false
	}
	_, e := d.Token()
	return e == io.EOF
}

func Decode(b []byte) (Plan, error) {
	var p Plan
	if len(b) > 65536 || !uniqueJSON(b) {
		return p, invalid("plan must be one JSON document, without duplicate keys, at most 64 KiB")
	}
	d := json.NewDecoder(bytes.NewReader(b))
	d.DisallowUnknownFields()
	if d.Decode(&p) != nil {
		return p, invalid("invalid plan fields")
	}
	if p.Schema != "1" || p.SourceRoot == "" || strings.ContainsAny(p.SourceRoot, "\x00\r\n") || !validPath(p.Destination) || !strings.HasPrefix(p.Destination, "vendor/atlas-deps/") || len(strings.Split(p.Destination, "/")) != 3 || len(p.Packages) == 0 || len(p.Packages) > 32 {
		return p, invalid("require schema 1, source_root, 1-32 packages and destination vendor/atlas-deps/NAME")
	}
	return p, nil
}

func noLinks(r *os.Root, file string) error {
	parts := strings.Split(file, "/")
	for i := range parts {
		st, e := r.Lstat(strings.Join(parts[:i+1], "/"))
		if os.IsNotExist(e) {
			return nil
		}
		if e != nil || st.Mode()&os.ModeSymlink != 0 {
			return invalid("symlink or inaccessible path refused")
		}
	}
	return nil
}
func read(r *os.Root, file string, limit int) ([]byte, error) {
	if noLinks(r, file) != nil {
		return nil, invalid("selected files cannot traverse symlinks")
	}
	info, err := r.Lstat(file)
	if err != nil || !info.Mode().IsRegular() {
		return nil, invalid("selected file must be regular")
	}
	f, e := r.Open(file)
	if e != nil {
		return nil, invalid("selected file unavailable")
	}
	defer f.Close()
	st, e := f.Stat()
	if e != nil || !st.Mode().IsRegular() || st.Size() > int64(limit) {
		return nil, invalid("selected file must be regular and within size budget")
	}
	b, e := io.ReadAll(io.LimitReader(f, int64(limit)+1))
	after, se := f.Stat()
	if e != nil || se != nil || len(b) > limit || int64(len(b)) != st.Size() || !st.ModTime().Equal(after.ModTime()) || !utf8.Valid(b) || bytes.IndexByte(b, 0) >= 0 {
		return nil, invalid("selected file changed, is not UTF-8 text or exceeds budget")
	}
	return b, nil
}
func notice(s string) bool {
	base := strings.ToUpper(path.Base(s))
	for _, n := range []string{"LICENSE", "LICENCE", "COPYING", "NOTICE", "COPYRIGHT", "AUTHORS"} {
		if base == n || strings.HasPrefix(base, n+".") || strings.HasPrefix(base, n+"-") {
			return true
		}
	}
	return false
}
func license(s string) bool {
	b := strings.ToUpper(path.Base(s))
	return strings.HasPrefix(b, "LICENSE") || strings.HasPrefix(b, "LICENCE") || strings.HasPrefix(b, "COPYING")
}

// Import re-reads and hashes every selected byte on apply. The expectation is
// the reviewed preview's content hash, not a registry identity or legal verdict.
func Import(ctx context.Context, repo string, plan Plan, apply bool, expected string) (Report, error) {
	var result Report
	encoded, _ := json.Marshal(plan)
	p, e := Decode(encoded)
	if e != nil {
		return result, e
	}
	if apply && !hashPattern.MatchString(expected) {
		return result, invalid("--apply requires --expect with the preview bundle_sha256")
	}
	r, e := os.OpenRoot(repo)
	if e != nil {
		return result, invalid("repository unavailable")
	}
	defer r.Close()
	if noLinks(r, p.Destination) != nil {
		return result, invalid("destination traverses a symlink")
	}
	if _, e := r.Lstat(p.Destination); !os.IsNotExist(e) {
		return result, invalid("destination already exists or cannot be checked; use a new bundle name")
	}
	source := p.SourceRoot
	if !filepath.IsAbs(source) {
		source = filepath.Join(repo, source)
	}
	src, e := os.OpenRoot(source)
	if e != nil {
		return result, invalid("source root unavailable")
	}
	defer src.Close()
	result.Manifest = Manifest{Schema: "1", Destination: p.Destination, Packages: []Package{}, Files: []File{}}
	payload := map[string][]byte{}
	foldedPaths := map[string]bool{}
	names := map[string]bool{}
	total := 0
	for _, selection := range p.Packages {
		if e := ctx.Err(); e != nil {
			return result, execution("cancelled")
		}
		if len(selection.Name) > 214 || !namePattern.MatchString(selection.Name) || !validPath(selection.Name) || names[strings.ToLower(selection.Name)] {
			return result, invalid("invalid or duplicate package name")
		}
		names[strings.ToLower(selection.Name)] = true
		// A pnpm package link may resolve inside the explicitly authorized source
		// root. os.Root refuses links escaping it; selected package files may not link.
		pkg, e := src.OpenRoot(selection.Name)
		if e != nil {
			return result, invalid("package unavailable or escapes source root")
		}
		e = func() error {
			defer pkg.Close()
			manifest, e := read(pkg, "package.json", 65536)
			if e != nil {
				return e
			}
			var meta struct {
				Name    string `json:"name"`
				Version string `json:"version"`
				License string `json:"license"`
			}
			if !uniqueJSON(manifest) || json.Unmarshal(manifest, &meta) != nil || meta.Name != selection.Name || len(meta.Version) > 64 || !versionPattern.MatchString(meta.Version) || len(meta.License) > 256 || strings.TrimSpace(meta.License) == "" || strings.EqualFold(meta.License, "UNLICENSED") {
				return invalid("package identity/version or declared license invalid; manual review required")
			}
			files := map[string]bool{"package.json": true}
			if len(selection.Declarations)+len(selection.Configs) == 0 {
				return invalid("select at least one declaration or JSON configuration per package")
			}
			add := func(file string, kind string) error {
				if !validPath(file) || strings.Contains("/"+file+"/", "/node_modules/") || files[file] {
					return invalid("invalid or repeated selected path")
				}
				if kind == "declaration" && !(strings.HasSuffix(file, ".d.ts") || strings.HasSuffix(file, ".d.mts") || strings.HasSuffix(file, ".d.cts")) {
					return invalid("only declaration files may be selected as declarations")
				}
				if kind == "config" && (!strings.HasSuffix(file, ".json") || file == "package.json") {
					return invalid("config selections must be JSON files")
				}
				if kind == "license" && !notice(file) {
					return invalid("license_files must name license/notice texts")
				}
				files[file] = true
				return nil
			}
			for _, f := range selection.Declarations {
				if e := add(f, "declaration"); e != nil {
					return e
				}
			}
			for _, f := range selection.Configs {
				if e := add(f, "config"); e != nil {
					return e
				}
			}
			for _, f := range selection.LicenseFiles {
				if e := add(f, "license"); e != nil {
					return e
				}
			}
			dir, e := pkg.Open(".")
			if e != nil {
				return invalid("cannot inspect package notices")
			}
			entries, e := dir.ReadDir(MaxFiles + 1)
			dir.Close()
			if e != nil && e != io.EOF || len(entries) > MaxFiles {
				return invalid("package directory exceeds budget or is unreadable")
			}
			for _, entry := range entries {
				if notice(entry.Name()) {
					files[entry.Name()] = true
				}
			}
			hasLicense := false
			for file := range files {
				if !validPath(file) {
					return invalid("nonportable notice path")
				}
				if notice(file) {
					switch strings.ToLower(path.Ext(file)) {
					case ".js", ".mjs", ".cjs", ".ts", ".tsx", ".mts", ".cts", ".exe", ".bat", ".cmd", ".sh", ".ps1", ".py", ".wasm", ".node":
						return invalid("executable extension cannot be imported as a notice")
					}
				}
				b := manifest
				if file != "package.json" {
					b, e = read(pkg, file, MaxFileBytes)
					if e != nil {
						return e
					}
				}
				if strings.HasSuffix(file, ".json") && (!json.Valid(b) || !uniqueJSON(b)) {
					return invalid("selected JSON must be strict and unambiguous")
				}
				if notice(file) && len(bytes.TrimSpace(b)) == 0 {
					return invalid("empty license/notice text")
				}
				if license(file) {
					hasLicense = true
				}
				key := "node_modules/" + selection.Name + "/" + file
				folded := strings.ToLower(key)
				if foldedPaths[folded] {
					return invalid("case-folded file collision")
				}
				foldedPaths[folded] = true
				total += len(b)
				if total > MaxBytes || len(payload) >= MaxFiles {
					return invalid("bundle exceeds 8 MiB or 4096 files")
				}
				payload[key] = b
			}
			if !hasLicense {
				return invalid("package lacks selected license text; redistribution requires manual review")
			}
			result.Packages = append(result.Packages, Package{meta.Name, meta.Version, meta.License})
			return nil
		}()
		if e != nil {
			return Report{}, e
		}
	}
	sort.Slice(result.Packages, func(i, j int) bool { return result.Packages[i].Name < result.Packages[j].Name })
	for file, b := range payload {
		result.Files = append(result.Files, File{file, len(b), hash(b)})
	}
	sort.Slice(result.Files, func(i, j int) bool { return result.Files[i].Path < result.Files[j].Path })
	b, _ := json.Marshal(result.Manifest)
	result.BundleSHA256 = hash(b)
	result.CommitNeeded = true
	if !apply {
		return result, nil
	}
	if result.BundleSHA256 != expected {
		return Report{}, invalid("preview hash changed; review a fresh preview")
	}
	if e := ctx.Err(); e != nil {
		return Report{}, execution("cancelled")
	}
	if noLinks(r, p.Destination) != nil {
		return Report{}, invalid("destination changed")
	}
	if e := r.MkdirAll(path.Dir(p.Destination), 0755); e != nil {
		return Report{}, execution("cannot create bundle parent")
	}
	// Exclusive destination reservation fences simultaneous imports. Publish the
	// complete snapshot child with one rename; a crash can leave an unpublished
	// .pending directory but never a partially published snapshot.
	if e := r.Mkdir(p.Destination, 0755); e != nil {
		if !os.IsExist(e) {
			return Report{}, execution("cannot reserve destination")
		}
		return Report{}, invalid("destination reservation failed")
	}
	out, e := r.OpenRoot(p.Destination)
	if e != nil {
		return Report{}, execution("cannot open reserved destination")
	}
	defer out.Close()
	published := false
	defer func() {
		if !published {
			out.RemoveAll(".pending")
			r.Remove(p.Destination)
		}
	}()
	if e := out.Mkdir(".pending", 0755); e != nil {
		return Report{}, execution("cannot stage bundle")
	}
	for _, file := range result.Files {
		if ctx.Err() != nil {
			return Report{}, execution("cancelled")
		}
		key := ".pending/" + file.Path
		if out.MkdirAll(path.Dir(key), 0755) != nil {
			return Report{}, execution("cannot create bundle directory")
		}
		f, e := out.OpenFile(key, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0644)
		if e != nil {
			return Report{}, execution("cannot create bundle file")
		}
		_, e = f.Write(payload[file.Path])
		ce := f.Close()
		if e != nil || ce != nil {
			return Report{}, execution("cannot write bundle file")
		}
	}
	manifest, _ := json.MarshalIndent(result.Manifest, "", "  ")
	if e := out.WriteFile(".pending/import.json", append(manifest, '\n'), 0644); e != nil {
		return Report{}, execution("cannot write provenance")
	}
	if ctx.Err() != nil {
		return Report{}, execution("cancelled")
	}
	if e := out.Rename(".pending", "snapshot"); e != nil {
		return Report{}, execution("cannot publish snapshot")
	}
	published = true
	result.Applied = true
	return result, nil
}
