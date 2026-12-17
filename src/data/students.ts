// Reads students for the pages. A class list and the counts hold only active
// students: one who graduated or left keeps their record but is in neither.

import db from '../db';
import { getClassResults } from './results';
import { isActive, leavingFields } from '../utils/studentStatus';
import type { Period } from '../utils/terms';
import type { Student } from './types';
import type { ClassRef } from './sections';

// The active students of a class.
export async function getClassStudents(cls: ClassRef): Promise<Student[]> {
  const students = await db.students.where({ section: cls.section, class: cls.class }).toArray();
  return students.filter(isActive);
}

// Who belongs on a class's broadsheet and report cards for one term: every
// student with results saved in that class for that term, wherever they are
// now, and the class's active students, who may have nothing saved yet. So a
// student who has since left or moved up still shows where their results were
// earned.
export async function getClassMembers(cls: ClassRef, period: Period): Promise<Student[]> {
  const [current, rows] = await Promise.all([getClassStudents(cls), getClassResults(cls, period)]);
  const known = new Set(current.map(student => student.id));
  const others = await db.students.bulkGet(rows.map(row => row.studentId).filter(id => !known.has(id)));
  return [...current, ...others.filter((student): student is Student => student !== undefined)];
}

export interface StudentCounts {
  total: number;
  // Keyed by section name; a section with no students is not listed.
  bySection: Record<string, number>;
  // Keyed by section name, then class name; a class with no students is not
  // listed.
  byClass: Record<string, Record<string, number>>;
}

// How many active students the school has: in all, in each section and in
// each class.
export async function countActiveStudents(): Promise<StudentCounts> {
  const counts: StudentCounts = { total: 0, bySection: {}, byClass: {} };
  await db.students.each(student => {
    if (!isActive(student)) return;
    counts.total++;
    counts.bySection[student.section] = (counts.bySection[student.section] ?? 0) + 1;
    const classes = (counts.byClass[student.section] ??= {});
    classes[student.class] = (classes[student.class] ?? 0) + 1;
  });
  return counts;
}

// Moves students to another class, all or none. Only the class changes:
// results already saved stay with the class they were earned in.
export async function moveStudents(studentIds: number[], target: ClassRef): Promise<void> {
  await db.transaction('rw', db.students, async () => {
    await db.students.bulkUpdate(studentIds.map(id => ({
      key: id,
      changes: { section: target.section, class: target.class },
    })));
  });
}

// Records that students finished the school in `period`, all or none. They
// keep the class they graduated from, and their results.
export async function graduateStudents(studentIds: number[], period: Period): Promise<void> {
  await db.transaction('rw', db.students, async () => {
    await db.students.bulkUpdate(studentIds.map(id => ({ key: id, changes: leavingFields('graduated', period) })));
  });
}

