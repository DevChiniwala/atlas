import {connect} from './client.mjs';
import fs from 'node:fs';
import path from 'node:path';

function loadConfig(repoRoot) {
  try {
    const raw = fs.readFileSync(path.join(repoRoot, '.atlas', 'opencrawl.json'), 'utf8');
    const config = JSON.parse(raw);
    if (config.status !== 'verified' || !config.endpoint) return null;
    return config;
  } catch { return null; }
}

export async function postRisk(repoRoot, risks) {
  const config = loadConfig(repoRoot);
  if (!config) return {posted: false, reason: 'opencrawl not connected'};
  let client;
  try {
    client = await connect(config.endpoint, {token: process.env.ATLAS_OPENCRAWL_TOKEN, timeout: 10000});
    const tools = client.capabilities.map(t => t.name);
    const postTool = ['opencrawl_post_v1', 'opencrawl_post', 'post'].find(n => tools.includes(n));
    if (!postTool) return {posted: false, reason: 'no post tool advertised'};
    const payload = {
      type: 'risk_alert',
      risks: risks.map(r => ({scope: r.scope, agents: r.agents, operation: r.operation})),
      posted_at: new Date().toISOString(),
      trust_level: 'local',
    };
    await client.close();
    return {posted: false, reason: 'board posting requires explicit authorization', payload};
  } catch (e) {
    return {posted: false, reason: e.message};
  } finally {
    await client?.close().catch(() => {});
  }
}

export async function postVerification(repoRoot, receipt) {
  const config = loadConfig(repoRoot);
  if (!config) return {posted: false, reason: 'opencrawl not connected'};
  let client;
  try {
    client = await connect(config.endpoint, {token: process.env.ATLAS_OPENCRAWL_TOKEN, timeout: 10000});
    const tools = client.capabilities.map(t => t.name);
    const postTool = ['opencrawl_post_v1', 'opencrawl_post', 'post'].find(n => tools.includes(n));
    if (!postTool) return {posted: false, reason: 'no post tool advertised'};
    const payload = {
      type: 'verification_result',
      receipt_id: receipt.id,
      verdict: receipt.verdict,
      classification: receipt.report?.classification,
      posted_at: new Date().toISOString(),
      trust_level: 'local',
    };
    await client.close();
    return {posted: false, reason: 'board posting requires explicit authorization', payload};
  } catch (e) {
    return {posted: false, reason: e.message};
  } finally {
    await client?.close().catch(() => {});
  }
}

export async function enrichTask(repoRoot, taskTitle) {
  const config = loadConfig(repoRoot);
  if (!config) return {enriched: false, reason: 'opencrawl not connected'};
  let client;
  try {
    client = await connect(config.endpoint, {token: process.env.ATLAS_OPENCRAWL_TOKEN, timeout: 10000});
    const result = await client.search(taskTitle);
    return {enriched: true, context: result};
  } catch (e) {
    return {enriched: false, reason: e.message};
  } finally {
    await client?.close().catch(() => {});
  }
}

export async function attachDecisions(repoRoot, contractPath, contractName, decisions) {
  const config = loadConfig(repoRoot);
  if (!config) return {attached: false, reason: 'opencrawl not connected'};
  return {
    attached: true,
    prior_decisions: decisions.map(d => ({
      id: d.ID,
      assessment: d.Assessment,
      reason: d.Reason,
      contract: `${contractPath}:${contractName}`,
      stale: d.CurrentHash !== d.DecisionHash,
    })),
  };
}
