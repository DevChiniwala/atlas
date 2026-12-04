# Static website deployment

The marketing site is a Next.js static export. The Go API and project data stay
on the user's machine. Source and v0.1.0-beta.1 packages are public. The updated
export is pushed as Site source 23429b9abc35477787fe2488cd35752f19bc001b;
97 static files match the validated output hashes. The existing Site remains
owner-only version 1 until the updated private deployment and public cutover:
https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site. No custom domain.

The final build uses the literal Site origin and ATLAS_RELEASE_PUBLISHED=1 only
after eight anonymous release downloads/checksums/attestations passed. Metadata
18, web 12, accessibility nine, V2 30 and hosted credential-isolation controls pass
locally. The source helper preserves identity and packages static output only;
no engine, project ledger, session or credential is copied. Actual hosting headers,
anonymous route behavior and final deployment/version IDs remain to be checked.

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
The current owner-only deployment is recorded below. Public sharing/custom-domain
verification requires the corresponding user request; authenticated hosted visual
QA remains unverified. CI's `https://atlas.example.invalid` is a test origin,
not a deployed site.

Restore a local export before packaging or serving the local engine:

```powershell
Remove-Item Env:ATLAS_PUBLIC_ORIGIN -ErrorAction SilentlyContinue
pnpm --filter @atlas/web build
node scripts/publication-smoke.mjs
```

CI validates both modes independently, creating development packages before its
public-metadata test build. Evidence records contain exported-file hashes and
explicitly report that no deployment occurred.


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
owner-only audience until the user requests a sharing change.
