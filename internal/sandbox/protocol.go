// Package sandbox defines the versioned, binary-safe container input protocol.
package sandbox

import (
	"crypto/sha1"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"hash"
	"path"
	"sort"
	"strings"
	"unicode/utf8"
)

const Profile = "atlas-linux-tmpfs-v1"
const MaxBytes = 32 << 20
const MaxFiles = 10000

type Entry struct {
	Path string `json:"path"`
	OID  string `json:"blob_oid"`
	Mode string `json:"git_mode"`
	Size int64  `json:"size"`
}
type Manifest struct {
	Profile string  `json:"execution_profile"`
	Tree    string  `json:"tree_oid"`
	Entries []Entry `json:"entries"`
}
type Request struct {
	ID       string   `json:"request_id"`
	Manifest Manifest `json:"manifest"`
	Hash     string   `json:"manifest_hash"`
	Argv     []string `json:"argv,omitempty"`
	Timeout  int      `json:"timeout_seconds,omitempty"`
}
type Response struct {
	ID        string `json:"request_id"`
	Profile   string `json:"execution_profile"`
	Hash      string `json:"manifest_hash"`
	Status    string `json:"status"`
	Exit      int    `json:"exit_code"`
	Duration  int64  `json:"duration_ms"`
	Log       string `json:"log"`
	Truncated bool   `json:"truncated"`
}

func (m Manifest) Hash() string {
	b, _ := json.Marshal(m)
	v := sha256.Sum256(b)
	return hex.EncodeToString(v[:])
}
func Blob(data []byte, length int) string {
	var h hash.Hash = sha1.New()
	if length == 64 {
		h = sha256.New()
	}
	fmt.Fprintf(h, "blob %d\x00", len(data))
	h.Write(data)
	return hex.EncodeToString(h.Sum(nil))
}
func validOID(s string) bool {
	if len(s) != 40 && len(s) != 64 {
		return false
	}
	b, e := hex.DecodeString(s)
	return e == nil && hex.EncodeToString(b) == s
}
func ValidPath(p string) bool {
	if p == "" || !utf8.ValidString(p) || strings.ContainsAny(p, "\\:\x00\r\n") || path.IsAbs(p) || path.Clean(p) != p {
		return false
	}
	for _, part := range strings.Split(p, "/") {
		if part == "." || part == ".." || part == "" || strings.EqualFold(part, ".git") {
			return false
		}
	}
	return true
}
func (m Manifest) Validate() error {
	if m.Profile != Profile || !validOID(m.Tree) || len(m.Entries) > MaxFiles {
		return errors.New("invalid input manifest")
	}
	var total int64
	last := ""
	folded := map[string]bool{}
	for _, e := range m.Entries {
		if !ValidPath(e.Path) || e.Path <= last || folded[strings.ToLower(e.Path)] || !validOID(e.OID) || len(e.OID) != len(m.Tree) || (e.Mode != "100644" && e.Mode != "100755") || e.Size < 0 {
			return errors.New("invalid or ambiguous manifest entry")
		}
		total += e.Size
		if total > MaxBytes {
			return errors.New("input exceeds budget")
		}
		last = e.Path
		folded[strings.ToLower(e.Path)] = true
	}
	// File/directory collisions cannot be materialized portably.
	for _, e := range m.Entries {
		p := path.Dir(e.Path)
		for p != "." {
			if folded[strings.ToLower(p)] {
				return errors.New("input path collision")
			}
			p = path.Dir(p)
		}
	}
	return nil
}
func Sort(m *Manifest) {
	sort.Slice(m.Entries, func(i, j int) bool { return m.Entries[i].Path < m.Entries[j].Path })
}
