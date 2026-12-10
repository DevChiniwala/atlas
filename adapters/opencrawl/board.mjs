import { loadConfig } from './state.mjs';

// Deprecated compatibility callbacks. A discovered endpoint is not consent to
// transmit a task, inspect remote tools, or publish a notification. The supported
// context and board CLI workflows bind consent to the exact query/destination.
export async function postRisk(repoRoot, _risks) {
  const config = loadConfig(repoRoot);
  if (!config) return { posted: false, reason: 'opencrawl not connected' };
  return {
    posted: false,
    reason:
      'board posting requires explicit authorization; use atlas board preview, prepare and publish',
  };
}

export async function postVerification(repoRoot, _receipt) {
  return postRisk(repoRoot);
}

export async function enrichTask(repoRoot, _taskTitle) {
  const config = loadConfig(repoRoot);
  if (!config) return { enriched: false, reason: 'opencrawl not connected' };
  return {
    enriched: false,
    reason:
      'context retrieval requires explicit sharing consent; use atlas context preview and fetch',
  };
}

export async function attachDecisions(repoRoot, contractPath, contractName, decisions) {
  const config = loadConfig(repoRoot);
  if (!config) return { attached: false, reason: 'opencrawl not connected' };
  return {
    attached: true,
    prior_decisions: decisions.map((d) => ({
      id: d.ID,
      assessment: d.Assessment,
      reason: d.Reason,
      contract: `${contractPath}:${contractName}`,
      stale: d.CurrentHash !== d.DecisionHash,
    })),
  };
}
