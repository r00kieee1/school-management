export const NURSERY_SUBJECTS: string[] = [
  'Pre-Maths',
  'Letter Readiness',
  'Science',
  'Social Studies',
  'Physical Education',
  'Art',
  'Number Readiness',
  'Picture Talk',
  'Colouring',
  'Hand Writing'
];

export const PRIMARY_SUBJECTS: string[] = [
  'Mathematics',
  'English Language',
  'Basic Science',
  'Social Studies',
  'Agricultural Science',
  'Civic Education',
  'Computer Studies',
  'Physical & Health Education',
  'Cultural & Creative Arts',
  'Home Economics'
];

export const SECONDARY_SUBJECTS: string[] = [
  'Mathematics',
  'English Language',
  'Biology',
  'Chemistry',
  'Physics',
  'Further Mathematics',
  'Economics',
  'Government',
  'Literature in English',
  'Civic Education',
  'Geography',
  'Agricultural Science',
  'Computer Studies'
];

export function getSubjectsForSection(sectionName?: string | null): string[] {
  if (!sectionName) return NURSERY_SUBJECTS;

  const normalized = sectionName.trim().toLowerCase();
  if (normalized.includes('nursery')) return NURSERY_SUBJECTS;
  if (normalized.includes('primary')) return PRIMARY_SUBJECTS;
  if (normalized.includes('secondary') || normalized.includes('jss') || normalized.includes('ss')) {
    return SECONDARY_SUBJECTS;
  }

  return NURSERY_SUBJECTS;
}

// The subject a new row starts on: the next one in the section's order after
// `after` that no row has yet, going round to the start of the list if need
// be. Empty when every subject is taken.
export function nextSubject(subjects: string[], taken: string[], after = ''): string {
  const start = subjects.indexOf(after) + 1;
  const inOrder = [...subjects.slice(start), ...subjects.slice(0, start)];
  return inOrder.find(subject => !taken.includes(subject)) ?? '';
}
