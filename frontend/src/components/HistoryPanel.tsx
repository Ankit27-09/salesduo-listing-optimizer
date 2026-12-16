import type { OptimizationRun } from '../types.ts';
import { formatDateTime, pluralize } from '../utils/format.ts';

interface HistoryPanelProps {
  asin: string;
  runs: OptimizationRun[];
  selectedRun: OptimizationRun;
  onSelect: (run: OptimizationRun) => void;
}

export default function HistoryPanel({ asin, runs, selectedRun, onSelect }: HistoryPanelProps) {
  return (
    <aside className="history" aria-labelledby="history-heading">
      <h2 id="history-heading">History</h2>
      <p className="text-muted">
        {pluralize(runs.length, 'run')} for <span className="mono">{asin}</span>, newest first
      </p>
      <ol>
        {runs.map((run, index) => (
          <li key={run.id}>
            <button type="button" aria-current={run === selectedRun} onClick={() => onSelect(run)}>
              <strong>Run {runs.length - index}</strong>
              <time dateTime={run.createdAt}>{formatDateTime(run.createdAt)}</time>
              <span className="history__title">{run.optimized.title}</span>
              <span className="text-muted">
                {run.optimized.title.length} characters,{' '}
                {run.optimized.issues.length ? pluralize(run.optimized.issues.length, 'issue') : 'no issues'}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </aside>
  );
}
