import { useState } from 'react';
import { getHistory, optimizeListing } from '../services/api.ts';
import type { OptimizationRun } from '../types.ts';

type Action = 'optimize' | 'history';

/** Each status carries only the data that exists in it, so no screen can read a missing value. */
type RequestState =
  | { status: 'idle' }
  | { status: 'loading'; action: Action; asin: string }
  | { status: 'success'; action: Action; asin: string; runs: OptimizationRun[] }
  | { status: 'error'; action: Action; asin: string; message: string };

/**
 * Owns the request lifecycle for one ASIN. Runs are always read back from the history endpoint,
 * so the screen shows what MySQL stored.
 */
export function useOptimizationRuns() {
  const [state, setState] = useState<RequestState>({ status: 'idle' });

  async function load(action: Action, asin: string) {
    setState({ status: 'loading', action, asin });
    try {
      if (action === 'optimize') await optimizeListing(asin);
      const { runs } = await getHistory(asin);
      setState({ status: 'success', action, asin, runs });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setState({ status: 'error', action, asin, message });
    }
  }

  return { state, load };
}
