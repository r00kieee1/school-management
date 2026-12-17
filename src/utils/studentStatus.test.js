import { describe, it, expect } from 'vitest';
import { statusOf, isActive, comparePeriods, hadLeftBy, leavingFields, activeFields, STATUS_LABELS } from './studentStatus';

const p = (session, term) => ({ session, term });

describe('statusOf and isActive', () => {
  it('treats a student with no status as active', () => {
    expect(statusOf({})).toBe('active');
    expect(isActive({})).toBe(true);
  });

  it('reads the status that is set', () => {
    expect(statusOf({ status: 'graduated' })).toBe('graduated');
    expect(isActive({ status: 'active' })).toBe(true);
    expect(isActive({ status: 'left' })).toBe(false);
    expect(isActive({ status: 'graduated' })).toBe(false);
  });

  it('has a label for every status', () => {
    expect(STATUS_LABELS).toEqual({ active: 'Active', graduated: 'Graduated', left: 'Left' });
  });
});

describe('comparePeriods', () => {
  it('orders terms within a session', () => {
    expect(comparePeriods(p('2026/2027', 1), p('2026/2027', 2))).toBeLessThan(0);
    expect(comparePeriods(p('2026/2027', 3), p('2026/2027', 2))).toBeGreaterThan(0);
    expect(comparePeriods(p('2026/2027', 2), p('2026/2027', 2))).toBe(0);
  });

  it('puts any term of an earlier session first', () => {
    expect(comparePeriods(p('2025/2026', 3), p('2026/2027', 1))).toBeLessThan(0);
    expect(comparePeriods(p('2027/2028', 1), p('2026/2027', 3))).toBeGreaterThan(0);
  });
});

describe('hadLeftBy', () => {
  const leaver = { status: 'left', leftSession: '2026/2027', leftTerm: 2 };

  it('is never true of an active student', () => {
    expect(hadLeftBy({}, p('2030/2031', 3))).toBe(false);
    expect(hadLeftBy({ status: 'active' }, p('2026/2027', 1))).toBe(false);
  });

  it('is true from the term the student left in', () => {
    expect(hadLeftBy(leaver, p('2026/2027', 2))).toBe(true);
    expect(hadLeftBy(leaver, p('2026/2027', 3))).toBe(true);
    expect(hadLeftBy(leaver, p('2027/2028', 1))).toBe(true);
  });

  it('is false in the terms before, when they were still in the class', () => {
    expect(hadLeftBy(leaver, p('2026/2027', 1))).toBe(false);
    expect(hadLeftBy(leaver, p('2025/2026', 3))).toBe(false);
  });

  it('counts a graduate as still in the class for the term they graduated in', () => {
    const graduate = { status: 'graduated', leftSession: '2026/2027', leftTerm: 3 };
    expect(hadLeftBy(graduate, p('2026/2027', 2))).toBe(false);
    expect(hadLeftBy(graduate, p('2026/2027', 3))).toBe(false);
    expect(hadLeftBy(graduate, p('2027/2028', 1))).toBe(true);
  });

  it('treats a leaver with no date as gone throughout', () => {
    expect(hadLeftBy({ status: 'left' }, p('2020/2021', 1))).toBe(true);
  });
});

describe('leavingFields and activeFields', () => {
  it('records the status with the session and term', () => {
    expect(leavingFields('left', p('2026/2027', 2))).toEqual({ status: 'left', leftSession: '2026/2027', leftTerm: 2 });
    expect(leavingFields('graduated', p('2026/2027', 3))).toEqual({ status: 'graduated', leftSession: '2026/2027', leftTerm: 3 });
  });

  it('clears them when the student is made active again', () => {
    expect(activeFields()).toEqual({ status: 'active', leftSession: undefined, leftTerm: undefined });
  });
});
