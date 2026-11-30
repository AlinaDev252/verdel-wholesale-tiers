export function pickTier(tiers, quantity) {
  return [...tiers].sort((a, b) => b.min - a.min).find((tier) => tier.min <= quantity) ?? null;
}
