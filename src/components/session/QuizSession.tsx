import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { DISPLAY_LETTERS, HOT_SEAT_CHECKPOINTS, SECTION_BY_SLUG } from '../../constants/sections';
import { loadBankArchive } from '../../lib/bank';
import { getShuffledOptions } from '../../lib/daily';
import { fnv1a, mulberry32, shuffleSeeded } from '../../lib/prng';
import { copyText, formatScorecard } from '../../lib/share';
import {
  ArchiveEntry,
  BankArchive,
  CoreQuestion,
  Edition,
  OptionKey,
  SessionConfig,
  Settings,
  StampStatus,
} from '../../types/quiz';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Kbd } from '../ui/Kbd';
import { useToast } from '../ui/Toast';
import { RoundOutcome, RoundSummary } from './RoundSummary';

interface QuizSessionProps {
  session: SessionConfig;
  questionsById: ReadonlyMap<string, CoreQuestion>;
  bookmarks: readonly string[];
  settings: Settings;
  onRecordAnswer: (questionId: string, pick: OptionKey, correct: boolean) => void;
  onToggleBookmark: (questionId: string) => void;
  onCompleteRound: (params: {
    session: SessionConfig;
    results: boolean[];
    rightCount: number;
    answeredCount: number;
  }) => StampStatus[];
  onPlayAgain: () => void;
  onExit: () => void;
}

function getNotableTag(q: CoreQuestion): string | null {
  if (q.flags.includes('dated_2004')) return 'Time capsule · 2004';
  if (q.flags.includes('wrong_answer_key')) return 'Answer key corrected';
  if (q.flags.includes('playful_distractor')) return 'Original distractors preserved';
  return null;
}

export const QuizSession: React.FC<QuizSessionProps> = ({
  session,
  questionsById,
  bookmarks,
  settings,
  onRecordAnswer,
  onToggleBookmark,
  onCompleteRound,
  onPlayAgain,
  onExit,
}) => {
  const { showToast } = useToast();
  const isHotSeat = session.mode === 'hotseat';
  const needsConfirm = isHotSeat && settings.hotSeatConfirm;
  const timerLimit = isHotSeat ? settings.hotSeatTimerSec : 0;

  const questions = useMemo(
    () =>
      session.questionIds
        .map((id) => questionsById.get(id))
        .filter((q): q is CoreQuestion => Boolean(q)),
    [session.questionIds, questionsById]
  );

  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<OptionKey | null>(null);
  const [locked, setLocked] = useState<OptionKey | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [outcomes, setOutcomes] = useState<RoundOutcome[]>([]);
  const [showOriginal, setShowOriginal] = useState(false);
  const [archive, setArchive] = useState<BankArchive | null>(null);
  const [fiftyUsed, setFiftyUsed] = useState(false);
  const [eliminated, setEliminated] = useState<OptionKey[]>([]);
  const [secondsLeft, setSecondsLeft] = useState<number>(timerLimit);
  const [finished, setFinished] = useState(false);
  const [hotSeatEndedEarly, setHotSeatEndedEarly] = useState(false);
  const [newlyEarned, setNewlyEarned] = useState<StampStatus[]>([]);
  const [exitOpen, setExitOpen] = useState(false);
  const startedAtRef = useRef(Date.now());
  const elapsedRef = useRef(0);

  const current = questions[index];
  const revealed = locked !== null || timedOut;
  const edition: Edition = settings.defaultEdition;

  const optionOrder = useMemo(() => {
    if (!current) return [] as OptionKey[];
    return getShuffledOptions(current.id, session.seedKey, edition === 'original');
  }, [current, session.seedKey, edition]);

  // Lazy-load archive when default edition is original, on reveal, or when opening 2005 print.
  useEffect(() => {
    if (archive) return;
    if (edition === 'original' || revealed || showOriginal) {
      void loadBankArchive().then(setArchive);
    }
  }, [archive, edition, revealed, showOriginal]);

  const entry: ArchiveEntry | null = current && archive ? (archive[current.id] ?? null) : null;
  const activeVersion =
    current && edition === 'original' && entry ? entry.original : current?.edited;

  const commitAnswer = useCallback(
    (pick: OptionKey | null) => {
      if (!current || revealed) return;
      const rightKey = edition === 'original' && entry ? entry.original.answer : current.edited.answer;
      const isRight = pick !== null && pick === rightKey;
      if (pick === null) {
        setTimedOut(true);
      } else {
        setLocked(pick);
        onRecordAnswer(current.id, pick, isRight);
      }
      setOutcomes((prev) => [...prev, { question: current, pick, correct: isRight }]);
    },
    [current, revealed, edition, entry, onRecordAnswer]
  );

  // Hot Seat countdown timer.
  useEffect(() => {
    if (timerLimit === 0 || revealed || finished || !current) return undefined;
    setSecondsLeft(timerLimit);
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          commitAnswer(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerLimit, revealed, finished, current, commitAnswer]);

  const handleOptionPress = useCallback(
    (key: OptionKey) => {
      if (revealed || eliminated.includes(key)) return;
      if (needsConfirm) {
        setSelected(key);
      } else {
        commitAnswer(key);
      }
    },
    [revealed, eliminated, needsConfirm, commitAnswer]
  );

  const handleFifty = useCallback(() => {
    if (!current || !isHotSeat || fiftyUsed || revealed) return;
    const rightKey = edition === 'original' && entry ? entry.original.answer : current.edited.answer;
    const wrongs = (['a', 'b', 'c', 'd'] as OptionKey[]).filter((k) => k !== rightKey);
    const rng = mulberry32(fnv1a(`5050:${session.seedKey}:${current.id}`));
    const drop = shuffleSeeded(wrongs, rng).slice(0, 2);
    setEliminated(drop);
    setFiftyUsed(true);
    if (selected && drop.includes(selected)) setSelected(null);
  }, [current, isHotSeat, fiftyUsed, revealed, edition, entry, session.seedKey, selected]);

  const handleAdvance = useCallback(() => {
    if (!revealed || !current) return;
    const lastOutcome = outcomes[outcomes.length - 1];
    const failedHotSeat = isHotSeat && lastOutcome && !lastOutcome.correct;
    const isLast = index >= questions.length - 1;

    if (failedHotSeat || isLast) {
      elapsedRef.current = Math.round((Date.now() - startedAtRef.current) / 1000);
      const results = outcomes.map((o) => o.correct);
      const rightCount = results.filter(Boolean).length;
      const unlocked = onCompleteRound({
        session,
        results,
        rightCount,
        answeredCount: outcomes.length,
      });
      setNewlyEarned(unlocked);
      setHotSeatEndedEarly(Boolean(failedHotSeat));
      setFinished(true);
      return;
    }

    setIndex((i) => i + 1);
    setSelected(null);
    setLocked(null);
    setTimedOut(false);
    setShowOriginal(false);
    setEliminated([]);
  }, [revealed, current, outcomes, isHotSeat, index, questions.length, onCompleteRound, session]);

  const requestExit = useCallback(() => {
    if (outcomes.length === 0 || finished) onExit();
    else setExitOpen(true);
  }, [outcomes.length, finished, onExit]);

  // Keyboard shortcuts.
  useEffect(() => {
    if (finished || exitOpen || !current) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const k = event.key.toLowerCase();
      const idxMap: Record<string, number> = { a: 0, b: 1, c: 2, d: 3, '1': 0, '2': 1, '3': 2, '4': 3 };
      if (k in idxMap && !revealed) {
        const key = optionOrder[idxMap[k]];
        if (key) {
          event.preventDefault();
          handleOptionPress(key);
        }
      } else if (k === 'enter' || k === ' ') {
        if (revealed) {
          event.preventDefault();
          handleAdvance();
        } else if (needsConfirm && selected) {
          event.preventDefault();
          commitAnswer(selected);
        }
      } else if (k === 'o' && revealed && current.has_diff) {
        event.preventDefault();
        setShowOriginal((v) => !v);
      } else if (k === 'b') {
        event.preventDefault();
        onToggleBookmark(current.id);
      } else if (k === 'f' && isHotSeat && !fiftyUsed && !revealed) {
        event.preventDefault();
        handleFifty();
      } else if (k === 'escape') {
        event.preventDefault();
        requestExit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    finished,
    exitOpen,
    current,
    revealed,
    optionOrder,
    handleOptionPress,
    handleAdvance,
    needsConfirm,
    selected,
    commitAnswer,
    onToggleBookmark,
    isHotSeat,
    fiftyUsed,
    handleFifty,
    requestExit,
  ]);

  if (finished) {
    const handleCopy = async () => {
      const text = formatScorecard({
        label: session.label,
        dailyDate: session.dailyDate,
        results: outcomes.map((o) => o.correct),
        questions: outcomes.map((o) => o.question),
      });
      const ok = await copyText(text);
      showToast({ message: ok ? 'Result copied' : 'Could not copy to clipboard', durationMs: 2400 });
    };
    return (
      <RoundSummary
        session={session}
        outcomes={outcomes}
        elapsedSec={elapsedRef.current}
        newlyEarned={newlyEarned}
        hotSeatEndedEarly={hotSeatEndedEarly}
        onCopy={() => void handleCopy()}
        onPlayAgain={onPlayAgain}
        onDone={onExit}
      />
    );
  }

  if (!current || !activeVersion) return null;

  const isBookmarked = bookmarks.includes(current.id);
  const progressPct = Math.round(((index + (revealed ? 1 : 0)) / questions.length) * 100);
  const rightKey = edition === 'original' && entry ? entry.original.answer : current.edited.answer;
  const isRight = locked === rightKey;
  const tag = getNotableTag(current);
  const sectionInfo = SECTION_BY_SLUG[current.section];

  const reportSubject = encodeURIComponent(`Quiz Quotient issue: ${current.id}`);
  const reportBody = encodeURIComponent(
    `Question ID: ${current.id}\nQuestion: ${current.edited.question}\n\nWhat looks wrong:\n`
  );
  const reportHref = `mailto:contact@jeromerajan.com?subject=${reportSubject}&body=${reportBody}`;

  return (
    <div className="mx-auto w-full max-w-[620px]">
      {/* Session top strip */}
      <div className="flex items-center justify-between gap-2 pb-3 text-13">
        <Button variant="quiet" onClick={requestExit} className="-ml-2 px-2">
          ← Exit
        </Button>
        <span className="truncate text-fg-3">
          {sectionInfo.shortLabel} · #{current.book_number} · p. {sectionInfo.startPage}
        </span>
        <div className="flex shrink-0 items-center gap-1.5">
          {isHotSeat ? (
            <Button
              variant="secondary"
              disabled={fiftyUsed || revealed}
              onClick={handleFifty}
              title="Remove two wrong options (once per run)"
              className="px-2 text-12"
            >
              50:50
            </Button>
          ) : null}
          {timerLimit > 0 ? (
            <span
              className={clsx(
                'w-9 text-right text-13 font-medium',
                !revealed && secondsLeft <= 8 ? 'text-danger' : 'text-fg-2'
              )}
              aria-live="off"
            >
              {secondsLeft}s
            </span>
          ) : null}
          <Button
            variant="secondary"
            aria-pressed={isBookmarked}
            onClick={() => onToggleBookmark(current.id)}
            className="px-2 text-12"
          >
            {isBookmarked ? 'Saved' : 'Save'}
          </Button>
          <span className="w-11 text-right font-medium text-fg-2">
            {index + 1} / {questions.length}
          </span>
        </div>
      </div>

      {/* Progress hairline or Hot Seat 15-tick ladder */}
      {isHotSeat ? (
        <div className="mb-8 flex items-end gap-1" aria-label={`Hot Seat question ${index + 1} of ${questions.length}`}>
          {questions.map((q, i) => {
            const isCp = (HOT_SEAT_CHECKPOINTS as readonly number[]).includes(i + 1);
            const past = outcomes[i];
            const active = i === index;
            return (
              <span
                key={q.id}
                className={clsx(
                  'flex-1 rounded-[1px]',
                  isCp ? 'h-2' : 'h-1',
                  past ? (past.correct ? 'bg-ok' : 'bg-danger') : active ? 'bg-ink' : 'bg-line'
                )}
              />
            );
          })}
        </div>
      ) : (
        <div className="mb-8 h-0.5 w-full overflow-hidden rounded-full bg-line">
          <div
            className="h-full bg-ink transition-all duration-180 ease-standard"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}

      {/* Question stem */}
      {tag ? <p className="mb-2 text-12 font-medium text-warning">{tag}</p> : null}
      {edition === 'original' ? (
        <p className="mb-2 text-12 text-fg-3">Showing verbatim 2005 print</p>
      ) : null}
      <h1 className="mb-6 font-serif text-[length:clamp(22px,2.5vw,28px)] font-normal leading-[1.28] tracking-[-0.02em] text-fg">
        {activeVersion.question}
      </h1>

      {/* 4 Option rows */}
      <div className="space-y-2.5" role="group" aria-label="Answer choices">
        {optionOrder.map((origKey, displayIdx) => {
          const isElim = eliminated.includes(origKey);
          const isSelected = selected === origKey;
          let borderCls = 'border-line';
          let marker: React.ReactNode = null;
          let dimCls = isElim ? 'opacity-30 line-through' : '';

          if (revealed) {
            if (origKey === rightKey) {
              borderCls = 'border-ok';
              marker = <span className="text-14 font-semibold text-ok">✓</span>;
            } else if (origKey === locked) {
              borderCls = 'border-danger';
              marker = <span className="text-14 font-semibold text-danger">✕</span>;
            } else {
              dimCls = 'opacity-50';
            }
          } else if (isSelected) {
            borderCls = 'border-ink';
          }

          return (
            <button
              key={origKey}
              type="button"
              disabled={revealed || isElim}
              aria-pressed={needsConfirm && !revealed ? isSelected : undefined}
              onClick={() => handleOptionPress(origKey)}
              className={clsx(
                'flex min-h-[52px] w-full items-center gap-3 rounded-control border bg-surface px-3.5 py-2.5 text-left coarse:min-h-[56px]',
                'transition-colors duration-120 ease-standard',
                borderCls,
                !revealed && !isElim && 'fine:hover:bg-hover active:bg-hover',
                isSelected && !revealed && 'bg-hover',
                dimCls
              )}
            >
              <Kbd className="h-6 min-w-6 justify-center">{DISPLAY_LETTERS[displayIdx]}</Kbd>
              <span className="flex-1 text-16 leading-[22px] text-fg">{activeVersion.options[origKey]}</span>
              {marker}
            </button>
          );
        })}
      </div>

      {/* Hot Seat lock-in bar */}
      {needsConfirm && !revealed ? (
        <div className="mt-4 flex items-center justify-end">
          <Button
            variant="primary"
            disabled={!selected}
            shortcut="↵"
            onClick={() => {
              if (selected) commitAnswer(selected);
            }}
          >
            Lock answer
          </Button>
        </div>
      ) : null}

      {/* Reveal tray */}
      {revealed ? (
        <div className="mt-5 animate-fade-in space-y-3 rounded-surface border border-line bg-canvas p-4">
          <div className="flex items-center justify-between gap-2">
            <span className={clsx('text-14 font-semibold', isRight ? 'text-ok' : 'text-danger')}>
              {timedOut
                ? `Time up — ${activeVersion.options[rightKey]}`
                : isRight
                  ? 'Correct'
                  : `Not quite — ${activeVersion.options[rightKey]}`}
            </span>
            <span className="text-12 text-fg-3">{current.id}</span>
          </div>

          {entry?.note ? <p className="text-13 leading-[19px] text-fg-2">{entry.note}</p> : null}

          {entry?.time_capsule_note ? (
            <div className="border-l-2 border-warning py-0.5 pl-3 text-13 leading-[19px]">
              <span className="font-semibold text-warning">2004 → 2026: </span>
              <span className="text-fg-2">{entry.time_capsule_note}</span>
            </div>
          ) : null}

          {current.has_diff ? (
            <div>
              <button
                type="button"
                onClick={() => setShowOriginal((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-control text-12 font-medium text-fg-2 fine:hover:text-fg"
              >
                <span>{showOriginal ? 'Hide 2005 print ▾' : 'Compare with 2005 print ▸'}</span>
                <Kbd className="coarse:hidden">O</Kbd>
              </button>
              {showOriginal && entry ? (
                <div className="mt-2 space-y-1 rounded-control border border-line bg-surface p-3 text-12 leading-[18px]">
                  <p className="text-fg-3">
                    Verbatim 2005 print · {sectionInfo.shortLabel} #{current.book_number}
                  </p>
                  <p className="text-fg">{entry.original.question}</p>
                  <p className="text-fg-2">
                    (a) {entry.original.options.a} · (b) {entry.original.options.b} · (c) {entry.original.options.c} ·
                    (d) {entry.original.options.d}
                  </p>
                  <p className="font-medium text-warning">
                    Printed key: ({entry.original.answer}) {entry.original.options[entry.original.answer]}
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
            <a
              href={reportHref}
              className="rounded-control text-12 text-fg-3 underline decoration-line underline-offset-[3px] fine:hover:text-fg"
            >
              Report issue
            </a>
            <Button variant="primary" shortcut="↵" onClick={handleAdvance}>
              {isHotSeat && !isRight
                ? 'See run summary'
                : index >= questions.length - 1
                  ? 'Finish round'
                  : 'Next question'}
            </Button>
          </div>
        </div>
      ) : null}

      <Dialog
        open={exitOpen}
        onClose={() => setExitOpen(false)}
        size="sm"
        title="Leave this round?"
        description="Answers you already submitted are saved, but this round will not count as completed."
        footer={
          <>
            <Button variant="secondary" onClick={() => setExitOpen(false)}>
              Keep playing
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setExitOpen(false);
                onExit();
              }}
            >
              Leave
            </Button>
          </>
        }
      />
    </div>
  );
};
