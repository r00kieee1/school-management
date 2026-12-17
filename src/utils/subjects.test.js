import { describe, it, expect } from 'vitest';
import {
  getSubjectsForSection,
  nextSubject,
  NURSERY_SUBJECTS,
  PRIMARY_SUBJECTS,
  SECONDARY_SUBJECTS
} from './subjects';

describe('getSubjectsForSection', () => {
  it('returns Nursery subjects for Nursery section', () => {
    expect(getSubjectsForSection('Nursery')).toEqual(NURSERY_SUBJECTS);
    expect(getSubjectsForSection('Pre-Nursery')).toEqual(NURSERY_SUBJECTS);
  });

  it('returns Primary subjects for Primary section', () => {
    expect(getSubjectsForSection('Primary')).toEqual(PRIMARY_SUBJECTS);
  });

  it('returns Secondary subjects for Secondary section', () => {
    expect(getSubjectsForSection('Secondary')).toEqual(SECONDARY_SUBJECTS);
    expect(getSubjectsForSection('JSS')).toEqual(SECONDARY_SUBJECTS);
  });

  it('returns Nursery subjects as fallback for null or empty string', () => {
    expect(getSubjectsForSection(null)).toEqual(NURSERY_SUBJECTS);
    expect(getSubjectsForSection('')).toEqual(NURSERY_SUBJECTS);
  });
});

describe('nextSubject', () => {
  const list = ['Maths', 'English', 'Science', 'Art'];

  it('is the first subject when nothing is taken', () => {
    expect(nextSubject(list, [])).toBe('Maths');
    expect(nextSubject(list, [''], '')).toBe('Maths');
  });

  it('is the one after the last row\'s subject', () => {
    expect(nextSubject(list, ['Maths'], 'Maths')).toBe('English');
    expect(nextSubject(list, ['Maths', 'English'], 'English')).toBe('Science');
  });

  it('skips subjects already taken', () => {
    expect(nextSubject(list, ['Maths', 'Science', 'English'], 'Maths')).toBe('Art');
  });

  it('goes round to the start of the list', () => {
    expect(nextSubject(list, ['English', 'Art'], 'Art')).toBe('Maths');
  });

  it('is empty when every subject is taken', () => {
    expect(nextSubject(list, ['Art', 'Science', 'English', 'Maths'], 'Maths')).toBe('');
  });

  it('follows each section\'s own order', () => {
    expect(nextSubject(NURSERY_SUBJECTS, ['Pre-Maths'], 'Pre-Maths')).toBe('Letter Readiness');
    expect(nextSubject(PRIMARY_SUBJECTS, ['Mathematics'], 'Mathematics')).toBe('English Language');
    expect(nextSubject(SECONDARY_SUBJECTS, ['Mathematics', 'English Language'], 'English Language')).toBe('Biology');
  });
});
