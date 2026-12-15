package main

import (
	"context"
	"errors"
	"fmt"
	"io"
	"os"

	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/verification"
)

var errApproval = errors.New("cannot read policy approval from the local ledger")

// A valid policy can exist before init. Never create or migrate its database
// just to inspect it, and distinguish an absent approval from an unreadable one.
func readApproval(common, hash string) (bool, error) {
	s, err := ledger.OpenReadOnly(common)
	if errors.Is(err, os.ErrNotExist) {
		return false, nil
	}
	if err != nil {
		return false, errApproval
	}
	defer s.Close()
	return s.LookupApproval(hash)
}

func configCommand(ctx context.Context, r gitops.Repository, args []string, asText bool) int {
	action := args[0]
	p, err := verification.Load(r.Root)
	if action == "explain" {
		result := explainConfig(ctx, r.Common, p, err, verification.InspectLocalImage)
		if asText {
			printConfig(os.Stdout, result)
		} else {
			output(result)
		}
		return result.ExitCode
	}
	if err != nil {
		// The JSON decoder may include arbitrary property names from the file.
		return failure(errors.New("cannot load .atlas/config.json, run atlas config explain"), 2)
	}
	if err = p.Validate(); err != nil {
		return failure(err, 2)
	}
	hash := ledger.Hash(p)
	var approved bool
	switch action {
	case "approve":
		// Validate the hash of the same parsed policy used by verify, before a writable open.
		if len(args) == 3 && args[2] != hash {
			return failure(errors.New("policy changed since review, inspect it again before approving"), 2)
		}
		s, openErr := ledger.Open(r.Common)
		if openErr != nil {
			return failure(errApproval, 4)
		}
		defer s.Close()
		if err = s.Approve(hash); err != nil {
			return failure(errors.New("cannot record policy approval"), 4)
		}
		approved, err = s.LookupApproval(hash)
		if err == nil && !approved {
			return failure(errors.New("policy approval was not recorded"), 4)
		}
	case "validate":
		approved, err = readApproval(r.Common, hash)
	default:
		return failure(errors.New("unknown config action"), 2)
	}
	if err != nil {
		return failure(errApproval, 4)
	}
	output(map[string]any{"policy_hash": hash, "approved": approved})
	return 0
}

// Exclude check names, arguments, raw filesystem errors and engine output.
// This is only a setup diagnostic. It never establishes a verification verdict.
type configReport struct {
	Schema       string                   `json:"schema_version"`
	Path         string                   `json:"policy_path"`
	Status       string                   `json:"status"`
	PolicyHash   string                   `json:"policy_hash,omitempty"`
	Image        string                   `json:"image,omitempty"`
	Checks       int                      `json:"required_checks"`
	Timeouts     []int                    `json:"timeouts_seconds"`
	Approval     string                   `json:"approval"`
	ImageStatus  verification.ImageStatus `json:"image_status"`
	Verification string                   `json:"verification"`
	Next         string                   `json:"next_step"`
	ExitCode     int                      `json:"exit_code"`
}

func explainConfig(
	ctx context.Context, common string, p verification.Policy, loadErr error,
	inspect func(context.Context, string) verification.ImageStatus,
) configReport {
	out := configReport{
		Schema: "1", Path: ".atlas/config.json", Status: "invalid", Timeouts: []int{},
		Approval: "not_checked", ImageStatus: verification.ImageUnchecked,
		Verification: "NOT_VERIFIED", ExitCode: 2,
	}
	switch {
	case errors.Is(loadErr, os.ErrNotExist):
		out.Status = "missing"
		out.Next = "Run atlas init to create an unapproved policy, then choose a local image and required checks."
		return out
	case errors.Is(loadErr, os.ErrPermission):
		out.Status = "unreadable"
		out.Next = "Check read access to .atlas/config.json and its directory."
		out.ExitCode = 4
		return out
	case loadErr != nil:
		out.Next = "Check .atlas/config.json. Use a regular file up to 64 KiB, version 1, with no links or unknown fields."
		return out
	case p.Image == "" && len(p.Checks) == 0:
		out.Status = "incomplete"
		out.Next = "Set a local Linux image ID (sha256) and 1–16 required checks in .atlas/config.json. Run atlas config validate after editing."
		return out
	}
	if err := p.Validate(); err != nil {
		out.Next = "Correct .atlas/config.json. " + err.Error()
		return out
	}
	out.Status = "valid"
	out.Image = p.Image
	out.PolicyHash = ledger.Hash(p)
	out.Checks = len(p.Checks)
	for _, c := range p.Checks {
		out.Timeouts = append(out.Timeouts, c.Timeout)
	}
	approved, err := readApproval(common, out.PolicyHash)
	if err != nil {
		out.Approval = "unknown"
		out.Next = "Check access and schema compatibility for the local ledger before reviewing approval."
		out.ExitCode = 4
		return out
	}
	out.Approval = "unapproved"
	if approved {
		out.Approval = "approved"
	}
	out.ImageStatus = inspect(ctx, p.Image)
	out.ExitCode = 3
	switch {
	case out.ImageStatus == verification.EngineUnavailable:
		out.Next = "Check that Docker is running with a local Linux engine and rerun atlas config explain."
	case out.ImageStatus != verification.ImagePresent:
		out.Next = "Confirm the exact image ID is available in the local Linux engine. Check atlas config explain again after loading it."
	case !approved:
		out.Next = "Review the image and every command in .atlas/config.json. Only if you trust them, run " +
			"atlas config approve --expect " + out.PolicyHash + " --accept-execution"
	default:
		out.ExitCode = 0
		out.Next = "Run atlas preflight LEFT RIGHT, then atlas verify LEFT RIGHT to check the combined candidate."
	}
	return out
}

func printConfig(w io.Writer, r configReport) {
	fmt.Fprintf(w, "Policy  %s  %s\n", r.Path, r.Status)
	if r.PolicyHash != "" {
		fmt.Fprintf(w, "Digest  %s\nApproval  %s\nImage  %s  %s\n", r.PolicyHash, r.Approval, r.Image, r.ImageStatus)
		fmt.Fprintf(w, "Required checks  %d\n", r.Checks)
		for i, seconds := range r.Timeouts {
			fmt.Fprintf(w, "  Check %d  timeout %ds\n", i+1, seconds)
		}
	}
	fmt.Fprintf(w, "Verification  %s  No checks ran.\nNext  %s\n", r.Verification, r.Next)
}
