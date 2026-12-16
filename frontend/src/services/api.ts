import type { OptimizationRun } from '../types.ts';

const BASE_URL = import.meta.env.VITE_API_URL ?? '';

interface ErrorBody {
  error?: { message?: string };
}

/** Every failure leaves here as an Error whose message can be shown to the user as is. */
async function request<Body>(path: string, options?: RequestInit): Promise<Body> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}/api${path}`, options);
  } catch {
    throw new Error('Cannot reach the server. Check your connection and try again.');
  }

  const body: (Body & ErrorBody) | null = await response.json().catch(() => null);
  if (!response.ok || !body) {
    throw new Error(body?.error?.message ?? `The server is not responding (status ${response.status}).`);
  }
  return body;
}

export const getHealth = () => request<{ status: string }>('/health');

export const getHistory = (asin: string) => request<{ runs: OptimizationRun[] }>(`/history/${asin}`);

export const optimizeListing = (asin: string) =>
  request<{ run: OptimizationRun }>('/optimize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ asin }),
  });
