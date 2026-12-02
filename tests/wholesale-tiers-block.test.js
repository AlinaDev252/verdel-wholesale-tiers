import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Liquid } from 'liquidjs';

const source = readFileSync(
  new URL('../extensions/wholesale-tiers-block/blocks/wholesale-tiers.liquid', import.meta.url),
  'utf8',
).replace(/{%\s*schema\s*%}[\s\S]*?{%\s*endschema\s*%}/, '');

const engine = new Liquid();
engine.registerFilter('asset_url', (name) => name);
engine.registerFilter('stylesheet_tag', () => '');
engine.registerFilter('money', (cents) => `$${(cents / 100).toFixed(2)}`);

const render = (customer) =>
  engine.parseAndRender(source, {
    customer,
    block: { id: 'b1', settings: {}, shopify_attributes: '' },
    product: {
      selected_or_first_available_variant: { price: 2800, quantity_price_breaks: [] },
      collections: [{ id: 42 }],
    },
    app: {
      metafields: {
        wholesale: {
          tiers: {
            value: {
              collectionIds: ['gid://shopify/Collection/42'],
              collectionTitle: 'Formulas',
              tiers: [{ min: 6, percent: 10 }],
              startsAt: null,
              endsAt: null,
            },
          },
        },
      },
    },
  });

test('shows the tiers to a tagged customer', async () => {
  const html = await render({ tags: ['Wholesale'], current_company: null });
  assert.match(html, /wholesale-tiers__table/);
});

test('hides the tiers from a tagged customer buying for a company', async () => {
  const html = await render({ tags: ['wholesale'], current_company: { name: 'Acme' } });
  assert.doesNotMatch(html, /wholesale-tiers__table/);
});
