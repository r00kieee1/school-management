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
