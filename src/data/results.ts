// Reads and writes term results: one row per student per session and term,
// holding that term's scores and the student's position in the class.

import db from '../db';
import { rankStudents } from '../utils/grading';
import { hadLeftBy } from '../utils/studentStatus';
import type { Period } from '../utils/terms';
import type { TermResultRow } from './types';

export type { TermResultRow } from './types';

interface ClassRef {
  section: string;
  class: string;
}

const results = () => db.results;

export async function getTermResult(studentId: number, period: Period): Promise<TermResultRow | undefined> {
  return results()
    .where('[studentId+session+term]')
    .equals([studentId, period.session, period.term])
    .first();
}

export async function getSessionResults(studentId: number, session: string): Promise<TermResultRow[]> {
  const rows: TermResultRow[] = await results().where('studentId').equals(studentId).toArray();
  return rows.filter(row => row.session === session).sort((a, b) => a.term - b.term);
}

// Saves a student's scores for a term, replacing any saved before, then
// re-ranks the class for that term. A result stays with the class it was
// first saved in: a student who has since moved to another class keeps that
// term's result, and position, where it was earned.
export async function saveTermResult(
  student: ClassRef & { id: number },
  period: Period,
  subjects: TermResultRow['subjects']
): Promise<void> {
  const existing = await getTermResult(student.id, period);
  const plain = subjects.map(s => ({ ...s }));
  if (existing?.id !== undefined) {
    await results().update(existing.id, { subjects: plain });
    await rankClass(existing, period);
    return;
  }
  await results().add({
    studentId: student.id,
    section: student.section,
    class: student.class,
    session: period.session,
    term: period.term,
    subjects: plain,
  });
  await rankClass(student, period);
}

// Takes a student's result for one term to another class, and re-ranks both
// the class it leaves and the class it joins. For a student put in the wrong
// class: the term in use goes with them. Other terms are not touched.
export async function moveTermResult(studentId: number, period: Period, target: ClassRef): Promise<void> {
  const row = await getTermResult(studentId, period);
  if (row?.id === undefined) return;
  if (row.section === target.section && row.class === target.class) return;
  const from: ClassRef = { section: row.section, class: row.class };
  await results().update(row.id, { section: target.section, class: target.class });
  await rankClass(from, period);
  await rankClass(target, period);
}

// Every saved result of a class for one term.
export async function getClassResults(cls: ClassRef, period: Period): Promise<TermResultRow[]> {
  return results()
    .where('[section+class+session+term]')
    .equals([cls.section, cls.class, period.session, period.term])
    .toArray();
}

// Works out and stores each student's position in a class for one term.
// A student who had graduated or left by that term is not ranked and holds no
// position in it; in the terms before they went, they are ranked as ever.
export async function rankClass(cls: ClassRef, period: Period): Promise<void> {
  const rows = await getClassResults(cls, period);
  const students = await db.students.bulkGet(rows.map(row => row.studentId));
  const gone = rows.filter((_, index) => {
    const student = students[index];
    return student !== undefined && hadLeftBy(student, period);
  });
  const ranked = rankStudents(rows.filter(row => !gone.includes(row)));
  await Promise.all([
    ...ranked.map(r => results().update(r.id, { position: r.position })),
    ...gone.map(row => results().update(row.id, { position: undefined })),
  ]);
}

// Each student's position in a class for one term, keyed by student id.
export async function classPositions(cls: ClassRef, period: Period): Promise<Map<number, number>> {
  const rows = await getClassResults(cls, period);
  const positions = new Map<number, number>();
  for (const row of rows) {
    if (typeof row.position === 'number') positions.set(row.studentId, row.position);
  }
  return positions;
}

// Removes every result of a student and re-ranks each class and term the
// student had been ranked in.
export async function deleteStudentResults(studentId: number): Promise<void> {
  const rows: TermResultRow[] = await results().where('studentId').equals(studentId).toArray();
  await results().bulkDelete(rows.map(row => row.id));
  for (const row of rows) {
    await rankClass(row, { session: row.session, term: row.term });
  }
}
