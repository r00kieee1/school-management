// Reads students for the pages. A class list and the counts hold only active
// students: one who graduated or left keeps their record but is in neither.

import db from '../db';
import { getClassResults } from './results';
import { isActive } from '../utils/studentStatus';
import type { Period } from '../utils/terms';
import type { Student } from './types';

interface ClassRef {
  section: string;
  class: string;
}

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
}

// How many active students the school has, in all and in each section.
export async function countActiveStudents(): Promise<StudentCounts> {
  const counts: StudentCounts = { total: 0, bySection: {} };
  await db.students.each(student => {
    if (!isActive(student)) return;
    counts.total++;
    counts.bySection[student.section] = (counts.bySection[student.section] ?? 0) + 1;
  });
  return counts;
}
