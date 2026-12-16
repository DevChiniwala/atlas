# Static website deployment

## Current public deployment

[Public Site 8](https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site) serves the terminal simulation
and fixture dashboard. The deployment succeeded on 2026-12-11 at 17:36 UTC
from Site source `b75064f4d84d1ee62b6f2c82cac808b5842a6986`. Website
source `c338a1b` links to the published beta.4 packages from `619f3e4`.
The Product Lab and newer local dashboard in this checkout are unpublished.

On 2026-12-13 we verified all 100 asset hashes, five headers, conditional
requests, redirects, read-only behavior and CSP enforcement. The browser
checks covered 12 public routes, both themes at widths from 320 to 3840px,
mobile navigation, five download links and all six dashboard sections.
The fixture cleared synthetic credentials and made zero API requests.
[Browser record](evidence/site8-hosted.json) · [Build](evidence/site8-build.json) ·
[Hosted integrity](evidence/site8-integrity.json).

### Repeat the anonymous checks

```sh
node scripts/hosted-smoke.mjs --require-headers --site-version=8
node scripts/hosted-integrity-smoke.mjs
```

The second command reads [the current manifest](evidence/site-current-build.json).
To reproduce the archived check using the exact builder output, add
`--build-proof docs/evidence/site8-build.json`. Keep this file immutable.
The Site 7 manifest initially matched zero of 13 served HTML files. Checking
the saved Site 8 source and its retained builder accounted for all 13.
[Historical deployment](evidence/beta4-site-deployment.json) ·
[Site 7 browser](evidence/beta4-hosted-smoke.json) ·
[Site 7 integrity](evidence/beta4-hosted-integrity.json).

### Check a future Product Lab deployment

After separate publication approval, use the strict default browser profile
and pass the new builder's manifest explicitly. The current public terminal
will fail the Product Lab disclosure check by design. Never retry automatically
with an older interface to turn a failed gate green.

```sh
node scripts/hosted-smoke.mjs --require-headers
node scripts/hosted-integrity-smoke.mjs --product-lab --build-proof dist/site-worker/build-proof.json
```

Update the current manifest only after the new bytes, headers and browser
flows match that exact revision. Keep the existing Site identity and audience.
The Go engine and project data stay on the developer's machine.

## Static Worker hardening

Site 8 uses the documented Sites Worker ESM format. Next.js
still uses `output: 'export'`: the wrapper embeds the existing static bytes,
adding no SSR, Next API routes or Go API. Preserve the Site ID, URL, audience and
all assets from the approved export. Only the separate Site manifest omits `static`. No runtime
dependencies, upstream requests, credentials, storage or environment bindings.

The earlier Site version 7 was built from released source with Node 22.24.0. The retained Site builder
is unchanged; its emitted Worker/assets match the core builder exactly despite
the core's later local-proof-reader helper. Existing hosting manifest/design and
public audience are unchanged. Every new export needs its own manifest/hosted
proof; do not relabel earlier Site bytes.

```sh
node scripts/site-worker.mjs /path/to/validated/out dist/site-worker EXISTING_SITE_ID
node scripts/site-worker-smoke.mjs
```

The smoke uses ignored `dist/site-worker/build-proof.json`, checks all original
hashes/headers and intercepts the canonical browser origin to the exact loopback
Worker. It checks hydration, client navigation, themes and token isolation;
this is local evidence. Each HTML page hashes its own inline Next payloads.
Inline styles remain allowed for the UI; unsafe inline/eval scripts do not.
Writes return 405; original notices, metadata, 404s and immutable chunks remain.

The `--require-headers` switch requires all
five headers on public pages, crawler/notices files and 404s. Version-2 missing
headers remain historical in beta-hosted-smoke.json. Do not infer hosted headers
from local tests. The Site source includes the builder and original Apache license.

Historical version 4 source 4d838556ab6114527b16e8e531d3cb41f20cc954 deployed successfully
at 2026-12-04T20:00:54Z. Both live checks pass: the hosted page smoke above and
`node scripts/hosted-integrity-smoke.mjs`. The latter anonymously checks all 97
actual asset hashes/headers, HTTP conditional/HEAD/write/redirect behavior and
browser enforcement: zero normal CSP violations, one expected blocked inline
probe, zero page errors/API calls. It reads the reviewed version-bound public
build proof and writes ignored dist/hosted-integrity-smoke.json. These explicit
online tests remain outside offline core tests.

Version 3 exposed provider-injected HTML JavaScript and removed ETags. Cloudflare
documents Cache-Control no-transform to prevent that mutation; the Worker now
sets it on assets. No unsafe inline/eval scripts, nonce exemptions or zone-level
security-setting changes were added. Retain the initial failed byte check; never
strip unknown HTML additions to make a hash check pass.

## Published beta checkpoint before hardening

The marketing site is a Next.js static export. The Go API and project data stay
on the user's machine. Source and v0.1.0-beta.1 packages are public. Site version 2
is public at https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site, from
source 23429b9abc35477787fe2488cd35752f19bc001b. All 97 copied static files match
the validated output hashes. The updated version deployed privately and its
source was checked before public access; the older preview was never made public.

The final build uses the literal Site origin and ATLAS_RELEASE_PUBLISHED=1 only
after eight anonymous release downloads/checksums/attestations passed. Metadata
18, web 12, accessibility nine, V2 30 and hosted credential-isolation controls pass
locally. The source helper preserves identity and packages static output only;
no engine, project ledger, session or credential is copied. Actual anonymous
hosted checks pass all 12 public routes, metadata, crawler files, notices, real
404s, both themes/mobile, simulation controls, five release links and public
dashboard credential clearing/zero API requests. See beta-site-publication.json
and beta-hosted-smoke.json. See the version-specific checks above.

At that version-2 checkpoint, host responses omitted HSTS, CSP,
X-Content-Type-Options, Referrer-Policy and Permissions-Policy. The then-reviewed
Sites configuration did not document a custom-header
field. [Cloudflare's `_headers` documentation](https://developers.cloudflare.com/workers/static-assets/headers/)
applies to its static-asset integration and explicitly excludes Worker-generated
responses; that does not establish support in Sites. No unverified setting was
deployed at that checkpoint. The Worker hardening above subsequently resolved
that item; its actual hosted checks remain separate from local Go API headers.

For the local dashboard and development packages, leave `ATLAS_PUBLIC_ORIGIN`
unset. The export then has no public canonical links, tells crawlers not to index
pages, disallows crawling and emits an empty sitemap.

For an authorized public deployment, set the actual HTTPS origin at build time:

```powershell
$env:ATLAS_PUBLIC_ORIGIN = 'https://your-actual-hostname.example'
pnpm --filter @atlas/web build
node scripts/publication-smoke.mjs
```

Replace the example with the approved hostname. Origins with credentials, paths,
query strings, fragments, local hostnames or IP addresses are rejected without
echoing their values. No DNS ownership or TLS availability is inferred by this
validation. The build emits canonical and social URLs for twelve public routes,
`robots.txt` and `sitemap.xml`. Dashboard pages always carry `noindex, nofollow`
and are absent from the sitemap. These directives guide crawlers; they are not
access controls. The public dashboard route shows the labeled fixture when no
local API connection is configured. Hosted origins discard local credentials and
never enter live mode or request the API. Private data is never baked into HTML.

Direct beta download links require `ATLAS_RELEASE_PUBLISHED=1` at build time;
enable it only after the exact versioned GitHub release assets exist and pass
anonymous download/checksum checks. Without it the page links to Releases for
current status and advertises no asset. Local packages leave this flag unset.
Social metadata uses an actual 1200 by 630 PNG; editable SVG artwork is retained.

Publish only **`web/out/`** to a static HTTPS host. Configure directory-index
serving for trailing-slash routes and serve `404.html` for missing files; do not
rewrite every request to the home page. No Node server, Next API route or hosted
Go API is required. The actual host configuration and response headers must be
checked after deployment; local server headers do not configure external hosting.

Before approval to publish, review the rendered home/demo/docs/dashboard routes
at mobile and desktop widths, and confirm the target hosting project and domain.
After deployment, check direct nested links, assets, missing-page status,
canonical URLs, the sitemap, HTTPS and response headers on that actual host.
The current public deployment and actual anonymous QA are recorded above.
The older owner-private preview below is historical. A custom domain still
requires its own authorization and ownership/TLS verification. CI's
`https://atlas.example.invalid` is a test origin, not a deployed site.

Restore a local export before packaging or serving the local engine:

```powershell
Remove-Item Env:ATLAS_PUBLIC_ORIGIN -ErrorAction SilentlyContinue
pnpm --filter @atlas/web build
node scripts/publication-smoke.mjs
```

CI validates both modes independently, creating development packages before its
public-metadata test build. Evidence records contain exported-file hashes and
explicitly report that no deployment occurred.


## Local verification fixture

After building the CLI and static export, use the two browser scripts
with no ATLAS environment overrides. They create disposable local Git
inputs, run `atlas open` and remove their own temporary directories.
The offline web test exercises actual branch preflight and asserts
NOT_VERIFIED with zero verification submissions. Reports go under
`dist/browser-smoke` locally.

```sh
node scripts/web-smoke.mjs
node scripts/a11y-smoke.mjs
```

To test execution, first review and build the verifier image using the
README. In PowerShell, generate a fresh approved demo, then use the
explicit verification mode on the same machine.

```powershell
New-Item -ItemType Directory -Path dist -Force | Out-Null
$env:ATLAS_TEST_IMAGE = docker image inspect atlas-verifier:dev --format '{{.Id}}'
if ($LASTEXITCODE -ne 0) { throw 'Build the local verifier image first' }
$env:ATLAS_EVIDENCE_FILE = 'dist/web-demo.json'
try {
  node scripts/demo.mjs
  if ($LASTEXITCODE -ne 0) { throw 'Demo failed' }
} finally {
  Remove-Item Env:ATLAS_TEST_IMAGE
  Remove-Item Env:ATLAS_EVIDENCE_FILE
}
$env:ATLAS_DEMO_EVIDENCE = 'dist/web-demo.json'
try {
  node scripts/web-smoke.mjs --require-verified
  if ($LASTEXITCODE -ne 0) { throw 'Approved verification failed' }
  node scripts/a11y-smoke.mjs
  if ($LASTEXITCODE -ne 0) { throw 'Accessibility smoke failed' }
} finally {
  Remove-Item Env:ATLAS_DEMO_EVIDENCE
}
```

The execution test recreates the inputs in a separate repository, approves
the matching configuration by digest and compares a new passing receipt
to the reviewed inputs, tree, policy and stored result. It separately
approves and cancels another job. Providing the evidence path alone keeps
execution disabled. Accessibility tests remain read-only. The anonymous
hosted checks use the version-specific commands above.

## Earlier private hosted preview (historical version 1)

- Site identity: appgprj_6b0829817a648191b0ca4966bd0e4e1d (copy unchanged).
- Local Site source: D:/OpenSource/repositories/atlas-site-preview. Reuse its
  .openai/hosting.json and the same Site ID; do not create another Site for updates.
- Source commit 196a9913f787e1c032b3125c7b8530960927834e contains the prebuilt static
  export from ATLAS fa97894, provenance and retained notices. The Go engine and
  real project data remain local. The hosted dashboard has labeled fixture data.
- Build used ATLAS_PUBLIC_ORIGIN=https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site.
  Metadata checks passed 14 and V2 browser checks 28. Static copy hashes matched.
- Sites source/package helper received credentials through hidden stdin in memory.
  No credentials belong in source/config/evidence. The helper pushed exact source
  and returned the matching archive before the native owner-private save/deploy.
- Version 1 deployment is succeeded. Owner role, one allowed account, zero groups
  or external viewers; unauthenticated HTTP returns 401. Sign in as the owner.
- Opening the live page through browser control was unavailable. Native deployment
  success and authorization gate are confirmed; authenticated visual/header QA
  remains unverified. Pre-upload browser checks passed.

The host service's private auth and static routing apply; local Go response
headers do not configure this host. Retained notices are under /legal/. Source
identity/reference: docs/hosting/preview.json. Exact deployment/archive records:
docs/evidence/hosted-preview-deployment.json. Future updates should rebuild from
the desired ATLAS source, copy only the static export/notices to this Site source,
validate, and use the documented Sites helper/native deployment flow. Preserve
the current public audience; the owner-only access described above applies only
to historical version 1.
