# Static website deployment

The marketing site is a Next.js static export. The Go API and project data stay
on the user's machine. No hosting account or domain is configured by this source
change, and no deployment has been performed.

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
validation. The build emits canonical and social URLs for eleven public routes,
`robots.txt` and `sitemap.xml`. Dashboard pages always carry `noindex, nofollow`
and are absent from the sitemap. These directives guide crawlers; they are not
access controls. The public dashboard route shows the labeled fixture when no
local API connection is configured. Private API data is never baked into HTML.

Publish only **`web/out/`** to a static HTTPS host. Configure directory-index
serving for trailing-slash routes and serve `404.html` for missing files; do not
rewrite every request to the home page. No Node server, Next API route or hosted
Go API is required. The actual host configuration and response headers must be
checked after deployment; local server headers do not configure external hosting.

Before approval to publish, review the rendered home/demo/docs/dashboard routes
at mobile and desktop widths, and confirm the target hosting project and domain.
After deployment, check direct nested links, assets, missing-page status,
canonical URLs, the sitemap, HTTPS and response headers on that actual host.
Public runtime verification remains pending until a host is supplied and
deployment is authorized. CI's `https://atlas.example.invalid` is a test origin,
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
