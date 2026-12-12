// How many subjects a student can have. The school sets a limit per section,
// and may set a different one for each senior secondary class. Pure helpers,
// no Vue or Dexie, so they can be unit-tested directly.

export interface SubjectLimits {
  sections?: Record<string, number>;
  classes?: Record<string, number>;
}

export const MIN_SUBJECT_LIMIT = 1;
export const MAX_SUBJECT_LIMIT = 30;

// Used until the school sets its own.
export const DEFAULT_SECTION_LIMITS: Record<string, number> = {
  Nursery: 10,
  Primary: 12,
  Secondary: 16,
};

// Used for a section with no default of its own.
export const FALLBACK_SUBJECT_LIMIT = 10;

// Only the senior secondary classes can have a limit of their own. Every
// other class always uses its section's limit.
export const CLASSES_WITH_OWN_LIMIT: string[] = ['SS-1', 'SS-2', 'SS-3'];

export function isValidLimit(value: unknown): value is number {
  return typeof value === 'number'
    && Number.isInteger(value)
    && value >= MIN_SUBJECT_LIMIT
    && value <= MAX_SUBJECT_LIMIT;
}

export function canHaveOwnLimit(className: unknown): boolean {
  return CLASSES_WITH_OWN_LIMIT.includes(className as string);
}

// The limit for a whole section: the school's, or the default.
export function sectionLimit(limits: SubjectLimits | null | undefined, sectionName: string): number {
  const set = limits?.sections?.[sectionName];
  if (isValidLimit(set)) return set;
  return DEFAULT_SECTION_LIMITS[sectionName] ?? FALLBACK_SUBJECT_LIMIT;
}

// The limit for one class: its own when it may have one and one is set,
// otherwise its section's.
export function subjectLimitFor(
  limits: SubjectLimits | null | undefined,
  sectionName: string,
  className: string
): number {
  const own = limits?.classes?.[className];
  if (canHaveOwnLimit(className) && isValidLimit(own)) return own;
  return sectionLimit(limits, sectionName);
}

// Keeps only what is valid: whole numbers in range, and class limits only for
// the classes that may have one.
export function cleanLimits(limits: SubjectLimits | null | undefined): Required<SubjectLimits> {
  const sections: Record<string, number> = {};
  const classes: Record<string, number> = {};
  for (const [name, value] of Object.entries(limits?.sections ?? {})) {
    if (isValidLimit(value)) sections[name] = value;
  }
  for (const [name, value] of Object.entries(limits?.classes ?? {})) {
    if (canHaveOwnLimit(name) && isValidLimit(value)) classes[name] = value;
  }
  return { sections, classes };
}
