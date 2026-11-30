import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateTiers } from '../src/validate.js';

const tier = (min, percent) => ({ min, percent });

test('needs at least one tier', () => {
  assert.deepEqual(validateTiers([]), [{ index: -1, field: 'tiers', message: 'Add at least one tier.' }]);
});

test('first tier starts at 2 or more', () => {
  assert.deepEqual(validateTiers([tier(1, 10)]), [{ index: 0, field: 'min', message: 'Start at 2 or more.' }]);
});

test('quantities go up', () => {
  assert.deepEqual(validateTiers([tier(6, 10), tier(6, 15)]), [
    { index: 1, field: 'min', message: 'Must be more than the tier above.' },
  ]);
});

test('percents go up', () => {
  assert.deepEqual(validateTiers([tier(6, 10), tier(12, 10)]), [
    { index: 1, field: 'percent', message: 'Must be more than the tier above.' },
  ]);
});

test('percent between 1 and 90', () => {
  const error = [{ index: 0, field: 'percent', message: 'Use 1 to 90.' }];
  assert.deepEqual(validateTiers([tier(6, 0)]), error);
  assert.deepEqual(validateTiers([tier(6, 91)]), error);
});

test('up to 4 tiers', () => {
  const five = [tier(2, 5), tier(4, 10), tier(6, 15), tier(8, 20), tier(10, 25)];
  assert.deepEqual(validateTiers(five), [{ index: -1, field: 'tiers', message: 'Up to 4 tiers.' }]);
});

test('non-whole numbers are invalid', () => {
  assert.deepEqual(validateTiers([tier(6.5, 10)]), [{ index: 0, field: 'min', message: 'Start at 2 or more.' }]);
  assert.deepEqual(validateTiers([tier(6, Number.NaN)]), [{ index: 0, field: 'percent', message: 'Use 1 to 90.' }]);
});

test('valid tiers pass', () => {
  assert.deepEqual(validateTiers([tier(6, 10), tier(12, 15), tier(24, 20)]), []);
});
