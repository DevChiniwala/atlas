import { publicMetadataFor } from "../../../publication.mjs";
import Guide from "../Guide";
export const metadata = {
  ...publicMetadataFor("/docs/integrations/"),
  title: "Agents keep their boundaries.",
};
export default function Page() {
  return (
    <Guide
      title={"Agents keep their boundaries."}
      description={
        "Integrations observe and coordinate; the controlled landing path enforces verification."
      }
    >
      <h2>Claude Code</h2>
      <p>
        Repo-local hooks ingest supported session/tool metadata. The adapter
        does not claim pre-write blocking. Installation previews a settings
        merge; existing unrelated settings are preserved.
      </p>
      <pre>
        {
          "atlas agents install claude\n# Review the dry run before applying.\natlas agents install claude --apply\natlas agents uninstall claude --apply"
        }
      </pre>
      <h2>Codex</h2>
      <p>
        The adapter uses the configured Codex client through{" "}
        <code>codex exec --json</code>. There are no invented Claude-style hooks
        or persistent Codex settings to uninstall. Explicit agent runs may
        consume provider credits; the website never starts them.
      </p>
      <h2>MCP</h2>
      <p>
        The local stdio adapter exposes status, preflight and guarded
        verification tools. Verification requires an approved policy and is not
        a read-only operation.
      </p>
      <h2>Capability limits</h2>
      <p>
        Neither provider adapter claims pre-write blocking or native task-intent
        support. Normalized event fixtures and subprocess behavior are tested.
        Authenticated model runs remain unverified.
      </p>
      <a className="text-link" href="/docs/opencrawl/">
        Optional OpenCrawl context
      </a>
    </Guide>
  );
}
