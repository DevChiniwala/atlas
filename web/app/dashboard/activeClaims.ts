import type { State } from './types';

export function activeClaims(state: State) {
  const now = Date.now();
  return state.claims.filter((claim) => claim.state === 'active' && claim.expires_ms > now);
}
