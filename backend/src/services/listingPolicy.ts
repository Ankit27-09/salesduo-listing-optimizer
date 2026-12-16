import type { Issue, ListingCopy, OptimizedCopy, SourceListing } from '../types.ts';

/**
 * Amazon listing rules as plain, deterministic checks. The same checks score the original
 * listing and gate the AI output, so "improved" is measured rather than claimed.
 */
export const LIMITS = {
  titleChars: 75, // Amazon's cap for all non-media titles since July 27, 2026
  bulletChars: 255,
  descriptionChars: 2000,
  minBullets: 3,
  maxBullets: 5,
  minKeywords: 3,
  maxKeywords: 5,
};

const TITLE_BANNED_CHARACTERS = /[!$?_{}^¬¦]/g;
const DECORATIVE_SYMBOLS = /[\p{Extended_Pictographic}€…†‡¢£¥~]/gu;
const HTML_TAG = /<\/?[a-z][^>]*>/i;
const PROHIBITED_PHRASE =
  /\b(?:best[- ]?sell(?:er|ing)|free (?:shipping|delivery|gift)|money[- ]back|(?:100% )?guaranteed?|on sale|discount(?:ed)?|limited[- ]time|(?:best|lowest) price|(?:buy|order|shop) now|hot item|risk[- ]free|number one|eco[- ]friendly|anti-?bacterial|anti-?microbial)\b|#1\b/gi;

// Amazon exempts articles, conjunctions and prepositions from its repeated-word rule
const REPEATABLE_WORDS = new Set(
  'a an the and or but nor of in on at to for from with by as up per via into over under'.split(' '),
);

const issue = (field: Issue['field'], message: string): Issue => ({ field, message });
const words = (text: string): string[] => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
const unique = (items: string[]) => [...new Set(items)];
const tooLong = (text: string, limit: number) => `Too long by ${text.length - limit} characters (limit ${limit})`;

function findProhibitedPhrases(field: Issue['field'], text: string): Issue[] {
  const phrases = unique((text.match(PROHIBITED_PHRASE) ?? []).map((phrase) => phrase.toLowerCase()));
  return phrases.map((phrase) => issue(field, `Uses the prohibited phrase "${phrase}"`));
}

function reviewTitle(title: string): Issue[] {
  const issues = findProhibitedPhrases('title', title);

  if (title.length > LIMITS.titleChars) {
    issues.push(issue('title', tooLong(title, LIMITS.titleChars)));
  }

  const banned = unique(title.match(TITLE_BANNED_CHARACTERS) ?? []);
  if (banned.length) issues.push(issue('title', `Contains banned characters: ${banned.join(' ')}`));

  const titleWords = words(title).filter((word) => !REPEATABLE_WORDS.has(word) && !/^\d+$/.test(word));
  const overused = unique(titleWords).filter(
    (word) => titleWords.filter((other) => other === word).length > 2,
  );
  for (const word of overused) issues.push(issue('title', `Repeats "${word}" more than twice`));

  return issues;
}

function reviewBullets(bullets: string[]): Issue[] {
  return bullets.flatMap((bullet, index) => {
    const label = `Bullet ${index + 1}`;
    const issues = findProhibitedPhrases('bullets', bullet).map(({ field, message }) =>
      issue(field, `${label}: ${message}`),
    );

    if (bullet.length > LIMITS.bulletChars) {
      issues.push(issue('bullets', `${label}: ${tooLong(bullet, LIMITS.bulletChars)}`));
    }
    const symbols = unique(bullet.match(DECORATIVE_SYMBOLS) ?? []);
    if (symbols.length) {
      issues.push(issue('bullets', `${label}: Contains symbols or emoji: ${symbols.join(' ')}`));
    }
    return issues;
  });
}

function reviewDescription(description: string): Issue[] {
  const issues = findProhibitedPhrases('description', description);

  if (description.length > LIMITS.descriptionChars) {
    issues.push(issue('description', tooLong(description, LIMITS.descriptionChars)));
  }
  if (HTML_TAG.test(description)) issues.push(issue('description', 'Contains HTML tags'));
  return issues;
}

const extractNumbers = (text: string) =>
  (text.match(/\d+(?:[.,]\d+)*/g) ?? []).map((number) => number.replaceAll(',', ''));

/** Catches invented specifications: every number in the new copy must exist in the source. */
function findUnsupportedNumbers(optimized: OptimizedCopy, sourceText: string): Issue[] {
  const known = new Set(extractNumbers(sourceText));
  const fields: [Issue['field'], string][] = [
    ['title', optimized.title],
    ['bullets', optimized.bullets.join('\n')],
    ['description', optimized.description],
    ['keywords', optimized.keywords.join('\n')],
  ];

  return fields.flatMap(([field, text]) =>
    unique(extractNumbers(text))
      .filter((number) => !known.has(number))
      .map((number) => issue(field, `Mentions "${number}", which is not in the Amazon listing`)),
  );
}

/** A suggestion is only new if the seller is not already using that exact phrase. */
function findExistingKeywords(keywords: string[], sourceText: string): Issue[] {
  const source = ` ${words(sourceText).join(' ')} `;
  return keywords
    .filter((keyword) => source.includes(` ${words(keyword).join(' ')} `))
    .map((keyword) => issue('keywords', `"${keyword}" already appears in the Amazon listing`));
}

export function reviewCopy({ title, bullets, description }: ListingCopy): Issue[] {
  return [...reviewTitle(title), ...reviewBullets(bullets), ...reviewDescription(description)];
}

/** Policy checks plus grounding checks against the listing the copy was generated from. */
export function reviewOptimizedCopy(optimized: OptimizedCopy, listing: SourceListing): Issue[] {
  const copyText = [listing.title, ...listing.bullets, listing.description].join('\n');
  const factText = [copyText, listing.brand, listing.category, ...Object.values(listing.attributes)].join('\n');

  return [
    ...reviewCopy(optimized),
    ...findUnsupportedNumbers(optimized, factText),
    ...findExistingKeywords(optimized.keywords, copyText),
  ];
}
