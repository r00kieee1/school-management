// The school's sections and the classes in each. This is the one list the
// router, the dashboard and the section page read from.

export interface Section {
  name: string;
  // What the section is, in a few words.
  description: string;
  icon: string;
  classes: string[];
}

export const SECTIONS: Section[] = [
  { name: 'Nursery', description: 'Early years', icon: '🌱', classes: ['Pre-Nursery', 'Nursery 1', 'Nursery 2'] },
  { name: 'Primary', description: 'Primary school', icon: '📚', classes: ['Primary 1', 'Primary 2', 'Primary 3', 'Primary 4', 'Primary 5'] },
  { name: 'Secondary', description: 'Junior and senior secondary', icon: '🎓', classes: ['JSS-1', 'JSS-2', 'JSS-3', 'SS-1', 'SS-2', 'SS-3'] },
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

export interface ClassRef {
  section: string;
  class: string;
}

// The class a student goes up to from this one. The classes run in the order
// they are listed, across sections: Nursery 2 leads to Primary 1 and Primary 5
// to JSS-1. The last class, and a class that is not the school's, lead nowhere.
export function nextClass(cls: ClassRef): ClassRef | null {
  const all: ClassRef[] = SECTIONS.flatMap(section => section.classes.map(name => ({ section: section.name, class: name })));
  const index = all.findIndex(c => c.section === cls.section && c.class === cls.class);
  return index === -1 ? null : all[index + 1] ?? null;
}
