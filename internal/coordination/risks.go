package coordination

import (
	"errors"
	"strings"
)

type IntentRisk struct {
	Classification string `json:"classification"`
	LeftID         string `json:"left_intent"`
	RightID        string `json:"right_intent"`
	LeftAgent      string `json:"left_agent"`
	RightAgent     string `json:"right_agent"`
	Scope          string `json:"scope"`
	Reason         string `json:"reason"`
}

// Intent evidence is advisory. It never grants or replaces verification.
func (s Service) Risks() ([]IntentRisk, error) {
	rows, err := s.Store.DB.Query(`SELECT i.id,i.agent,i.scope,i.operation,i.base_sha FROM intents i JOIN tasks t ON t.id=i.task_id
 WHERE t.status IN ('open','in_progress') AND NOT EXISTS(SELECT 1 FROM intents newer WHERE newer.task_id=i.task_id AND newer.agent=i.agent AND newer.scope=i.scope AND newer.version>i.version)
 ORDER BY i.scope,i.agent,i.id LIMIT 501`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	type intent struct{ id, agent, scope, operation, base string }
	var intents []intent
	for rows.Next() {
		var i intent
		if err = rows.Scan(&i.id, &i.agent, &i.scope, &i.operation, &i.base); err != nil {
			return nil, err
		}
		intents = append(intents, i)
	}
	if err = rows.Err(); err != nil {
		return nil, err
	}
	if len(intents) > 500 {
		return nil, errors.New("intent analysis budget exceeded; no complete risk result available")
	}
	risks := []IntentRisk{}
	for i, left := range intents {
		for _, right := range intents[i+1:] {
			if left.agent == right.agent || !scopesOverlap(left.scope, right.scope) {
				continue
			}
			reason := "Distinct agents declare " + left.operation + " and " + right.operation + " on overlapping scopes; coordinate before verification."
			if left.base != right.base {
				reason += " Starting commits differ; intent evidence may be stale."
			}
			risks = append(risks, IntentRisk{"POTENTIAL_SEMANTIC_CONFLICT", left.id, right.id, left.agent, right.agent, left.scope, reason})
			if len(risks) > 1000 {
				return nil, errors.New("intent risk budget exceeded; narrow active tasks")
			}
		}
	}
	return risks, nil
}

func scopesOverlap(a, b string) bool {
	if a == b {
		return true
	}
	if strings.HasPrefix(a, "file:") && strings.HasPrefix(b, "file:") {
		return strings.HasSuffix(a, "/") && strings.HasPrefix(b, a) || strings.HasSuffix(b, "/") && strings.HasPrefix(a, b)
	}
	return false
}
