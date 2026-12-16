import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { env } from '../src/config/env.ts';
import { fetchListing } from '../src/services/amazonFetcher.ts';

const ASIN = 'B000000001';
const productPage = (servedAsin = ASIN) =>
  new Response(`<span id="productTitle">Kettle</span><input id="ASIN" value="${servedAsin}">`);

const fetchMock = mock.method(globalThis, 'fetch');
const respondWith = (handler: (url: string) => Response | Promise<Response>) =>
  fetchMock.mock.mockImplementation(async (url) => handler(String(url)));

beforeEach(() => fetchMock.mock.resetCalls());

test('tries the next marketplace when the first does not list the ASIN', async () => {
  respondWith((url) =>
    url.includes('amazon.in') ? productPage() : new Response('', { status: 404 }),
  );

  const listing = await fetchListing(ASIN);

  assert.equal(listing.marketplace, 'amazon.in');
  assert.equal(fetchMock.mock.callCount(), 2, 'a 404 is final and must not be retried');
});

test('reports which ASIN Amazon served when it swaps in another variant', async () => {
  respondWith(() => productPage('B000000002'));

  const listing = await fetchListing(ASIN);

  assert.equal(listing.asin, ASIN);
  assert.equal(listing.servedAsin, 'B000000002');
});

test('retries a bot check that arrives with a 200 status', async () => {
  const replies = [new Response('<form action="/errors/validateCaptcha">'), productPage()];
  respondWith(() => replies.shift() ?? assert.fail('unexpected extra request'));

  assert.equal((await fetchListing(ASIN)).title, 'Kettle');
});

test('gives each failure its own status and code', async () => {
  respondWith(() => new Response('', { status: 404 }));
  await assert.rejects(fetchListing(ASIN), { status: 404, code: 'ASIN_NOT_FOUND' });

  respondWith(() => new Response('', { status: 503 }));
  await assert.rejects(fetchListing(ASIN), { status: 503, code: 'AMAZON_BLOCKED' });

  respondWith(() => new Response('<html>empty</html>'));
  await assert.rejects(fetchListing(ASIN), { status: 502, code: 'LISTING_UNREADABLE' });

  respondWith(() => Promise.reject(new TypeError('fetch failed')));
  await assert.rejects(fetchListing(ASIN), { status: 504, code: 'AMAZON_UNREACHABLE' });
});

test('does not claim an ASIN is missing when one marketplace was blocked', async () => {
  respondWith((url) => new Response('', { status: url.includes('amazon.in') ? 404 : 503 }));

  await assert.rejects(fetchListing(ASIN), { code: 'AMAZON_BLOCKED' });
});

test('uses the configured proxy only after direct requests are refused', async (t) => {
  env.AMAZON_PROXY_TEMPLATE = 'https://proxy.example/?key=secret&url={url}';
  t.after(() => {
    env.AMAZON_PROXY_TEMPLATE = '';
  });
  respondWith((url) =>
    url.startsWith('https://proxy.example/') ? productPage() : new Response('', { status: 503 }),
  );

  await fetchListing(ASIN);

  const urls = fetchMock.mock.calls.map((call) => String(call.arguments[0]));
  assert.deepEqual(urls, [
    `https://www.amazon.com/dp/${ASIN}`,
    `https://www.amazon.com/dp/${ASIN}`,
    `https://proxy.example/?key=secret&url=https%3A%2F%2Fwww.amazon.com%2Fdp%2F${ASIN}`,
  ]);
});
