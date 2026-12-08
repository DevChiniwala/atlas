package main

import (
	"fmt"

	"github.com/DevChiniwala/atlas/internal/ledger"
	"github.com/DevChiniwala/atlas/internal/verification"
)

func configCommand(s *ledger.Store, p verification.Policy, pos []string, accept bool) int {
	if len(pos) != 2 {
		return failure(fmt.Errorf("usage: config validate|approve"), 2)
	}
	if e := p.Validate(); e != nil {
		return failure(e, 2)
	}
	switch pos[1] {
	case "validate":
	case "approve":
		if !accept {
			return failure(fmt.Errorf("review policy then supply --accept-execution"), 2)
		}
		if e := s.Approve(ledger.Hash(p)); e != nil {
			return failure(e, 4)
		}
	default:
		return failure(fmt.Errorf("unknown config action"), 2)
	}
	output(map[string]any{"policy_hash": ledger.Hash(p), "approved": s.Approved(ledger.Hash(p))})
	return 0
}
