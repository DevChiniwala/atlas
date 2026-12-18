package api

import (
	"context"
	"net"
	"sync/atomic"
	"testing"
	"time"

	"github.com/DevChiniwala/atlas/internal/verification"
)

// Stopping the dashboard cancels running jobs. The caller closes the ledger and
// exits once serving returns, so a cancelled job must first finish removing its
// container and scratch candidate.
func TestShutdownWaitsForCancelledJobCleanup(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	listener, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	s := &Server{Host: listener.Addr().String(), Token: "local", Context: ctx, jobs: map[string]*Job{}}
	jobCtx, jobCancel := context.WithCancel(ctx)
	job := &Job{ID: "cleanup", State: "running", cancel: jobCancel}
	s.jobs[job.ID] = job
	var cleaned atomic.Bool
	s.running.Add(1)
	s.startJob(jobCtx, job, func() (verification.Receipt, error) {
		<-jobCtx.Done()
		time.Sleep(300 * time.Millisecond) // container and scratch removal
		cleaned.Store(true)
		return verification.Receipt{}, jobCtx.Err()
	})
	served := make(chan error, 1)
	go func() { served <- s.serve(ctx, listener) }()
	time.Sleep(50 * time.Millisecond)
	cancel()
	select {
	case err = <-served:
	case <-time.After(10 * time.Second):
		t.Fatal("serving did not stop")
	}
	if err != nil {
		t.Fatal(err)
	}
	if !cleaned.Load() {
		t.Fatal("serving returned before the cancelled job finished its cleanup")
	}
	if job.State != "cancelled" {
		t.Fatalf("job state %q", job.State)
	}
}

func TestWaitForJobsIsBounded(t *testing.T) {
	s := &Server{jobs: map[string]*Job{}}
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	release := make(chan struct{})
	s.running.Add(1)
	s.startJob(ctx, &Job{ID: "slow", State: "running", cancel: cancel}, func() (verification.Receipt, error) {
		<-release
		return verification.Receipt{}, context.Canceled
	})
	if s.waitForJobs(50 * time.Millisecond) {
		t.Fatal("reported completion while a job was still running")
	}
	close(release)
	if !s.waitForJobs(5 * time.Second) {
		t.Fatal("finished job was not observed")
	}
	if !s.stopping {
		t.Fatal("job admission remained open")
	}
}
