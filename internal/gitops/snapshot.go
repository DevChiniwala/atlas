package gitops

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"strconv"
	"strings"

	"github.com/DevChiniwala/atlas/internal/sandbox"
)

// ls-tree -l supplies object sizes before any blob contents are requested.
// Keep the same limits for analysis and container input, counting repeated
// blobs once for every path that will be materialized.
type snapshotBlob struct {
	entry  Entry
	size   int
	header string
}

func parseTree(raw []byte, oidWidth int) ([]snapshotBlob, error) {
	var blobs []snapshotBlob
	paths := make(map[string]bool)
	remaining := sandbox.MaxBytes
	for len(raw) > 0 {
		record, rest, terminated := bytes.Cut(raw, []byte{0})
		raw = rest
		meta, path, ok := strings.Cut(string(record), "\t")
		f := strings.Fields(meta)
		if !terminated || !ok || len(f) != 4 {
			return nil, errors.New("invalid tree entry")
		}
		if f[0] != "100644" && f[0] != "100755" {
			return nil, fmt.Errorf("unsupported symlink/submodule: %s", path)
		}
		if !ValidPath(path) || paths[path] {
			return nil, fmt.Errorf("unsupported or duplicate path: %s", path)
		}
		size, err := strconv.ParseUint(f[3], 10, 64)
		if f[1] != "blob" || len(f[2]) != oidWidth || !IsOID(f[2]) || err != nil {
			return nil, errors.New("invalid tree blob")
		}
		if len(blobs) >= sandbox.MaxFiles || size > uint64(remaining) {
			return nil, errors.New("snapshot exceeds analysis budget")
		}
		paths[path] = true
		remaining -= int(size)
		blobs = append(blobs, snapshotBlob{
			entry: Entry{Path: path, OID: f[2], Mode: f[0]},
			size:  int(size), header: fmt.Sprintf("%s blob %d\n", f[2], size),
		})
	}
	return blobs, nil
}

// Count framing against Run's hard stdout limit separately from file bytes.
// A blob at the exact payload limit must be read without a batch header.
func batchCount(blobs []snapshotBlob) int {
	left := maxGitOutput
	for i, b := range blobs {
		left -= len(b.header) + b.size + 1
		if left < 0 {
			return i
		}
	}
	return len(blobs)
}

func (b *snapshotBlob) setData(data []byte) error {
	if len(data) != b.size || sandbox.Blob(data, len(b.entry.OID)) != b.entry.OID {
		return errors.New("snapshot blob does not match the tree")
	}
	b.entry.Data = data[:len(data):len(data)]
	return nil
}

// cat-file --batch emits the requested objects in order. Raw bodies may
// contain NULs, newlines or apparent headers, so never split them on lines.
func decodeBatch(blobs []snapshotBlob, raw []byte) error {
	for i := range blobs {
		b := &blobs[i]
		body, ok := bytes.CutPrefix(raw, []byte(b.header))
		if !ok || len(body) <= b.size || body[b.size] != '\n' {
			return errors.New("invalid Git batch response")
		}
		if err := b.setData(body[:b.size]); err != nil {
			return err
		}
		raw = body[b.size+1:]
	}
	if len(raw) != 0 {
		return errors.New("unexpected trailing Git batch output")
	}
	return nil
}

func (c *Candidate) Entries(ctx context.Context, oid string) ([]Entry, error) {
	if !IsOID(oid) {
		return nil, errors.New("invalid snapshot OID")
	}
	raw, err := Run(ctx, c.Dir, nil, "ls-tree", "-rzl", "--full-tree", oid)
	if err != nil {
		return nil, err
	}
	blobs, err := parseTree(raw, len(oid))
	if err != nil {
		return nil, err
	}
	files := make([]Entry, 0, len(blobs))
	for len(blobs) > 0 {
		n := batchCount(blobs)
		if n == 0 {
			data, err := Run(ctx, c.Dir, nil, "cat-file", "blob", blobs[0].entry.OID)
			if err != nil {
				return nil, err
			}
			if err = blobs[0].setData(data); err != nil {
				return nil, err
			}
			n = 1
		} else {
			var input bytes.Buffer
			for _, b := range blobs[:n] {
				input.WriteString(b.entry.OID)
				input.WriteByte('\n')
			}
			data, err := Run(ctx, c.Dir, input.Bytes(), "cat-file", "--batch")
			if err != nil {
				return nil, err
			}
			if err = decodeBatch(blobs[:n], data); err != nil {
				return nil, err
			}
		}
		if err := ctx.Err(); err != nil {
			return nil, err
		}
		for _, b := range blobs[:n] {
			files = append(files, b.entry)
		}
		blobs = blobs[n:]
	}
	return files, nil
}
