// Pure helpers for academic sessions and terms. No Vue or Dexie dependencies
// so they can be unit-tested directly.

export type Term = 1 | 2 | 3;

export const TERMS: Term[] = [1, 2, 3];

export interface Period {
  session: string; // e.g. "2026/2027"
  term: Term;
}

const TERM_LABELS: Record<Term, string> = {
  1: 'First Term',
  2: 'Second Term',
  3: 'Third Term',
};

// The academic year starts in September, so September 2026 to August 2027
// is the 2026/2027 session.
const SESSION_START_MONTH = 8;

export function termLabel(term: Term): string {
  return TERM_LABELS[term];
}

export function periodLabel(period: Period): string {
  return `${period.session} · ${termLabel(period.term)}`;
}

export function sessionFor(date: Date): string {
  const year = date.getFullYear();
  const start = date.getMonth() >= SESSION_START_MONTH ? year : year - 1;
  return `${start}/${start + 1}`;
}

export function isValidSession(session: unknown): session is string {
  if (typeof session !== 'string') return false;
  const match = /^(\d{4})\/(\d{4})$/.exec(session);
  return Boolean(match) && Number(match![2]) === Number(match![1]) + 1;
}

export function isValidTerm(term: unknown): term is Term {
  return term === 1 || term === 2 || term === 3;
}

// Sessions to offer in a picker: a few before `current`, `current` itself and
// a few after, oldest first.
export function sessionOptions(current: string, back = 3, ahead = 1): string[] {
  const start = Number(current.slice(0, 4));
  const options: string[] = [];
  for (let year = start - back; year <= start + ahead; year++) {
    options.push(`${year}/${year + 1}`);
  }
  return options;
}

export interface TermSummary {
  term: Term;
  subjects: number;
  total: number;
  average: number;
}

export interface SessionSummary {
  terms: TermSummary[];
  // Mean of the averages of the terms that have scores; null when none do.
  average: number | null;
}

export function summarizeTerm(term: Term, subjects: Array<{ subject?: string; total?: number | null }> = []): TermSummary {
  const scored = subjects.filter(s => Boolean(s.subject));
  const total = scored.reduce((sum, s) => sum + (s.total || 0), 0);
  return {
    term,
    subjects: scored.length,
    total,
    average: scored.length > 0 ? total / scored.length : 0,
  };
}

// Summarises a student's session from whichever of its terms have scores,
// in term order.
export function summarizeSession(
  rows: Array<{ term: Term; subjects?: Array<{ subject?: string; total?: number | null }> }>
): SessionSummary {
  const terms = rows
    .map(row => summarizeTerm(row.term, row.subjects))
    .filter(summary => summary.subjects > 0)
    .sort((a, b) => a.term - b.term);
  const average = terms.length > 0
    ? terms.reduce((sum, t) => sum + t.average, 0) / terms.length
    : null;
  return { terms, average };
}
