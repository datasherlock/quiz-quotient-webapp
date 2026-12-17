import { OPTION_KEYS, SECTIONS } from '../constants/sections';
import { CoreQuestion, OptionKey, SectionSlug } from '../types/quiz';
import { fnv1a, mulberry32, shuffleSeeded } from './prng';

const EPOCH_MS = Date.UTC(2025, 0, 1);
const MS_PER_DAY = 86_400_000;
const DAILY_COUNT = 5;

function daysSinceEpoch(dateISO: string): number {
  const [y, m, d] = dateISO.split('-').map(Number);
  return Math.floor((Date.UTC(y, m - 1, d) - EPOCH_MS) / MS_PER_DAY);
}

/**
 * Returns 5 deterministic question IDs for `dateISO` (YYYY-MM-DD), drawn from 5 distinct
 * sections. Each section walks a single fixed seeded permutation indexed by `dayIndex % n`,
 * so no question can repeat in fewer than `n` calendar days (53+ days for every section).
 */
export function getDailyFiveIds(playable: readonly CoreQuestion[], dateISO: string): string[] {
  const bySection = new Map<SectionSlug, string[]>();
  const sorted = playable.slice().sort((a, b) => a.id.localeCompare(b.id));
  for (const q of sorted) {
    const list = bySection.get(q.section) ?? [];
    list.push(q.id);
    bySection.set(q.section, list);
  }

  const dayIndex = daysSinceEpoch(dateISO);
  const rng = mulberry32(fnv1a(`qq-daily-sec-v1:${dayIndex}`));
  const sectionOrder = shuffleSeeded(
    SECTIONS.map((s) => s.slug).filter((slug) => (bySection.get(slug)?.length ?? 0) > 0),
    rng
  );

  const chosen: string[] = [];
  for (const slug of sectionOrder) {
    if (chosen.length >= DAILY_COUNT) break;
    const pool = bySection.get(slug)!;
    const order = shuffleSeeded(pool, mulberry32(fnv1a(`qq-daily-pool-v1:${slug}`)));
    const slot = ((dayIndex % order.length) + order.length) % order.length;
    chosen.push(order[slot]);
  }
  return chosen;
}

/**
 * Deterministically shuffles option keys a..d to neutralize the original book's 55.6% A/B skew.
 * Pass `preserveOrder = true` for archival/original-print viewing.
 */
export function getShuffledOptions(
  questionId: string,
  seedKey: string,
  preserveOrder = false
): OptionKey[] {
  if (preserveOrder) return [...OPTION_KEYS];
  const rng = mulberry32(fnv1a(`opt:${seedKey}:${questionId}`));
  return shuffleSeeded(OPTION_KEYS, rng);
}
