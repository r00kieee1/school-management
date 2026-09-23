import { describe, it, expect } from 'vitest';
import {
  getSubjectsForSection,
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
