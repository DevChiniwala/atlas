package verification

import (
	"archive/tar"
	"bytes"
	"context"
	"crypto/rand"
	"encoding/json"
	"errors"
	"fmt"
	"github.com/DevChiniwala/atlas/internal/gitops"

	"github.com/DevChiniwala/atlas/internal/sandbox"
	"io"
	"os"
	"os/exec"
	"strconv"
	"strings"
	"time"
)

type transportBuffer struct {
	bytes.Buffer
	overflow bool
}

func (b *transportBuffer) Write(p []byte) (int, error) {
	if b.Len()+len(p) > 4<<20 {
		b.overflow = true
		return len(p), nil
	}
	return b.Buffer.Write(p)
}
func docker(ctx context.Context, input []byte, args ...string) ([]byte, error) {
	cmd := exec.CommandContext(ctx, "docker", args...)
	cmd.Stdin = bytes.NewReader(input)
	var out, stderr transportBuffer
	cmd.Stdout = &out
	cmd.Stderr = &stderr
	if cmd.Run() != nil || out.overflow || stderr.overflow {
		return nil, errors.New("Docker operation unavailable or incomplete; no host fallback")
	}
	return out.Bytes(), nil
}
func localDocker(ctx context.Context) error {
	probe, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	endpoint := os.Getenv("DOCKER_HOST")
	if os.Getenv("DOCKER_CONTEXT") != "" || endpoint == "" {
		b, e := docker(probe, nil, "context", "inspect", "--format", "{{.Endpoints.docker.Host}}")
		if e != nil {
			return e
		}
		endpoint = strings.TrimSpace(string(b))
	}
	if !strings.HasPrefix(endpoint, "unix:///") && !strings.HasPrefix(endpoint, "npipe:////./pipe/") {
		return errors.New("verification requires a local Unix socket or Windows named-pipe Docker context")
	}
	b, e := docker(probe, nil, "info", "--format", "{{.OSType}}")
	if e != nil {
		return e
	}
	if strings.TrimSpace(string(b)) != "linux" {
		return errors.New("verification requires a Linux container engine")
	}
	return nil
}
func inputBundle(entries []gitops.Entry, tree string) (sandbox.Manifest, []byte, error) {
	m := sandbox.Manifest{Profile: sandbox.Profile, Tree: tree, Entries: []sandbox.Entry{}}
	data := map[string][]byte{}
	for _, e := range entries {
		m.Entries = append(m.Entries, sandbox.Entry{Path: e.Path, OID: e.OID, Mode: e.Mode, Size: int64(len(e.Data))})
		data[e.Path] = e.Data
	}
	sandbox.Sort(&m)
	if e := m.Validate(); e != nil {
		return m, nil, e
	}
	var b bytes.Buffer
	tw := tar.NewWriter(&b)
	manifest, _ := json.Marshal(m)
	if e := tw.WriteHeader(&tar.Header{Name: "manifest.json", Mode: 0600, Size: int64(len(manifest)), Typeflag: tar.TypeReg}); e != nil {
		return m, nil, e
	}
	if _, e := tw.Write(manifest); e != nil {
		return m, nil, e
	}
	for _, e := range m.Entries {
		mode := int64(0644)
		if e.Mode == "100755" {
			mode = 0755
		}
		if err := tw.WriteHeader(&tar.Header{Name: "source/" + e.Path, Mode: mode, Size: e.Size, Typeflag: tar.TypeReg}); err != nil {
			return m, nil, err
		}
		if _, err := tw.Write(data[e.Path]); err != nil {
			return m, nil, err
		}
	}
	if e := tw.Close(); e != nil {
		return m, nil, e
	}
	return m, b.Bytes(), nil
}

type container struct {
	name     string
	manifest sandbox.Manifest
}

func startContainer(ctx context.Context, m sandbox.Manifest, bundle []byte, p Policy, owner string) (*container, error) {
	if e := localDocker(ctx); e != nil {
		return nil, e
	}
	name := "atlas-" + strings.ToLower(rand.Text())
	c := &container{name, m}
	// Include startup, per-check integrity/transport deadlines and final cleanup.
	// Recovery must not mistake a slow but bounded active check for a crash.
	expiry := 120
	for _, check := range p.Checks {
		expiry += check.Timeout + 40
	}
	args := []string{"run", "--detach", "--rm", "--pull=never", "--name", name, "--network=none", "--user=65534:65534", "--cap-drop=ALL", "--security-opt=no-new-privileges", "--read-only", "--memory=512m", "--memory-swap=512m", "--cpus=1", "--pids-limit=64", "--tmpfs=/tmp:rw,noexec,nosuid,nodev,size=64m", "--tmpfs=/work:rw,exec,nosuid,nodev,size=256m,mode=0700,uid=65534,gid=65534", "--workdir=/work", "--label", "io.atlas.managed=1", "--label", "io.atlas.repository=" + owner, "--label", "io.atlas.expires=" + strconv.FormatInt(time.Now().Add(time.Duration(expiry)*time.Second).Unix(), 10), "--entrypoint", "/opt/atlas/runner", p.Image, "idle"}
	start, stop := context.WithTimeout(ctx, 30*time.Second)
	defer stop()
	if _, e := docker(start, nil, args...); e != nil {
		c.close()
		return nil, e
	}
	out, e := docker(start, bundle, "exec", "-i", name, "/opt/atlas/runner", "prepare")
	var result sandbox.Response
	if e != nil || decodeResponse(out, &result) != nil || result.Profile != sandbox.Profile || result.Hash != m.Hash() || result.Status != "PASS" {
		c.close()
		return nil, errors.New("approved image could not prepare the exact Git input; rebuild verifier image and reapprove policy")
	}
	return c, nil
}
func (c *container) close() {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	_, _ = docker(ctx, nil, "rm", "-f", c.name)
}
func decodeResponse(b []byte, r *sandbox.Response) error {
	d := json.NewDecoder(bytes.NewReader(b))
	d.DisallowUnknownFields()
	if e := d.Decode(r); e != nil {
		return e
	}
	var v any
	if d.Decode(&v) != io.EOF {
		return errors.New("extra runner response")
	}
	return nil
}
func (c *container) operation(ctx context.Context, operation string, check Check) CheckResult {
	result := CheckResult{Name: check.Name, Argv: check.Argv, Status: "NOT_VERIFIED", Exit: -1}
	request := sandbox.Request{ID: rand.Text(), Manifest: c.manifest, Hash: c.manifest.Hash(), Argv: check.Argv, Timeout: check.Timeout}
	b, e := json.Marshal(request)
	if e != nil {
		return result
	}
	ctx, cancel := context.WithTimeout(ctx, time.Duration(max(1, check.Timeout)+10)*time.Second)
	defer cancel()
	out, e := docker(ctx, b, "exec", "-i", c.name, "/opt/atlas/runner", operation)
	var response sandbox.Response
	if e != nil || decodeResponse(out, &response) != nil || response.ID != request.ID || response.Hash != request.Hash || response.Profile != sandbox.Profile {
		return result
	}
	result.Duration = response.Duration
	result.Log = secret.ReplaceAllString(response.Log, "${1}[REDACTED]")
	result.Truncated = response.Truncated
	if len(result.Log) > 65536 {
		result.Log = strings.ToValidUTF8(result.Log[:65536], "")
		result.Truncated = true
	}
	if response.Status == "PASS" && response.Exit == 0 {
		result.Status = "PASS"
		result.Exit = 0
	} else if response.Status == "FAIL" && response.Exit > 0 {
		result.Status = "FAIL"
		result.Exit = response.Exit
	}
	return result
}
func (c *container) tree(ctx context.Context) error {
	r := c.operation(ctx, "verify-tree", Check{Name: "candidate integrity", Timeout: 10})
	if r.Status != "PASS" {
		return fmt.Errorf("candidate integrity check incomplete: %s", r.Log)
	}
	return nil
}
