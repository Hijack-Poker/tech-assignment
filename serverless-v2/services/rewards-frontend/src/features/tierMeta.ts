/** Visual metadata for tiers, keyed by tier value (1..4). */
export const TIER_META: Record<number, { name: string; color: string }> = {
  1: { name: 'Bronze', color: '#CD7F32' },
  2: { name: 'Silver', color: '#B0BEC5' },
  3: { name: 'Gold', color: '#FFD54F' },
  4: { name: 'Platinum', color: '#80DEEA' },
};

export function tierColor(value: number | null): string {
  return value && TIER_META[value] ? TIER_META[value].color : '#555';
}

export function tierName(value: number | null): string {
  return value && TIER_META[value] ? TIER_META[value].name : '—';
}
