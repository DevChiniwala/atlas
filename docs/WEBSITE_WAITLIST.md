# ATLAS website waitlist

The waitlist is optional. The default static export shows no signup form and
its Worker has no write route or database binding. The Product Lab, guided
walkthrough, and sample dashboard do not depend on waitlist storage.

## Configure a preview

Build the form and its Worker together with the exact HTTPS origin of the
target Site, without a path or trailing slash. Set ATLAS_SITE_ID and
ATLAS_SITE_ORIGIN for that Site and use a fresh output directory. These commands
only build locally; they do not publish anything.

    NEXT_PUBLIC_ATLAS_WAITLIST=1 pnpm --filter @atlas/web build
    node scripts/site-worker.mjs web/out dist/site-waitlist "$ATLAS_SITE_ID" --waitlist-origin "$ATLAS_SITE_ORIGIN"

The optional artifact declares the WAITLIST_DB D1 binding and includes the
migration under drizzle/. Use a dedicated database for each environment and
keep preview access restricted to its intended reviewers. Hosting access,
deployment, and data are separate from this source repository.

The form collects one email with consent, validates the request, deduplicates
normalized addresses, and confirms only after storage succeeds. There is no
signup-list endpoint or email sender. The origin check limits cross-site
browser submissions; it is not spam protection or proof of email ownership.
Before public use, decide who can access the list, how to honor opt-outs and
deletions, what data notice to show, and how to limit abuse.

## Verify locally

    node --test scripts/site-worker.test.mjs scripts/site-waitlist.test.mjs
    pnpm --filter @atlas/web build
    pnpm test:web
    NEXT_PUBLIC_ATLAS_WAITLIST=1 pnpm --filter @atlas/web build
    node scripts/site-waitlist-smoke.mjs

The waitlist smoke uses a loopback Worker and temporary SQLite storage. It
does not write to a hosted database or send email. Set ATLAS_BROWSER_CHANNEL
to bundled for installed Playwright Chromium, or set ATLAS_BROWSER_EXECUTABLE.
