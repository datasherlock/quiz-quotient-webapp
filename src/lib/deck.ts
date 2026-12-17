import { HOT_SEAT_TOTAL, SECTION_BY_SLUG } from '../constants/sections';
import { CoreQuestion, PlayerState, PlayMode, SectionGrouping, SectionSlug, SessionConfig } from '../types/quiz';
import { effectiveSection, getPlayablePool, hasFlag } from './bank';
import { getDailyFiveIds } from './daily';
import { fnv1a, formatLocalDate, mulberry32, shuffleSeeded } from './prng';

function pickUnseenFirst(
  pool: readonly CoreQuestion[],
  count: number,
  state: PlayerState,
  seedKey: string
): string[] {
  const rng = mulberry32(fnv1a(`deck:${seedKey}`));
  const unseen = shuffleSeeded(
    pool.filter((q) => !state.history[q.id]),
    rng
  );
  const seen = shuffleSeeded(
    pool.filter((q) => Boolean(state.history[q.id])),
    rng
  );
  return [...unseen, ...seen].slice(0, count).map((q) => q.id);
}

export function buildSession(
  questions: readonly CoreQuestion[],
  state: PlayerState,
  grouping: SectionGrouping,
  mode: PlayMode,
  options?: { chapter?: SectionSlug; dateISO?: string; seed?: string }
): SessionConfig | null {
  const playable = getPlayablePool(questions);
  const dateISO = options?.dateISO ?? formatLocalDate();
  const nonce = options?.seed ?? String(Date.now());

  if (mode === 'daily') {
    const existing = state.daily[dateISO];
    const ids = existing?.ids?.length ? existing.ids : getDailyFiveIds(playable, dateISO);
    if (ids.length === 0) return null;
    return {
      mode: 'daily',
      label: "Today's five",
      questionIds: ids,
      seedKey: `daily-${dateISO}`,
      dailyDate: dateISO,
    };
  }

  if (mode === 'quick') {
    const ids = pickUnseenFirst(playable, 10, state, `quick-${nonce}`);
    if (ids.length === 0) return null;
    return { mode: 'quick', label: 'Quick 10', questionIds: ids, seedKey: `quick-${nonce}` };
  }

  if (mode === 'hotseat') {
    const ids = pickUnseenFirst(playable, HOT_SEAT_TOTAL, state, `hotseat-${nonce}`);
    if (ids.length === 0) return null;
    return { mode: 'hotseat', label: 'Hot Seat', questionIds: ids, seedKey: `hotseat-${nonce}` };
  }

  if (mode === 'timecapsule') {
    const tcPool = playable.filter((q) => hasFlag(q, 'dated_2004'));
    const ids = pickUnseenFirst(tcPool, 10, state, `tc-${nonce}`);
    if (ids.length === 0) return null;
    return { mode: 'timecapsule', label: 'Time Capsule', questionIds: ids, seedKey: `tc-${nonce}` };
  }

  if (mode === 'order') {
    if (playable.length === 0) return null;
    const start = state.bookCursor >= playable.length ? 0 : state.bookCursor;
    const ids = playable.slice(start, start + 10).map((q) => q.id);
    if (ids.length === 0) return null;
    return {
      mode: 'order',
      label: 'Read in order',
      questionIds: ids,
      seedKey: `order-${start}`,
      advanceCursor: true,
    };
  }

  if (mode === 'chapter' && options?.chapter) {
    const chapPool = playable.filter((q) => effectiveSection(q, grouping) === options.chapter);
    const ids = pickUnseenFirst(chapPool, 10, state, `chap-${options.chapter}-${nonce}`);
    if (ids.length === 0) return null;
    return {
      mode: 'chapter',
      label: SECTION_BY_SLUG[options.chapter].shortLabel,
      questionIds: ids,
      seedKey: `chap-${options.chapter}-${nonce}`,
      chapter: options.chapter,
    };
  }

  if (mode === 'missed') {
    const missedPool = playable.filter((q) => state.history[q.id]?.lastCorrect === false);
    const ids = pickUnseenFirst(missedPool, 10, state, `missed-${nonce}`);
    if (ids.length === 0) return null;
    return { mode: 'missed', label: 'Review missed', questionIds: ids, seedKey: `missed-${nonce}` };
  }

  if (mode === 'bookmarks') {
    const set = new Set(state.bookmarks);
    const bmPool = questions.filter((q) => set.has(q.id));
    if (bmPool.length === 0) return null;
    return {
      mode: 'bookmarks',
      label: 'Saved questions',
      questionIds: bmPool.slice(0, 10).map((q) => q.id),
      seedKey: `bm-${nonce}`,
    };
  }

  return null;
}

export function getMissedCount(questions: readonly CoreQuestion[], state: PlayerState): number {
  let count = 0;
  for (const q of getPlayablePool(questions)) {
    if (state.history[q.id]?.lastCorrect === false) count += 1;
  }
  return count;
}

export function getTimeCapsuleCount(questions: readonly CoreQuestion[]): number {
  return getPlayablePool(questions).filter((q) => hasFlag(q, 'dated_2004')).length;
}
