package main

import (
	"context"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"

	"github.com/DevChiniwala/atlas/internal/dependencies"
)

func importDependencies(ctx context.Context, repo string, args []string, apply bool) int {
	usage := func() int { return failure(fmt.Errorf("deps import PLAN.json [--apply --expect PREVIEW_SHA256]"), 2) }
	if len(args) != 2 && len(args) != 4 || len(args) < 2 || args[0] != "import" {
		return usage()
	}
	expected := ""
	if len(args) == 4 {
		if args[2] != "--expect" || !apply {
			return usage()
		}
		expected = args[3]
	}
	file := args[1]
	if !filepath.IsAbs(file) {
		file = filepath.Join(repo, file)
	}
	info, err := os.Lstat(file)
	if err != nil || !info.Mode().IsRegular() {
		return failure(fmt.Errorf("dependency import: plan must be a regular nonsymlink file"), 2)
	}
	f, err := os.Open(file)
	if err != nil {
		return failure(fmt.Errorf("dependency import: cannot read plan"), 2)
	}
	defer f.Close()
	st, err := f.Stat()
	if err != nil || !st.Mode().IsRegular() || st.Size() > 65536 {
		return failure(fmt.Errorf("dependency import: plan must be a regular file at most 64 KiB"), 2)
	}
	b, err := io.ReadAll(io.LimitReader(f, 65537))
	if err != nil {
		return failure(fmt.Errorf("dependency import: cannot read plan"), 2)
	}
	plan, err := dependencies.Decode(b)
	if err != nil {
		return failure(err, 2)
	}
	report, err := dependencies.Import(ctx, repo, plan, apply, expected)
	if err != nil {
		var execution *dependencies.ExecutionError
		if errors.As(err, &execution) {
			return failure(err, 4)
		}
		return failure(err, 2)
	}
	output(report)
	return 0
}
