//go:build !unix && !windows

package verification

import (
	"errors"
	"os"
)

func openPolicyFile(*os.Root) (*os.File, error) {
	return nil, errors.New("bounded policy reads unsupported on this platform")
}
func policyReparse(info os.FileInfo) bool { return info.Mode()&os.ModeSymlink != 0 }
