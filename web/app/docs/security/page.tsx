import { publicMetadataFor } from '../../../publication.mjs';
import Guide from '../Guide';
export const metadata = {
  ...publicMetadataFor('/docs/security/'),
  title: 'Local control. Explicit execution.',
};
export default function Page() {
  return (
    <Guide
      title={'Local control. Explicit execution.'}
      description={'Understand the boundaries before approving a repository policy.'}
    >
      <h2>Execution boundary</h2>
      <p>
        Repository checks run only through approved container policies with pinned image IDs, a
        nonroot user, restricted network, dropped capabilities and resource limits. Missing Docker
        never silently enables host execution. Containers are defense-in-depth, not hostile
        multi-tenant isolation.
      </p>
      <h2>Dashboard boundary</h2>
      <p>
        The Go server binds to loopback. Authenticated endpoints require a bearer token and validate
        host/origin. The marketing demo contains sample data only; it cannot access your Git
        repository.
      </p>
      <h2>Evidence boundary</h2>
      <p>
        Local receipt hashes are not identity signatures. Direct Git access can bypass ATLAS;
        production branch protections remain necessary. Remote histories and agent events cannot
        override deterministic checks.
      </p>
      <h2>Data retention</h2>
      <p>
        ATLAS leaves raw transcript capture off by default. Avoid <code>atlas prune</code> on
        beta.4. That build deletes history immediately, even with a dry-run flag. Only use the
        preview when your build’s help says “preview by default”. Check both the event and
        unreferenced fact counts before approving deletion with <code>--apply</code>.
      </p>
      <h2>Reporting a vulnerability</h2>
      <p>
        Follow the repository’s SECURITY.md reporting instructions. Do not post credentials, private
        source or exploitable details publicly. No independent security certification is claimed.
      </p>
    </Guide>
  );
}
