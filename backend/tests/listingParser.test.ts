import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseListingHtml } from '../src/services/listingParser.ts';

test('reads a standard product page and drops boilerplate and duplicate bullets', () => {
  const listing = parseListingHtml(`
    <div id="wayfinding-breadcrumbs_feature_div"><a>Home</a><a> Kitchen </a></div>
    <span id="productTitle">  Steel   Kettle 1.7L </span>
    <a id="bylineInfo">Visit the Acme Store</a>
    <input id="ASIN" value="B000000001">
    <img id="landingImage" data-old-hires="" src="https://img.example/kettle.jpg">
    <div id="productOverview_feature_div"><table>
      <tr><td>Capacity</td><td>1.7 Liters</td></tr><tr><td>Broken row</td></tr>
    </table></div>
    <div id="feature-bullets"><ul>
      <li><span class="a-list-item">Make sure this fits by entering your model number.</span></li>
      <li><span class="a-list-item"> Boils in 3 minutes </span></li>
      <li><span class="a-list-item">Boils in 3 minutes</span></li>
    </ul></div>
    <div id="productDescription"><p>First<br>line</p><p>Second</p></div>`);

  assert.deepEqual(listing, {
    servedAsin: 'B000000001',
    title: 'Steel Kettle 1.7L',
    bullets: ['Boils in 3 minutes'],
    description: 'First line\n\nSecond',
    brand: 'Acme',
    category: 'Home > Kitchen',
    imageUrl: 'https://img.example/kettle.jpg',
    attributes: { Capacity: '1.7 Liters' },
  });
});

test('falls back to A+ content but never uses the brand story as the description', () => {
  const { description } = parseListingHtml(`
    <div id="aplusBrandStory_feature_div"><div id="aplus"><p>Founded in 1999</p></div></div>
    <div id="aplus_feature_div"><div id="aplus"><h2>Product description</h2><p>Quiet motor</p></div></div>`);

  assert.equal(description, 'Quiet motor');
});

test('does not mistake slideshow controls or image captions for a description', () => {
  const { description } = parseListingHtml(`
    <div id="aplus_feature_div"><h2>Product description</h2><h3>See it in action</h3><img src="a.jpg">
      <a><i class="a-icon"><span class="a-icon-alt">Previous page</span></i></a>
      <a><i class="a-icon"><span class="a-icon-alt">Next page</span></i></a></div>`);

  assert.equal(description, '');
});

test('returns empty fields instead of throwing on missing or malformed markup', () => {
  const listing = parseListingHtml('<div><span id="productTitle">Only a title');

  assert.equal(listing.title, 'Only a title');
  assert.deepEqual(listing.bullets, []);
  assert.equal(listing.description, '');
  assert.equal(listing.brand, null);
  assert.equal(parseListingHtml('').title, '');
});
