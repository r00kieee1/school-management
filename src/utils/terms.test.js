import { describe, it, expect } from 'vitest';
import {
  TERMS, termLabel, periodLabel, sessionFor, isValidSession, isValidTerm,
  sessionOptions, summarizeTerm, summarizeSession,
} from './terms';

describe('termLabel and periodLabel', () => {
  it('names each term', () => {
    expect(TERMS.map(termLabel)).toEqual(['First Term', 'Second Term', 'Third Term']);
  });

  it('joins the session and the term', () => {
    expect(periodLabel({ session: '2026/2027', term: 2 })).toBe('2026/2027 · Second Term');
  });
});

describe('sessionFor', () => {
  it('starts a new session in September', () => {
    expect(sessionFor(new Date(2026, 8, 1))).toBe('2026/2027');
    expect(sessionFor(new Date(2026, 10, 25))).toBe('2026/2027');
  });

  it('keeps January to August in the session that began the year before', () => {
    expect(sessionFor(new Date(2027, 0, 15))).toBe('2026/2027');
    expect(sessionFor(new Date(2027, 7, 31))).toBe('2026/2027');
  });
});

describe('isValidSession', () => {
  it('accepts two consecutive years', () => {
    expect(isValidSession('2026/2027')).toBe(true);
  });

  it('rejects anything else', () => {
    expect(isValidSession('2026/2028')).toBe(false);
    expect(isValidSession('2026-2027')).toBe(false);
    expect(isValidSession('')).toBe(false);
    expect(isValidSession(undefined)).toBe(false);
  });
});

describe('isValidTerm', () => {
  it('accepts 1, 2 and 3 only', () => {
    expect([1, 2, 3].every(isValidTerm)).toBe(true);
    expect(isValidTerm(0)).toBe(false);
    expect(isValidTerm(4)).toBe(false);
    expect(isValidTerm('1')).toBe(false);
  });
});

describe('sessionOptions', () => {
  it('lists sessions around the current one, oldest first', () => {
    expect(sessionOptions('2026/2027')).toEqual([
      '2023/2024', '2024/2025', '2025/2026', '2026/2027', '2027/2028',
    ]);
  });
});

describe('summarizeTerm', () => {
  it('totals and averages the rows that name a subject', () => {
    const summary = summarizeTerm(1, [
      { subject: 'Mathematics', total: 80 },
      { subject: 'English Language', total: 60 },
      { subject: '', total: 0 },
    ]);
    expect(summary).toEqual({ term: 1, subjects: 2, total: 140, average: 70 });
  });

  it('counts a subject the student was absent for as 0 in the average', () => {
    const summary = summarizeTerm(1, [
      { subject: 'Mathematics', total: 80 },
      { subject: 'English Language', testMark: null, examMark: null, total: 0 },
    ]);
    expect(summary).toEqual({ term: 1, subjects: 2, total: 80, average: 40 });
  });

  it('averages 0 when there are no scores', () => {
    expect(summarizeTerm(2, [])).toEqual({ term: 2, subjects: 0, total: 0, average: 0 });
    expect(summarizeTerm(2)).toEqual({ term: 2, subjects: 0, total: 0, average: 0 });
  });
});

describe('summarizeSession', () => {
  it('averages the term averages, in term order', () => {
    const summary = summarizeSession([
      { term: 3, subjects: [{ subject: 'Mathematics', total: 90 }] },
      { term: 1, subjects: [{ subject: 'Mathematics', total: 70 }, { subject: 'Art', total: 50 }] },
    ]);
    expect(summary.terms.map(t => t.term)).toEqual([1, 3]);
    expect(summary.average).toBe(75);
  });

  it('leaves out terms without scores', () => {
    const summary = summarizeSession([
      { term: 1, subjects: [{ subject: 'Mathematics', total: 64 }] },
      { term: 2, subjects: [] },
    ]);
    expect(summary.terms).toHaveLength(1);
    expect(summary.average).toBe(64);
  });

  it('has no average when no term has scores', () => {
    expect(summarizeSession([])).toEqual({ terms: [], average: null });
  });
});
