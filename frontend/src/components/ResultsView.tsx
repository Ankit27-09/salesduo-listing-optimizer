import { useState } from 'react';
import type { OptimizationRun } from '../types.ts';
import ComparisonView from './ComparisonView.tsx';
import HistoryPanel from './HistoryPanel.tsx';
import ProductSummary from './ProductSummary.tsx';

interface ResultsViewProps {
  asin: string;
  runs: OptimizationRun[];
  latestRun: OptimizationRun;
  justOptimized: boolean;
}

/** Shows the selected run (the newest by default) next to the ASIN's full history. */
export default function ResultsView({ asin, runs, latestRun, justOptimized }: ResultsViewProps) {
  const [run, setRun] = useState(latestRun);

  return (
    <div className="results">
      <div className="results__main">
        <ProductSummary
          run={run}
          runNumber={runs.length - runs.indexOf(run)}
          justSaved={justOptimized && run === latestRun}
        />
        <ComparisonView key={run.id} run={run} runs={runs} />
      </div>
      <HistoryPanel asin={asin} runs={runs} selectedRun={run} onSelect={setRun} />
    </div>
  );
}
