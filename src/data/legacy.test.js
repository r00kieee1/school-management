import { describe, it, expect } from 'vitest';
import { legacyResultFor } from './legacy';

const student = {
  id: 7,
  fullName: 'Amina Bello',
  section: 'Primary',
  class: 'Primary 1',
  position: 2,
  subjects: [
    { subject: 'Mathematics', testMark: 35, examMark: 50, total: 85, grade: 'A' },
    { subject: '', testMark: null, examMark: null, total: 0, grade: '' },
  ],
};

describe('legacyResultFor', () => {
  it('moves a student\'s scores and position into a first-term result', () => {
    expect(legacyResultFor(student, '2026/2027')).toEqual({
      studentId: 7,
      section: 'Primary',
      class: 'Primary 1',
      session: '2026/2027',
      term: 1,
      position: 2,
      subjects: [{ subject: 'Mathematics', testMark: 35, examMark: 50, total: 85, grade: 'A' }],
    });
  });

  it('uses the term it is given', () => {
    expect(legacyResultFor(student, '2026/2027', 3).term).toBe(3);
  });

  it('leaves the position out when the student was never ranked', () => {
    const row = legacyResultFor({ ...student, position: undefined }, '2026/2027');
    expect('position' in row).toBe(false);
  });

  it('returns null for a student without scores', () => {
    expect(legacyResultFor({ id: 1 }, '2026/2027')).toBeNull();
    expect(legacyResultFor({ id: 1, subjects: [] }, '2026/2027')).toBeNull();
    expect(legacyResultFor({ id: 1, subjects: [{ subject: '' }] }, '2026/2027')).toBeNull();
  });

  it('returns null for a record without an id', () => {
    expect(legacyResultFor({ subjects: student.subjects }, '2026/2027')).toBeNull();
  });
});
