package receipt

import (
	"encoding/json"
	"strings"
	"testing"
)

// Synthetic fixture in the 8a549ba wire format. The reference SHA-256 was
// computed independently over compact JSON with an empty receipt_hash.
// Older receipts remain readable for inspection only.
func TestHistoricalDigestAndStorageIdentity(t *testing.T) {
	const legacy = `{"id":"historical","report":{"schema_version":"1","repository":{"root":"example","git_common_dir":"example/.git"},"refs":["refs/heads/a","refs/heads/b"],"input_shas":["aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"],"base_sha":"cccccccccccccccccccccccccccccccccccccccc","candidate_tree_oid":"dddddddddddddddddddddddddddddddddddddddd","classification":"NO_DETECTED_CONFLICT","gate":"NOT_VERIFIED"},"target_ref":"refs/heads/atlas/staging","target_old_sha":"","policy_hash":"eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee","executor_image_digest":"","checks":[{"name":"fixture","argv":["/bin/check"],"status":"NOT_VERIFIED","exit_code":-1,"duration_ms":0,"log":"Synthetic example","truncated":false}],"verdict":"NOT_VERIFIED","reason":"no approved image","created_at":"2026-11-26T00:00:00Z","receipt_hash":"360718f27865eb3141f281bdaf2bbd79c4c06cfcb38fb6d13e2553d257649c62"}`
	var r Receipt
	if err := json.Unmarshal([]byte(legacy), &r); err != nil {
		t.Fatal(err)
	}
	if !r.Intact("historical") || r.Intact("") || r.Intact("alias") {
		t.Fatal("receipt identity check failed")
	}
	data, err := json.Marshal(r)
	if err != nil || string(data) != legacy {
		t.Fatal("historical receipt shape changed")
	}
	altered := r
	altered.Checks = append([]CheckResult(nil), r.Checks...)
	altered.Checks[0].Log = "changed"
	if altered.Intact("historical") {
		t.Fatal("accepted a mutated check")
	}
	r.Hash = strings.Repeat("0", 64)
	if r.Intact("historical") {
		t.Fatal("accepted arbitrary digest")
	}
}
