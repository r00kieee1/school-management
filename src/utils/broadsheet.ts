// Builds a class broadsheet: students down, subjects across, with each
// student's total, average and position for one term. Pure functions, so
// they can be unit-tested directly.

import { ABSENT_LABEL, isAbsent } from './grading';
import { summarizeTerm, type Term } from './terms';

// What a cell reads when the student does not take that subject.
export const NOT_TAKEN_LABEL = '—';

export interface BroadsheetStudent {
  id?: number;
  fullName: string;
}

export interface BroadsheetResult {
  studentId: number;
  term: Term;
  subjects: Array<{
    subject?: string;
    testMark?: number | null;
    examMark?: number | null;
    total?: number | null;
    grade?: string;
  }>;
  position?: number;
}

// One student's result in one subject.
export interface BroadsheetCell {
  total: number;
  grade: string;
  // Neither the test nor the exam was sat. The subject still counts, as 0.
  absent: boolean;
}

export interface BroadsheetRow {
  studentId?: number;
  fullName: string;
  // One per subject column, in column order; null where the subject is not taken.
  cells: Array<BroadsheetCell | null>;
  // How many subjects the student has scores in; 0 when none are saved.
  subjectCount: number;
  total: number;
  average: number;
  position?: number;
}

export interface Broadsheet {
  subjects: string[];
  rows: BroadsheetRow[];
}

// The columns: every subject someone in the class has a score in, in the
// order of the section's subject list. A subject that is no longer on that
// list still shows, after the others.
function subjectColumns(results: BroadsheetResult[], subjectOrder: string[]): string[] {
  const used = new Set<string>();
  for (const result of results) {
    for (const s of result.subjects) {
      if (s.subject) used.add(s.subject);
    }
  }
  const listed = subjectOrder.filter(subject => used.has(subject));
  const others = [...used].filter(subject => !subjectOrder.includes(subject)).sort((a, b) => a.localeCompare(b));
  return [...listed, ...others];
}

// `students` are the class's students and `results` their saved results for
// one term. Rows come out in name order; a student with nothing saved that
// term still has a row.
export function buildBroadsheet(
  students: BroadsheetStudent[],
  results: BroadsheetResult[],
  subjectOrder: string[] = []
): Broadsheet {
  const inClass = new Set(students.map(s => s.id));
  const ofClass = results.filter(r => inClass.has(r.studentId));
  const subjects = subjectColumns(ofClass, subjectOrder);
  const byStudent = new Map(ofClass.map(r => [r.studentId, r]));

  const rows = [...students]
    .sort((a, b) => a.fullName.localeCompare(b.fullName))
    .map((student): BroadsheetRow => {
      const result = student.id !== undefined ? byStudent.get(student.id) : undefined;
      const scores = result?.subjects ?? [];
      const summary = summarizeTerm(result?.term ?? 1, scores);
      const cells = subjects.map((subject): BroadsheetCell | null => {
        const score = scores.find(s => s.subject === subject);
        if (!score) return null;
        return {
          total: score.total || 0,
          grade: score.grade || '',
          absent: isAbsent(score.testMark) && isAbsent(score.examMark),
        };
      });
      return {
        studentId: student.id,
        fullName: student.fullName,
        cells,
        subjectCount: summary.subjects,
        total: summary.total,
        average: summary.average,
        position: result?.position,
      };
    });

  return { subjects, rows };
}

// What a cell reads. A subject that was not sat at all reads "Absent", since
// the broadsheet has no test and exam columns to say so.
export function cellLabel(cell: BroadsheetCell | null): string {
  if (!cell) return NOT_TAKEN_LABEL;
  return cell.absent ? ABSENT_LABEL : String(cell.total);
}

// The total, average and position of a row, as text. A student with no
// scores that term has none of them.
export function rowSummaryLabels(row: BroadsheetRow): { total: string; average: string; position: string } {
  if (row.subjectCount === 0) {
    return { total: NOT_TAKEN_LABEL, average: NOT_TAKEN_LABEL, position: NOT_TAKEN_LABEL };
  }
  return {
    total: String(row.total),
    average: row.average.toFixed(2),
    position: row.position !== undefined ? String(row.position) : NOT_TAKEN_LABEL,
  };
}
