import { publicMetadataFor } from '../../../publication.mjs';
import Guide from '../Guide';
export const metadata = {
  ...publicMetadataFor('/docs/getting-started/'),
  title: 'Run your first integration.',
};
export default function Page() {
  return (
    <Guide
      title={'Run your first integration.'}
      description={
        'Build the source or use a published package, inspect a conflict offline, then explicitly enable container verification.'
      }
    >
      <h2>1. Build the local tools</h2>
      <p>
        Use Go 1.27.5, Node 22.24.0 and pnpm 10.33.2. Git must support merge-tree --write-tree.
        Published packages need Node and pnpm but do not need Go. Check{' '}
        <a href="/downloads/">Downloads</a> for beta availability.
      </p>
      <pre>
        {
          'pnpm install --frozen-lockfile --ignore-scripts\ngo build -o bin/atlas ./cmd/atlas\n./bin/atlas doctor\npnpm --filter @atlas/web build'
        }
      </pre>
      <p>
        Run these from the source checkout. On Windows use{' '}
        <code>go build -o bin/atlas.exe ./cmd/atlas</code> and <code>{'.\\bin\\atlas.exe'}</code>.
        Keep the binary in <code>bin/</code> so it can locate the bundled analyzer. Source builds
        also accept <code>doctor --text</code> for a shorter report.
      </p>
      <h2>2. Inspect the offline scenario</h2>
      <pre>{'pnpm demo'}</pre>
      <p>
        The demo creates temporary Git repositories. Both pairs merge cleanly. Look for these two
        results in the output, or <a href="/dashboard/?sample=1">explore the sample workspace</a>.
      </p>
      <dl>
        <dt>CONTRACT_BREAK</dt>
        <dd>
          One branch replaces <code>AuthResponse.userId</code> with <code>subjectId</code>. A new
          caller on the other branch still reads <code>userId</code>. Update the caller or retain
          the old field while migrating it.
        </dd>
        <dt>NO_DETECTED_CONFLICT</dt>
        <dd>The control keeps the original field. Static analysis found no conflict.</dd>
        <dt>NOT_VERIFIED</dt>
        <dd>
          Expected for both receipts without a configured verifier. The gate still blocks landing.
        </dd>
      </dl>
      <h2>3. Run actual checks</h2>
      <p>
        Build the verifier locally, pin its immutable image ID, then run the fixture again. No model
        calls are made.
      </p>
      <pre>
        {
          'docker build -f scripts/verifier.Dockerfile -t atlas-verifier:dev .\n# PowerShell\n$env:ATLAS_TEST_IMAGE = docker image inspect atlas-verifier:dev --format "{{.Id}}"\npnpm demo'
        }
      </pre>
      <p>
        On POSIX shells use{' '}
        <code>
          export ATLAS_TEST_IMAGE=$(docker image inspect atlas-verifier:dev --format
          '&#123;&#123;.Id&#125;&#125;')
        </code>
        . The fixture approves only its generated repository policy.
      </p>
      <h2>4. Open your project</h2>
      <pre>
        {
          './bin/atlas --repo /path/to/repo init\n./bin/atlas --repo /path/to/repo preflight agent/a agent/b\n./bin/atlas --repo /path/to/repo open'
        }
      </pre>
      <p>
        Substitute two distinct committed local branches for the example names. Open the private URL
        printed by the last command. Keep the token on your machine. In the source dashboard, choose{' '}
        <strong>Conflicts</strong>, run preflight, then select{' '}
        <strong>Review these branches</strong>. This fills the verification form without starting
        checks.
      </p>
      <p>
        Source builds include <code>atlas config explain --text</code>. Run it inside the project to
        see the next setup step. The <a href="/docs/cli/#verification-setup">setup guide</a>{' '}
        explains the result.
      </p>
      <p>
        Review your <a href="/docs/#configuration">policy</a> and approve it in the CLI before
        running checks. Verify the input commits in the resulting receipt. A staging update is a
        <a href="/docs/cli/"> separate CLI action</a>.
      </p>
    </Guide>
  );
}
