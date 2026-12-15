package verification

import (
	"context"
	"strings"
	"time"
)

type ImageStatus string

const (
	ImageUnchecked    ImageStatus = "not_checked"
	EngineUnavailable ImageStatus = "engine_unavailable"
	ImageUnconfirmed  ImageStatus = "unconfirmed"
	ImagePresent      ImageStatus = "present"
)

// LocalDockerVersion keeps doctor on the same local Linux transport as verify.
func LocalDockerVersion(ctx context.Context) (string, error) {
	probe, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	if err := localDocker(probe); err != nil {
		return "", err
	}
	b, err := docker(probe, nil, "version", "--format", "{{.Server.Version}}")
	if err != nil {
		return "", err
	}
	return strings.TrimSpace(string(b)), nil
}

// InspectLocalImage uses the verifier's local-only engine check. Never pull
// an image or treat failed inspection as proof that an image does not exist.
func InspectLocalImage(ctx context.Context, id string) ImageStatus {
	return inspectLocalImage(ctx, id, localDocker, docker)
}

func inspectLocalImage(
	ctx context.Context, id string,
	engine func(context.Context) error,
	run func(context.Context, []byte, ...string) ([]byte, error),
) ImageStatus {
	if !imageID.MatchString(id) {
		return ImageUnchecked
	}
	probe, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	if engine(probe) != nil || probe.Err() != nil {
		return EngineUnavailable
	}
	raw, err := run(probe, nil, "image", "inspect", "--format", "{{.Id}}", id)
	if err != nil || probe.Err() != nil || strings.TrimSpace(string(raw)) != id {
		return ImageUnconfirmed
	}
	return ImagePresent
}
