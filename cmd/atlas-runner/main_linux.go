//go:build linux

// atlas-runner is part of the explicitly approved verifier image, never repository input.
package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"github.com/DevChiniwala/atlas/internal/sandbox"
	"io"
	"os"
	"os/exec"
	"strconv"
	"strings"
	"sync"
	"syscall"
	"time"
)

type bounded struct {
	mu        sync.Mutex
	b         bytes.Buffer
	truncated bool
}

func (b *bounded) Write(p []byte) (int, error) {
	b.mu.Lock()
	defer b.mu.Unlock()
	n := len(p)
	left := 65536 - b.b.Len()
	if n > left {
		b.truncated = true
		p = p[:left]
	}
	b.b.Write(p)
	return n, nil
}
func quiet() error {
	entries, e := os.ReadDir("/proc")
	if e != nil {
		return e
	}
	for _, entry := range entries {
		pid, e := strconv.Atoi(entry.Name())
		if e == nil && pid != 1 && pid != os.Getpid() {
			return errors.New("unexpected surviving container process")
		}
	}
	return nil
}
func main() {
	// Keep repository children from opening the runner's control FDs through /proc.
	_, _, errno := syscall.Syscall6(syscall.SYS_PRCTL, 4, 0, 0, 0, 0, 0) // PR_SET_DUMPABLE=0
	if errno != 0 {
		fmt.Fprintln(os.Stderr, "runner control isolation unavailable")
		os.Exit(4)
	}
	if len(os.Args) != 2 {
		os.Exit(2)
	}
	switch os.Args[1] {
	case "idle":
		for {
			time.Sleep(time.Hour)
		}
	case "prepare":
		m, e := sandbox.Prepare("/work", os.Stdin)
		if e != nil {
			fmt.Fprintln(os.Stderr, e)
			os.Exit(4)
		}
		json.NewEncoder(os.Stdout).Encode(sandbox.Response{Profile: sandbox.Profile, Hash: m.Hash(), Status: "PASS"})
	case "verify-tree", "run-check":
		var request sandbox.Request
		d := json.NewDecoder(io.LimitReader(os.Stdin, 4<<20))
		d.DisallowUnknownFields()
		var extra any
		if d.Decode(&request) != nil || d.Decode(&extra) != io.EOF || request.ID == "" || request.Hash != request.Manifest.Hash() || request.Manifest.Validate() != nil {
			os.Exit(4)
		}
		result := sandbox.Response{ID: request.ID, Profile: sandbox.Profile, Hash: request.Hash, Status: "NOT_VERIFIED", Exit: -1}
		defer func() { json.NewEncoder(os.Stdout).Encode(result) }()
		if e := quiet(); e != nil {
			result.Log = e.Error()
			return
		}
		if e := sandbox.VerifyTree("/work", request.Manifest); e != nil {
			result.Log = e.Error()
			return
		}
		if os.Args[1] == "verify-tree" {
			result.Status = "PASS"
			result.Exit = 0
			return
		}
		if len(request.Argv) == 0 || len(request.Argv) > 128 || !strings.HasPrefix(request.Argv[0], "/") || request.Timeout < 1 || request.Timeout > 600 {
			return
		}
		started := time.Now()
		ctx, cancel := context.WithTimeout(context.Background(), time.Duration(request.Timeout)*time.Second)
		defer cancel()
		cmd := exec.CommandContext(ctx, request.Argv[0], request.Argv[1:]...)
		cmd.Dir = "/work"
		cmd.Env = []string{"PATH=/usr/local/bin:/usr/bin:/bin", "HOME=/tmp", "TMPDIR=/tmp", "LANG=C.UTF-8", "TZ=UTC", "CI=1", "NODE_PATH=/opt/atlas/node_modules"}
		cmd.SysProcAttr = &syscall.SysProcAttr{Setpgid: true}
		cmd.Cancel = func() error { return syscall.Kill(-cmd.Process.Pid, syscall.SIGKILL) }
		cmd.WaitDelay = time.Second
		var logs bounded
		cmd.Stdout = &logs
		cmd.Stderr = &logs
		e := cmd.Run()
		if cmd.Process != nil {
			_ = syscall.Kill(-cmd.Process.Pid, syscall.SIGKILL)
		}
		result.Duration = time.Since(started).Milliseconds()
		result.Log = strings.ToValidUTF8(logs.b.String(), "")
		result.Truncated = logs.truncated
		if ctx.Err() != nil {
			return
		}
		if e != nil {
			var exit *exec.ExitError
			if errors.As(e, &exit) && exit.ExitCode() > 0 {
				result.Status = "FAIL"
				result.Exit = exit.ExitCode()
			}
			return
		}
		if e = quiet(); e != nil {
			result.Log += "\n" + e.Error()
			return
		}
		if e = sandbox.VerifyTree("/work", request.Manifest); e != nil {
			result.Log += "\n" + e.Error()
			return
		}
		result.Status = "PASS"
		result.Exit = 0
	default:
		os.Exit(2)
	}
}
