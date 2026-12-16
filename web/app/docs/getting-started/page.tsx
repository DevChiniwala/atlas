import { publicMetadataFor } from '../../../publication.mjs';
import Guide from '../Guide';
import { feedbackURL } from '../../../release.mjs';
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
      <h2>1. Install a release package</h2>
      <p>
        Choose the archive for your operating system and processor. Check its SHA-256 against the
        published checksum before extracting. You need Git with <code>merge-tree --write-tree</code>
        , Node 22.24.0 and pnpm 10.33.2.
      </p>
      <p>
        <a href="/downloads/">Downloads and checksum instructions</a> ·{' '}
        <a href="https://github.com/DevChiniwala/atlas#build">Build from source</a>
      </p>
      <pre>
        {
          '# In the extracted package directory\npnpm install --prod --frozen-lockfile --ignore-scripts\n./bin/atlas doctor'
        }
      </pre>
      <p>
        On Windows use <code>{'.\\bin\\atlas.exe doctor'}</code> in PowerShell. Keep the package
        directories together. The first dependency install needs internet access unless those
        dependencies are cached.
      </p>
      <h2>2. Inspect the offline scenario</h2>
      <pre>{'pnpm demo --text'}</pre>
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
      <h2>3. Verify the combined code with Docker</h2>
      <p>
        This next step needs a local Docker engine running Linux containers. The example builds an
        image from the package and may download its base images. It uses temporary projects and an
        explicitly approved demo policy.
      </p>
      <h3>macOS or Linux</h3>
      <pre>
        {
          'docker build -f scripts/verifier.Dockerfile -t atlas-verifier:dev .\nATLAS_TEST_IMAGE=$(docker image inspect atlas-verifier:dev --format "{{.Id}}") pnpm demo'
        }
      </pre>
      <h3>Windows PowerShell</h3>
      <pre>
        {
          'docker build -f scripts/verifier.Dockerfile -t atlas-verifier:dev .\n$env:ATLAS_TEST_IMAGE = docker image inspect atlas-verifier:dev --format "{{.Id}}"\ntry { pnpm demo } finally { Remove-Item Env:ATLAS_TEST_IMAGE -ErrorAction SilentlyContinue }'
        }
      </pre>
      <p>
        Each individual branch should pass. The incompatible pair should fail and the compatible
        pair should pass. Read the full JSON output for the temporary directory, receipt ID and
        recorded commits. If Docker is unavailable, you can still run the offline example.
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
      <p>
        Need help? <a href={feedbackURL}>Give feedback on GitHub</a>. Leave out private repository
        details and dashboard credentials.
      </p>
    </Guide>
  );
}
