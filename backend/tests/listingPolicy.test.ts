import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reviewCopy, reviewOptimizedCopy } from '../src/services/listingPolicy.ts';
import type { Issue, ListingCopy } from '../src/types.ts';

const messages = (issues: Issue[]) => issues.map(({ field, message }) => `${field}: ${message}`);
const review = (copy: Partial<ListingCopy>) =>
  messages(reviewCopy({ title: 'Kettle', bullets: [], description: '', ...copy }));

test('enforces the 75 character title cap at the exact boundary', () => {
  assert.deepEqual(review({ title: 'a'.repeat(75) }), []);
  assert.deepEqual(review({ title: 'a'.repeat(76) }), ['title: Too long by 1 characters (limit 75)']);
});

test('flags banned title characters and overused words but allows connecting words', () => {
  assert.deepEqual(review({ title: 'Kettle! Steel Kettle, Best Kettle $' }), [
    'title: Contains banned characters: ! $',
    'title: Repeats "kettle" more than twice',
  ]);
  assert.deepEqual(review({ title: 'Pot for Tea and Coffee and Soup and Rice' }), []);
});

test('flags promotional phrases, emoji, long bullets and HTML', () => {
  assert.deepEqual(
    review({ bullets: ['Free shipping today', `🔥${'a'.repeat(254)}`], description: '<b>#1</b> choice' }),
    [
      'bullets: Bullet 1: Uses the prohibited phrase "free shipping"',
      'bullets: Bullet 2: Too long by 1 characters (limit 255)',
      'bullets: Bullet 2: Contains symbols or emoji: 🔥',
      'description: Uses the prohibited phrase "#1"',
      'description: Contains HTML tags',
    ],
  );
});

test('catches invented numbers and keywords the seller already uses', () => {
  const listing = {
    title: 'Acme Steel Kettle',
    bullets: ['Holds 1,700 ml'],
    description: '',
    brand: 'Acme',
    category: null,
    attributes: { Wattage: '1500 watts' },
  };
  const optimized = {
    title: 'Acme Steel Kettle',
    bullets: ['Large Capacity: 1700 ml at 1500 watts with a 5 year life'],
    description: 'A kettle',
    keywords: ['steel kettle', 'tea water boiler'],
  };

  assert.deepEqual(messages(reviewOptimizedCopy(optimized, listing)), [
    'bullets: Mentions "5", which is not in the Amazon listing',
    'keywords: "steel kettle" already appears in the Amazon listing',
  ]);
});
