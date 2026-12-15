package main

import (
	"errors"
	"fmt"
	"strings"

	"github.com/DevChiniwala/atlas/internal/ledger"
)

// Authorization flags are specific to one action. Unknown arguments cannot
// turn a request for help or a preview into a mutating operation.
func validateConsent(pos []string, flags map[string]bool) error {
	command := pos[0]
	action := ""
	if len(pos) > 1 {
		action = pos[1]
	}
	if flags["--apply"] {
		allowed := command == "prune" || command == "recover" ||
			command == "agents" && (action == "install" || action == "uninstall") ||
			command == "deps" && action == "import" ||
			(command == "board" || command == "context") && action == "forget"
		if !allowed {
			return errors.New("--apply is not supported for this command")
		}
	}
	if flags["--accept-execution"] && (command != "config" || action != "approve") {
		return errors.New("--accept-execution requires config approve")
	}
	if flags["--receipt"] && command != "land" && command != "board" {
		return errors.New("--receipt requires land or a board operation")
	}
	if flags["--target"] && command != "land" && command != "verify" {
		return errors.New("--target requires verify or land")
	}
	switch command {
	case "config":
		expected := action == "approve" && len(pos) == 4 && pos[2] == "--expect" && ledger.ValidHash(pos[3])
		if !expected && (len(pos) != 2 || (action != "approve" && action != "validate" && action != "explain")) {
			return errors.New("usage: config explain | config validate | config approve [--expect SHA256] --accept-execution")
		}
		if action == "approve" && !flags["--accept-execution"] {
			return errors.New("review policy then supply --accept-execution")
		}
	case "init", "open", "mcp", "demo", "status", "doctor", "version", "--version":
		if len(pos) != 1 {
			return fmt.Errorf("%s takes no positional arguments", command)
		}
	case "agents":
		if action == "run" && len(pos) == 4 && strings.HasPrefix(pos[3], "--") {
			return errors.New("expected an explicit agent prompt")
		}
	}
	for _, a := range pos[1:] {
		if a == "--help" || (a == "--dry-run" && command != "prune") {
			return errors.New("unexpected option, no action performed")
		}
	}
	return nil
}
