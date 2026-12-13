package api

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"

	"github.com/DevChiniwala/atlas/internal/verification"
)

type queryer interface {
	QueryContext(context.Context, string, ...any) (*sql.Rows, error)
}

// The receipt list and the event feed must come from the same SQLite snapshot.
// Finish every read and verify all receipt rows before exposing any of the data.
func readState(ctx context.Context, db *sql.DB) (map[string]any, error) {
	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()
	receipts, err := recentReceipts(ctx, tx)
	if err != nil {
		return nil, err
	}
	state := map[string]any{"mode": "live", "receipts": receipts}
	for _, view := range []struct{ key, query string }{
		{"tasks", "SELECT json_object('id',id,'title',title,'status',status) FROM tasks ORDER BY created_at DESC LIMIT 100"},
		{"claims", "SELECT json_object('scope',scope,'agent',agent,'epoch',epoch,'expires_ms',expires_ms,'state',state) FROM claims ORDER BY scope LIMIT 100"},
		{"events", "SELECT json_object('sequence',sequence,'type',type,'recorded_at',recorded_at,'payload',json(payload)) FROM events ORDER BY sequence DESC LIMIT 100"},
		{"graph", "SELECT json_object('snapshot',snapshot,'kind',kind,'fact',json(payload)) FROM facts ORDER BY snapshot,kind,fingerprint LIMIT 500"},
	} {
		rows, err := readJSONRows(ctx, tx, view.query)
		if err != nil {
			return nil, err
		}
		state[view.key] = rows
	}
	if err := tx.Commit(); err != nil {
		return nil, err
	}
	return state, nil
}

func recentReceipts(ctx context.Context, tx *sql.Tx) ([]verification.Receipt, error) {
	rows, err := tx.QueryContext(ctx, "SELECT id, payload FROM receipts ORDER BY rowid DESC LIMIT 30")
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := []verification.Receipt{}
	for rows.Next() {
		var id string
		var data []byte
		if err := rows.Scan(&id, &data); err != nil {
			return nil, err
		}
		var receipt verification.Receipt
		if json.Unmarshal(data, &receipt) != nil || !receipt.Intact(id) {
			return nil, errors.New("receipt integrity unavailable")
		}
		items = append(items, receipt)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return items, nil
}

// Build the entire response before writing HTTP headers. Scan/iteration failures
// must not turn a partial ledger read into an apparently complete 200 response.
func readJSONRows(ctx context.Context, db queryer, query string) ([]json.RawMessage, error) {
	rows, e := db.QueryContext(ctx, query)
	if e != nil {
		return nil, e
	}
	defer rows.Close()
	items := []json.RawMessage{}
	for rows.Next() {
		var raw string
		if e := rows.Scan(&raw); e != nil {
			return nil, e
		}
		if !json.Valid([]byte(raw)) {
			return nil, errors.New("ledger returned malformed JSON")
		}
		items = append(items, json.RawMessage(raw))
	}
	if e := rows.Err(); e != nil {
		return nil, e
	}
	return items, nil
}
