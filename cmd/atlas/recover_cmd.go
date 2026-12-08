package main

import (
	"context"
	"crypto/rand"
	"os"
	"time"

	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/scratch"
	"github.com/DevChiniwala/atlas/internal/verification"
)

func recoverCommand(ctx context.Context, r gitops.Repository, s *ledger.Store, apply bool) int {
	recoveryID := rand.Text()
	if apply {
		if err := s.Event("recovery:"+recoveryID, "recovery.requested", map[string]string{"repository": r.Common}); err != nil {
			return failure(err, 4)
		}
	}
	results, err := verification.Recover(ctx, r, s, apply)
	if err != nil {
		return failure(err, 4)
	}
	containers, containerErr := verification.RecoverContainers(ctx, ledger.Hash(r.Common), apply)
	directories, scratchErr := scratch.Expired(os.TempDir(), scratch.Owner(r.Common), time.Now().Unix())
	if scratchErr != nil {
		return failure(scratchErr, 4)
	}
	if apply {
		for _, dir := range directories {
			if err = scratch.Remove(os.TempDir(), dir, scratch.Owner(r.Common), time.Now().Unix()); err != nil {
				return failure(err, 4)
			}
		}
	}
	containerStatus := "available"
	if containerErr != nil {
		containerStatus = containerErr.Error()
	}
	if apply {
		if err = s.Event("recovery-completed:"+recoveryID, "recovery.completed", map[string]any{"containers": containers, "status": containerStatus, "scratch_directories": directories}); err != nil {
			return failure(err, 4)
		}
	}
	output(map[string]any{"schema_version": "1", "attempts": results, "refs_modified": false, "containers": containers, "container_status": containerStatus, "scratch_directories": directories, "applied": apply})
	return 0
}
