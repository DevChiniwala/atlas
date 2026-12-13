package gitops

import (
	"bytes"
	"context"
	"fmt"
	"strings"
	"testing"

	"github.com/DevChiniwala/atlas/internal/sandbox"
)

func TestBatchEntriesMatchRawGitObjects(t *testing.T) {
	for _, format := range []string{"sha1", "sha256"} {
		t.Run(format, func(t *testing.T) {
			dir := t.TempDir()
			ctx := context.Background()
			git := func(in []byte, args ...string) string {
				t.Helper()
				out, err := Run(ctx, dir, in, args...)
				if err != nil {
					t.Fatal(err)
				}
				return strings.TrimSpace(string(out))
			}
			git(nil, "init", "--bare", "--object-format="+format)
			binary := []byte("a\x00\r\n\xff\nblob 3\n123\nno terminal newline")
			oid := git(binary, "hash-object", "-w", "--stdin")
			empty := git(nil, "hash-object", "-w", "--stdin")
			tree := git([]byte("100644 blob "+oid+"\ta λ.bin\x00100755 blob "+oid+"\tb.bin\x00100644 blob "+empty+"\tempty\x00"), "mktree", "-z")
			c := Candidate{Dir: dir}
			got, err := c.Entries(ctx, tree)
			if err != nil || len(got) != 3 {
				t.Fatalf("entries: %v, %v", got, err)
			}
			for i, want := range []Entry{{"a λ.bin", oid, "100644", binary}, {"b.bin", oid, "100755", binary}, {"empty", empty, "100644", nil}} {
				v := got[i]
				if v.Path != want.Path || v.OID != want.OID || v.Mode != want.Mode || !bytes.Equal(v.Data, want.Data) || cap(v.Data) != len(v.Data) {
					t.Fatalf("entry %d = %+v", i, v)
				}
			}
			got[0].Data[0] = 'z'
			if !bytes.Equal(got[1].Data, binary) {
				t.Fatal("duplicate object data aliased")
			}
			files, err := c.Entries(ctx, git(nil, "mktree"))
			if err != nil || len(files) != 0 {
				t.Fatalf("empty tree: %v %v", files, err)
			}
		})
	}
}

func TestSnapshotRejectsMalformedTreeBeforeReadingBlobs(t *testing.T) {
	oid := strings.Repeat("a", 40)
	record := func(size, path string) string { return "100644 blob " + oid + "  " + size + "\t" + path + "\x00" }
	good := record("1", "a.ts")
	for _, bad := range []string{
		good + good, strings.TrimSuffix(good, "\x00"), "\x00", good + "\x00",
		strings.Replace(good, "blob", "tree", 1), strings.Replace(good, "100644", "120000", 1),
		strings.Replace(good, oid, strings.Repeat("a", 64), 1), strings.Replace(good, oid, "--help", 1),
		record("1", "../x"), record("-", "a"), record("-1", "a"), record("18446744073709551616", "a"),
		record("33554433", "a"), record("33554432", "a") + record("1", "b"),
	} {
		if _, err := parseTree([]byte(bad), 40); err == nil {
			t.Errorf("accepted malformed tree %q", bad)
		}
	}
	var tree bytes.Buffer
	for i := 0; i < sandbox.MaxFiles; i++ {
		tree.WriteString(record("0", fmt.Sprintf("f%d", i)))
	}
	files, err := parseTree(tree.Bytes(), 40)
	if err != nil || batchCount(files) != sandbox.MaxFiles {
		t.Fatalf("at file limit: %d, %v", len(files), err)
	}
	tree.WriteString(good)
	if _, err := parseTree(tree.Bytes(), 40); err == nil {
		t.Fatal("accepted too many paths")
	}
	blobs, err := parseTree([]byte(record("33554432", "big")), 40)
	if err != nil || batchCount(blobs) != 0 {
		t.Fatalf("exact payload limit must fit an unframed read: %v", err)
	}
	blobs, err = parseTree([]byte(record("16777216", "a")+record("16777216", "b")), 40)
	if err != nil || batchCount(blobs) != 1 || batchCount(blobs[1:]) != 1 {
		t.Fatalf("batch framing crossed Git limit: %v", err)
	}
}

func TestBatchRejectsWrongObjectOrFraming(t *testing.T) {
	oid := sandbox.Blob([]byte("abc"), 40)
	header := oid + " blob 3\n"
	frame := header + "abc\n"
	blob := snapshotBlob{entry: Entry{OID: oid}, size: 3, header: header}
	for _, raw := range []string{"", header, header + "abc", header + "abc\r", header + "abd\n", header + "ab\n", frame + "extra", frame + frame,
		strings.Replace(frame, "3\n", "4\n", 1), strings.Replace(frame, "blob", "tree", 1), strings.Replace(frame, oid, strings.Repeat("0", 40), 1), oid + " missing\n"} {
		if err := decodeBatch([]snapshotBlob{blob}, []byte(raw)); err == nil {
			t.Errorf("accepted %q", raw)
		}
	}
	if err := decodeBatch([]snapshotBlob{blob, blob}, []byte(frame)); err == nil {
		t.Fatal("missing object accepted")
	}
	if err := decodeBatch([]snapshotBlob{blob}, []byte(frame)); err != nil {
		t.Fatal(err)
	}
}
