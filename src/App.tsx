import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { isEmbedDailyMode, useRoute } from './hooks/useRoute';
import { getPlayablePool, loadBankCore } from './lib/bank';
import { buildSession } from './lib/deck';
import { formatLocalDate } from './lib/prng';
import { copyText, formatScorecard } from './lib/share';
import { mergeEarnedStamps } from './lib/stamps';
import {
  applyTheme,
  createEmptyState,
  loadPlayerState,
  loadSettings,
  parsePlayerState,
  resolveDarkTheme,
  savePlayerState,
  saveSettings,
} from './lib/storage';
import {
  AppRoute,
  CoreQuestion,
  LightboxAsset,
  OptionKey,
  PlayerState,
  PlayMode,
  SectionSlug,
  SessionConfig,
  Settings,
  StampStatus,
} from './types/quiz';
import { AboutView } from './components/about/AboutView';
import { ArchiveView } from './components/archive/ArchiveView';
import { PlayHome } from './components/home/PlayHome';
import { Footer } from './components/layout/Footer';
import { Header } from './components/layout/Header';
import { Lightbox } from './components/layout/Lightbox';
import { MobileNav } from './components/layout/MobileNav';
import { QuizSession } from './components/session/QuizSession';
import { Button } from './components/ui/Button';
import { ToastProvider, useToast } from './components/ui/Toast';

function useTodayISO(): string {
  const [today, setToday] = useState(() => formatLocalDate());
  useEffect(() => {
    const id = window.setInterval(() => {
      const next = formatLocalDate();
      setToday((cur) => (cur === next ? cur : next));
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);
  return today;
}

const QuizAppInner: React.FC = () => {
  const { showToast } = useToast();
  const [route, navigate] = useRoute();
  const embedDaily = useMemo(() => isEmbedDailyMode(), []);
  const todayISO = useTodayISO();

  const [questions, setQuestions] = useState<CoreQuestion[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const [player, setPlayer] = useState<PlayerState>(() => loadPlayerState());
  const [session, setSession] = useState<SessionConfig | null>(null);
  const [sessionNonce, setSessionNonce] = useState(0);
  const [lightbox, setLightbox] = useState<LightboxAsset | null>(null);
  const playerRef = useRef(player);
  playerRef.current = player;

  // Apply theme on settings change and follow OS theme when undefined.
  useEffect(() => {
    applyTheme(resolveDarkTheme(settings));
    if (settings.darkTheme !== undefined) return undefined;
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return undefined;
    const onChange = () => applyTheme(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [settings]);

  // Lazy-load minified core question bank.
  const reloadBank = useCallback(() => {
    setLoadError(false);
    loadBankCore()
      .then((bank) => setQuestions(bank.questions))
      .catch(() => setLoadError(true));
  }, []);

  useEffect(() => {
    reloadBank();
  }, [reloadBank]);

  const persistPlayer = useCallback(
    (updater: (prev: PlayerState) => PlayerState): PlayerState => {
      const next = updater(playerRef.current);
      playerRef.current = next;
      setPlayer(next);
      if (!savePlayerState(next)) {
        showToast({ message: 'Could not save progress in this browser', tone: 'error' });
      }
      return next;
    },
    [showToast]
  );

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      setSettings((prev) => {
        const next: Settings = { ...prev, ...patch };
        if (!saveSettings(next)) {
          showToast({ message: 'Could not save settings in this browser', tone: 'error' });
        }
        return next;
      });
    },
    [showToast]
  );

  const playable = useMemo(() => getPlayablePool(questions), [questions]);
  const questionsById = useMemo(() => {
    const map = new Map<string, CoreQuestion>();
    for (const q of questions) map.set(q.id, q);
    return map;
  }, [questions]);

  const answeredPlayableCount = useMemo(() => {
    let count = 0;
    for (const q of playable) {
      if ((player.history[q.id]?.attempts ?? 0) > 0) count += 1;
    }
    return count;
  }, [playable, player.history]);

  const handleNavigate = useCallback(
    (next: AppRoute) => {
      if (session) setSession(null);
      navigate(next);
    },
    [session, navigate]
  );

  const handleStartMode = useCallback(
    (mode: PlayMode, chapter?: SectionSlug) => {
      const built = buildSession(questions, playerRef.current, settings.sectionGrouping, mode, {
        chapter,
        dateISO: todayISO,
        seed: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      });
      if (!built) {
        showToast({ message: 'No questions available in this deck yet' });
        return;
      }
      setSession(built);
      setSessionNonce((n) => n + 1);
      window.scrollTo({ top: 0 });
    },
    [questions, settings.sectionGrouping, todayISO, showToast]
  );

  const handleRecordAnswer = useCallback(
    (questionId: string, pick: OptionKey, correct: boolean) => {
      const now = Date.now();
      persistPlayer((prev) => {
        const cur = prev.history[questionId];
        return {
          ...prev,
          history: {
            ...prev.history,
            [questionId]: {
              attempts: (cur?.attempts ?? 0) + 1,
              correct: (cur?.correct ?? 0) + (correct ? 1 : 0),
              lastPick: pick,
              lastCorrect: correct,
              lastAt: now,
            },
          },
        };
      });
    },
    [persistPlayer]
  );

  const handleToggleBookmark = useCallback(
    (questionId: string) => {
      let added = false;
      persistPlayer((prev) => {
        const exists = prev.bookmarks.includes(questionId);
        added = !exists;
        return {
          ...prev,
          bookmarks: exists ? prev.bookmarks.filter((id) => id !== questionId) : [...prev.bookmarks, questionId],
        };
      });
      showToast({ message: added ? 'Saved to bookmarks' : 'Removed bookmark', durationMs: 2200 });
    },
    [persistPlayer, showToast]
  );

  const handleCompleteRound = useCallback(
    (params: {
      session: SessionConfig;
      results: boolean[];
      rightCount: number;
      answeredCount: number;
    }): StampStatus[] => {
      const { session: finishedSession, results, rightCount, answeredCount } = params;
      const now = Date.now();
      let unlocked: StampStatus[] = [];
      persistPlayer((prev) => {
        const nextDaily = { ...prev.daily };
        if (finishedSession.mode === 'daily' && finishedSession.dailyDate) {
          const existing = nextDaily[finishedSession.dailyDate];
          if (!existing || existing.completedAt === null) {
            nextDaily[finishedSession.dailyDate] = {
              ids: finishedSession.questionIds,
              results,
              completedAt: now,
            };
          }
        }
        const nextCursor = finishedSession.advanceCursor
          ? prev.bookCursor + answeredCount >= playable.length
            ? 0
            : prev.bookCursor + answeredCount
          : prev.bookCursor;
        const nextHotSeatBest =
          finishedSession.mode === 'hotseat' ? Math.max(prev.hotSeatBest, rightCount) : prev.hotSeatBest;

        const candidate: PlayerState = {
          ...prev,
          daily: nextDaily,
          bookCursor: nextCursor,
          hotSeatBest: nextHotSeatBest,
          roundsCompleted: prev.roundsCompleted + 1,
        };
        const merged = mergeEarnedStamps(candidate, questions, now);
        unlocked = merged.newlyEarned;
        return { ...candidate, stamps: merged.stamps };
      });
      return unlocked;
    },
    [persistPlayer, playable.length, questions]
  );

  const handleCopyDaily = useCallback(async () => {
    const rec = playerRef.current.daily[todayISO];
    if (!rec) return;
    const qs = rec.ids.map((id) => questionsById.get(id)).filter((q): q is CoreQuestion => Boolean(q));
    const text = formatScorecard({
      label: "Today's five",
      dailyDate: todayISO,
      results: rec.results,
      questions: qs,
    });
    const ok = await copyText(text);
    showToast({ message: ok ? 'Result copied' : 'Could not copy to clipboard', durationMs: 2400 });
  }, [todayISO, questionsById, showToast]);

  const handleExportProgress = useCallback(() => {
    const blob = new Blob([JSON.stringify(playerRef.current, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `quiz-quotient-progress-${todayISO}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast({ message: 'Progress exported', durationMs: 2400 });
  }, [todayISO, showToast]);

  const handleImportProgress = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const parsed = parsePlayerState(JSON.parse(text));
        if (!parsed) {
          showToast({ message: 'That file is not a valid Quiz Quotient backup', tone: 'error' });
          return;
        }
        persistPlayer(() => parsed);
        showToast({ message: 'Progress imported', durationMs: 3000 });
      } catch {
        showToast({ message: 'Could not read that backup file', tone: 'error' });
      }
    },
    [persistPlayer, showToast]
  );

  const handleResetProgress = useCallback(() => {
    const snapshot = playerRef.current;
    persistPlayer(() => createEmptyState());
    showToast({
      message: 'Progress reset',
      actionLabel: 'Undo',
      durationMs: 8000,
      onAction: () => {
        persistPlayer(() => snapshot);
        showToast({ message: 'Progress restored', durationMs: 2400 });
      },
    });
  }, [persistPlayer, showToast]);

  const handlePlayAgain = useCallback(() => {
    if (!session) return;
    handleStartMode(session.mode, session.chapter);
  }, [session, handleStartMode]);

  const inSession = session !== null;

  return (
    <div className="flex min-h-[100dvh] flex-col bg-surface text-fg">
      {!embedDaily ? (
        <Header
          route={route}
          inSession={inSession}
          onNavigate={handleNavigate}
          answeredCount={answeredPlayableCount}
          playableCount={playable.length}
          settings={settings}
          onUpdateSettings={updateSettings}
          onExportProgress={handleExportProgress}
          onImportProgress={(file) => void handleImportProgress(file)}
          onResetProgress={handleResetProgress}
        />
      ) : null}

      <main
        className={clsx(
          'flex-1 px-4 py-6 tablet:px-8 tablet:py-10',
          !inSession && !embedDaily && 'max-tablet:pb-24'
        )}
      >
        {loadError ? (
          <div className="mx-auto max-w-[420px] space-y-3 py-16 text-center">
            <p className="text-14 text-fg-2">Could not load the question bank.</p>
            <Button variant="primary" onClick={reloadBank}>
              Try again
            </Button>
          </div>
        ) : questions.length === 0 ? (
          <div className="mx-auto max-w-[420px] py-20 text-center text-13 text-fg-3">Loading questions…</div>
        ) : session ? (
          <QuizSession
            key={sessionNonce}
            session={session}
            questionsById={questionsById}
            bookmarks={player.bookmarks}
            settings={settings}
            onRecordAnswer={handleRecordAnswer}
            onToggleBookmark={handleToggleBookmark}
            onCompleteRound={handleCompleteRound}
            onPlayAgain={handlePlayAgain}
            onExit={() => setSession(null)}
          />
        ) : embedDaily ? (
          <PlayHome
            questions={questions}
            state={player}
            grouping={settings.sectionGrouping}
            todayISO={todayISO}
            embedDaily
            onChangeGrouping={(g) => updateSettings({ sectionGrouping: g })}
            onStartMode={handleStartMode}
            onOpenAbout={() => handleNavigate('about')}
            onOpenArchive={() => handleNavigate('archive')}
            onCopyDaily={() => void handleCopyDaily()}
            onOpenLightbox={setLightbox}
          />
        ) : route === 'archive' ? (
          <ArchiveView questions={questions} state={player} onToggleBookmark={handleToggleBookmark} />
        ) : route === 'about' ? (
          <AboutView questions={questions} state={player} onOpenLightbox={setLightbox} />
        ) : (
          <PlayHome
            questions={questions}
            state={player}
            grouping={settings.sectionGrouping}
            todayISO={todayISO}
            onChangeGrouping={(g) => updateSettings({ sectionGrouping: g })}
            onStartMode={handleStartMode}
            onOpenAbout={() => handleNavigate('about')}
            onOpenArchive={() => handleNavigate('archive')}
            onCopyDaily={() => void handleCopyDaily()}
            onOpenLightbox={setLightbox}
          />
        )}
      </main>

      {!embedDaily ? <Footer onNavigate={handleNavigate} /> : null}
      {!inSession && !embedDaily ? <MobileNav route={route} onNavigate={handleNavigate} /> : null}
      <Lightbox asset={lightbox} onClose={() => setLightbox(null)} />
    </div>
  );
};

export const App: React.FC = () => (
  <ToastProvider>
    <QuizAppInner />
  </ToastProvider>
);

export default App;
