package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"time"

	"github.com/DevChiniwala/atlas/internal/board"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/ledger"
)

type boardRequest struct {
	Endpoint    string        `json:"endpoint"`
	Operation   string        `json:"operation"`
	Payload     board.Payload `json:"payload"`
	PayloadHash string        `json:"payload_sha256,omitempty"`
	SchemaHash  string        `json:"tool_schema_sha256,omitempty"`
	Accept      bool          `json:"accept_workspace_visibility"`
	Expires     string        `json:"expires_at,omitempty"`
}
type boardResponse struct {
	Schema      string `json:"schema_version"`
	Status      string `json:"status"`
	Reason      string `json:"reason"`
	SchemaHash  string `json:"tool_schema_sha256,omitempty"`
	PayloadHash string `json:"payload_sha256,omitempty"`
	RemoteID    int64  `json:"remote_message_id,omitempty"`
}

func boardProbe(ctx context.Context, request boardRequest) (boardResponse, error) {
	ctx, cancel := context.WithTimeout(ctx, 25*time.Second)
	defer cancel()
	var result boardResponse
	exe, e := os.Executable()
	if e != nil {
		return result, e
	}
	raw, _ := json.Marshal(request)
	cmd := exec.CommandContext(ctx, "node", filepath.Join(filepath.Dir(exe), "..", "adapters", "opencrawl", "board-publish.mjs"))
	cmd.Env = gitops.Env()
	cmd.Stdin = bytes.NewReader(raw)
	var out, stderr limitedOutput
	cmd.Stdout = &out
	cmd.Stderr = &stderr
	if cmd.Run() != nil || out.overflow || stderr.overflow || len(out.data) > 16384 {
		return result, errors.New("board adapter unavailable")
	}
	d := json.NewDecoder(bytes.NewReader(out.data))
	d.DisallowUnknownFields()
	if d.Decode(&result) != nil || result.Schema != "1" || len(result.Reason) > 80 {
		return result, errors.New("invalid board response")
	}
	var extra any
	if d.Decode(&extra) != io.EOF {
		return result, errors.New("invalid board response")
	}
	return result, nil
}
func prepareBoard(ctx context.Context, r gitops.Repository, s *ledger.Store, receipt, workspace, channel, agent string, probe func(context.Context, boardRequest) (boardResponse, error)) (board.Prepared, int, error) {
	plan, endpoint, e := board.Build(ctx, r, s, receipt, workspace, channel, agent)
	if e != nil {
		return board.Prepared{}, 2, e
	}
	response, e := probe(ctx, boardRequest{Endpoint: endpoint, Operation: "inspect", Payload: plan.Arguments})
	if e != nil || response.Status != "DISCOVERED" || response.PayloadHash != plan.PayloadHash {
		return board.Prepared{}, 3, errors.New("board discovery unavailable or unsupported; nothing posted")
	}
	current, _, e := board.Build(ctx, r, s, receipt, workspace, channel, agent)
	if e != nil || current.Hash != plan.Hash {
		return board.Prepared{}, 2, errors.New("board source changed during discovery")
	}
	prepared, e := board.Prepare(s, plan, response.SchemaHash, time.Now())
	if e != nil {
		return prepared, 4, e
	}
	return prepared, 0, nil
}
func publishBoard(ctx context.Context, r gitops.Repository, s *ledger.Store, id, expected string, accepted bool, probe func(context.Context, boardRequest) (boardResponse, error)) (board.Status, int, error) {
	if !accepted || expected == "" {
		return board.Status{}, 2, errors.New("publish requires --accept-workspace-visibility and --expect APPROVAL_HASH")
	}
	status, e := board.Read(s, id, time.Now())
	if e != nil {
		return status, 2, e
	}
	p := status.Prepared
	if status.State != "PREPARED" {
		return status, 1, errors.New("notification already dispatched; inspect status, do not automatically retry")
	}
	if status.Expired || expected != p.ApprovalHash {
		return status, 2, errors.New("board consent expired or changed")
	}
	plan, endpoint, e := board.Build(ctx, r, s, p.Plan.ReceiptID, p.Plan.Arguments.Workspace, p.Plan.Arguments.Posts[0].Channel, p.Plan.Arguments.Agent)
	if e != nil || plan.Hash != p.Plan.Hash {
		return status, 2, errors.New("board source or destination changed; prepare again")
	}
	request := boardRequest{Endpoint: endpoint, Operation: "inspect", Payload: plan.Arguments}
	inspection, e := probe(ctx, request)
	if e != nil || inspection.Status != "DISCOVERED" || inspection.SchemaHash != p.SchemaHash || inspection.PayloadHash != plan.PayloadHash {
		return status, 3, errors.New("board schema changed or unavailable; nothing posted")
	}
	current, _, e := board.Build(ctx, r, s, plan.ReceiptID, plan.Arguments.Workspace, plan.Arguments.Posts[0].Channel, plan.Arguments.Agent)
	if e != nil || current.Hash != plan.Hash {
		return status, 2, errors.New("board source changed before dispatch")
	}
	if e = board.Reserve(s, id, expected, time.Now()); e != nil {
		return status, 1, e
	}
	request.Operation = "publish"
	request.Accept = true
	request.PayloadHash = plan.PayloadHash
	request.SchemaHash = p.SchemaHash
	request.Expires = p.Expires
	response, e := probe(ctx, request)
	state := "OUTCOME_UNKNOWN"
	var remote int64
	if e == nil {
		switch response.Status {
		case "ACKNOWLEDGED":
			if response.RemoteID > 0 && response.RemoteID <= 9007199254740991 {
				state = "ACKNOWLEDGED"
				remote = response.RemoteID
			}
		case "NOT_SENT":
			state = "NOT_SENT"
		}
	}
	if e = board.Finish(s, id, state, remote, time.Now()); e != nil {
		return board.Status{}, 4, errors.New("board outcome persistence failed; dispatch may have committed")
	}
	status, e = board.Read(s, id, time.Now())
	if e != nil {
		return status, 4, e
	}
	if state != "ACKNOWLEDGED" {
		return status, 3, nil
	}
	return status, 0, nil
}
func boardCommand(ctx context.Context, r gitops.Repository, args []string, apply bool) int {
	if len(args) > 0 && (args[0] == "reconcile" || args[0] == "observations") {
		return readBoardCommand(ctx, r, args, apply)
	}
	usage := func() int {
		return failure(fmt.Errorf("board preview|prepare --receipt ID --workspace NAME --channel NAME --agent REGISTERED_HANDLE | board publish ID --expect HASH --accept-workspace-visibility | board status ID"), 2)
	}
	if len(args) < 1 || apply && args[0] != "forget" {
		return usage()
	}
	action := args[0]
	options := map[string]string{}
	accepted := false
	id := ""
	for i := 1; i < len(args); i++ {
		arg := args[i]
		if arg == "--accept-workspace-visibility" {
			if accepted {
				return usage()
			}
			accepted = true
			continue
		}
		if arg == "--receipt" || arg == "--workspace" || arg == "--channel" || arg == "--agent" || arg == "--expect" {
			if _, found := options[arg]; found || i+1 >= len(args) {
				return usage()
			}
			i++
			options[arg] = args[i]
			continue
		}
		if id != "" {
			return usage()
		}
		id = arg
	}
	s, e := ledger.Open(r.Common)
	if e != nil {
		return failure(errors.New("board ledger unavailable"), 4)
	}
	defer s.Close()
	switch action {
	case "preview", "prepare":
		if id != "" || accepted || len(options) != 4 || options["--expect"] != "" || options["--receipt"] == "" || options["--workspace"] == "" || options["--channel"] == "" || options["--agent"] == "" {
			return usage()
		}
		if action == "preview" {
			p, _, e := board.Build(ctx, r, s, options["--receipt"], options["--workspace"], options["--channel"], options["--agent"])
			if e != nil {
				return failure(e, 2)
			}
			output(p)
			return 0
		}
		p, code, e := prepareBoard(ctx, r, s, options["--receipt"], options["--workspace"], options["--channel"], options["--agent"], boardProbe)
		if e != nil {
			return failure(e, code)
		}
		output(p)
		return code
	case "publish":
		if id == "" || len(options) != 1 {
			return usage()
		}
		status, code, e := publishBoard(ctx, r, s, id, options["--expect"], accepted, boardProbe)
		if e != nil {
			return failure(e, code)
		}
		output(status)
		return code
	case "status":
		if id == "" || len(options) != 0 || accepted {
			return usage()
		}
		status, e := board.Read(s, id, time.Now())
		if e != nil {
			return failure(e, 2)
		}
		output(status)
		return 0
	case "forget":
		if id == "" || len(options) != 0 || accepted {
			return usage()
		}
		status, e := board.Forget(s, id, apply, time.Now())
		if e != nil {
			return failure(e, 2)
		}
		output(map[string]any{"id": id, "state": status.State, "applied": apply})
		return 0
	default:
		return usage()
	}
}
