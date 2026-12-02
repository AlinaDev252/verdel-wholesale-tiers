# Verdel wholesale tiers

Volume pricing for wholesale customers on a store without Shopify Plus B2B. A customer tagged `wholesale` who buys 6 or more formulas gets 10% off, 12 or more gets 15%, 24 or more gets 20%. Retail shoppers never see any of it.

This repo started as a Dawn section that showed B2B catalog price breaks. The section could only show prices that already existed, and on a basic plan there's no B2B catalog to read from. So it became an app: a Discount Function sets the price, the merchant edits the tiers on the discount page, and a theme block shows them on the product page.

![A wholesale customer switches No. 09 Protein from 500 g to 1 kg and the tier prices follow](docs/wholesale-tiers.gif)

## What the merchant does

Create one automatic discount of type "Wholesale tiers", pick a collection, and fill in up to four rows of minimum quantity and percent off. Then tag the customers who buy wholesale. That's the whole setup. The tiers live on the discount, so changing them is an edit and a save.

## What the buyer sees

On a product in the collection, a logged-in wholesale customer gets a pricing table under the price: one row per tier, with the unit price and the saving worked out from that variant's price. Switching variants updates the table without a reload.

In the cart and at checkout, the lines show "Wholesale price" with the reduced unit price as soon as the quantity reaches a tier.

| The 6th unit unlocks the first tier | Checkout |
|---|---|
| ![Raising No. 01 Rest from 5 to 6 drops the unit price from $28.00 to $25.20](docs/wholesale-cart.gif) | ![Checkout with 6 × No. 01 Rest at $151.20 after a $16.80 wholesale price discount](docs/wholesale-checkout.png) |

## The rules

- Only customers tagged `wholesale` qualify. The tag check ignores case, so `Wholesale` works too.
- Only products in the chosen collection count, and quantities add up across it. Three Rest plus three Focus is six, which reaches the first tier for both lines.
- The highest tier the total reaches applies to every qualifying line.
- Subscription lines don't count toward the total and get no wholesale price. They already get 15% off.
- Buyers ordering for a company are skipped. On a store with real B2B their catalog prices apply, and if that catalog has quantity price breaks, the block shows those instead of the tiers.
- Wholesale doesn't stack with other discounts. Against the 10% Bundle discount, Shopify keeps whichever saves the buyer more.

## How it's built

Three extensions, no server.

- `extensions/wholesale-tiers` is the Discount Function on `cart.lines.discounts.generate.run`. `src/cart_lines_discounts_generate_run.graphql` asks for the customer tag, the company, each line's selling plan and whether its product is in the collection. `src/tier.js` picks the tier, and `src/cart_lines_discounts_generate_run.js` returns one product discount.
- `extensions/wholesale-tiers-settings` is the admin UI extension on `admin.discount-details.function-settings.render`. It edits the tiers, validates them in `src/validate.js`, and saves them to the discount's `$app:function-configuration` metafield. The same save writes a copy to the app installation (`wholesale.tiers`), because a theme can't read a discount's metafields.
- `extensions/wholesale-tiers-block` is the theme app block. `blocks/wholesale-tiers.liquid` reads that copy through `app.metafields.wholesale.tiers` and renders the table. `snippets/price-break-table.liquid` handles B2B catalog breaks.

## Tests

`extensions/wholesale-tiers/tests/fixtures` holds one cart per case: below the first tier, top tier, mix and match, a subscription line, a company buyer, a customer without the tag, a product outside the collection, missing config, unsorted tiers. The test builds the function to WebAssembly and runs every cart through it. `extensions/wholesale-tiers-settings/tests` covers the tier validation.

```
npm install
npm test
```

## Setup

```
npm run deploy
```

1. Install the app on the store.
2. Discounts → Create discount → Wholesale tiers. Choose Automatic, give it a title, pick the collection, set the tiers, save.
3. Online Store → Themes → Customize → product template → Add block → Apps → Wholesale tiers. Place it under the price.
4. Tag wholesale customers with `wholesale`.

Do steps 2 and 3 on a deployed version, not while `shopify app dev` is running. A dev preview owns its own copy of the discount, the settings definition and the theme block, and clearing the preview deletes all three.

## Limits

- Run one Wholesale tiers discount at a time. The product block reads a single copy of the tiers, so a second discount would apply at checkout without showing on the product page.
- To switch it off, remove all tiers and save before deactivating the discount. Deactivating alone leaves the table on the product page.
- The block also follows the discount's start and end dates, but it reads them before the page has saved the new ones. A date change shows on the product page only after a later save that changes the tiers or the collection. To end the offer early, clear the tiers instead of moving the end date.
- The storefront copy is written while the discount page is still saving. If that save then fails, the product page can show the new tiers while checkout still uses the old ones. Saving again fixes it.
