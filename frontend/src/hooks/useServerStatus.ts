import { useEffect, useState } from 'react';
import { getHealth } from '../services/api.ts';

export type ServerStatus = 'connecting' | 'online' | 'offline';

/** Pings the API on page load. This also wakes free-tier hosts while the user is still typing. */
export function useServerStatus(): ServerStatus {
  const [status, setStatus] = useState<ServerStatus>('connecting');

  useEffect(() => {
    getHealth().then(
      () => setStatus('online'),
      () => setStatus('offline'),
    );
  }, []);

  return status;
}
