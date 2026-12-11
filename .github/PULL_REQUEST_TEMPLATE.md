## Summary

<!-- One or two sentences describing what this PR does and why. -->

## Changes

<!-- Bulleted list of what changed. -->

-

## Test Plan

<!-- List exact commands/results and CI evidence. Record failures/skips honestly;
     check an item only when executed successfully. Required container checks
     need an approved image; mock/static results are separate evidence. -->

- [ ] `go test -race ./...` passes (record any local container skips)
- [ ] `go vet ./...` passes
- [ ] `pnpm test` passes
- [ ] `pnpm --filter @atlas/web build` passes
- [ ] `node scripts/web-smoke.mjs` and `node scripts/a11y-smoke.mjs` pass with the approved fixture

## Checklist

- [ ] No secrets, credentials, or sensitive data in the diff
- [ ] Third-party notices updated if dependencies changed (`node scripts/licenses.mjs`)
- [ ] Documentation updated if behavior changed
- [ ] Evidence recorded in `docs/evidence/` if applicable
