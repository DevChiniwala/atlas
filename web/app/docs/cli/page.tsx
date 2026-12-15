import { publicMetadataFor } from '../../../publication.mjs';
import Guide from '../Guide';
export const metadata = {
  ...publicMetadataFor('/docs/cli/'),
  title: 'Inspect. Verify. Land.',
};
export default function Page() {
  return (
    <Guide
      title={'Inspect. Verify. Land.'}
      description={
        'Commands operate on explicit local repositories and immutable branch snapshots.'
      }
    >
      <p>
        Run from the install directory with <code>./bin/atlas</code> or{' '}
        <code>{'.\\bin\\atlas.exe'}</code> in place of <code>atlas</code> if the command is outside
        your PATH. Replace the path and branch names with your local repository and two distinct
        committed branches.
      </p>
      <h2>Inspect the repository</h2>
      <pre>
        {
          'atlas doctor\natlas --repo /path/to/repo status\natlas --repo /path/to/repo inspect --branch agent/a\natlas --repo /path/to/repo preflight agent/a agent/b\natlas --repo /path/to/repo graph\natlas --repo /path/to/repo graph affected auth.ts AuthResponse'
        }
      </pre>
      <p>
        Current source builds accept <code>--text</code> for doctor, preflight, verify and receipt
        show. It highlights changed contracts, callers and next steps. Use the default JSON for
        automation. The beta.4 packages use JSON.
      </p>
      <h2 id="verification-setup">Check verification setup</h2>
      <p>
        A source build can explain what is missing before you try to verify. Beta.4 does not include
        this command. Run it in the project you want to check or specify that project explicitly.
      </p>
      <pre>{'atlas --repo /path/to/repo config explain --text'}</pre>
      <p>
        The starter policy needs a local Linux image ID and at least one required check. The report
        shows the policy digest, approval and time limits once the policy is valid. It never starts
        a container, pulls an image or approves commands.
      </p>
      <p>
        Exit 2 means the policy needs editing. Exit 3 means the image, engine or approval is
        unavailable. Exit 4 indicates a read or environment error. Exit 0 means setup looks ready.
        The setup report always says <code>NOT_VERIFIED</code>. Only a verification receipt can
        record a PASS for a candidate.
      </p>
      <h2>Approved execution</h2>
      <p>
        Review every argument in <a href="/docs/#configuration">.atlas/config.json</a> and validate
        the policy. Approval applies to its hash. Changing the policy requires a fresh review.
      </p>
      <pre>{'atlas --repo /path/to/repo config validate'}</pre>
      <p>
        On current source, copy the <code>policy_hash</code> for the policy you reviewed. Replace
        <code> REVIEWED_HASH</code> below. If the policy changes, approval stops and you must review
        it again. Beta.4 accepts only the older approval command without <code>--expect</code>.
      </p>
      <pre>
        {
          'atlas --repo /path/to/repo config approve --expect REVIEWED_HASH --accept-execution\natlas --repo /path/to/repo verify agent/a agent/b'
        }
      </pre>
      <p>
        Substitute the returned receipt ID below. Successful lookup can return a failed or
        incomplete receipt, so read its verdict and compare the recorded commits.
      </p>
      <pre>{'atlas --repo /path/to/repo receipt show ID'}</pre>
      <h2>Land to staging</h2>
      <p>
        Only proceed with a current PASS for these branches, policy and target. This command can
        move the local staging ref. If any input changed, inspect and verify the pair again.
      </p>
      <pre>{'atlas --repo /path/to/repo land --receipt ID --target refs/heads/atlas/staging'}</pre>
      <h2>Exit codes</h2>
      <dl>
        <dt>0</dt>
        <dd>Operation completed. A clean preflight still requires verification before landing.</dd>
        <dt>1</dt>
        <dd>Conflict, failed verification or refused landing.</dd>
        <dt>2</dt>
        <dd>Invalid invocation or configuration.</dd>
        <dt>3</dt>
        <dd>UNKNOWN analysis, missing verification prerequisites or a NOT_VERIFIED gate.</dd>
        <dt>4</dt>
        <dd>Execution or environment failure.</dd>
      </dl>
      <h2>Recovery</h2>
      <p>
        <code>atlas recover</code> is a dry-run report. Inspect its output before explicitly
        applying cleanup. Recovery does not move refs or turn incomplete execution into a passing
        receipt.
      </p>
    </Guide>
  );
}
