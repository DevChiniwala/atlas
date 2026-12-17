import { publicMetadataFor } from '../../publication.mjs';
import { guideLinks } from './Guide';
import { Header } from '../components';
import { SiteFooter } from '../site';
export const metadata = publicMetadataFor('/docs/');
export default function Docs() {
  return (
    <>
      <Header />
      <main className="docs" id="main">
        <span className="eyebrow">LOCAL DEVELOPMENT GUIDE</span>
        <h1>Run the evidence.</h1>
        <p className="lead">
          Use the source checkout. Go 1.27.5, Node 22.24.0, pnpm 10.33.2, and modern Git are
          required. Docker is needed for execution verification.
        </p>
        <nav aria-label="Documentation sections">
          <a href="#getting-started">Getting started</a>
          <a href="#configuration">Configuration</a>
          <a href="#api">Local API</a>
          <a href="#limits">Limitations</a>
        </nav>
        <nav className="docs-subnav" aria-label="Guide pages">
          {guideLinks.map(([label, slug]) => (
            <a key={slug} href={`/docs/${slug}/`}>
              {label}
            </a>
          ))}
        </nav>
        <h2 id="getting-started">Build and inspect</h2>
        <pre>
          {
            'pnpm install --frozen-lockfile --ignore-scripts\ngo build -o bin/atlas ./cmd/atlas\n./bin/atlas doctor\npnpm test\npnpm demo'
          }
        </pre>
        <p>
          On Windows, build <code>bin/atlas.exe</code>. The demo without a configured verifier runs
          static analysis and reports NOT_VERIFIED for execution. Follow the{' '}
          <a href="/docs/getting-started/">walkthrough</a> to interpret both outcomes and build the
          local dashboard.
        </p>
        <h2>Run container verification</h2>
        <pre>
          {
            "docker build -f scripts/verifier.Dockerfile -t atlas-verifier:dev .\nexport ATLAS_TEST_IMAGE=$(docker image inspect atlas-verifier:dev --format '{{.Id}}')\npnpm demo"
          }
        </pre>
        <p>
          The fixture passes each branch individually under the same policy, rejects the
          incompatible combination, and lands the compatible result to its disposable staging ref.
        </p>
        <h2>Your repository</h2>
        <pre>
          {
            './bin/atlas --repo /path/to/repo init\n./bin/atlas --repo /path/to/repo preflight agent/a agent/b'
          }
        </pre>
        <p>
          Substitute your project path and two local branches. Preflight checks committed changes.
          Follow the <a href="/docs/cli/">CLI guide</a> to approve a reviewed policy, verify the
          pair and inspect the receipt before moving a staging ref.
        </p>
        <h2 id="configuration">Configuration reference</h2>
        <p>
          <code>atlas init</code> creates <code>.atlas/config.json</code>. The initial policy
          deliberately cannot execute checks. Pin an installed Docker image and review every
          argument before approving. Source builds provide a{' '}
          <a href="/docs/cli/#verification-setup">read-only setup check</a> for the image, approval
          and timeouts.
        </p>
        <pre>
          {JSON.stringify(
            {
              version: 1,
              image: 'sha256:REPLACE_WITH_LOCAL_IMAGE_ID',
              checks: [
                {
                  name: 'typecheck',
                  argv: [
                    '/usr/local/bin/node',
                    '/opt/atlas/node_modules/typescript/bin/tsc',
                    '--strict',
                    '--noEmit',
                    '--ignoreConfig',
                    'auth.ts',
                    'consumer.ts',
                  ],
                  timeout_seconds: 30,
                },
              ],
            },
            null,
            2,
          )}
        </pre>
        <p>
          Every check is required. Supply 1 to 16 uniquely named checks, an absolute executable
          path, and a timeout from 1 to 600 seconds. Editing the policy invalidates its separate
          local approval. This placeholder is not an executable policy.
        </p>
        <h2 id="api">Local API reference</h2>
        <p>
          <code>atlas open</code> binds to <code>127.0.0.1:7431</code>. Use its token URL to connect
          the dashboard. All endpoints except health require a bearer token; host and origin
          restrictions remain enforced. Never put the token in source control.
        </p>
        <dl>
          {[
            ['GET /api/v1/health', 'Unauthenticated health probe.'],
            ['GET /api/v1/state', 'Repository, tasks, claims, events and receipts.'],
            ['GET /api/v1/graph', 'Sessions, changesets, symbols, dependencies and decisions.'],
            [
              'GET /api/v1/graph/affected?path=X&name=Y',
              'Active sessions depending on a contract.',
            ],
            ['GET /api/v1/graph/stale', 'Decisions referencing changed signatures.'],
            ['GET /api/v1/graph/coverage?path=X&name=Y', 'Receipt coverage for the named symbol.'],
            [
              'GET /api/v1/branches',
              'Sorted local branch refs and commit IDs; bounded to 500, with an explicit truncation flag.',
            ],
            [
              'GET /api/v1/policy',
              'Current validity, policy hash, image and local approval. Commands and names are withheld.',
            ],
            [
              'GET /api/v1/receipts/ID',
              'Durable receipt lookup with digest checking. Historical evidence does not grant current landing authorization.',
            ],
            ['GET /api/v1/tasks', 'Registered tasks.'],
            ['GET /api/v1/agents', 'Recorded agent claims and sessions.'],
            ['GET /api/v1/changesets', 'Immutable change references.'],
            ['GET /api/v1/decisions', 'Contract assessments and supersession.'],
            [
              'POST /api/v1/preflight',
              'JSON body: left and right branch names. Does not execute tests.',
            ],
            [
              'POST /api/v1/verify',
              'JSON body: left, right, approved: true. Requires separately approved policy. Returns HTTP 202 and a job ID.',
            ],
            ['GET /api/v1/jobs/ID', 'Job state and eventual receipt.'],
            ['POST /api/v1/jobs/ID/cancel', 'Request cancellation of a running job.'],
          ].map(([route, description]) => (
            <div className="api-reference-row" key={route}>
              <dt>
                <code>{route}</code>
              </dt>
              <dd>{description}</dd>
            </div>
          ))}
        </dl>
        <p>
          Jobs are held in bounded process memory and do not survive server restart. Receipts and
          events are durable. The local server limits authenticated API requests to 120 per minute.
        </p>
        <h2 id="limits">Know the boundary</h2>
        <ul>
          <li>Development preview, not a production-ready release.</li>
          <li>
            Root TypeScript configurations support local JSON inheritance, file selection and path
            aliases. Local referenced projects use fresh in-memory declarations and per-project
            options. Config/type packages present in the Git snapshot carry version and content
            evidence. Missing references, ambiguous mappings and unavailable snapshot types return
            UNKNOWN. Untracked host installations are not consulted.
          </li>
          <li>No detected static conflict is not a passing verification verdict.</li>
          <li>Containers are defense-in-depth, not hostile multi-tenant isolation.</li>
          <li>
            Receipts are local hashed records, not identity signatures. Direct Git access can bypass
            ATLAS.
          </li>
          <li>
            Capture and remote enrichment are off by default. No cloud deployment is required.
          </li>
        </ul>
        <h2>Benchmarks</h2>
        <p>
          No comparative performance claims are published. Current evidence is deterministic fixture
          testing; the full benchmark matrix remains incomplete.
        </p>
        <h2>Contribute</h2>
        <p>
          Start with the master specification and implementation status in the repository. Add a
          failing reproduction, make the narrow fix, then record the exact test evidence. Keep
          concurrent agents in separate worktrees.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
