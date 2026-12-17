import { publicMetadataFor } from '../../publication.mjs';
import {
  betaVersion,
  betaRelease,
  feedbackURL,
  releaseAsset,
  releasePublished,
  repository,
  targets,
} from '../../release.mjs';
import Guide from '../docs/Guide';
export const metadata = {
  ...publicMetadataFor('/downloads/'),
  title: 'Download ATLAS',
};
export default function Downloads() {
  const available = releasePublished();
  return (
    <Guide
      title="Run ATLAS locally."
      description="A Go CLI, a TypeScript analysis runtime, and a private local dashboard. No model account is required for the offline core."
    >
      <h2>{available ? `Public beta ${betaVersion}` : `Beta ${betaVersion} download status`}</h2>
      <p>
        {available
          ? 'Choose your platform, verify the archive, then extract it to a directory you own.'
          : 'Downloads are not enabled in this export. Check GitHub Releases for current publication status; local packaging does not publish a release.'}
      </p>
      <p className="guide-callout" role="note" aria-label="Retention warning">
        <strong>Already using beta.4?</strong> Avoid <code>atlas prune</code> on that version,
        including <code>--dry-run</code>. It can delete history immediately.{' '}
        <a href="/docs/security/">Read the retention guidance</a>.
      </p>
      {!available && (
        <p>
          <a href={`${repository}/releases`}>Check GitHub Releases</a>
        </p>
      )}
      <ul>
        {targets.map(([target, label, ext]) => (
          <li key={target}>
            {available ? (
              <a href={releaseAsset(`atlas-${betaVersion}-${target}.${ext}`)}>{label}</a>
            ) : (
              label
            )}
          </li>
        ))}
      </ul>
      <p>
        Native runtime coverage and cross-build-only targets are identified in the release notes.
        Cross-compilation alone does not establish platform support.
      </p>
      {available && (
        <p>
          <a href={betaRelease}>Release notes and provenance</a> ·{' '}
          <a href={releaseAsset('SHA256SUMS')}>SHA256 checksums</a> ·{' '}
          <a href={releaseAsset('sbom.cdx.json')}>Dependency inventory</a>
        </p>
      )}
      <p>
        <a href="#verify-download">Verify the archive before extracting</a>.
      </p>
      <h2>Install the runtime dependencies</h2>
      <p>
        Use Git with <code>merge-tree --write-tree</code>, Node 22.24.0 and pnpm 10.33.2. These are
        runtime packages, not a single standalone executable. Keep their directories together. Go is
        required only when building source.
      </p>
      <pre>
        {
          '# From the extracted package directory\npnpm install --prod --frozen-lockfile --ignore-scripts\n./bin/atlas doctor\npnpm demo --text'
        }
      </pre>
      <p>
        On Windows use <code>{'.\\bin\\atlas.exe'}</code> in place of <code>./bin/atlas</code>. The
        initial dependency download needs network access unless the pinned packages are already
        cached. After setup, preflight works offline.
      </p>
      <h2 id="verify-download">Verify what you downloaded</h2>
      <pre>
        {
          '# Linux\nsha256sum --check SHA256SUMS --ignore-missing\n# macOS: compare the archive with its SHA256SUMS entry\nshasum -a 256 atlas-<version>-darwin-<architecture>.tar.gz\n# PowerShell: compare the result with its SHA256SUMS entry\nGet-FileHash .\\atlas-<version>-windows-amd64.zip -Algorithm SHA256'
        }
      </pre>
      <p>
        Checksums identify changed bytes. Verify published build attestations with the GitHub CLI to
        check build provenance; neither mechanism proves the program is free of defects.
      </p>
      <h2>Verify a combined candidate</h2>
      <p>
        Docker and an explicitly approved, immutable-image policy are required to execute checks.
        Without them, the gate remains NOT_VERIFIED. ATLAS never substitutes host execution.
      </p>
      <p>
        <a href="/docs/getting-started/">Follow the full getting-started guide</a> or{' '}
        <a href={repository}>inspect the source</a>. If you get stuck,{' '}
        <a href={feedbackURL}>give feedback on GitHub</a>.
      </p>
      <h2>Upgrade and remove</h2>
      <p>
        Extract upgrades into a new directory. Review changes and approve a new policy/image when
        required; old receipts do not authorize changed inputs. Stop the local server before
        removing an installation. Uninstall explicitly added hooks first, and preserve each
        project’s Git common directory and ledger.
      </p>
    </Guide>
  );
}
