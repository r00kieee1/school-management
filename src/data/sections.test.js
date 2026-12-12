import { describe, it, expect } from 'vitest';
import { SECTIONS, TOTAL_CLASSES, findSection, isSection, classesIn, isClassIn, nextClass } from './sections';

describe('sections and classes', () => {
  it('lists the three sections in order', () => {
    expect(SECTIONS.map(s => s.name)).toEqual(['Nursery', 'Primary', 'Secondary']);
  });

  it('gives each section its classes', () => {
    expect(classesIn('Nursery')).toEqual(['Pre-Nursery', 'Nursery 1', 'Nursery 2']);
    expect(classesIn('Primary')).toHaveLength(5);
    expect(classesIn('Secondary')).toEqual(['JSS-1', 'JSS-2', 'JSS-3', 'SS-1', 'SS-2', 'SS-3']);
  });

  it('counts the classes from the list', () => {
    expect(TOTAL_CLASSES).toBe(14);
    expect(TOTAL_CLASSES).toBe(SECTIONS.flatMap(s => s.classes).length);
  });

  it('never puts the same class in two sections', () => {
    const all = SECTIONS.flatMap(s => s.classes);
    expect(new Set(all).size).toBe(all.length);
  });

  it('knows a section from something that is not one', () => {
    expect(isSection('Primary')).toBe(true);
    expect(isSection('primary')).toBe(false);
    expect(isSection('Tertiary')).toBe(false);
    expect(isSection(undefined)).toBe(false);
    expect(findSection('Tertiary')).toBeUndefined();
    expect(classesIn('Tertiary')).toEqual([]);
  });

  it('knows which classes belong to a section', () => {
    expect(isClassIn('Primary', 'Primary 1')).toBe(true);
    expect(isClassIn('Primary', 'JSS-1')).toBe(false);
    expect(isClassIn('Primary', 'Anything')).toBe(false);
    expect(isClassIn('Tertiary', 'Primary 1')).toBe(false);
  });
});

describe('nextClass', () => {
  const next = (section, cls) => nextClass({ section, class: cls });

  it('is the class listed after, within a section', () => {
    expect(next('Nursery', 'Pre-Nursery')).toEqual({ section: 'Nursery', class: 'Nursery 1' });
    expect(next('Primary', 'Primary 1')).toEqual({ section: 'Primary', class: 'Primary 2' });
    expect(next('Secondary', 'JSS-3')).toEqual({ section: 'Secondary', class: 'SS-1' });
  });

  it('crosses into the next section from a section\'s last class', () => {
    expect(next('Nursery', 'Nursery 2')).toEqual({ section: 'Primary', class: 'Primary 1' });
    expect(next('Primary', 'Primary 5')).toEqual({ section: 'Secondary', class: 'JSS-1' });
  });

  it('is nothing after the last class, or for a class the school does not have', () => {
    expect(next('Secondary', 'SS-3')).toBeNull();
    expect(next('Primary', 'Primary 9')).toBeNull();
    expect(next('Secondary', 'Primary 1')).toBeNull();
  });
});
