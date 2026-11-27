package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"

	"github.com/DevChiniwala/atlas/internal/board"
	"github.com/DevChiniwala/atlas/internal/connections"
	"github.com/DevChiniwala/atlas/internal/gitops"
	"github.com/DevChiniwala/atlas/internal/ledger"
)

type boardReadRequest struct {
	Endpoint string            `json:"endpoint"`
	Payload  board.Payload     `json:"payload"`
	Preview  board.ReadPreview `json:"preview"`
	Accept   bool              `json:"accept_read"`
}
type boardReadResponse struct {
	Schema     string  `json:"schema_version"`
	Status     string  `json:"status"`
	Reason     string  `json:"reason"`
	IDs        []int64 `json:"matching_message_ids"`
	Scanned    int     `json:"scanned_count"`
	Partial    bool    `json:"partial"`
	SchemaHash string  `json:"tool_schema_sha256,omitempty"`
}

func boardReadProbe(ctx context.Context, q boardReadRequest) (boardReadResponse, error) {
	var out boardReadResponse
	ctx, cancel := context.WithTimeout(ctx, 25*time.Second)
	defer cancel()
	exe, e := os.Executable()
	if e != nil {
		return out, e
	}
	raw, _ := json.Marshal(q)
	cmd := exec.CommandContext(ctx, "node", filepath.Join(filepath.Dir(exe), "..", "adapters", "opencrawl", "board-reconcile.mjs"))
	cmd.Env = gitops.Env()
	cmd.Stdin = bytes.NewReader(raw)
	var stdout, stderr limitedOutput
	cmd.Stdout = &stdout
	cmd.Stderr = &stderr
	if cmd.Run() != nil || stdout.overflow || stderr.overflow || len(stdout.data) > 16384 {
		return out, errors.New("board read adapter unavailable")
	}
	d := json.NewDecoder(bytes.NewReader(stdout.data))
	d.DisallowUnknownFields()
	if d.Decode(&out) != nil || out.Schema != "1" || len(out.Reason) > 80 {
		return out, errors.New("invalid board read response")
	}
	var extra any
	if d.Decode(&extra) != io.EOF {
		return out, errors.New("invalid board read response")
	}
	if token := os.Getenv("ATLAS_OPENCRAWL_TOKEN"); token != "" && bytes.Contains(stdout.data, []byte(token)) {
		return boardReadResponse{}, errors.New("sensitive board read response")
	}
	return out, nil
}
func reconcileBoard(ctx context.Context, r gitops.Repository, s *ledger.Store, id string, messageID int64, expected string, accepted bool, probe func(context.Context, boardReadRequest) (boardReadResponse, error)) (any, int, error) {
	status, e := board.Read(s, id, time.Now())
	if e != nil {
		return nil, 2, e
	}
	preview, e := board.ReconciliationPreview(status, messageID)
	if e != nil {
		return nil, 2, e
	}
	config, e := connections.Read(r.Common)
	if e != nil || ledger.Hash(config) != preview.Connection {
		return nil, 2, errors.New("board connection changed; use the original connection metadata before reconciliation")
	}
	if !accepted {
		if expected != "" {
			return nil, 2, errors.New("--expect requires --accept-read")
		}
		return preview, 0, nil
	}
	if expected != preview.Hash {
		return nil, 2, errors.New("board read consent changed; preview again")
	}
	response, e := probe(ctx, boardReadRequest{Endpoint: config.Endpoint, Payload: status.Prepared.Plan.Arguments, Preview: preview, Accept: true})
	if e != nil {
		response = boardReadResponse{Schema: "1", Status: "UNAVAILABLE", IDs: []int64{}, Partial: true}
	}
	current, e := connections.Read(r.Common)
	if e != nil || ledger.Hash(current) != preview.Connection {
		return nil, 3, errors.New("board connection changed during read; result discarded")
	}
	// The persistence layer validates every response field and atomically checks
	// that the local delivery state/plan still match. It never calls Finish.
	observation, e := board.Observe(s, preview, response.Status, response.IDs, response.Scanned, response.Partial, response.SchemaHash, time.Now())
	if e != nil {
		return nil, 4, errors.New("board observation unavailable or changed; no delivery state updated")
	}
	code := 3
	if observation.Status == "MATCH_OBSERVED" {
		code = 0
	}
	return observation, code, nil
}

// Keep this independent of publication consent; --apply is never accepted.
func readBoardCommand(ctx context.Context, r gitops.Repository, args []string, apply bool) int {
	usage := func() int {
		return failure(errors.New("board reconcile ID [--message-id NUMBER] [--expect READ_PREVIEW_HASH --accept-read] | board observations ID"), 2)
	}
	if len(args) < 2 || apply {
		return usage()
	}
	id := args[1]
	accepted := false
	expected := ""
	var messageID int64
	seen := map[string]bool{}
	for i := 2; i < len(args); i++ {
		arg := args[i]
		if seen[arg] {
			return usage()
		}
		seen[arg] = true
		switch arg {
		case "--accept-read":
			accepted = true
		case "--expect", "--message-id":
			if i+1 >= len(args) {
				return usage()
			}
			i++
			if arg == "--expect" {
				expected = args[i]
			} else {
				if len(args[i]) > 16 || strings.HasPrefix(args[i], "+") {
					return usage()
				}
				var n json.Number = json.Number(args[i])
				var e error
				messageID, e = n.Int64()
				if e != nil || messageID < 1 || messageID > 9007199254740991 {
					return usage()
				}
			}
		default:
			return usage()
		}
	}
	s, e := ledger.Open(r.Common)
	if e != nil {
		return failure(errors.New("board ledger unavailable"), 4)
	}
	defer s.Close()
	if args[0] == "observations" {
		if len(args) != 2 {
			return usage()
		}
		out, e := board.Observations(s, id, time.Now())
		if e != nil {
			return failure(e, 2)
		}
		output(out)
		return 0
	}
	out, code, e := reconcileBoard(ctx, r, s, id, messageID, expected, accepted, boardReadProbe)
	if e != nil {
		return failure(e, code)
	}
	output(out)
	return code
}
