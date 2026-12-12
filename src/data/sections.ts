// The school's sections and the classes in each. This is the one list the
// router, the dashboard and the section page read from.

export interface Section {
  name: string;
  icon: string;
  classes: string[];
}

export const SECTIONS: Section[] = [
  { name: 'Nursery', icon: '🌱', classes: ['Pre-Nursery', 'Nursery 1', 'Nursery 2'] },
  { name: 'Primary', icon: '📚', classes: ['Primary 1', 'Primary 2', 'Primary 3', 'Primary 4', 'Primary 5'] },
  { name: 'Secondary', icon: '🎓', classes: ['JSS-1', 'JSS-2', 'JSS-3', 'SS-1', 'SS-2', 'SS-3'] },
];

export const TOTAL_CLASSES: number = SECTIONS.reduce((sum, section) => sum + section.classes.length, 0);

export function findSection(name: unknown): Section | undefined {
  return SECTIONS.find(section => section.name === name);
}

export function isSection(name: unknown): boolean {
  return findSection(name) !== undefined;
}

// The classes of a section, or none when there is no such section.
export function classesIn(sectionName: unknown): string[] {
  return findSection(sectionName)?.classes ?? [];
}

export function isClassIn(sectionName: unknown, className: unknown): boolean {
  return classesIn(sectionName).includes(className as string);
}
