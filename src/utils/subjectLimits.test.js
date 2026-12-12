import { describe, it, expect } from 'vitest';
import {
  DEFAULT_SECTION_LIMITS, CLASSES_WITH_OWN_LIMIT,
  isValidLimit, canHaveOwnLimit, sectionLimit, subjectLimitFor, cleanLimits,
} from './subjectLimits';
import { SECTIONS, classesIn } from '../data/sections';

describe('default limits', () => {
  it('are 10 for Nursery, 12 for Primary and 16 for Secondary', () => {
    expect(DEFAULT_SECTION_LIMITS).toEqual({ Nursery: 10, Primary: 12, Secondary: 16 });
  });

  it('cover every section the school has', () => {
    expect(Object.keys(DEFAULT_SECTION_LIMITS)).toEqual(SECTIONS.map(s => s.name));
  });

  it('apply until the school sets its own', () => {
    expect(subjectLimitFor(undefined, 'Nursery', 'Nursery 1')).toBe(10);
    expect(subjectLimitFor(null, 'Primary', 'Primary 3')).toBe(12);
    expect(subjectLimitFor({}, 'Secondary', 'JSS-1')).toBe(16);
    expect(subjectLimitFor({}, 'Secondary', 'SS-2')).toBe(16);
  });

  it('fall back to 10 for a section with no default', () => {
    expect(sectionLimit({}, 'Tertiary')).toBe(10);
  });
});

describe('limits set by the school', () => {
  const limits = { sections: { Primary: 9, Secondary: 14 }, classes: { 'SS-1': 11, 'JSS-1': 5, 'Primary 1': 3 } };

  it('use the section limit for every class of the section', () => {
    expect(classesIn('Primary').map(c => subjectLimitFor(limits, 'Primary', c))).toEqual([9, 9, 9, 9, 9]);
    expect(subjectLimitFor(limits, 'Nursery', 'Nursery 2')).toBe(10);
  });

  it('let a senior secondary class have its own limit', () => {
    expect(subjectLimitFor(limits, 'Secondary', 'SS-1')).toBe(11);
  });

  it('use the Secondary limit for a senior class with none of its own', () => {
    expect(subjectLimitFor(limits, 'Secondary', 'SS-2')).toBe(14);
    expect(subjectLimitFor(limits, 'Secondary', 'SS-3')).toBe(14);
  });

  it('ignore a class limit for any other class', () => {
    expect(subjectLimitFor(limits, 'Secondary', 'JSS-1')).toBe(14);
    expect(subjectLimitFor(limits, 'Primary', 'Primary 1')).toBe(9);
  });

  it('ignore a limit that is not a whole number from 1 to 30', () => {
    for (const bad of [0, -3, 31, 2.5, '12', null, NaN]) {
      expect(subjectLimitFor({ sections: { Primary: bad }, classes: { 'SS-1': bad } }, 'Primary', 'Primary 1')).toBe(12);
      expect(subjectLimitFor({ sections: { Secondary: 14 }, classes: { 'SS-1': bad } }, 'Secondary', 'SS-1')).toBe(14);
    }
  });
});

describe('which classes can have their own limit', () => {
  it('are the senior secondary classes only, all of them in Secondary', () => {
    expect(CLASSES_WITH_OWN_LIMIT).toEqual(['SS-1', 'SS-2', 'SS-3']);
    for (const name of CLASSES_WITH_OWN_LIMIT) expect(classesIn('Secondary')).toContain(name);
    expect(canHaveOwnLimit('SS-2')).toBe(true);
    expect(canHaveOwnLimit('JSS-2')).toBe(false);
    expect(canHaveOwnLimit('Primary 5')).toBe(false);
  });
});

describe('isValidLimit and cleanLimits', () => {
  it('accept whole numbers from 1 to 30', () => {
    expect([1, 16, 30].map(isValidLimit)).toEqual([true, true, true]);
    expect([0, 31, 1.5, '5', null, undefined].map(isValidLimit)).toEqual([false, false, false, false, false, false]);
  });

  it('drop what is not valid', () => {
    expect(cleanLimits({ sections: { Primary: 12, Secondary: 0 }, classes: { 'SS-1': 14, 'SS-2': 99, 'JSS-1': 8 } }))
      .toEqual({ sections: { Primary: 12 }, classes: { 'SS-1': 14 } });
    expect(cleanLimits(null)).toEqual({ sections: {}, classes: {} });
  });
});
