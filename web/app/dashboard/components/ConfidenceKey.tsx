import type { GEdge } from '../types';

const explain: Record<string, string> = {
  'compiler-bound': 'The compiler resolved this symbol reference.',
};

export default function ConfidenceKey({
  edges,
  selected,
  select,
}: {
  edges: GEdge[];
  selected: string;
  select: (type: string) => void;
}) {
  const buckets = new Map<string, number>();
  for (const edge of edges) {
    const type = edge.confidence || 'unspecified';
    buckets.set(type, (buckets.get(type) ?? 0) + 1);
  }
  return (
    <div className="atlas-confidence">
      <div>
        <h3>Dependency confidence</h3>
        <p>
          These labels describe how a recorded link was established. They are not pass
          probabilities.
        </p>
      </div>
      <div
        className="confidence-categories"
        role="group"
        aria-label="Filter by dependency confidence"
      >
        <button type="button" aria-pressed={!selected} onClick={() => select('')}>
          <strong>All links</strong>
          <span>{edges.length}</span>
        </button>
        {[...buckets].map(([key, count]) => (
          <button
            type="button"
            aria-pressed={selected === key}
            key={key}
            onClick={() => select(key)}
            title={explain[key] ?? 'Confidence label recorded in the local graph.'}
          >
            <strong>{key === 'compiler-bound' ? 'Compiler-bound' : key}</strong>
            <span>{count}</span>
          </button>
        ))}
      </div>
      {selected && (
        <p role="status">
          {explain[selected] ?? 'Showing links recorded with the selected confidence label.'}
        </p>
      )}
    </div>
  );
}
