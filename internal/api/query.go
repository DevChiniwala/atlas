package api

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
)

// Build the entire response before writing HTTP headers. Scan/iteration failures
// must not turn a partial ledger read into an apparently complete 200 response.
func readJSONRows(ctx context.Context, db *sql.DB, query string) ([]json.RawMessage, error) {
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
