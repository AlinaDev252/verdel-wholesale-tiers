const ABOVE = 'Must be more than the tier above.';

export function validateTiers(tiers) {
  if (tiers.length === 0) return [{ index: -1, field: 'tiers', message: 'Add at least one tier.' }];
  if (tiers.length > 4) return [{ index: -1, field: 'tiers', message: 'Up to 4 tiers.' }];

  const errors = [];
  tiers.forEach(({ min, percent }, index) => {
    const previous = tiers[index - 1];
    if (!Number.isInteger(min) || min < 2) {
      errors.push({ index, field: 'min', message: 'Start at 2 or more.' });
    } else if (previous && min <= previous.min) {
      errors.push({ index, field: 'min', message: ABOVE });
    }
    if (!Number.isInteger(percent) || percent < 1 || percent > 90) {
      errors.push({ index, field: 'percent', message: 'Use 1 to 90.' });
    } else if (previous && percent <= previous.percent) {
      errors.push({ index, field: 'percent', message: ABOVE });
    }
  });
  return errors;
}
