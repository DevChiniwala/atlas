'use client';

import { useState } from 'react';
import type { BranchChoice } from '../branches';
import InspectionTab from './InspectionTab';
import VerificationTab from './VerificationTab';
import ReceiptLookup from './ReceiptLookup';

// Mount both tools for the full connection. Tab changes must not restart a
// running job, clear a preflight report or submit any request for execution.
export default function LiveChecks({
  token,
  repository,
  tab,
  setTab,
  connected,
  lookup,
}: {
  token: string;
  repository: string;
  tab: string;
  setTab: (tab: string) => void;
  connected: boolean;
  lookup: number;
}) {
  const [draft, setDraft] = useState<BranchChoice>({ left: '', right: '' });
  const [locked, setLocked] = useState(false);
  return (
    <>
      <div hidden={tab !== 'Conflicts'}>
        <InspectionTab
          token={token}
          locked={locked || !connected}
          review={(choice) => {
            if (locked || !connected) return;
            setDraft({ ...choice });
            setTab('Verification');
          }}
        />
      </div>
      <div hidden={tab !== 'Verification'}>
        <div className="atlas-verify-layout">
          <VerificationTab
            token={token}
            repository={repository}
            draft={draft}
            setDraft={setDraft}
            onLock={setLocked}
            active={tab === 'Verification'}
            connected={connected}
            inspect={() => setTab('Conflicts')}
            settings={() => setTab('Settings')}
          />
          <ReceiptLookup key={lookup} token={token} focus={lookup > 0} />
        </div>
      </div>
    </>
  );
}
