import { describe, expect, it } from 'vitest';
import bankCore from '../../data/bank-core.json';
import { getPlayablePool, hasFlag } from '../bank';
import { getDailyFiveIds, getShuffledOptions } from '../daily';
import { buildSession } from '../deck';
import { shiftDateISO } from '../prng';
import { formatScorecard } from '../share';
import { evaluateStamps, mergeEarnedStamps } from '../stamps';
import { createEmptyState, parsePlayerState } from '../storage';
import { BankCore, CoreQuestion, OptionKey } from '../../types/quiz';

const questions = (bankCore as BankCore).questions;
const playable = getPlayablePool(questions);

describe('bank invariants', () => {
  it('loads all 1,000 printed questions with 831 verified playable', () => {
    expect(questions).toHaveLength(1000);
    expect(playable.length).toBe(831);
  });

  it('fixes shifted key block history-141..146 (including Nike != Adidas)', () => {
    const byId = new Map<string, CoreQuestion>(questions.map((q) => [q.id, q]));
    expect(byId.get('history-146')?.edited.answer).toBe('a');
    expect(byId.get('history-146')?.edited.options.a).toBe('Nike');
    expect(byId.get('history-141')?.edited.answer).toBe('d');
    expect(byId.get('general-078')?.edited.options.a).toBe('9 January');
  });
});

describe('Daily Five determinism & cooldown', () => {
  it('returns the exact same 5 distinct-chapter IDs for a given date', () => {
    const a = getDailyFiveIds(playable, '2026-12-17');
    const b = getDailyFiveIds(playable, '2026-12-17');
    expect(a).toEqual(b);
    expect(a).toHaveLength(5);
    const byId = new Map(playable.map((q) => [q.id, q]));
    const sections = new Set(a.map((id) => byId.get(id)?.section));
    expect(sections.size).toBe(5);
  });

  it('does not repeat any question within any 30-day window across 120 consecutive days', () => {
    const window: string[][] = [];
    for (let i = 0; i < 120; i += 1) {
      const day = shiftDateISO('2026-10-01', i);
      const ids = getDailyFiveIds(playable, day);
      expect(new Set(ids).size).toBe(5);
      const recent = new Set(window.slice(-29).flat());
      for (const id of ids) {
        expect(recent.has(id)).toBe(false);
      }
      window.push(ids);
    }
  });
});

describe('option shuffling', () => {
  it('preserves a-d order when preserveOrder is true', () => {
    expect(getShuffledOptions('history-146', 'seed-1', true)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('eliminates the raw A/B bias when shuffled', () => {
    const counts = [0, 0, 0, 0];
    for (const q of playable) {
      const order = getShuffledOptions(q.id, 'balance-seed');
      const pos = order.indexOf(q.edited.answer);
      expect(pos).toBeGreaterThanOrEqual(0);
      counts[pos] += 1;
    }
    const abShare = (counts[0] + counts[1]) / playable.length;
    expect(abShare).toBeGreaterThan(0.42);
    expect(abShare).toBeLessThan(0.56);
  });
});

describe('deck builder', () => {
  it('prioritizes unseen questions in Quick 10', () => {
    const state = createEmptyState();
    const first = buildSession(questions, state, 'book', 'quick', { seed: 's1' })!;
    expect(first.questionIds).toHaveLength(10);
    for (const id of first.questionIds) {
      state.history[id] = { attempts: 1, correct: 1, lastPick: 'a', lastCorrect: true, lastAt: 1 };
    }
    const second = buildSession(questions, state, 'book', 'quick', { seed: 's2' })!;
    const overlap = second.questionIds.filter((id) => first.questionIds.includes(id));
    expect(overlap).toHaveLength(0);
  });

  it('builds 15 questions for Hot Seat and advances cursor in order mode', () => {
    const state = createEmptyState();
    const hs = buildSession(questions, state, 'book', 'hotseat', { seed: 'h1' })!;
    expect(hs.questionIds).toHaveLength(15);

    const ord1 = buildSession(questions, state, 'book', 'order')!;
    expect(ord1.questionIds[0]).toBe(playable[0].id);
    state.bookCursor = 10;
    const ord2 = buildSession(questions, state, 'book', 'order')!;
    expect(ord2.questionIds[0]).toBe(playable[10].id);
  });

  it('builds Time Capsule strictly from dated_2004 verified items', () => {
    const state = createEmptyState();
    const tc = buildSession(questions, state, 'book', 'timecapsule', { seed: 't1' })!;
    const byId = new Map(questions.map((q) => [q.id, q]));
    expect(tc.questionIds.length).toBeGreaterThan(0);
    for (const id of tc.questionIds) {
      const q = byId.get(id)!;
      expect(hasFlag(q, 'dated_2004')).toBe(true);
      expect(q.needs_review).toBe(false);
    }
  });
});

describe('reader stamps', () => {
  it('evaluates recess, daily5, first100, hotseat, and proofreader predicates', () => {
    const state = createEmptyState();
    expect(evaluateStamps(state, questions).every((s) => !s.earned)).toBe(true);

    state.roundsCompleted = 1;
    state.hotSeatBest = 15;
    for (let i = 0; i < 5; i += 1) {
      state.daily[`2026-12-0${i + 1}`] = { ids: [], results: [true], completedAt: 1000 };
    }
    for (const q of playable.slice(0, 100)) {
      state.history[q.id] = { attempts: 1, correct: 1, lastPick: q.edited.answer, lastCorrect: true, lastAt: 1 };
    }
    for (const q of playable.filter((x) => hasFlag(x, 'wrong_answer_key'))) {
      state.history[q.id] = { attempts: 1, correct: 1, lastPick: q.edited.answer, lastCorrect: true, lastAt: 1 };
    }

    const { stamps, newlyEarned } = mergeEarnedStamps(state, questions, 12345);
    expect(stamps.recess).toBe(12345);
    expect(stamps.daily5).toBe(12345);
    expect(stamps.first100).toBe(12345);
    expect(stamps.hotseat).toBe(12345);
    expect(stamps.proof).toBe(12345);
    expect(newlyEarned.length).toBeGreaterThanOrEqual(5);
  });
});

describe('storage & scorecard', () => {
  it('rejects malformed payloads and sanitizes valid exports', () => {
    expect(parsePlayerState(null)).toBeNull();
    expect(parsePlayerState({ version: 2 })).toBeNull();
    const state = createEmptyState();
    state.bookmarks = ['sports-001', 'sports-001'];
    state.history['sports-001'] = {
      attempts: 2,
      correct: 1,
      lastPick: 'a' as OptionKey,
      lastCorrect: true,
      lastAt: 99,
    };
    const roundTrip = parsePlayerState(JSON.parse(JSON.stringify(state)));
    expect(roundTrip?.bookmarks).toEqual(['sports-001']);
    expect(roundTrip?.history['sports-001'].attempts).toBe(2);
  });

  it('formats a clean plain-text scorecard with no emoji', () => {
    const text = formatScorecard({
      label: "Today's five",
      dailyDate: '2026-12-17',
      results: [true, false, true],
      questions: playable.slice(0, 3),
    });
    expect(text).toContain('2/3');
    expect(text).toContain('■ □ ■');
    expect(text).toContain('quiz.jeromerajan.com');
  });
});
