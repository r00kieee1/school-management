// Pure functions for grade and ranking logic. No Vue or Dexie dependencies
// so they can be unit-tested directly.

export const MAX_TEST_MARK = 40;
export const MAX_EXAM_MARK = 60;

export interface StudentScoreInput {
  id?: number;
  fullName?: string;
  subjects?: Array<{ total?: number }>;
  [key: string]: any;
}

export interface RankedStudent {
  id?: number;
  totalScore: number;
  position: number;
  [key: string]: any;
}

// What a blank mark reads as: the student did not sit that test or exam.
// A mark of 0 means the student sat it and scored nothing.
export const ABSENT_LABEL = 'Absent';

export function isAbsent(mark: unknown): boolean {
  return typeof mark !== 'number' || Number.isNaN(mark);
}

// Keeps a mark between 0 and `max`. Anything that is not a number, such as a
// field that was cleared, is a blank mark and comes back as null.
export function clampMark(mark: unknown, max: number): number | null {
  if (isAbsent(mark)) return null;
  return Math.max(0, Math.min(mark as number, max));
}

export function markLabel(mark: unknown): string {
  return isAbsent(mark) ? ABSENT_LABEL : String(mark);
}

export function gradeFor(total: number): { grade: string; gradeColor: string } {
  if (total < 40) return { grade: 'F', gradeColor: 'red' };
  if (total < 45) return { grade: 'E', gradeColor: 'orange' };
  if (total < 50) return { grade: 'D', gradeColor: 'brown' };
  if (total < 60) return { grade: 'C', gradeColor: 'yellow' };
  if (total < 70) return { grade: 'B', gradeColor: 'lightgreen' };
  if (total < 95) return { grade: 'A', gradeColor: 'green' };
  return { grade: 'A+', gradeColor: 'purple' };
}

export const MAX_SUBJECT_TOTAL = MAX_TEST_MARK + MAX_EXAM_MARK;

// What each grade is called on a report card.
const REMARKS: Record<string, string> = {
  'A+': 'Perfect',
  A: 'Excellent',
  B: 'Good',
  C: 'Credit',
  D: 'Pass',
  E: 'Poor',
  F: 'Fail',
};

// The remark for a grade; nothing for a grade that is not one of the school's.
export function remarkFor(grade?: string | null): string {
  return REMARKS[grade ?? ''] ?? '';
}

// The total is what was sat, out of 100: an absent mark adds nothing.
export function totalFor(testMark?: unknown, examMark?: unknown): number {
  return (isAbsent(testMark) ? 0 : (testMark as number)) + (isAbsent(examMark) ? 0 : (examMark as number));
}

// Returns a new array of { id, totalScore, position } sorted by descending
// totalScore. Students missing a subjects array score 0. Students with the
// same total share a position and the next one skips: 90, 90, 70 gives 1, 1, 3.
export function rankStudents(students: StudentScoreInput[]): RankedStudent[] {
  const scored = students.map(s => ({
    id: s.id,
    totalScore: Array.isArray(s.subjects)
      ? s.subjects.reduce((sum, subj) => sum + (subj.total || 0), 0)
      : 0,
  }));
  scored.sort((a, b) => b.totalScore - a.totalScore);
  let position = 0;
  return scored.map((s, index) => {
    if (index === 0 || s.totalScore !== scored[index - 1].totalScore) position = index + 1;
    return { ...s, position };
  });
}
