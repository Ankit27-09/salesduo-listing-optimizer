import * as cheerio from 'cheerio';
import type { ProductPage } from '../types.ts';

type Page = cheerio.CheerioAPI;
type Selection = ReturnType<Page>;

// Amazon renders different templates per category, so each field lists its known locations.
const BULLET_SELECTOR = [
  '#feature-bullets li span.a-list-item',
  '#productFactsDesktopExpander li span.a-list-item', // apparel
].join(', ');

// First section with text wins. The A+ selector deliberately excludes the separate
// "brand story" block, which describes the company rather than the product.
const DESCRIPTION_SELECTORS = [
  '#productDescription',
  '#aplus_feature_div',
  '#bookDescription_feature_div .a-expander-content',
];

const BOILERPLATE_BULLET = /make sure this fits|enter your model number|see more product details/i;

const collapseWhitespace = (text: string) => text.replace(/\s+/g, ' ').trim();

function uniqueTexts($: Page, elements: Selection): string[] {
  const texts = elements.map((_, element) => collapseWhitespace($(element).text())).get();
  return [...new Set(texts.filter(Boolean))];
}

function extractDescription($: Page): string {
  for (const selector of DESCRIPTION_SELECTORS) {
    const section = $(selector).first();
    section.find('h2, table, .a-icon').remove(); // section heading, comparison charts, slideshow arrows

    const hasParagraphs = section.find('p, li').text().trim() !== '';
    if (!hasParagraphs) section.find('h3, h4').remove(); // without paragraphs these only caption images

    const description = hasParagraphs
      ? uniqueTexts($, section.find('h3, h4, p, li')).join('\n\n')
      : collapseWhitespace(section.text());
    if (description) return description;
  }
  return '';
}

function extractAttributes($: Page): Record<string, string> {
  const rows = $('#productOverview_feature_div tr')
    .map((_, row) => [uniqueTexts($, $(row).find('td'))])
    .get()
    .filter((cells) => cells.length === 2);
  return Object.fromEntries(rows);
}

function extractBrand($: Page, attributes: Record<string, string>): string | null {
  const byline = collapseWhitespace($('#bylineInfo').first().text());
  const match = byline.match(/^(?:Brand:\s*(.+)|Visit the (.+) Store)$/i);
  return attributes.Brand ?? match?.[1] ?? match?.[2] ?? null;
}

function extractImageUrl($: Page): string | null {
  const image = $('#landingImage').first();
  const candidates = [image.attr('data-old-hires'), image.attr('src')];
  return candidates.find((url) => url?.startsWith('https://')) ?? null;
}

/**
 * Turns product page HTML into plain listing data. Never throws on missing markup:
 * absent fields come back as an empty string, an empty array or null.
 */
export function parseListingHtml(html: string): ProductPage {
  const $ = cheerio.load(html);
  $('script, style, noscript').remove();
  $('br').replaceWith(' ');

  const attributes = extractAttributes($);
  const breadcrumbs = uniqueTexts($, $('#wayfinding-breadcrumbs_feature_div a'));

  return {
    // The product form carries the ASIN actually being sold on this page
    servedAsin: $('input#ASIN').attr('value') || null,
    title: collapseWhitespace($('#productTitle').first().text() || $('h1#title').first().text()),
    bullets: uniqueTexts($, $(BULLET_SELECTOR)).filter((text) => !BOILERPLATE_BULLET.test(text)),
    description: extractDescription($),
    brand: extractBrand($, attributes),
    category: breadcrumbs.join(' > ') || null,
    imageUrl: extractImageUrl($),
    attributes,
  };
}
