import React, { useMemo } from 'react';
import { SECTIONS } from '../../constants/sections';
import { effectiveSection, getPlayablePool } from '../../lib/bank';
import { mediaUrl } from '../../lib/assets';
import { getMissedCount, getTimeCapsuleCount } from '../../lib/deck';
import { formatReadableDate } from '../../lib/prng';
import {
  CoreQuestion,
  LightboxAsset,
  PlayerState,
  PlayMode,
  SectionGrouping,
  SectionSlug,
} from '../../types/quiz';
import { Button } from '../ui/Button';
import { Tabs } from '../ui/Tabs';

interface PlayHomeProps {
  questions: readonly CoreQuestion[];
  state: PlayerState;
  grouping: SectionGrouping;
  todayISO: string;
  embedDaily?: boolean;
  onChangeGrouping: (next: SectionGrouping) => void;
  onStartMode: (mode: PlayMode, chapter?: SectionSlug) => void;
  onOpenAbout: () => void;
  onOpenArchive: () => void;
  onCopyDaily: () => void;
  onOpenLightbox: (asset: LightboxAsset) => void;
}

const COVER_ASSET: LightboxAsset = {
  src: mediaUrl('front-cover.jpg'),
  title: 'Quiz Quotient — Front cover (2005)',
  caption: 'A Bank of 1000 Multiple Choice Questions · Jerome Rajan',
  alt: 'Quiz Quotient 2005 printed front cover',
};

export const PlayHome: React.FC<PlayHomeProps> = ({
  questions,
  state,
  grouping,
  todayISO,
  embedDaily = false,
  onChangeGrouping,
  onStartMode,
  onOpenAbout,
  onOpenArchive,
  onCopyDaily,
  onOpenLightbox,
}) => {
  const playable = useMemo(() => getPlayablePool(questions), [questions]);
  const missedCount = useMemo(() => getMissedCount(questions, state), [questions, state]);
  const tcCount = useMemo(() => getTimeCapsuleCount(questions), [questions]);
  const bookmarkCount = state.bookmarks.length;

  const { totalAnswered, chapterStats } = useMemo(() => {
    const map = new Map<SectionSlug, { total: number; answered: number; right: number }>();
    for (const s of SECTIONS) map.set(s.slug, { total: 0, answered: 0, right: 0 });
    let answered = 0;
    for (const q of playable) {
      const slug = effectiveSection(q, grouping);
      const bucket = map.get(slug);
      if (!bucket) continue;
      bucket.total += 1;
      const hist = state.history[q.id];
      if (hist && hist.attempts > 0) {
        bucket.answered += 1;
        answered += 1;
        if (hist.lastCorrect) bucket.right += 1;
      }
    }
    return { totalAnswered: answered, chapterStats: map };
  }, [playable, grouping, state.history]);

  const dailyRec = state.daily[todayISO];
  const dailyDone = Boolean(dailyRec && dailyRec.completedAt !== null);
  const dailyRight = dailyRec ? dailyRec.results.filter(Boolean).length : 0;

  const dailyBlock = (
    <section
      aria-labelledby="daily-heading"
      className="rounded-surface border border-line bg-hover p-5"
    >
      <div className="flex flex-col items-start justify-between gap-4 tablet:flex-row tablet:items-center">
        <div className="min-w-0">
          <p className="text-12 text-fg-3">Today’s five · {formatReadableDate(todayISO)}</p>
          <h2 id="daily-heading" className="mt-0.5 font-serif text-20 font-medium text-fg">
            {dailyDone ? `${dailyRight} of ${dailyRec.results.length}.` : 'Five chapters, two minutes.'}
          </h2>
          <p className="mt-1 text-13 text-fg-2">
            {dailyDone
              ? 'Finished for today. A new five-question set resets at midnight.'
              : 'Five questions drawn across five chapters. Same set for everyone today.'}
          </p>
        </div>
        {dailyDone ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1" aria-label={`Daily score ${dailyRight} of 5`}>
              {dailyRec.results.map((ok, idx) => (
                <span
                  key={idx}
                  className={ok ? 'inline-block h-3 w-3 rounded-[2px] bg-ok' : 'inline-block h-3 w-3 rounded-[2px] bg-danger'}
                />
              ))}
            </div>
            <Button variant="primary" onClick={onCopyDaily}>
              Copy result
            </Button>
            <Button variant="secondary" onClick={() => onStartMode('daily')}>
              Review
            </Button>
          </div>
        ) : (
          <Button variant="primary" onClick={() => onStartMode('daily')} className="shrink-0">
            Start today’s five
          </Button>
        )}
      </div>
    </section>
  );

  if (embedDaily) {
    return (
      <div className="mx-auto w-full max-w-[680px] space-y-3 p-4">
        {dailyBlock}
        <div className="flex items-center justify-between text-12 text-fg-3">
          <span>Quiz Quotient · 2005 edition</span>
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-fg-2 underline decoration-line underline-offset-[3px] fine:hover:text-fg"
          >
            Open full app →
          </a>
        </div>
      </div>
    );
  }

  const orderPos = Math.min(state.bookCursor + 1, playable.length);

  return (
    <div className="mx-auto w-full max-w-[820px] space-y-8">
      {/* Compact neutral intro (no personal bio/bragging on Play) */}
      <section className="flex flex-col items-start justify-between gap-5 tablet:flex-row tablet:items-center">
        <div className="min-w-0">
          <p className="mb-2 text-12 text-fg-3">A bank of 1,000 multiple-choice questions · 2005 edition</p>
          <h1 className="font-serif text-[length:clamp(32px,4vw,42px)] font-normal leading-[1.08] tracking-[-0.025em] text-fg">
            One thousand questions, <em className="italic">revisited.</em>
          </h1>
          <p className="mt-3 max-w-[52ch] text-14 text-fg-2">
            Eight chapters, audited for 2026 — with every original 2005 print line and answer key one click away.{' '}
            <button
              type="button"
              onClick={onOpenAbout}
              className="rounded-control font-medium text-fg underline decoration-line underline-offset-[3px] transition-colors duration-120 ease-standard fine:hover:decoration-fg"
            >
              About the book →
            </button>
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenLightbox(COVER_ASSET)}
          aria-label="Enlarge original 2005 front cover"
          className="block w-[88px] shrink-0 overflow-hidden rounded-[4px] border border-line transition-opacity duration-120 ease-standard fine:hover:opacity-90"
        >
          <img src={COVER_ASSET.src} alt={COVER_ASSET.alt} className="block h-auto w-full" />
        </button>
      </section>

      {dailyBlock}

      {/* 2x2 hairline mode matrix (Ippovey nod) */}
      <section aria-labelledby="modes-heading">
        <div className="mb-2 flex items-center justify-between">
          <h2 id="modes-heading" className="text-13 font-semibold text-fg">
            Modes
          </h2>
          <div className="max-tablet:hidden grid w-full max-w-[700px] grid-cols-2 text-center text-12 text-fg-3">
            <span>Short</span>
            <span>Deep</span>
          </div>
        </div>
        <div className="grid grid-cols-1 border-b border-t border-line tablet:grid-cols-2">
          <button
            type="button"
            onClick={() => onStartMode('quick')}
            className="border-b border-line p-5 text-left transition-colors duration-120 ease-standard fine:hover:bg-hover tablet:border-r"
          >
            <span className="block text-12 text-fg-3">Standard · 10 questions</span>
            <span className="mt-1 block text-16 font-semibold text-fg">Quick 10</span>
            <span className="mt-1 block text-13 text-fg-2">
              Shuffled across all 8 chapters, prioritizing unanswered questions.
            </span>
          </button>

          <button
            type="button"
            onClick={() => onStartMode('hotseat')}
            className="border-b border-line p-5 text-left transition-colors duration-120 ease-standard fine:hover:bg-hover"
          >
            <span className="block text-12 text-fg-3">
              Standard · 15 questions{state.hotSeatBest > 0 ? ` · Best ${state.hotSeatBest}/15` : ''}
            </span>
            <span className="mt-1 block text-16 font-semibold text-fg">Hot Seat</span>
            <span className="mt-1 block text-13 text-fg-2">
              Survival run with safe checkpoints at Q5 and Q10, plus one 50:50 lifeline.
            </span>
          </button>

          <button
            type="button"
            onClick={() => onStartMode('timecapsule')}
            className="max-tablet:border-b border-line p-5 text-left transition-colors duration-120 ease-standard fine:hover:bg-hover tablet:border-r"
          >
            <span className="block text-12 text-fg-3">Archival · {tcCount} verified</span>
            <span className="mt-1 block text-16 font-semibold text-fg">Time Capsule</span>
            <span className="mt-1 block text-13 text-fg-2">
              Questions where records, names, or facts changed between 2004 and 2026.
            </span>
          </button>

          <button
            type="button"
            onClick={() => onStartMode('order')}
            className="p-5 text-left transition-colors duration-120 ease-standard fine:hover:bg-hover"
          >
            <span className="block text-12 text-fg-3">
              Archival · #{orderPos} of {playable.length}
            </span>
            <span className="mt-1 block text-16 font-semibold text-fg">Read in order</span>
            <span className="mt-1 block text-13 text-fg-2">
              Step straight through the book from Sports #1, resuming where you stopped.
            </span>
          </button>
        </div>
      </section>

      {/* Secondary queue strip (only when missed or bookmarked exist) */}
      {missedCount > 0 || bookmarkCount > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          {missedCount > 0 ? (
            <Button variant="secondary" onClick={() => onStartMode('missed')}>
              Review missed ({missedCount})
            </Button>
          ) : null}
          {bookmarkCount > 0 ? (
            <Button variant="secondary" onClick={() => onStartMode('bookmarks')}>
              Saved questions ({bookmarkCount})
            </Button>
          ) : null}
        </div>
      ) : null}

      {/* The 8 Chapters (rows, not cards) */}
      <section aria-labelledby="chapters-heading">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-2.5">
          <div>
            <h2 id="chapters-heading" className="inline text-16 font-semibold text-fg">
              Chapters
            </h2>
            <span className="ml-2 text-13 text-fg-3">
              {totalAnswered} / {playable.length} verified answered
            </span>
          </div>
          <Tabs<SectionGrouping>
            aria-label="Chapter grouping"
            variant="segmented"
            value={grouping}
            onChange={onChangeGrouping}
            items={[
              { id: 'book', label: 'Printed book' },
              { id: 'cleaned', label: 'Cleaned topics' },
            ]}
            className="w-[240px]"
          />
        </div>

        <ul className="divide-y divide-line">
          {SECTIONS.map((sec) => {
            const stats = chapterStats.get(sec.slug) ?? { total: 0, answered: 0, right: 0 };
            const pct = stats.total > 0 ? Math.round((stats.answered / stats.total) * 100) : 0;
            const acc = stats.answered >= 5 ? Math.round((stats.right / stats.answered) * 100) : null;
            return (
              <li key={sec.slug}>
                <button
                  type="button"
                  onClick={() => onStartMode('chapter', sec.slug)}
                  className="flex min-h-[56px] w-full items-center gap-3 px-2 py-3 text-left transition-colors duration-120 ease-standard fine:hover:bg-hover coarse:min-h-[64px]"
                >
                  <span className="w-5 shrink-0 text-13 text-fg-3">{sec.index}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-14 font-medium text-fg">{sec.label}</span>
                    <span className="block text-12 text-fg-3">
                      Printed p. {sec.startPage}
                      {acc !== null ? ` · ${acc}% accuracy` : ''}
                    </span>
                  </span>
                  <span className="max-tablet:hidden h-0.5 w-24 shrink-0 overflow-hidden rounded-full bg-line">
                    <span className="block h-full bg-ink" style={{ width: `${pct}%` }} />
                  </span>
                  <span className="w-16 shrink-0 text-right text-13 text-fg-2">
                    {stats.answered} / {stats.total}
                  </span>
                  <span className="shrink-0 pl-1 text-13 text-fg-3">Play →</span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-12 text-fg-3">
          Default play includes {playable.length} verified questions. All 1,000 printed items — including duplicates and
          rows flagged for editorial review — are browsable in the{' '}
          <button
            type="button"
            onClick={onOpenArchive}
            className="rounded-control text-fg-2 underline decoration-line underline-offset-[3px] fine:hover:text-fg"
          >
            Archive
          </button>
          .
        </p>
      </section>
    </div>
  );
};
