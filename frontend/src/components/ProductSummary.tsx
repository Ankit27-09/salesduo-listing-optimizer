import type { OptimizationRun } from '../types.ts';
import { formatDateTime } from '../utils/format.ts';

interface ProductSummaryProps {
  run: OptimizationRun;
  runNumber: number;
  justSaved: boolean;
}

export default function ProductSummary({ run, runNumber, justSaved }: ProductSummaryProps) {
  const { asin, servedAsin, marketplace } = run;

  return (
    <section className="product">
      {run.imageUrl && <img src={run.imageUrl} alt="" width="72" height="72" />}
      <div className="product__details">
        <h2>
          {run.brand ?? 'Product'} <span className="mono">{asin}</span>
        </h2>
        {run.category && <p className="text-muted">{run.category}</p>}
        <p className="text-muted">
          Run {runNumber}, {formatDateTime(run.createdAt)}, written by {run.model}.{' '}
          <a href={`https://www.${marketplace}/dp/${servedAsin}`} target="_blank" rel="noreferrer">
            Open on {marketplace}
          </a>
        </p>
      </div>
      {justSaved && (
        <p className="product__saved" role="status">
          Saved as run {runNumber}
        </p>
      )}
      {servedAsin !== asin && (
        <p className="product__notice">
          Amazon returned a different variant, <span className="mono">{servedAsin}</span>, for this ASIN. Check
          that size and color match before publishing the copy.
        </p>
      )}
    </section>
  );
}
