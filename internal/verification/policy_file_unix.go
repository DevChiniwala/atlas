//go:build unix

package verification

import (
	"os"
	"syscall"
)

// Nonblocking opening prevents a regular-file-to-FIFO race from hanging before
// fstat. Root itself resolves symlinks within its scope; identity checks remain
// necessary rather than treating O_NOFOLLOW as an atomic Root-level guarantee.
func openPolicyFile(root *os.Root) (*os.File, error) {
	return root.OpenFile("config.json", os.O_RDONLY|syscall.O_NONBLOCK, 0)
}
func policyReparse(os.FileInfo) bool { return false }
