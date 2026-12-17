import { HOT_SEAT_TOTAL, SECTIONS } from '../constants/sections';
import { CoreQuestion, PlayerState, StampDefinition, StampStatus } from '../types/quiz';
import { getPlayablePool, hasFlag } from './bank';

export const STAMP_DEFS: readonly StampDefinition[] = [
  {
    id: 'recess',
    title: 'Recess round',
    description: 'Finish your first round.',
    tieIn: 'Fr. Agnel recess quizzes',
  },
  {
    id: 'daily5',
    title: 'Daily reader',
    description: "Complete Today's five on 5 distinct days.",
    tieIn: 'No consecutive-day penalty',
  },
  {
    id: 'first100',
    title: 'First hundred',
    description: 'Answer 100 unique questions.',
    tieIn: 'First notebook milestone',
  },
  {
    id: 'class9',
    title: 'Class IX draft',
    description: 'Answer 600 unique questions.',
    tieIn: 'Original draft before the 1,000 target',
  },
  {
    id: 'fullbank',
    title: 'The full bank',
    description: 'Answer every verified question in the active bank.',
    tieIn: 'Complete book',
  },
  {
    id: 'hotseat',
    title: 'Hot seat',
    description: 'Clear all 15 questions in Hot Seat.',
    tieIn: 'KBC inspiration',
  },
  {
    id: 'time',
    title: 'Time traveller',
    description: 'Answer every verified time-capsule question.',
    tieIn: '2004 print vs. 2026',
  },
  {
    id: 'proof',
    title: 'Proofreader',
    description: 'Answer every verified mis-keyed question right.',
    tieIn: 'Including Nike ≠ Adidas',
  },
  {
    id: 'chapter',
    title: 'Chapter honour',
    description: 'Score at least 80% across every question in a chapter.',
    tieIn: '8 chapters',
  },
  {
    id: 'ninety',
    title: 'Ninety nights',
    description: 'Complete 90 total rounds.',
    tieIn: '90 live quizzes hosted (DNA)',
  },
];

export function evaluateStamps(state: PlayerState, questions: readonly CoreQuestion[]): StampStatus[] {
  const playable = getPlayablePool(questions);
  const playableIds = new Set(playable.map((q) => q.id));

  let uniqueAnswered = 0;
  for (const id of Object.keys(state.history)) {
    if (playableIds.has(id) && state.history[id].attempts > 0) uniqueAnswered += 1;
  }

  const dailyDays = Object.values(state.daily).filter((d) => d.completedAt !== null).length;

  const tcQuestions = playable.filter((q) => hasFlag(q, 'dated_2004'));
  const tcDone = tcQuestions.filter((q) => (state.history[q.id]?.attempts ?? 0) > 0).length;

  const wrongKeyQuestions = playable.filter((q) => hasFlag(q, 'wrong_answer_key'));
  const wrongKeyRight = wrongKeyQuestions.filter((q) => (state.history[q.id]?.correct ?? 0) > 0).length;

  let chaptersMastered = 0;
  for (const sec of SECTIONS) {
    const secQs = playable.filter((q) => q.section === sec.slug);
    if (secQs.length === 0) continue;
    const answered = secQs.filter((q) => (state.history[q.id]?.attempts ?? 0) > 0);
    if (answered.length < secQs.length) continue;
    const right = secQs.filter((q) => state.history[q.id]?.lastCorrect).length;
    if (right / secQs.length >= 0.8) chaptersMastered += 1;
  }

  const fullTarget = playable.length;
  const checks: Record<string, { met: boolean; label: string }> = {
    recess: { met: state.roundsCompleted >= 1, label: `${Math.min(state.roundsCompleted, 1)} / 1` },
    daily5: { met: dailyDays >= 5, label: `${Math.min(dailyDays, 5)} / 5` },
    first100: { met: uniqueAnswered >= 100, label: `${Math.min(uniqueAnswered, 100)} / 100` },
    class9: { met: uniqueAnswered >= 600, label: `${Math.min(uniqueAnswered, 600)} / 600` },
    fullbank: {
      met: fullTarget > 0 && uniqueAnswered >= fullTarget,
      label: `${uniqueAnswered} / ${fullTarget}`,
    },
    hotseat: {
      met: state.hotSeatBest >= HOT_SEAT_TOTAL,
      label: `Best ${state.hotSeatBest} / ${HOT_SEAT_TOTAL}`,
    },
    time: {
      met: tcQuestions.length > 0 && tcDone >= tcQuestions.length,
      label: `${tcDone} / ${tcQuestions.length}`,
    },
    proof: {
      met: wrongKeyQuestions.length > 0 && wrongKeyRight >= wrongKeyQuestions.length,
      label: `${wrongKeyRight} / ${wrongKeyQuestions.length}`,
    },
    chapter: { met: chaptersMastered >= 1, label: `${chaptersMastered} / ${SECTIONS.length}` },
    ninety: { met: state.roundsCompleted >= 90, label: `${Math.min(state.roundsCompleted, 90)} / 90` },
  };

  return STAMP_DEFS.map((def) => {
    const earnedAt = state.stamps[def.id] ?? null;
    const check = checks[def.id];
    const earned = earnedAt !== null || check.met;
    return {
      ...def,
      earned,
      earnedAt,
      progressLabel: check.label,
    };
  });
}

/** Returns updated stamps map plus IDs newly unlocked in this transition. */
export function mergeEarnedStamps(
  state: PlayerState,
  questions: readonly CoreQuestion[],
  now: number = Date.now()
): { stamps: Record<string, number>; newlyEarned: StampStatus[] } {
  const evaluated = evaluateStamps(state, questions);
  const next = { ...state.stamps };
  const newlyEarned: StampStatus[] = [];
  for (const s of evaluated) {
    if (s.earned && next[s.id] === undefined) {
      next[s.id] = now;
      newlyEarned.push({ ...s, earnedAt: now });
    }
  }
  return { stamps: next, newlyEarned };
}
