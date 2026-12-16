import { useElapsedSeconds } from '../hooks/useElapsedSeconds.ts';
import StatusPanel from './StatusPanel.tsx';

/** Progress for a run. The steps happen in one request, so it shows real elapsed time, not a fake bar. */
export default function OptimizingView({ asin }: { asin: string }) {
  const seconds = useElapsedSeconds();

  return (
    <div className="optimizing">
      <StatusPanel tone="loading" title={`Optimizing ${asin}`}>
        Fetching the live listing, writing new copy and checking it against Amazon’s rules. This can take a
        minute or two when Gemini is busy.{' '}
        <span className="optimizing__time" aria-hidden="true">
          {seconds}s so far
        </span>
      </StatusPanel>
      <div className="skeleton" aria-hidden="true">
        <div>
          <span />
          <span />
          <span />
          <span />
        </div>
        <div>
          <span />
          <span />
          <span />
          <span />
        </div>
      </div>
    </div>
  );
}
