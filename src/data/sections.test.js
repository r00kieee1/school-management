import { describe, it, expect } from 'vitest';
import { SECTIONS, TOTAL_CLASSES, findSection, isSection, classesIn, isClassIn } from './sections';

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
