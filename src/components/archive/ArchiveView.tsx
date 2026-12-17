import React, { useEffect, useMemo, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { FLAG_LABELS, OPTION_KEYS, SECTION_BY_SLUG, SECTIONS } from '../../constants/sections';
import { loadBankArchive } from '../../lib/bank';
import { BankArchive, CoreQuestion, EditorialFlag, PlayerState, SectionSlug } from '../../types/quiz';
import { Button } from '../ui/Button';
import { IconButton } from '../ui/IconButton';
import { Tabs } from '../ui/Tabs';
import { TextField } from '../ui/TextField';
import { CloseIcon, SearchIcon } from '../ui/icons';

type ArchiveViewMode = 'edited' | 'original' | 'diff';
type StatusFilter =
  | 'all'
  | 'verified'
  | 'dated_2004'
  | 'wrong_answer_key'
  | 'no_valid_option'
  | 'playful_distractor'
  | 'misplaced_section'
  | 'duplicate'
  | 'needs_review'
  | 'bookmarked'
  | 'missed';

interface ArchiveViewProps {
  questions: readonly CoreQuestion[];
  state: PlayerState;
  onToggleBookmark: (id: string) => void;
}

const PAGE_SIZE = 50;

export const ArchiveView: React.FC<ArchiveViewProps> = ({ questions, state, onToggleBookmark }) => {
  const [archive, setArchive] = useState<BankArchive | null>(null);
  const [query, setQuery] = useState('');
  const [section, setSection] = useState<'all' | SectionSlug>('all');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [mode, setMode] = useState<ArchiveViewMode>('edited');
  const [quizmaster, setQuizmaster] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [limit, setLimit] = useState(PAGE_SIZE);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void loadBankArchive().then(setArchive);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (event.key === '/' || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k')) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const bookmarkSet = useMemo(() => new Set(state.bookmarks), [state.bookmarks]);

  const counts = useMemo(() => {
    const c: Record<StatusFilter, number> = {
      all: questions.length,
      verified: 0,
      dated_2004: 0,
      wrong_answer_key: 0,
      no_valid_option: 0,
      playful_distractor: 0,
      misplaced_section: 0,
      duplicate: 0,
      needs_review: 0,
      bookmarked: 0,
      missed: 0,
    };
    for (const q of questions) {
      if (!q.duplicate_of && !q.needs_review) c.verified += 1;
      if (q.flags.includes('dated_2004')) c.dated_2004 += 1;
      if (q.flags.includes('wrong_answer_key')) c.wrong_answer_key += 1;
      if (q.flags.includes('no_valid_option')) c.no_valid_option += 1;
      if (q.flags.includes('playful_distractor')) c.playful_distractor += 1;
      if (q.flags.includes('misplaced_section')) c.misplaced_section += 1;
      if (q.duplicate_of !== null) c.duplicate += 1;
      if (q.needs_review) c.needs_review += 1;
      if (bookmarkSet.has(q.id)) c.bookmarked += 1;
      if (state.history[q.id]?.lastCorrect === false) c.missed += 1;
    }
    return c;
  }, [questions, bookmarkSet, state.history]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return questions.filter((q) => {
      if (section !== 'all' && q.section !== section) return false;
      if (filter === 'verified' && (q.duplicate_of !== null || q.needs_review)) return false;
      if (filter === 'duplicate' && q.duplicate_of === null) return false;
      if (filter === 'needs_review' && !q.needs_review) return false;
      if (filter === 'bookmarked' && !bookmarkSet.has(q.id)) return false;
      if (filter === 'missed' && state.history[q.id]?.lastCorrect !== false) return false;
      if (
        filter !== 'all' &&
        filter !== 'verified' &&
        filter !== 'duplicate' &&
        filter !== 'needs_review' &&
        filter !== 'bookmarked' &&
        filter !== 'missed' &&
        !q.flags.includes(filter as EditorialFlag)
      ) {
        return false;
      }
      if (!needle) return true;
      const orig = archive?.[q.id]?.original;
      const hay = [
        q.id,
        `#${q.book_number}`,
        q.section_label,
        q.edited.question,
        ...OPTION_KEYS.map((k) => q.edited.options[k]),
        orig?.question ?? '',
        ...(orig ? OPTION_KEYS.map((k) => orig.options[k]) : []),
        ...q.flags,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(needle);
    });
  }, [questions, section, filter, query, archive, bookmarkSet, state.history]);

  useEffect(() => {
    setLimit(PAGE_SIZE);
  }, [query, section, filter]);

  const visible = filtered.slice(0, limit);

  const toggleRow = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="mx-auto w-full max-w-[920px] space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-[length:clamp(26px,3vw,32px)] font-normal leading-[1.15] tracking-[-0.02em] text-fg">
            Archive & errata
          </h1>
          <p className="mt-1 text-13 text-fg-3">
            Showing {visible.length} of {filtered.length} matching entries ({questions.length.toLocaleString()} printed).
            Search matches both 2026 and 2005 text.
          </p>
        </div>
        <label className="inline-flex min-h-8 cursor-pointer items-center gap-2 text-13 text-fg-2 select-none coarse:min-h-11">
          <input
            type="checkbox"
            checked={quizmaster}
            onChange={(e) => setQuizmaster(e.target.checked)}
            className="h-4 w-4 accent-[var(--ink)]"
          />
          <span>Quizmaster mode (show answers)</span>
        </label>
      </div>

      {/* Filter toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <TextField
          ref={searchRef}
          role="searchbox"
          tone="canvas"
          aria-label="Search all 1,000 questions"
          placeholder="Search questions, options, IDs (e.g. Adidas, Cape Jerome)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          leading={<SearchIcon size={16} />}
          trailing={
            query ? (
              <IconButton aria-label="Clear search" size={24} touch="overlay" onClick={() => setQuery('')}>
                <CloseIcon size={14} />
              </IconButton>
            ) : null
          }
          className="min-w-[220px] flex-1"
        />

        <select
          aria-label="Filter by chapter"
          value={section}
          onChange={(e) => setSection(e.target.value as 'all' | SectionSlug)}
          className="h-8 rounded-control border border-line bg-surface px-2.5 text-13 text-fg coarse:h-11 coarse:text-14"
        >
          <option value="all">All chapters</option>
          {SECTIONS.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.index}. {s.shortLabel}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={filter}
          onChange={(e) => setFilter(e.target.value as StatusFilter)}
          className="h-8 rounded-control border border-line bg-surface px-2.5 text-13 text-fg coarse:h-11 coarse:text-14"
        >
          <option value="all">All ({counts.all})</option>
          <option value="verified">Verified playable ({counts.verified})</option>
          <option value="dated_2004">Time capsule ({counts.dated_2004})</option>
          <option value="wrong_answer_key">Wrong key ({counts.wrong_answer_key})</option>
          <option value="no_valid_option">No valid option ({counts.no_valid_option})</option>
          <option value="playful_distractor">Playful distractors ({counts.playful_distractor})</option>
          <option value="misplaced_section">Misplaced chapter ({counts.misplaced_section})</option>
          <option value="duplicate">Duplicates ({counts.duplicate})</option>
          <option value="needs_review">Needs review ({counts.needs_review})</option>
          <option value="bookmarked">Saved ({counts.bookmarked})</option>
          <option value="missed">Missed ({counts.missed})</option>
        </select>

        <Tabs<ArchiveViewMode>
          aria-label="Edition display"
          variant="segmented"
          value={mode}
          onChange={setMode}
          items={[
            { id: 'edited', label: 'Revised' },
            { id: 'original', label: '2005 print' },
            { id: 'diff', label: 'Diff' },
          ]}
          className="w-[230px]"
        />
      </div>

      {/* Rows */}
      <div className="divide-y divide-line border-b border-t border-line">
        {visible.length === 0 ? (
          <p className="py-12 text-center text-14 text-fg-3">No questions match the current filters.</p>
        ) : (
          visible.map((q) => {
            const isOpen = expanded.has(q.id);
            const entry = archive?.[q.id];
            const sec = SECTION_BY_SLUG[q.section];
            const displayQ = mode === 'original' && entry ? entry.original.question : q.edited.question;
            const displayAns =
              mode === 'original' && entry
                ? entry.original.options[entry.original.answer]
                : q.edited.options[q.edited.answer];
            const visibleFlags = q.flags.filter((f) => f !== 'typo');
            const saved = bookmarkSet.has(q.id);

            return (
              <div key={q.id}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleRow(q.id)}
                  className="flex min-h-[52px] w-full items-baseline gap-3 px-2 py-3 text-left transition-colors duration-120 ease-standard fine:hover:bg-hover coarse:min-h-[60px]"
                >
                  <span className="max-tablet:hidden w-24 shrink-0 text-12 text-fg-3">{q.id}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-14 text-fg">{displayQ}</span>
                    <span className="mt-0.5 block text-12 text-fg-3">
                      {sec.shortLabel} #{q.book_number} · p. {sec.startPage}
                      {q.duplicate_of ? ` · Duplicate of ${q.duplicate_of}` : ''}
                      {visibleFlags.length > 0
                        ? ` · ${visibleFlags.map((f) => FLAG_LABELS[f]).join(' · ')}`
                        : q.flags.includes('typo')
                          ? ' · Copy-edited'
                          : ''}
                    </span>
                  </span>
                  {quizmaster ? (
                    <span className="max-w-[160px] shrink-0 truncate text-12 font-medium text-ok">{displayAns}</span>
                  ) : null}
                  <span className="shrink-0 text-12 text-fg-3">{isOpen ? '▾' : '▸'}</span>
                </button>

                {isOpen ? (
                  <div className="mx-2 mb-3 space-y-2 rounded-control border border-line bg-canvas p-3.5 text-13">
                    {mode === 'diff' && entry ? (
                      <div className="space-y-1.5">
                        <p className="text-fg-2">
                          <span className="font-medium text-fg-3">2005 print: </span>
                          {entry.original.question}
                        </p>
                        <p className="text-12 text-fg-3">
                          {OPTION_KEYS.map((k) => (
                            <span
                              key={k}
                              className={clsx(
                                'mr-3 inline-block',
                                k === entry.original.answer && 'font-semibold text-warning'
                              )}
                            >
                              ({k}) {entry.original.options[k]}
                            </span>
                          ))}
                        </p>
                        <p className="pt-1 text-fg">
                          <span className="font-medium text-ok">2026 edit: </span>
                          {q.edited.question}
                        </p>
                        <p className="text-12 text-fg-2">
                          {OPTION_KEYS.map((k) => (
                            <span
                              key={k}
                              className={clsx(
                                'mr-3 inline-block',
                                k === q.edited.answer && 'font-semibold text-ok'
                              )}
                            >
                              ({k}) {q.edited.options[k]}
                            </span>
                          ))}
                        </p>
                      </div>
                    ) : (
                      <ul className="grid grid-cols-1 gap-1.5 tablet:grid-cols-2">
                        {OPTION_KEYS.map((k) => {
                          const ver = mode === 'original' && entry ? entry.original : q.edited;
                          const isAns = k === ver.answer;
                          return (
                            <li
                              key={k}
                              className={clsx(
                                'rounded-control border border-line bg-surface px-2.5 py-1.5 text-13',
                                isAns ? 'border-ok font-medium text-ok' : 'text-fg-2'
                              )}
                            >
                              ({k}) {ver.options[k]}
                            </li>
                          );
                        })}
                      </ul>
                    )}

                    {entry?.time_capsule_note ? (
                      <p className="border-l-2 border-warning pl-2.5 text-12 text-fg-2">
                        <span className="font-semibold text-warning">2004 → 2026: </span>
                        {entry.time_capsule_note}
                      </p>
                    ) : null}

                    {entry?.note ? <p className="text-12 text-fg-3">{entry.note}</p> : null}

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-12 text-fg-3">
                        {q.suggested_section
                          ? `Suggested topic: ${SECTION_BY_SLUG[q.suggested_section].shortLabel}`
                          : ''}
                      </span>
                      <Button variant="secondary" onClick={() => onToggleBookmark(q.id)} className="text-12">
                        {saved ? 'Remove bookmark' : 'Save bookmark'}
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })
        )}
      </div>

      {visible.length < filtered.length ? (
        <div className="flex justify-center pt-1">
          <Button variant="secondary" onClick={() => setLimit((n) => n + PAGE_SIZE)}>
            Show more ({filtered.length - visible.length} remaining)
          </Button>
        </div>
      ) : null}
    </div>
  );
};
