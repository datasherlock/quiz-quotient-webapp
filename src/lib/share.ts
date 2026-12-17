import { SECTION_BY_SLUG } from '../constants/sections';
import { CoreQuestion } from '../types/quiz';
import { formatReadableDate } from './prng';

export function formatScorecard(params: {
  label: string;
  dailyDate?: string;
  results: readonly boolean[];
  questions: readonly CoreQuestion[];
  url?: string;
}): string {
  const { label, dailyDate, results, questions, url = 'quiz.jeromerajan.com' } = params;
  const right = results.filter(Boolean).length;
  const total = results.length;
  const header = dailyDate
    ? `Quiz Quotient · ${formatReadableDate(dailyDate)} · ${right}/${total}`
    : `Quiz Quotient · ${label} · ${right}/${total}`;
  const blocks = results.map((ok) => (ok ? '■' : '□')).join(' ');
  const sections =
    questions.length <= 5
      ? `  (${questions.map((q) => SECTION_BY_SLUG[q.section].shortLabel).join(', ')})`
      : '';
  return `${header}\n${blocks}${sections}\n${url}`;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback.
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
