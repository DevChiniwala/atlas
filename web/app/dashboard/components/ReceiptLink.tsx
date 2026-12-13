type Props = { id?: string; openReceipt: (id: string) => void };

export default function ReceiptLink({ id, openReceipt }: Props) {
  if (!id) return <>No linked receipt recorded</>;
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(id)) return <>Invalid receipt ID</>;
  return (
    <button type="button" className="atlas-receipt-link" onClick={() => openReceipt(id)}>
      Open receipt <code>{id}</code>
    </button>
  );
}
