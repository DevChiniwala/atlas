package verification

import (
	"context"
	"errors"
	"reflect"
	"strings"
	"testing"
	"time"
)

func TestImageProbeOnlyInspectsExactLocalID(t *testing.T) {
	id := "sha256:" + strings.Repeat("a", 64)
	denied := errors.New("private engine detail")
	for _, tc := range []struct {
		name, id              string
		engineErr, inspectErr error
		output                string
		cancel                bool
		want                  ImageStatus
		engines, inspects     int
	}{
		{"mutable tag", "node:latest", nil, nil, id, false, ImageUnchecked, 0, 0},
		{"option", "--help", nil, nil, id, false, ImageUnchecked, 0, 0},
		{"engine denied", id, denied, nil, id, false, EngineUnavailable, 1, 0},
		{"missing", id, nil, denied, "", false, ImageUnconfirmed, 1, 1},
		{"different", id, nil, nil, "sha256:" + strings.Repeat("b", 64), false, ImageUnconfirmed, 1, 1},
		{"extra output", id, nil, nil, id + "\nPRIVATE", false, ImageUnconfirmed, 1, 1},
		{"cancelled", id, nil, nil, id, true, ImageUnconfirmed, 1, 1},
		{"present", id, nil, nil, id + "\n", false, ImagePresent, 1, 1},
	} {
		t.Run(tc.name, func(t *testing.T) {
			ctx, cancel := context.WithCancel(context.Background())
			defer cancel()
			engines, inspects := 0, 0
			engine := func(ctx context.Context) error {
				engines++
				end, ok := ctx.Deadline()
				if !ok || time.Until(end) > 5*time.Second {
					t.Fatal("unbounded check")
				}
				return tc.engineErr
			}
			run := func(ctx context.Context, stdin []byte, args ...string) ([]byte, error) {
				inspects++
				if !reflect.DeepEqual(args, []string{"image", "inspect", "--format", "{{.Id}}", id}) || len(stdin) != 0 {
					t.Fatalf("unexpected Docker call: %q", args)
				}
				if tc.cancel {
					cancel()
				}
				return []byte(tc.output), tc.inspectErr
			}
			if got := inspectLocalImage(ctx, tc.id, engine, run); got != tc.want || engines != tc.engines || inspects != tc.inspects {
				t.Fatalf("got %s engine=%d inspections=%d", got, engines, inspects)
			}
		})
	}
}

func TestDiagnosticProbesRejectRemoteEndpoint(t *testing.T) {
	t.Setenv("DOCKER_CONTEXT", "")
	t.Setenv("DOCKER_HOST", "tcp://remote.example.invalid:2376")
	t.Setenv("PATH", t.TempDir())
	ctx := context.Background()
	if _, err := LocalDockerVersion(ctx); err == nil || !strings.Contains(err.Error(), "local Unix socket") {
		t.Fatalf("remote endpoint reached version command: %v", err)
	}
	if got := InspectLocalImage(ctx, "sha256:"+strings.Repeat("a", 64)); got != EngineUnavailable {
		t.Fatal(got)
	}
}
