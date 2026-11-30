import { DiscountClass, ProductDiscountSelectionStrategy } from '../generated/api';
import { pickTier } from './tier.js';

/**
 * @typedef {import("../generated/api").CartInput} RunInput
 * @typedef {import("../generated/api").CartLinesDiscountsGenerateRunResult} CartLinesDiscountsGenerateRunResult
 */

/**
 * @param {RunInput} input
 * @returns {CartLinesDiscountsGenerateRunResult}
 */
export function cartLinesDiscountsGenerateRun(input) {
  const noDiscount = { operations: [] };
  const config = input.discount.metafield?.jsonValue;
  const { buyerIdentity } = input.cart;
  if (!input.discount.discountClasses.includes(DiscountClass.Product)) return noDiscount;
  if (!config) return noDiscount;
  if (!buyerIdentity?.customer?.hasAnyTag || buyerIdentity.purchasingCompany) return noDiscount;

  const lines = input.cart.lines.filter(
    (line) =>
      line.merchandise.__typename === 'ProductVariant' &&
      line.merchandise.product.inAnyCollection &&
      !line.sellingPlanAllocation
  );
  const quantity = lines.reduce((sum, line) => sum + line.quantity, 0);
  const tier = pickTier(config.tiers ?? [], quantity);
  if (!tier) return noDiscount;

  return {
    operations: [
      {
        productDiscountsAdd: {
          candidates: [
            {
              message: 'Wholesale price',
              targets: lines.map((line) => ({ cartLine: { id: line.id } })),
              value: { percentage: { value: tier.percent } },
            },
          ],
          selectionStrategy: ProductDiscountSelectionStrategy.First,
        },
      },
    ],
  };
}
