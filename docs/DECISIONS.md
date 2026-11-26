# Engineering decisions

Core follow-up: connector metadata belongs under Git common-dir, shared by linked
worktrees. URL credentials/query/fragment are refused before discovery. Legacy
working-tree config is ignored rather than copied because it may contain secrets.
Only successful discovery atomically replaces metadata; diagnostics omit endpoints.

1. Apache-2.0 for original ATLAS code, selected by the owner. Native Git is an executable dependency, not vendored source. No upstream project has been rebranded.
2. A private bare repository references the source object directory read-only. Git writes candidate objects only there. Source refs are updated only by explicit land. Initial support is two local branches with one merge base.
3. Static analysis uses the bundled TypeScript 6.0.3 compiler with an in-memory filesystem. It never imports project JavaScript or compiler plugins. External packages and complex tsconfig selection currently produce UNKNOWN.
4. Verification requires a separately approved policy hash and immutable local Docker image ID. No auto-pull and no host execution fallback. Every configured check is required. Container isolation is defense-in-depth, not a hostile multi-tenant security boundary.
5. Staging must be absent or an ancestor of both input heads. Advanced staging content requires rebasing before verification, preventing silent omission of target changes.
6. Receipts are hashed local records, not signatures. A process with unrestricted access as the same OS user can alter the database or Git refs; ATLAS protects its controlled landing workflow, not arbitrary direct Git commands.
7. Source file changes by verification checks invalidate acceptance. Additional build outputs may be created in the disposable candidate directory. No host Git metadata is mounted into the container.
8. SQLite WAL is local single-host state, not distributed coordination. Migrations refuse unknown newer schema versions.
9. The same static export serves marketing and the local dashboard. Public metadata requires an explicit HTTPS build origin; local builds discourage indexing and the dashboard always carries noindex. A sitemap lists only public routes. Crawler directives are not access controls. External hosting and its headers are configured separately from the loopback Go server.
