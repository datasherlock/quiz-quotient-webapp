import React, { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { mediaUrl } from '../../lib/assets';
import { formatShortTimestamp } from '../../lib/prng';
import { evaluateStamps } from '../../lib/stamps';
import { CoreQuestion, LightboxAsset, PlayerState } from '../../types/quiz';
import { Button } from '../ui/Button';

interface AboutViewProps {
  questions: readonly CoreQuestion[];
  state: PlayerState;
  onOpenLightbox: (asset: LightboxAsset) => void;
}

const ASSETS: Record<'cover' | 'back' | 'preface' | 'hyperspace' | 'nbp' | 'dna', LightboxAsset> = {
  cover: {
    src: mediaUrl('front-cover.jpg'),
    title: 'Quiz Quotient — Front cover (2005)',
    caption: 'A Bank of 1000 Multiple Choice Questions · Jerome Rajan',
    alt: 'Original 2005 front cover of Quiz Quotient',
  },
  back: {
    src: mediaUrl('back-cover.jpg'),
    title: 'Quiz Quotient — Back cover (2005)',
    caption: 'Original blurb (bottom-left imprint and street address masked)',
    alt: 'Original 2005 back cover of Quiz Quotient with imprint and address masked',
  },
  preface: {
    src: mediaUrl('preface.jpg'),
    title: 'Quiz Quotient — Original Preface (2005)',
    caption: 'Scanned Preface page from the printed book',
    alt: 'Original 2005 Preface page scan',
  },
  hyperspace: {
    src: mediaUrl('hyperspace.jpg'),
    title: '“Welcome to Quizzer’s Hyper Space”',
    caption: 'Printed half-title divider page before Sports (p. 1)',
    alt: 'Half-title divider page reading Welcome to Quizzers Hyper Space',
  },
  nbp: {
    src: mediaUrl('press-nbp-full.jpg'),
    title: 'New Bombay Plus — “His ‘quiz quotient’”',
    caption: 'Saturday, 18 June 2005 · Vol 5 Issue 130 · The Times of India, Navi Mumbai · By B. B. Nayak',
    alt: 'Full original front page of New Bombay Plus featuring His quiz quotient, 18 June 2005',
  },
  dna: {
    src: mediaUrl('press-dna.jpg'),
    title: 'DNA — “Young Rajan is the latest quiz master on the block”',
    caption: 'Navi Mumbai · By Shamshaad Ali Baig · Photo: Vincent Sebastian / DNA',
    alt: 'Original DNA newspaper article titled Young Rajan is the latest quiz master on the block',
  },
};

export const AboutView: React.FC<AboutViewProps> = ({ questions, state, onOpenLightbox }) => {
  const [openExcerpt, setOpenExcerpt] = useState<'nbp' | 'dna' | null>(null);
  const stamps = useMemo(() => evaluateStamps(state, questions), [state, questions]);
  const earnedCount = stamps.filter((s) => s.earned).length;

  return (
    <article className="mx-auto w-full max-w-[720px] space-y-8">
      {/* Header */}
      <header className="flex flex-col items-start justify-between gap-6 tablet:flex-row">
        <div className="min-w-0">
          <p className="mb-2 text-13 text-fg-3">Welcome to Quizzer’s Hyper Space · Jan 2005</p>
          <h1 className="font-serif text-[length:clamp(32px,4vw,44px)] font-normal leading-[1.08] tracking-[-0.025em] text-fg">
            About Quiz Quotient
          </h1>
          <p className="mt-4 text-16 leading-[26px] text-fg-2">
            Started as a ten-year-old’s notebook in Navi Mumbai in 1998, typed into Excel over five years, cleared
            through Mantralaya after a two-year wait, and self-published in January 2005.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenLightbox(ASSETS.cover)}
          aria-label="Enlarge front cover"
          className="block w-[92px] shrink-0 overflow-hidden rounded-[4px] border border-line transition-opacity duration-120 ease-standard fine:hover:opacity-90"
        >
          <img src={ASSETS.cover.src} alt={ASSETS.cover.alt} className="block h-auto w-full" />
        </button>
      </header>

      {/* 4-figure hairline strip */}
      <div className="grid grid-cols-2 gap-4 border-b border-t border-line py-4 tablet:grid-cols-4">
        <div>
          <span className="block text-20 font-semibold text-fg">1,000</span>
          <span className="text-12 text-fg-3">printed questions</span>
        </div>
        <div>
          <span className="block text-20 font-semibold text-fg">90+</span>
          <span className="text-12 text-fg-3">quizzes hosted</span>
        </div>
        <div>
          <span className="block text-20 font-semibold text-fg">2 yrs</span>
          <span className="text-12 text-fg-3">Mantralaya wait</span>
        </div>
        <div>
          <span className="block text-20 font-semibold text-fg">Jan 2005</span>
          <span className="text-12 text-fg-3">first published</span>
        </div>
      </div>

      {/* In the press */}
      <section aria-labelledby="press-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="press-heading" className="text-16 font-semibold text-fg">
            In the press
          </h2>
          <span className="text-12 text-fg-3">Click either clipping to inspect full scan</span>
        </div>

        <div className="grid grid-cols-1 gap-4 tablet:grid-cols-2">
          <div className="flex flex-col overflow-hidden rounded-surface border border-line bg-canvas">
            <button
              type="button"
              onClick={() => onOpenLightbox(ASSETS.nbp)}
              aria-label="Open full original New Bombay Plus front page"
              className="block w-full overflow-hidden border-b border-line bg-surface text-left transition-opacity duration-120 ease-standard fine:hover:opacity-90"
            >
              <img
                src={mediaUrl('press-nbp-thumb.jpg')}
                alt="New Bombay Plus clipping: His quiz quotient, 18 June 2005"
                className="block h-[176px] w-full object-cover object-left-top"
              />
            </button>
            <div className="flex flex-1 flex-col justify-between gap-3 p-4">
              <div>
                <p className="text-12 text-fg-3">New Bombay Plus · 18 June 2005</p>
                <h3 className="mt-1 font-serif text-16 font-medium text-fg">“His ‘quiz quotient’”</h3>
                <p className="mt-1 text-12 text-fg-2">
                  Front-page feature by B. B. Nayak · Photo: Hemant Padalkar · Vol 5 Issue 130.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="secondary" onClick={() => onOpenLightbox(ASSETS.nbp)}>
                  View full page
                </Button>
                <Button
                  variant="quiet"
                  onClick={() => setOpenExcerpt((cur) => (cur === 'nbp' ? null : 'nbp'))}
                >
                  {openExcerpt === 'nbp' ? 'Hide excerpt' : 'Excerpt'}
                </Button>
              </div>
            </div>
          </div>

          <div className="flex flex-col overflow-hidden rounded-surface border border-line bg-canvas">
            <button
              type="button"
              onClick={() => onOpenLightbox(ASSETS.dna)}
              aria-label="Enlarge original DNA clipping"
              className="block w-full overflow-hidden border-b border-line bg-surface text-left transition-opacity duration-120 ease-standard fine:hover:opacity-90"
            >
              <img
                src={ASSETS.dna.src}
                alt={ASSETS.dna.alt}
                className="block h-[176px] w-full object-cover object-top"
              />
            </button>
            <div className="flex flex-1 flex-col justify-between gap-3 p-4">
              <div>
                <p className="text-12 text-fg-3">DNA · Navi Mumbai</p>
                <h3 className="mt-1 font-serif text-16 font-medium text-fg">
                  “Young Rajan is the latest quiz master on the block”
                </h3>
                <p className="mt-1 text-12 text-fg-2">
                  By Shamshaad Ali Baig · Photo: Vincent Sebastian / DNA.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="secondary" onClick={() => onOpenLightbox(ASSETS.dna)}>
                  Enlarge scan
                </Button>
                <Button
                  variant="quiet"
                  onClick={() => setOpenExcerpt((cur) => (cur === 'dna' ? null : 'dna'))}
                >
                  {openExcerpt === 'dna' ? 'Hide excerpt' : 'Excerpt'}
                </Button>
              </div>
            </div>
          </div>
        </div>

        {openExcerpt === 'nbp' ? (
          <div className="rounded-control border border-line bg-surface p-4 text-13 leading-[21px] text-fg-2">
            “Eighteen-year-old Jerome Rajan, popularly known as junior quiz master in his neighbourhood has compiled a
            quiz book with over 1,000 questions, on the lines of KBC… ‘My father told me to keep on writing 400 more
            questions to achieve a commendable target of 1,000. It took me five years to compile this book. A long wait
            came to an end when I updated the collection in 2004 which was published in January 2005.’”
          </div>
        ) : null}

        {openExcerpt === 'dna' ? (
          <div className="rounded-control border border-line bg-surface p-4 text-13 leading-[21px] text-fg-2">
            “The book was released in January 2005 and was 50 per cent sold in Fr Agnel School, Vashi, Jerome’s alma
            mater… Lot of students in free period or recess quiz each other with questions from the book. But the
            jubilant moment was when a teacher approached him and asked him for an autograph.”
          </div>
        ) : null}
      </section>

      {/* Timeline */}
      <section aria-labelledby="timeline-heading" className="space-y-3 border-t border-line pt-7">
        <h2 id="timeline-heading" className="text-16 font-semibold text-fg">
          Timeline
        </h2>
        <ol className="space-y-3 border-l border-line pl-4 text-14 leading-[22px] text-fg-2">
          <li>
            <strong className="font-semibold text-fg">Class III</strong> — Father A. P. Rajan encourages daily
            newspaper reading; begins collecting facts from newspapers, magazines, and TV.
          </li>
          <li>
            <strong className="font-semibold text-fg">1998 (age 10)</strong> — Starts quizzing friends in the
            neighbourhood and hosting society competitions, inspired by Siddhartha Basu, <em>Kaun Banega Crorepati</em>,{' '}
            <em>Mastermind India</em>, and <em>Bournvita Quiz Contest</em>.
          </li>
          <li>
            <strong className="font-semibold text-fg">Class IX</strong> — Wins debut inter-school quiz; leads Fr.
            Agnel’s squad at the SIES Youth Festival (adjudged youngest team). Reaches 600 questions; father sets the
            target at 1,000.
          </li>
          <li>
            <strong className="font-semibold text-fg">SSC & 2003–2004</strong> — Completes all 1,000 questions across
            8 sections. Declines publishers’ terms, chooses to self-publish, and waits two years through the Prakashan
            department at Mantralaya for copyright clearance.
          </li>
          <li>
            <strong className="font-semibold text-fg">January 2005 (HSC)</strong> — Self-published in Navi Mumbai;
            half the initial run sells at Fr. Agnel School, Vashi, including a teacher asking for an autograph.
          </li>
          <li>
            <strong className="font-semibold text-fg">June 2005 & college</strong> — Featured on the front page of{' '}
            <em>New Bombay Plus</em> (18 June 2005) and later in <em>DNA</em> as a second-year engineering student at
            Fr. Conceicao Rodrigues Institute of Technology, Vashi — having served as quiz master for 90 competitions.
          </li>
          <li>
            <strong className="font-semibold text-fg">December 2026</strong> — Original Excel manuscript digitized and
            audited: 26 wrong keys fixed (including a 6-row shifted block that keyed Adidas as the Greek goddess of
            victory), 72 time-capsule notes added, and 174 invented distractors kept intact.
          </li>
        </ol>
      </section>

      {/* Inside the 2005 edition */}
      <section aria-labelledby="edition-heading" className="space-y-5 border-t border-line pt-7">
        <h2 id="edition-heading" className="text-16 font-semibold text-fg">
          Inside the 2005 edition
        </h2>

        {/* Preface (full verbatim + scan) */}
        <div className="space-y-4 rounded-surface border border-line bg-canvas p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-14 font-semibold text-fg">
              Preface <span className="font-normal text-fg-3">· verbatim</span>
            </h3>
            <button
              type="button"
              onClick={() => onOpenLightbox(ASSETS.preface)}
              className="rounded-control text-12 font-medium text-fg-2 fine:hover:text-fg"
            >
              View original scan →
            </button>
          </div>
          <div className="flex flex-col items-start gap-5 tablet:flex-row">
            <div className="min-w-0 flex-1 space-y-3 font-serif text-14 italic leading-[24px] text-fg-2">
              <p>
                Innumerable quiz books have been released till date and many are still on their way. This is enough
                evidence of the fact that, whatever man knows is actually just a fraction of even what he thinks he
                knows.
              </p>
              <p>
                So much has happened from the day earth came into form and so much is happening this very second. Thus,
                it is inevitable that we be abreast with all these happenings and the weapons which empower us with this
                invaluable knowledge are called ‘Quiz Book’.
              </p>
              <p>
                However most books, though not all, seem to be bringing up the same worn out questions time and again.
                Some come up with ‘Out of the world’ questions which perhaps wouldn’t be of any use at all as far as
                quiz competitions are concerned.
              </p>
              <p>
                Through this book, I have tried to enlist questions, answers to which, I believe, is a must know for
                every person. The questions have been classified into broad categories, namely – SPORTS, POLITICS,
                ENTERTAINMENT, ECONOMICS, HISTORY, SCIENCE, and GEOGRAPHY for easy reference.
              </p>
              <p>
                Also keeping in mind the entertainment factor, I have supplemented each question with four options, just
                to make reading more fun.
              </p>
              <p>
                I have tried my best to keep errors out of this book. Kindly accept my apologies for any such
                inadvertent errors,
              </p>
              <p className="text-right font-medium text-fg">— Jerome Rajan</p>
            </div>
            <button
              type="button"
              onClick={() => onOpenLightbox(ASSETS.preface)}
              aria-label="Enlarge original Preface page"
              className="block w-[112px] shrink-0 overflow-hidden rounded-[4px] border border-line bg-surface transition-opacity duration-120 ease-standard fine:hover:opacity-90"
            >
              <img src={ASSETS.preface.src} alt={ASSETS.preface.alt} className="block h-auto w-full" />
            </button>
          </div>
          <p className="border-t border-line pt-2.5 text-12 text-fg-3">
            2026 note: The printed Preface lists 7 categories (including Entertainment and Economics); the finished book
            contains 8 sections (Sports, Science, Politics, Geography, Books, History, General, and Religions).
          </p>
        </div>

        {/* Back cover (full verbatim + masked scan) */}
        <div className="space-y-4 rounded-surface border border-line bg-canvas p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-14 font-semibold text-fg">
              Back cover <span className="font-normal text-fg-3">· verbatim</span>
            </h3>
            <button
              type="button"
              onClick={() => onOpenLightbox(ASSETS.back)}
              className="rounded-control text-12 font-medium text-fg-2 fine:hover:text-fg"
            >
              View back cover →
            </button>
          </div>
          <div className="flex flex-col items-start gap-5 tablet:flex-row">
            <button
              type="button"
              onClick={() => onOpenLightbox(ASSETS.back)}
              aria-label="Enlarge original back cover"
              className="block w-[112px] shrink-0 overflow-hidden rounded-[4px] border border-line transition-opacity duration-120 ease-standard fine:hover:opacity-90"
            >
              <img src={ASSETS.back.src} alt={ASSETS.back.alt} className="block h-auto w-full" />
            </button>
            <div className="min-w-0 flex-1 space-y-3 font-serif text-14 italic leading-[24px] text-fg-2">
              <p>
                We are all citizens of a multicultural world. Different races, languages, habits all contribute to a
                very diverse earth which is in itself, so uneven considering that 60% of it is water and only 40% is
                land. Besides, when its day on one side its midnight on the other. Whereas one country is wondering how
                to invent a pen, which can write even on the moon, the other country is still searching for the moon.
              </p>
              <p>
                Inevitably all these factors and the changes they undergo have to be known in order to keep pace with
                the fast moving world. This is what we call ‘KNOWLEDGE’. Though, this is not all what knowledge is, it
                is at least a complete description as far as general awareness is concerned.
              </p>
              <p>
                Knowledge is probably one of the very few things on earth, which cannot be brought by money. It is self
                induced and conceived. More than the curiosity and interest, it is the passion for it that can actually
                help one master it. This quiz book will, I believe ignite the fire in you to discover the aliens who
                live very much in your neighborhood.
              </p>
            </div>
          </div>
          <p className="border-t border-line pt-2.5 text-12 text-fg-3">
            2026 note: Kept verbatim — though Earth is closer to 71% water and 29% land, and “brought” was meant to be
            “bought.” The original bottom-left imprint and street address are masked on the scan.
          </p>
        </div>

        {/* Half-title divider */}
        <div className="flex items-center justify-between gap-4 rounded-surface border border-line px-4 py-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <button
              type="button"
              onClick={() => onOpenLightbox(ASSETS.hyperspace)}
              aria-label="Enlarge half-title page"
              className="block w-10 shrink-0 overflow-hidden rounded-[3px] border border-line bg-surface transition-opacity duration-120 ease-standard fine:hover:opacity-85"
            >
              <img src={ASSETS.hyperspace.src} alt={ASSETS.hyperspace.alt} className="block h-auto w-full" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-13 font-medium text-fg">Half-title page — “Welcome to Quizzer’s Hyper Space”</p>
              <p className="text-12 text-fg-3">Printed divider facing page 1 (rotated upright from photo).</p>
            </div>
          </div>
          <Button variant="secondary" onClick={() => onOpenLightbox(ASSETS.hyperspace)} className="shrink-0">
            View scan
          </Button>
        </div>
      </section>

      {/* Reader stamps */}
      <section aria-labelledby="stamps-heading" className="border-t border-line pt-7">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="stamps-heading" className="text-16 font-semibold text-fg">
            Reader stamps
          </h2>
          <span className="text-12 text-fg-3">
            {earnedCount} / {stamps.length} earned · story is always unlocked
          </span>
        </div>
        <ul className="divide-y divide-line border-t border-line">
          {stamps.map((stamp) => (
            <li key={stamp.id} className="flex items-center gap-3 py-3">
              <span
                aria-hidden="true"
                className={clsx(
                  'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                  stamp.earned ? 'border-ink bg-ink' : 'border-line bg-surface'
                )}
              >
                {stamp.earned ? <span className="h-1.5 w-1.5 rounded-full bg-on-ink" /> : null}
              </span>
              <div className="min-w-0 flex-1">
                <span className={clsx('block text-14 font-medium', stamp.earned ? 'text-fg' : 'text-fg-2')}>
                  {stamp.title}
                </span>
                <span className="block text-12 text-fg-3">
                  {stamp.description} · {stamp.tieIn}
                </span>
              </div>
              <span
                className={clsx(
                  'shrink-0 text-12',
                  stamp.earned ? 'font-medium text-ok' : 'text-fg-3'
                )}
              >
                {stamp.earned
                  ? stamp.earnedAt
                    ? `Earned ${formatShortTimestamp(stamp.earnedAt)}`
                    : 'Earned'
                  : stamp.progressLabel}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Twenty years later */}
      <section aria-labelledby="author-heading" className="space-y-2 border-t border-line pt-7">
        <h2 id="author-heading" className="text-16 font-semibold text-fg">
          Twenty years later
        </h2>
        <p className="text-14 leading-[22px] text-fg-2">
          Built by{' '}
          <a
            href="https://www.jeromerajan.com"
            target="_blank"
            rel="noreferrer"
            className="rounded-control font-medium text-fg underline decoration-line underline-offset-[3px] fine:hover:decoration-fg"
          >
            Jerome Rajan
          </a>
          . Shares its interface design system with{' '}
          <a
            href="https://ippovey.com"
            target="_blank"
            rel="noreferrer"
            className="rounded-control font-medium text-fg underline decoration-line underline-offset-[3px] fine:hover:decoration-fg"
          >
            Ippovey
          </a>
          . Spotted an error in the revised bank? Email{' '}
          <a
            href="mailto:contact@jeromerajan.com"
            className="rounded-control font-medium text-fg underline decoration-line underline-offset-[3px] fine:hover:decoration-fg"
          >
            contact@jeromerajan.com
          </a>{' '}
          or open an issue on{' '}
          <a
            href="https://github.com/datasherlock/quiz-quotient-webapp"
            target="_blank"
            rel="noreferrer"
            className="rounded-control font-medium text-fg underline decoration-line underline-offset-[3px] fine:hover:decoration-fg"
          >
            GitHub
          </a>
          .
        </p>
      </section>
    </article>
  );
};
