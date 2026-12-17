import React from 'react';
import { clsx } from 'clsx';
import { HOT_SEAT_CHECKPOINTS } from '../../constants/sections';
import { CoreQuestion, OptionKey, SessionConfig, StampStatus } from '../../types/quiz';
import { Button } from '../ui/Button';

export interface RoundOutcome {
  question: CoreQuestion;
  pick: OptionKey | null;
  correct: boolean;
}

interface RoundSummaryProps {
  session: SessionConfig;
  outcomes: readonly RoundOutcome[];
  elapsedSec: number;
  newlyEarned: readonly StampStatus[];
  hotSeatEndedEarly: boolean;
  onCopy: () => void;
  onPlayAgain: () => void;
  onDone: () => void;
}

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return m > 0 ? `${m}m ${rem}s` : `${rem}s`;
}

export const RoundSummary: React.FC<RoundSummaryProps> = ({
  session,
  outcomes,
  elapsedSec,
  newlyEarned,
  hotSeatEndedEarly,
  onCopy,
  onPlayAgain,
  onDone,
}) => {
  const right = outcomes.filter((o) => o.correct).length;
  const total = session.mode === 'hotseat' ? session.questionIds.length : outcomes.length;
  const pct = outcomes.length > 0 ? Math.round((right / outcomes.length) * 100) : 0;

  let safeFloor = 0;
  if (session.mode === 'hotseat' && hotSeatEndedEarly) {
    for (const cp of HOT_SEAT_CHECKPOINTS) {
      if (right >= cp) safeFloor = cp;
    }
  }

  return (
    <div className="mx-auto w-full max-w-[580px] space-y-6 py-4">
      <div>
        <p className="text-12 text-fg-3">
          {session.label} · {hotSeatEndedEarly ? 'Run ended' : 'Complete'}
        </p>
        <h1 className="mt-2 font-serif text-[length:clamp(36px,4.2vw,48px)] font-normal leading-[1.04] tracking-[-0.03em] text-fg">
          {right} of {total}.
        </h1>
        <p className="mt-1.5 text-14 text-fg-2">
          {hotSeatEndedEarly
            ? safeFloor > 0
              ? `Reached safe checkpoint Q${safeFloor}. ${formatDuration(elapsedSec)}.`
              : `Stopped before Q5 checkpoint. ${formatDuration(elapsedSec)}.`
            : `${pct}% accuracy · ${formatDuration(elapsedSec)}.`}
        </p>
      </div>

      <div className="flex items-center gap-1.5" aria-label={`Round outcomes: ${right} right`}>
        {outcomes.map((o, idx) => (
          <span
            key={o.question.id + idx}
            title={`Q${idx + 1}: ${o.question.id} — ${o.correct ? 'Right' : 'Missed'}`}
            className={clsx('h-2.5 flex-1 rounded-[2px]', o.correct ? 'bg-ok' : 'bg-danger')}
          />
        ))}
      </div>

      {newlyEarned.length > 0 ? (
        <div className="divide-y divide-line rounded-surface border border-line bg-canvas">
          {newlyEarned.map((stamp) => (
            <div key={stamp.id} className="flex items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="text-12 text-fg-3">Reader stamp earned</p>
                <p className="mt-0.5 text-14 font-semibold text-fg">{stamp.title}</p>
                <p className="text-13 text-fg-2">{stamp.description}</p>
              </div>
              <span aria-hidden="true" className="h-3.5 w-3.5 shrink-0 rounded-full bg-ink" />
            </div>
          ))}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2.5">
        <Button variant="primary" onClick={onCopy}>
          Copy result
        </Button>
        {session.mode !== 'daily' ? (
          <Button variant="secondary" onClick={onPlayAgain}>
            {session.mode === 'order' ? 'Next 10' : 'Play again'}
          </Button>
        ) : null}
        <Button variant="quiet" onClick={onDone}>
          Done
        </Button>
      </div>

      <div className="border-t border-line pt-4">
        <h2 className="mb-2 text-12 font-medium text-fg-3">Round breakdown</h2>
        <ul className="divide-y divide-line">
          {outcomes.map((o, idx) => (
            <li key={o.question.id} className="flex items-baseline justify-between gap-3 py-2 text-13">
              <span className="min-w-0 flex-1 text-fg-2">
                <span className="mr-1.5 text-fg-3">{idx + 1}.</span>
                {o.question.edited.question}
              </span>
              <span
                className={clsx(
                  'shrink-0 whitespace-nowrap font-medium',
                  o.correct ? 'text-ok' : 'text-danger'
                )}
              >
                {o.correct ? 'Right' : o.question.edited.options[o.question.edited.answer]}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
