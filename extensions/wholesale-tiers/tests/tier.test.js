import { test, expect } from 'vitest';
import { pickTier } from '../src/tier.js';

const tiers = [{ min: 12, percent: 15 }, { min: 6, percent: 10 }, { min: 24, percent: 20 }];

test('no tier below the first minimum', () => {
  expect(pickTier(tiers, 5)).toBeNull();
});

test('picks the highest tier the quantity reaches', () => {
  expect(pickTier(tiers, 6)).toEqual({ min: 6, percent: 10 });
  expect(pickTier(tiers, 23)).toEqual({ min: 12, percent: 15 });
  expect(pickTier(tiers, 30)).toEqual({ min: 24, percent: 20 });
});

test('no tier when none are set', () => {
  expect(pickTier([], 30)).toBeNull();
});
