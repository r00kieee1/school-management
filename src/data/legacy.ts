// Before terms existed, a student record held one set of scores and one class
// position. This turns such a record into a term result so nothing is lost
// when the database moves to one result per student per term.

import type { Term } from '../utils/terms';

export interface LegacyStudent {
  id?: number;
  section?: string;
  class?: string;
  position?: number;
  subjects?: Array<{ subject?: string; total?: number | null; [key: string]: any }>;
  [key: string]: any;
}

export interface TermResultRow {
  id?: number;
  studentId: number;
  section: string;
  class: string;
  session: string;
  term: Term;
  subjects: Array<{ subject?: string; total?: number | null; [key: string]: any }>;
  position?: number;
}

// Returns the term result holding a student's old scores, or null when the
// student has none worth keeping.
export function legacyResultFor(student: LegacyStudent, session: string, term: Term = 1): TermResultRow | null {
  if (student.id === undefined || !Array.isArray(student.subjects)) return null;
  const subjects = student.subjects.filter(s => Boolean(s && s.subject));
  if (subjects.length === 0) return null;
  const row: TermResultRow = {
    studentId: student.id,
    section: student.section || '',
    class: student.class || '',
    session,
    term,
    subjects,
  };
  if (typeof student.position === 'number') row.position = student.position;
  return row;
}
