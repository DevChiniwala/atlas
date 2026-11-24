package verification

import (
	"context"
	"encoding/json"
	"fmt"
	"os/exec"
	"regexp"
	"strconv"
	"strings"
	"time"
)

type ContainerRecovery struct {
	ID      string `json:"id"`
	Expired bool   `json:"expired"`
	Removed bool   `json:"removed"`
}

func dockerRecoveryCommand(ctx context.Context, args ...string) ([]byte, error) {
	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	var out logBuffer
	cmd := exec.CommandContext(ctx, "docker", args...)
	cmd.Stdout = &out
	if err := cmd.Run(); err != nil {
		return nil, err
	}
	if out.truncated {
		return nil, fmt.Errorf("container discovery output limit exceeded")
	}
	return []byte(out.String()), nil
}

func expiredOwner(labels map[string]string, owner string, now int64) bool {
	expiry, err := strconv.ParseInt(labels["io.atlas.expires"], 10, 64)
	return err == nil && expiry > 0 && expiry <= now && labels["io.atlas.managed"] == "1" && labels["io.atlas.repository"] == owner
}

// Only explicit apply removes expired ATLAS containers belonging to this repository.
func RecoverContainers(ctx context.Context, owner string, apply bool) ([]ContainerRecovery, error) {
	if !regexp.MustCompile("^[a-f0-9]{64}$").MatchString(owner) {
		return nil, fmt.Errorf("invalid repository identity")
	}
	raw, err := dockerRecoveryCommand(ctx, "ps", "-a", "-q", "--no-trunc", "--filter", "label=io.atlas.managed=1", "--filter", "label=io.atlas.repository="+owner)
	if err != nil {
		return nil, fmt.Errorf("Docker recovery unavailable")
	}
	ids := strings.Fields(string(raw))
	if len(ids) > 100 {
		return nil, fmt.Errorf("container recovery budget exceeded")
	}
	out := []ContainerRecovery{}
	for _, id := range ids {
		if !regexp.MustCompile("^[a-f0-9]{64}$").MatchString(id) {
			return nil, fmt.Errorf("invalid container identity")
		}
		raw, err = dockerRecoveryCommand(ctx, "inspect", "--format", "{{json .Config.Labels}}", id)
		if err != nil {
			return nil, fmt.Errorf("container changed during inspection; retry")
		}
		var labels map[string]string
		if err = json.Unmarshal(raw, &labels); err != nil {
			return nil, err
		}
		item := ContainerRecovery{ID: id, Expired: expiredOwner(labels, owner, time.Now().Unix())}
		if apply && item.Expired {
			if _, err = dockerRecoveryCommand(ctx, "rm", "-f", id); err != nil {
				return nil, fmt.Errorf("expired container removal failed")
			}
			item.Removed = true
		}
		out = append(out, item)
	}
	return out, nil
}
