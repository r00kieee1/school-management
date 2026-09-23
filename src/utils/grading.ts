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

export function clampMark(mark: number | null | undefined, max: number): number | null | undefined {
  if (mark === null || mark === undefined || Number.isNaN(mark)) return mark;
  return Math.max(0, Math.min(mark, max));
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

export function totalFor(testMark?: number | null, examMark?: number | null): number {
  return (testMark || 0) + (examMark || 0);
}

// Returns a new array of { id, totalScore, position } sorted by descending
// totalScore. Students missing a subjects array score 0.
export function rankStudents(students: StudentScoreInput[]): RankedStudent[] {
  const scored = students.map(s => ({
    id: s.id,
    totalScore: Array.isArray(s.subjects)
      ? s.subjects.reduce((sum, subj) => sum + (subj.total || 0), 0)
      : 0,
  }));
  scored.sort((a, b) => b.totalScore - a.totalScore);
  return scored.map((s, index) => ({ ...s, position: index + 1 }));
}
