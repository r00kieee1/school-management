// Gathers what a whole class's report cards need for one term, so the page
// that prints them does no reading of its own.

import db from '../db';
import { getClassResults, getSessionResults } from './results';
import { getClassMembers } from './students';
import { summarizeSession, type Period, type SessionSummary } from '../utils/terms';
import type { StudentWithPosition, SubjectScore } from './types';

interface ClassRef {
  section: string;
  class: string;
}

export interface ClassReportCard {
  student: StudentWithPosition;
  results: SubjectScore[];
  // The student's session so far, from every term with scores.
  session: SessionSummary;
}

export interface ClassReportCards {
  school: { name: string; logoUrl: string };
  // One per student with scores saved for the term, in name order.
  cards: ClassReportCard[];
  // The names of the students with nothing saved for the term: they have no
  // report card to print.
  withoutScores: string[];
}

export async function getClassReportCards(cls: ClassRef, period: Period): Promise<ClassReportCards> {
  const [students, results, settings] = await Promise.all([
    getClassMembers(cls, period),
    getClassResults(cls, period),
    db.schoolSettings.toArray(),
  ]);
  const byStudent = new Map(results.map(row => [row.studentId, row]));
  students.sort((a, b) => a.fullName.localeCompare(b.fullName));

  const cards: ClassReportCard[] = [];
  const withoutScores: string[] = [];
  for (const student of students) {
    const row = student.id !== undefined ? byStudent.get(student.id) : undefined;
    const scored = (row?.subjects ?? []).filter(s => Boolean(s.subject));
    if (!row || scored.length === 0) {
      withoutScores.push(student.fullName);
      continue;
    }
    cards.push({
      // The card is for this class, even if the student has since moved on.
      student: { ...student, section: cls.section, class: cls.class, position: row.position },
      results: scored,
      session: summarizeSession(await getSessionResults(row.studentId, period.session)),
    });
  }

  return {
    school: { name: settings[0]?.name ?? '', logoUrl: settings[0]?.logoUrl ?? '' },
    cards,
    withoutScores,
  };
}
