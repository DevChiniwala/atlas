package verification

import (
	"os"
	"syscall"
)

func openPolicyFile(root *os.Root) (*os.File, error) { return root.Open("config.json") }
func policyReparse(info os.FileInfo) bool {
	data, ok := info.Sys().(*syscall.Win32FileAttributeData)
	return !ok || data.FileAttributes&syscall.FILE_ATTRIBUTE_REPARSE_POINT != 0
}
