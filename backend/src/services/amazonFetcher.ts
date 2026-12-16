import { setTimeout as sleep } from 'node:timers/promises';
import { env } from '../config/env.ts';
import type { FetchedListing, ProductPage } from '../types.ts';
import { AppError } from '../utils/AppError.ts';
import { parseListingHtml } from './listingParser.ts';

const DIRECT_ATTEMPTS = 2;
const DIRECT_TIMEOUT_MS = 15_000;
const PROXY_TIMEOUT_MS = 60_000;
const RETRY_DELAY_MS = 1_200;

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
};

// Amazon often sends its bot check with a 200 status, so the body has to be inspected too
const BOT_CHECK = /validateCaptcha|Robot Check|Click the button below to continue shopping/i;
const BLOCKED_STATUSES = new Set([403, 429, 503]);

const isNotFound = (error: unknown) => error instanceof AppError && error.code === 'ASIN_NOT_FOUND';

async function download(url: string, timeoutMs: number): Promise<{ status: number; html: string }> {
  try {
    const response = await fetch(url, {
      headers: BROWSER_HEADERS,
      signal: AbortSignal.timeout(timeoutMs),
    });
    return { status: response.status, html: await response.text() };
  } catch (error) {
    throw new AppError(
      504,
      'AMAZON_UNREACHABLE',
      'Amazon did not respond in time. Please try again.',
      { cause: error },
    );
  }
}

async function fetchPage(url: string, timeoutMs: number): Promise<ProductPage> {
  const { status, html } = await download(url, timeoutMs);

  if (status === 404) {
    throw new AppError(404, 'ASIN_NOT_FOUND', 'Amazon has no product with this ASIN.');
  }
  if (BLOCKED_STATUSES.has(status) || BOT_CHECK.test(html)) {
    throw new AppError(
      503,
      'AMAZON_BLOCKED',
      'Amazon is refusing automated requests right now. Wait a minute and try again.',
    );
  }

  const page = parseListingHtml(html);
  if (!page.title) {
    throw new AppError(
      502,
      'LISTING_UNREADABLE',
      'Amazon returned a page without product details. Try again, or try another ASIN.',
    );
  }
  return page;
}

/** Tries the store directly first, then through the optional proxy if Amazon keeps refusing. */
async function fetchFromMarketplace(asin: string, marketplace: string): Promise<ProductPage> {
  const productUrl = `https://www.${marketplace}/dp/${asin}`;
  let lastError: unknown;

  for (let attempt = 1; attempt <= DIRECT_ATTEMPTS; attempt += 1) {
    if (attempt > 1) await sleep(RETRY_DELAY_MS);
    try {
      return await fetchPage(productUrl, DIRECT_TIMEOUT_MS);
    } catch (error) {
      if (isNotFound(error)) throw error; // retrying cannot change the answer
      lastError = error;
    }
  }

  if (!env.AMAZON_PROXY_TEMPLATE) throw lastError;
  const proxyUrl = env.AMAZON_PROXY_TEMPLATE.replace('{url}', encodeURIComponent(productUrl));
  return fetchPage(proxyUrl, PROXY_TIMEOUT_MS);
}

/**
 * Fetches the live listing for an ASIN. Catalogs differ per country (B08N5WRWNW is a 404 on
 * amazon.com but live on amazon.in), so each configured marketplace is tried in order.
 */
export async function fetchListing(asin: string): Promise<FetchedListing> {
  const failures: unknown[] = [];

  for (const marketplace of env.AMAZON_MARKETPLACES) {
    try {
      const page = await fetchFromMarketplace(asin, marketplace);
      return { ...page, asin, marketplace, servedAsin: page.servedAsin ?? asin };
    } catch (error) {
      failures.push(error);
    }
  }

  // "Not found" is only a fair conclusion when every store said so
  const inconclusive = failures.find((error) => !isNotFound(error));
  if (inconclusive) throw inconclusive;

  throw new AppError(
    404,
    'ASIN_NOT_FOUND',
    `${asin} was not found on ${env.AMAZON_MARKETPLACES.join(' or ')}. Check it for typos; the listing may also have been removed.`,
  );
}
